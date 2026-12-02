package com.banking.fraud_detection_service.service;

import com.banking.fraud_detection_service.client.AccountServiceClient;
import com.banking.fraud_detection_service.model.FraudCheckResult;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.TimeUnit;

@Service
@Slf4j
@RequiredArgsConstructor
public class FraudDetectionService {

    private final AccountServiceClient accountServiceClient;
    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final RedisTemplate<String, String> redisTemplate;
    
    @Value("${fraud.max-transaction-per-minute}")
    private int maxTransactionPerMinute;
    @Value("${fraud.suspicious-amount-multiplier}")
    private double suspiciousAmountMultiplier;
    @Value("${fraud.max-balance-percentage}")
    private double maxBalancePercentage;

    private static final String VERIFICATION_REQUIRED_TOPIC = "verification.required";
    private static final String FRAUD_CHECK_CLEAN_RESULT_TOPIC = "fraud.check.clean";

    public void checkTransaction(Map<String, Object> payload) {

        String transactionId = (String) payload.get("transactionId");

        String processedKey = "fraud:processed:" + transactionId;

        Boolean claimed = redisTemplate.opsForValue()
                .setIfAbsent(processedKey, "PROCESSING", 10, TimeUnit.MINUTES);

        if (Boolean.FALSE.equals(claimed)) {

            String currentStatus = redisTemplate.opsForValue().get(processedKey);

            if ("DONE".equals(currentStatus)) {
                log.info("Fraud check already completed for transaction: {}",
                        transactionId);
                return;
            }

            throw new IllegalStateException(
                    "Fraud check is already processing: " + transactionId
            );
        }

        if (claimed == null) {
            throw new IllegalStateException(
                    "Could not claim fraud processing key: " + transactionId
            );
        }

        try {

            String accountNumber = (String) payload.get("senderAccountNumber");

            BigDecimal amount = new BigDecimal(
                    payload.get("amount").toString()
            );

            // Read original sender balance from transaction event
            BigDecimal senderBalance = new BigDecimal(
                    payload.get("senderBalance").toString()
            );

            log.info(
                    "Checking transaction with id {} account number: {} amount: {} balance: {}",
                    transactionId, accountNumber, amount, senderBalance
            );

            FraudCheckResult result =
                    performFraudCheck(accountNumber, amount, senderBalance);

            if (result.isFraud()) {

                log.info(
                        "Suspicious activity detected - account: {} reason: {} - requesting OTP verification",
                        accountNumber, result.getReason()
                );

                Map<String, Object> verificationEvent = new HashMap<>();

                verificationEvent.put("transactionId", transactionId);
                verificationEvent.put("accountNumber", accountNumber);
                verificationEvent.put("amount", amount);
                verificationEvent.put("reason", result.getReason());

                kafkaTemplate.send(
                        VERIFICATION_REQUIRED_TOPIC,
                        transactionId,
                        verificationEvent
                ).get();

            } else {

                log.info("Transaction clean");

                Map<String, Object> transactionCleanEvent = new HashMap<>();

                transactionCleanEvent.put("transactionId", transactionId);
                transactionCleanEvent.put("isFraud", false);
                transactionCleanEvent.put("reason", null);

                kafkaTemplate.send(
                        FRAUD_CHECK_CLEAN_RESULT_TOPIC,
                        transactionId,
                        transactionCleanEvent
                ).get();
            }

            // Mark as completed only after Kafka acknowledges the event
            redisTemplate.opsForValue().set(
                    processedKey,
                    "DONE",
                    7,
                    TimeUnit.DAYS
            );

            log.info("Fraud check completed for transaction: {}", transactionId);

        } catch (Exception e) {

            // Release processing key so Kafka retry can try again
            redisTemplate.delete(processedKey);

            log.error(
                    "Fraud check failed for transaction: {}",
                    transactionId,
                    e
            );

            throw new RuntimeException(
                    "Fraud detection failed for transaction: " + transactionId,
                    e
            );
        }
    }

    private FraudCheckResult performFraudCheck(String accountNumber, BigDecimal amount, BigDecimal senderBalance) {

        // Pattern  1: Velocity check
        if (isVelocityExceeded(accountNumber)){
            return new FraudCheckResult(true,"Too many transaction in 60 seconds "+
                    " - Velovcity limit exceeded");
        }

        // Pattern  2: Amount check
        if (isAmountSuspicious(accountNumber,amount)){
            return new FraudCheckResult(true,"Unusual transaction amount "+
                    " - exceeds 3x your average");
        }

        // Pattern  1: Velocity check
        if (senderBalance.compareTo(BigDecimal.ZERO) > 0 && isBalanceCheckFailed(senderBalance,amount)){
            return new FraudCheckResult(true,"Transaction exceeded 90% of account balance");
        }

        return new FraudCheckResult(false,null);
    }

    private boolean isBalanceCheckFailed(BigDecimal senderBalance, BigDecimal amount) {
        BigDecimal maxAllowed = senderBalance.multiply(
                BigDecimal.valueOf(maxBalancePercentage));
        log.info("Balance check - amount: {} maxallowed: {} suspicious: {}",
                amount,maxAllowed, amount.compareTo(maxAllowed) > 0);

        return amount.compareTo(maxAllowed) > 0;
    }

    private boolean isAmountSuspicious(String accountNumber, BigDecimal amount) {
        String avgKey = "fraud:avg_amount" + accountNumber;
       String avgStr = redisTemplate.opsForValue().get(avgKey);

       if (avgStr == null){
           redisTemplate.opsForValue().set(avgKey,amount.toString());
           return false;
       }

        BigDecimal avgAmount = new BigDecimal(avgStr);

        BigDecimal threshold = avgAmount.multiply(
                BigDecimal.valueOf(suspiciousAmountMultiplier)
        );

        boolean suspicious = amount.compareTo(threshold) > 0;

        log.info("Amount check - amount: {} threshold: {} suspicious: {}",
                amount, threshold, suspicious);

        if (suspicious) {
            return true;
        }

// Update running average only for non-suspicious transactions
        BigDecimal newAvg = avgAmount.add(amount)
                .divide(BigDecimal.valueOf(2), 2, RoundingMode.HALF_UP);

        redisTemplate.opsForValue().set(avgKey, newAvg.toString());

        return false;
    }

    private boolean isVelocityExceeded(String accountNumber) {
        
        String key = "fraud:velocity" + accountNumber;
        Long count = redisTemplate.opsForValue().increment(key);
        
        if (count != null && count == 1){
            redisTemplate.expire(key, 60, TimeUnit.SECONDS);
        }
        log.info("Velocity check - account: {} count: {}/{}",accountNumber,count,maxTransactionPerMinute);
        
        return  count != null &&  count > maxTransactionPerMinute;
    }
}
