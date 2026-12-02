package com.banking.account_service.dtos;

import com.banking.account_service.enums.AccountType;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;

public record CreateAccountRequest(
        @NotBlank(message = "Account holder name is required")
        String accountHolderName,
        @NotBlank(message = "Email is required")
        @Email
        String email,
        @NotBlank(message = "Phone number is required")
        String phone,
        @NotNull(message = "Account type is required")
        AccountType accountType,
        @NotNull(message = "Initial deposit is required")
        @Positive(message = "Initial deposit must be positive")
        BigDecimal initialDeposit

) {
}
