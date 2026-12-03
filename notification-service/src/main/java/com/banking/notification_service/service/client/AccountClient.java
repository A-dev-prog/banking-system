package com.banking.notification_service.service.client;

import com.banking.notification_service.service.dto.AccountResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.Map;

@FeignClient(
        name = "account-service",
        url = "${account.service.url}"
)
public interface AccountClient {

    @GetMapping("/api/v1/accounts/{accountNumber}")
    Map<String, Object> getAccount(
            @PathVariable("accountNumber") String accountNumber
    );

    @GetMapping("/api/v1/accounts/email/{email}")
    AccountResponse getAccountByEmail(@PathVariable("email") String email);
}
