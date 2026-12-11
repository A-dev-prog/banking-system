package com.banking.payment_service.service;

import com.banking.payment_service.entity.Payment;
import com.banking.payment_service.enums.PaymentStatus;
import com.banking.payment_service.repository.PaymentRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Map;
import java.util.Optional;

import static org.mockito.Mockito.*;


import static org.mockito.Mockito.when;
@ExtendWith(MockitoExtension.class)
public class PaymentServiceTest {

    @Mock
    private PaymentRepository paymentRepository;

    @Mock
    private KafkaTemplate<String, Object> kafkaTemplate;

    @InjectMocks
    private PaymentService paymentService;

    @Test
    void duplicateSuccessfulWebhookShouldNotPublishEvent() {

        // Arrange
        String orderId = "order_test_123";
        String paymentId = "payment_test_123";

        Payment payment = new Payment();
        payment.setId("internal_payment_123");
        payment.setRazorpayOrderId(orderId);
        payment.setRazorpayPaymentId(paymentId);
        payment.setStatus(PaymentStatus.COMPLETED);

        when(paymentRepository.findByRazorpayOrderId(orderId))
                .thenReturn(Optional.of(payment));

        ReflectionTestUtils.setField(
                paymentService,
                "webhookSecret",
                "test_secret"
        );

        // Act and Assert will be added in the next step.

        // Arrange webhook payload
        Map<String, Object> entity = Map.of(
                "order_id", orderId,
                "id", paymentId
        );

        Map<String, Object> paymentWrapper = Map.of("entity", entity);
        Map<String, Object> payloadWrapper = Map.of("payment", paymentWrapper);
        Map<String, Object> webhookPayload = Map.of("payload", payloadWrapper);

// Act
        ReflectionTestUtils.invokeMethod(
                paymentService,
                "handlePaymentSuccess",
                webhookPayload
        );

// Assert
        verify(paymentRepository).findByRazorpayOrderId(orderId);
        verify(paymentRepository, never()).save(any(Payment.class));
        verifyNoInteractions(kafkaTemplate);
    }
}
