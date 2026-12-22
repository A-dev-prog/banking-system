package com.banking.transaction_service.client;

import com.banking.transaction_service.config.OAuth2FeignConfig;
import com.banking.transaction_service.dto.AccountResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestParam;
import java.math.BigDecimal;

@FeignClient(
        name = "account-service",
        url = "${account.service.url}",
        configuration = OAuth2FeignConfig.class
)
public interface AccountServiceClient {

    @PutMapping("/api/v1/accounts/internal/{accountNumber}/deduct")
    String deductBalance(
            @PathVariable("accountNumber") String accountNumber,
            @RequestParam("amount") BigDecimal amount
    );

    @PutMapping("/api/v1/accounts/internal/{accountNumber}/credit")
    void creditBalance(
            @PathVariable("accountNumber") String accountNumber,
            @RequestParam("amount") BigDecimal amount,
            @RequestParam("transactionId") String transactionId
    );

    @GetMapping("/api/v1/accounts/internal/{accountNumber}")
    AccountResponse getAccount(
            @PathVariable("accountNumber") String accountNumber
    );
}
