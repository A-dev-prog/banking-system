package com.banking.payment_service.service;

import com.banking.payment_service.dto.AccountCreditCompletedEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class PaymentEventConsumer {

    private final PaymentService paymentService;

    @KafkaListener(
            topics = "account.credit.completed",
            groupId = "payment-service-group"
    )
    public void consumeAccountCreditCompleted(
            @Payload AccountCreditCompletedEvent event
    ) {
        try {
            log.info(
                    "Received account credit confirmation: {}",
                    event.transactionId()
            );

            paymentService.markAccountCredited(event.transactionId());

        } catch (Exception e) {
            log.error("Error processing account credit confirmation", e);
            throw new RuntimeException(
                    "Account credit confirmation processing failed", e
            );
        }
    }
}
