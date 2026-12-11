package com.banking.account_service.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.Map;

@Service
@Slf4j
@RequiredArgsConstructor
public class AccountEventConsumer {

    private final AccountService accountService;
    private final KafkaTemplate<String, Object> kafkaTemplate;

    /*
    Consume transaction. completed event from Kafka
    Credits receiver account
     */



    /*
    Consume fraud.detected event from Kafka
    Blocked the flagged account
     */
    @KafkaListener(topics = "fraud.detected")
    public void consumeFraudDetected(@Payload Map<String,Object> payload){
        try {
          String accountNumber =  (String)payload.get("accountNumber");
          log.info("Fraud detected - blocking account: {}", accountNumber);

          accountService.blockAccount(accountNumber);
        }catch (Exception e){

            log.error("Error while blocking account: {}", e.getMessage());

        }
    }


    @KafkaListener(topics = "transaction.credit.requested")
    public void consumeTransactionCreditRequested(
            @Payload Map<String, Object> payload) {

        try {
            String transactionId =
                    (String) payload.get("transactionId");

            String receiverAccount =
                    (String) payload.get("receiverAccountNumber");

            BigDecimal amount =
                    new BigDecimal(payload.get("amount").toString());

            log.info(
                    "Processing credit request. Transaction: {}, receiver: {}, amount: {}",
                    transactionId, receiverAccount, amount
            );

            // Idempotent credit operation
            accountService.creditBalance(
                    receiverAccount,
                    amount,
                    transactionId
            );

            // Publish confirmation only after credit succeeds
            AccountCreditCompletedEvent event =
                    new AccountCreditCompletedEvent(
                            transactionId,
                            receiverAccount,
                            amount
                    );

            kafkaTemplate.send(
                    "account.credit.completed",
                    transactionId,
                    event
            ).get();

            log.info(
                    "Account credit confirmed for transaction: {}",
                    transactionId
            );

        } catch (Exception e) {
            log.error("Error processing credit request", e);
            throw new RuntimeException("Account credit processing failed", e);
        }
    }


    /*
     * Consume payment.completed event from Payment Service.
     * Credits the customer's account after successful Razorpay payment.
     */
    @KafkaListener(
            topics = "payment.completed",
            groupId = "account-payment-group"
    )
    public void consumePaymentCompleted(
            @Payload Map<String, Object> payload
    ) {
        try {
            String paymentId = String.valueOf(payload.get("paymentId"));
            String accountNumber = String.valueOf(payload.get("accountNumber"));

            BigDecimal amount = new BigDecimal(
                    String.valueOf(payload.get("amount"))
            );

            log.info(
                    "Processing payment credit. PaymentId: {}, Account: {}, Amount: {}",
                    paymentId, accountNumber, amount
            );

            accountService.creditBalance(
                    accountNumber,
                    amount,
                    paymentId
            );
            AccountCreditCompletedEvent event =
                    new AccountCreditCompletedEvent(
                            paymentId,
                            accountNumber,
                            amount
                    );

            kafkaTemplate.send(
                    "account.credit.completed",
                    paymentId,
                    event
            ).get();

            log.info(
                    "Payment account credit confirmed: {}",
                    paymentId
            );

            log.info(
                    "Payment credited successfully. PaymentId: {}",
                    paymentId
            );

        } catch (Exception e) {
            log.error("Error processing payment completion event", e);
            throw new RuntimeException(
                    "Payment credit processing failed", e
            );
        }
    }


}
