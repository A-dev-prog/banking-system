package com.banking.transaction_service.service;

import com.banking.transaction_service.client.AccountServiceClient;
import com.banking.transaction_service.dto.AccountResponse;
import com.banking.transaction_service.dto.TransactionResponse;
import com.banking.transaction_service.dto.TransactionSummaryResponse;
import com.banking.transaction_service.dto.TransferRequest;
import com.banking.transaction_service.entity.Transaction;
import com.banking.transaction_service.enums.TransactionStatus;
import com.banking.transaction_service.enums.TransactionType;
import com.banking.transaction_service.event.TransactionInitiatedEvent;
import com.banking.transaction_service.exception.TransactionNotFoundException;
import com.banking.transaction_service.repository.TransactionRepository;
import feign.FeignException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ExecutionException;
import java.util.stream.Collectors;

@Service
@Slf4j
@RequiredArgsConstructor
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final AccountServiceClient accountServiceClient;
    private final DepositPersistenceService depositPersistenceService;

    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final RedisTemplate<String, String> redisTemplate;

    // Kafka topics
    private static final String TRANSACTION_INITIATED_TOPIC = "transaction.initiated";
     private static final String TRANSACTION_COMPLETED_TOPIC = "transaction.completed";
    private static final String TRANSACTION_REFUNDED_TOPIC = "transaction.refunded";
    private static final String FRAUD_DETECTED_TOPIC = "fraud.detected";

    private static final String TRANSACTION_CREDIT_REQUESTED_TOPIC = "transaction.credit.requested";

    /*
    SAGA STEP 1:  Initiate transfer
    Deducts from sender via feign
    saves transaction as PROCESSING
    Publish event to Kafka for fraud check
     */


    public TransactionResponse transfer(TransferRequest request, String userEmail) {

        log.info("SAGA START - Transfer: {} -> {} amount: {}",
                request.senderAccountNumber(),
                request.receiverAccountNumber(),
                request.amount());

        // STEP 1: Validate sender and receiver are different
        if (request.senderAccountNumber().equals(request.receiverAccountNumber())) {
            throw new IllegalArgumentException(
                    "Sender and receiver accounts cannot be the same"
            );
        }

        // STEP 2: Validate sender account exists
        AccountResponse sender = accountServiceClient.getAccount(
                request.senderAccountNumber()
        );
        if (sender.email() == null ||
                !sender.email().equalsIgnoreCase(userEmail)) {

            throw new AccessDeniedException(
                    "You are not authorized to transfer money from this account"
            );
        }

        // STEP 3: Validate receiver account exists
        AccountResponse receiver = accountServiceClient.getAccount(
                request.receiverAccountNumber()
        );

        // STEP 4: Validate account statuses
        if (!"ACTIVE".equals(sender.status())) {
            throw new IllegalArgumentException("Sender account is not active");
        }

        if (!"ACTIVE".equals(receiver.status())) {
            throw new IllegalArgumentException("Receiver account is not active");
        }

        // STEP 5: Deduct from sender
        accountServiceClient.deductBalance(
                request.senderAccountNumber(),
                request.amount()
        );

        Transaction transaction = Transaction.builder()
                .senderAccountNumber(request.senderAccountNumber())
                .receiverAccountNumber(request.receiverAccountNumber())
                .amount(request.amount())
                .description(request.description())
                .type(TransactionType.TRANSFER)
                .status(TransactionStatus.PROCESSING)
                .referenceNumber(UUID.randomUUID().toString())
                .build();

        Transaction savedTransaction = transactionRepository.save(transaction);

        log.info("Transaction saved as PROCESSING: {}", savedTransaction.getId());

        // STEP 6: Publish for fraud check
        TransactionInitiatedEvent event = new TransactionInitiatedEvent(
                savedTransaction.getId(),
                savedTransaction.getSenderAccountNumber(),
                savedTransaction.getReceiverAccountNumber(),
                savedTransaction.getAmount(),
                savedTransaction.getDescription(),
                sender.balance()
        );

        try {
            kafkaTemplate.send(
                    TRANSACTION_INITIATED_TOPIC,
                    savedTransaction.getId(),
                    event
            ).get();

            log.info("Transaction initiated event published: {}",
                    savedTransaction.getId());

        } catch (Exception e) {
            log.error("Failed to publish transaction initiated event: {}",
                    savedTransaction.getId(), e);

            compensateTransaction(
                    savedTransaction,
                    "Failed to publish transaction initiated event"
            );

            throw new RuntimeException(
                    "Transaction initiation failed. Refund initiated.", e
            );
        }

        log.info("SAGA STEP 2 TransactionInitiatedEvent Published: {}",
                savedTransaction.getId());

        return mapToResponse(savedTransaction);
    }


    public TransactionResponse getTransaction(
            String transactionId,
            String userEmail
    ) {
        Transaction transaction = transactionRepository.findById(transactionId)
                .orElseThrow(() ->
                        new TransactionNotFoundException("Transaction not found"));

        boolean isSender = isAccountOwnedByUser(
                transaction.getSenderAccountNumber(),
                userEmail
        );

        boolean isReceiver = isAccountOwnedByUser(
                transaction.getReceiverAccountNumber(),
                userEmail
        );

        if (!isSender && !isReceiver) {
            throw new AccessDeniedException(
                    "You are not authorized to access this transaction"
            );
        }

        return mapToResponse(transaction);
    }
    public List<TransactionResponse> getTransactionHistory(
            String accountNumber,
            String userEmail
    ) {
        validateAccountOwnership(accountNumber, userEmail);

        return transactionRepository
                .findBySenderAccountNumberOrReceiverAccountNumberOrderByCreatedAtDesc(
                        accountNumber,
                        accountNumber
                )
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public TransactionResponse verifyOTP(String transactionId, String otp) {

        log.info("OTP verification request - transactionId: {}", transactionId);

        Transaction transaction = transactionRepository.findById(transactionId)
                .orElseThrow(() -> new RuntimeException(
                        "Transaction not found " + transactionId));

        if (transaction.getStatus() != TransactionStatus.PENDING_VERIFICATION) {
            throw new RuntimeException("Transaction is not pending verification");
        }

        String otpKey = "verification:otp:" + transactionId;
        String storedOtp = redisTemplate.opsForValue().get(otpKey);

        if (storedOtp == null) {
            log.warn("OTP expired for transaction: {}", transactionId);
            compensateTransaction(
                    transaction,
                    "OTP expired transaction cancelled and amount refunded"
            );
            return mapToResponse(transaction);
        }

        if (!storedOtp.equals(otp)) {
            log.warn("Wrong OTP - blocking account and refunding: {}", transactionId);

            redisTemplate.delete(otpKey);

            blockAccountAndCompensate(
                    transaction,
                    "Wrong OTP entered - transaction cancelled, account blocked for security"
            );

            return mapToResponse(transaction);
        }

        log.info("OTP verified - completing transaction: {}", transactionId);

        transaction.setStatus(TransactionStatus.PROCESSING);

        transactionRepository.save(transaction);

        processCleanResult(transactionId);

        redisTemplate.delete(otpKey);

        Transaction updatedTransaction = transactionRepository.findById(transactionId)
                .orElseThrow(() -> new RuntimeException(
                        "Transaction not found: " + transactionId));

        return mapToResponse(updatedTransaction);
    }



    private void blockAccountAndCompensate(
            Transaction transaction,
            String reason
    ) {

        Map<String, Object> fraudEvent = new HashMap<>();
        fraudEvent.put("transactionId", transaction.getId());
        fraudEvent.put("accountNumber", transaction.getSenderAccountNumber());
        fraudEvent.put("reason", reason);

        try {
            // Publish fraud event and wait for broker acknowledgement
            kafkaTemplate.send(
                    FRAUD_DETECTED_TOPIC,
                    transaction.getSenderAccountNumber(),
                    fraudEvent
            ).get();

            log.info("Fraud event published successfully for account: {}",
                    transaction.getSenderAccountNumber());

            // Refund sender after event acknowledgement
            compensateTransaction(transaction, reason);

        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();

            log.error("Fraud event publishing interrupted", e);

            throw new RuntimeException("Fraud event publishing interrupted", e);

        } catch (ExecutionException e) {

            log.error("Failed to publish fraud event", e);

            throw new RuntimeException("Fraud event publishing failed", e);
        }
    }

    private void compensateTransaction(Transaction transaction, String reason) {
        log.warn("SAGA COMPENSATION refunding: {} amount: {}",transaction.getSenderAccountNumber(),
                transaction.getAmount());

        // credit money back to sender synchronously
        accountServiceClient.creditBalance(
                transaction.getSenderAccountNumber(),
                transaction.getAmount(),
                transaction.getId()
        );
        transaction.setStatus(TransactionStatus.FLAGGED);
        transaction.setFailureReason(reason +
                " - SAGA Compensation executed, amount refunded at "+ LocalDateTime.now());
        transactionRepository.save(transaction);

        // published REFUND event - Notification service will alert user

        Map<String, Object> refundEvent = new HashMap<>();
        refundEvent.put("transactionId", transaction.getId());
        refundEvent.put("accountNumber", transaction.getSenderAccountNumber());
        refundEvent.put("amount", transaction.getAmount());
        refundEvent.put("reason", reason);
        kafkaTemplate.send(TRANSACTION_REFUNDED_TOPIC, transaction.getId(), refundEvent);

        log.info("SAGA COMPENSATION COMPLETE - {} refunded to {}",transaction.getAmount(),
                transaction.getSenderAccountNumber()
        );

    }



    public void processCleanResult(String transactionId) {

        Transaction transaction = transactionRepository.findById(transactionId)
                .orElseThrow(() ->
                        new RuntimeException("Transaction not found: " + transactionId));

        // Already completed: no further action required.
        if (transaction.getStatus() == TransactionStatus.COMPLETED) {
            log.info("Transaction already completed: {}", transactionId);
            return;
        }

        // Only PROCESSING and CREDIT_PENDING can proceed.
        if (transaction.getStatus() != TransactionStatus.PROCESSING
                && transaction.getStatus() != TransactionStatus.CREDIT_PENDING) {

            log.warn("Transaction {} cannot proceed from status {}",
                    transactionId, transaction.getStatus());
            return;
        }

        // Move PROCESSING to CREDIT_PENDING.
        if (transaction.getStatus() == TransactionStatus.PROCESSING) {

            transaction.setStatus(TransactionStatus.CREDIT_PENDING);
            transactionRepository.save(transaction);

            log.info("Transaction status updated to CREDIT_PENDING: {}",
                    transactionId);
        }

        // Build receiver credit request using the original transaction.
        TransactionCreditRequestedEvent event =
                new TransactionCreditRequestedEvent(
                        transaction.getId(),
                        transaction.getSenderAccountNumber(),
                        transaction.getReceiverAccountNumber(),
                        transaction.getAmount(),
                        transaction.getDescription()
                );

        // Wait for Kafka broker acknowledgement.
        try {

            kafkaTemplate.send(
                    TRANSACTION_CREDIT_REQUESTED_TOPIC,
                    transactionId,
                    event
            ).get();

            log.info("Receiver credit request published successfully: {}",
                    transactionId);

        } catch (Exception e) {

            log.error("Failed to publish receiver credit request: {}",
                    transactionId, e);

            throw new RuntimeException(
                    "Failed to publish receiver credit request: " + transactionId,
                    e
            );
        }
    }


    @Transactional
    public void processCreditCompleted(String transactionId) {

        Transaction transaction = transactionRepository.findById(transactionId)
                .orElseThrow(() ->
                        new RuntimeException("Transaction not found: " + transactionId));

        if (transaction.getStatus() == TransactionStatus.COMPLETED) {
            log.info("Transaction {} is already completed", transactionId);
            return;
        }

        if (transaction.getStatus() != TransactionStatus.CREDIT_PENDING) {
            throw new IllegalStateException(
                    "Cannot complete transaction " + transactionId
                            + " from status " + transaction.getStatus()
            );
        }

        transaction.setStatus(TransactionStatus.COMPLETED);
        transaction.setCompletedAt(LocalDateTime.now());

        transactionRepository.save(transaction);

        // Publish transaction.completed event for Notification Service
        Map<String, Object> event = Map.of(
                "transactionId", transaction.getId(),
                "senderAccountNumber", transaction.getSenderAccountNumber(),
                "receiverAccountNumber", transaction.getReceiverAccountNumber(),
                "amount", transaction.getAmount()
        );

        kafkaTemplate.send(TRANSACTION_COMPLETED_TOPIC, transactionId, event);

        log.info("SAGA COMPLETE - transaction: {} completed", transactionId);
        log.info("Transaction completed event published for: {}", transactionId);
    }

    @Transactional
    public void processPaymentCompleted(Map<String, Object> payload) {

        String paymentId = (String) payload.get("paymentId");
        String accountNumber = (String) payload.get("accountNumber");
        BigDecimal amount = new BigDecimal(
                payload.get("amount").toString()
        );
        String razorpayPaymentId =
                (String) payload.get("razorpayPaymentId");

        // Prevent duplicate deposit records
        if (transactionRepository
                .findByReferenceNumber(razorpayPaymentId)
                .isPresent()) {

            log.info("Deposit already recorded for payment: {}", razorpayPaymentId);
            return;
        }

        Transaction deposit = Transaction.builder()
                .senderAccountNumber("RAZORPAY")
                .receiverAccountNumber(accountNumber)
                .amount(amount)
                .type(TransactionType.DEPOSIT)
                .status(TransactionStatus.COMPLETED)
                .description("Money added through Razorpay")
                .referenceNumber(razorpayPaymentId)
                .completedAt(LocalDateTime.now())
                .build();

        try {
            depositPersistenceService.saveDeposit(deposit);
        } catch (DataIntegrityViolationException e) {

            if (depositPersistenceService.depositExists(razorpayPaymentId)) {
                log.info(
                        "Duplicate deposit event ignored for Razorpay payment: {}",
                        razorpayPaymentId
                );
                return;
            }

            throw e;
        }

        log.info(
                "Deposit transaction recorded. PaymentId: {}, Account: {}, Amount: {}",
                paymentId,
                accountNumber,
                amount
        );
    }

    public TransactionSummaryResponse getTransactionSummary(
            String accountNumber,
            String userEmail
    ) {
        validateAccountOwnership(accountNumber, userEmail);

        BigDecimal totalIncome = transactionRepository.calculateTotalIncome(
                accountNumber,
                TransactionStatus.COMPLETED,
                TransactionType.DEPOSIT,
                TransactionType.TRANSFER
        );

        BigDecimal totalExpenses = transactionRepository.calculateTotalExpenses(
                accountNumber,
                TransactionStatus.COMPLETED,
                TransactionType.TRANSFER
        );

        BigDecimal netBalance = totalIncome.subtract(totalExpenses);

        return new TransactionSummaryResponse(
                totalIncome,
                totalExpenses,
                netBalance
        );
    }

    private boolean isAccountOwnedByUser(
            String accountNumber,
            String userEmail
    ) {
        try {
            AccountResponse account =
                    accountServiceClient.getAccount(accountNumber);

            return account.email().equalsIgnoreCase(userEmail);

        } catch (FeignException.NotFound ex) {
            return false;
        }
    }

    private void validateAccountOwnership(String accountNumber, String userEmail) {

        AccountResponse account = accountServiceClient.getAccount(accountNumber);

        if (!account.email().equalsIgnoreCase(userEmail)) {
            throw new AccessDeniedException(
                    "You are not authorized to access this account"
            );
        }
    }

    private TransactionResponse mapToResponse(Transaction transaction) {
        return new TransactionResponse(
                transaction.getId(),
                transaction.getSenderAccountNumber(),
                transaction.getReceiverAccountNumber(),
                transaction.getAmount(),
                transaction.getType(),
                transaction.getStatus(),
                transaction.getDescription(),
                transaction.getFailureReason(),
                transaction.getReferenceNumber(),
                transaction.getCreatedAt(),
                transaction.getCompletedAt()

        );
    }


}
