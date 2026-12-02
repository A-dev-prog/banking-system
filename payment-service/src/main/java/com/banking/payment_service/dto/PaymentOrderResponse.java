package com.banking.payment_service.dto;

import java.math.BigDecimal;

public record PaymentOrderResponse(
        String paymentId,
        String razorpayOrderId,
        BigDecimal amount,
        String currency,
        String status,
        String razorpayKeyId
) {
}
