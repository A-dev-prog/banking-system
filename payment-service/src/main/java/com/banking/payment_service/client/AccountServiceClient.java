package com.banking.payment_service.client;

import com.banking.payment_service.config.OAuth2FeignConfig;
import com.banking.payment_service.dto.AccountResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(
        name = "account-service",
        url = "${account.service.url}",
        configuration = OAuth2FeignConfig.class
)
public interface AccountServiceClient {
    @GetMapping("/api/v1/accounts/internal/{accountNumber}")
    AccountResponse getAccount(
            @PathVariable("accountNumber") String accountNumber
    );
}
