package com.banking.transaction_service.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
@Slf4j
@RequiredArgsConstructor
public class TransactionCreditEventConsumer {

    private final TransactionService transactionService;

    @KafkaListener(topics = "account.credit.completed")
    public void consumeAccountCreditCompleted(
            @Payload Map<String, Object> payload) {

        try {
            String transactionId =
                    (String) payload.get("transactionId");

            log.info(
                    "Received account credit confirmation for transaction: {}",
                    transactionId
            );

            transactionService.processCreditCompleted(transactionId);

        } catch (Exception e) {
            log.error("Error processing account credit confirmation", e);
            throw new RuntimeException(
                    "Credit confirmation processing failed", e
            );
        }
    }

    @KafkaListener(
            topics = "payment.completed",
            groupId = "transaction-service-group"
    )
    public void consumePaymentCompleted(
            @Payload Map<String, Object> payload) {

        try {
            log.info("Received payment.completed event: {}", payload);

            transactionService.processPaymentCompleted(payload);

        } catch (Exception e) {
            log.error("Error processing payment completed event", e);
            throw new RuntimeException(
                    "Payment completed event processing failed", e
            );
        }
    }
}
