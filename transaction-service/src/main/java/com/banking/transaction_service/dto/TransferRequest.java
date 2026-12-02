package com.banking.transaction_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;

public record TransferRequest(
        @NotBlank(message = "Sender Account number is required")
        String senderAccountNumber,
        @NotBlank(message = "Receiver Account number is required")
        String receiverAccountNumber,
        @NotNull(message = "Amount is required")
        @Positive(message = "Amount must be positive")
        BigDecimal amount,
        String description
) {
}
