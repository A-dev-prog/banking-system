package com.banking.account_service.service;

import java.math.BigDecimal;

public record AccountCreditCompletedEvent(
        String transactionId,
        String accountNumber,
        BigDecimal amount
) {
}
