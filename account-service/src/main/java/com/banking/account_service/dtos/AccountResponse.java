package com.banking.account_service.dtos;

import com.banking.account_service.enums.AccountStatus;
import com.banking.account_service.enums.AccountType;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record AccountResponse(

         String id,
         String accountNumber,
         String accountHolderName,
         String email,
         String phone,
         AccountType accountType,
         AccountStatus status,
         BigDecimal balance,
         BigDecimal dailyTransactionLimit,
         LocalDateTime createdAt

) {
}
