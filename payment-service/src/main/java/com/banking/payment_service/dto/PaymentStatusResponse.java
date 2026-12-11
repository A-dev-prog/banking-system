package com.banking.payment_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaymentStatusResponse(
        String paymentId,
        String accountNumber,
        BigDecimal amount,
        String currency,
        String status,
        boolean accountCredited,
        String razorpayPaymentId,
        String failureReason,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
