package com.banking.payment_service.dto;

import java.math.BigDecimal;

public record AccountCreditCompletedEvent(
        String transactionId,
        String accountNumber,
        BigDecimal amount
) {
}
