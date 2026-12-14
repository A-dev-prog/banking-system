package com.banking.payment_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaymentHistoryResponse(String paymentId,
                                     BigDecimal amount,
                                     String currency,
                                     String status,
                                     String description,
                                     String razorpayPaymentId,
                                     String failureReason,
                                     boolean accountCredited,
                                     LocalDateTime createdAt) {
}
