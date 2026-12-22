package com.banking.account_service.controller;

import com.banking.account_service.dtos.AccountResponse;
import com.banking.account_service.dtos.CreateAccountRequest;
import com.banking.account_service.service.AccountService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;

@RestController
@RequestMapping("/api/v1/accounts")
@Slf4j
@RequiredArgsConstructor
public class AccountController {

    private final AccountService accountService;

    @PostMapping
    public ResponseEntity<AccountResponse> createAccount(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CreateAccountRequest request
    ) {

        String authenticatedEmail = jwt.getClaimAsString("email");

        if (authenticatedEmail == null || authenticatedEmail.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authenticated email not found"
            );
        }

        if (!authenticatedEmail.equalsIgnoreCase(request.email())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You can only create an account using your registered email"
            );
        }

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(accountService.createAccount(request));
    }

    @GetMapping("/{accountNumber}")
    public ResponseEntity<AccountResponse> getAccount(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable String accountNumber) {

        String email = getAuthenticatedEmail(jwt);

        return ResponseEntity.ok(
                accountService.getAccountForOwner(accountNumber, email)
        );
    }

    @GetMapping("/{accountNumber}/balance")
    public ResponseEntity<BigDecimal> getBalance(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable String accountNumber) {

        String email = getAuthenticatedEmail(jwt);

        return ResponseEntity.ok(
                accountService.getBalanceForOwner(accountNumber, email)
        );
    }


    @GetMapping("/me")
    public ResponseEntity<AccountResponse> getMyAccount(
            @AuthenticationPrincipal Jwt jwt) {

        String email = jwt.getClaimAsString("email");

        return ResponseEntity.ok(
                accountService.getAccountByEmail(email)
        );
    }
    private String getAuthenticatedEmail(Jwt jwt) {

        String email = jwt.getClaimAsString("email");

        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authenticated email not found"
            );
        }

        return email;
    }

    /*
     * Internal endpoint: account details for trusted services.
     * Allowed clients: transaction-service, payment-service.
     */
    @GetMapping("/internal/{accountNumber}")
    public ResponseEntity<AccountResponse> getAccountInternal(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable String accountNumber) {

        requireServiceClient(jwt, "transaction-service", "payment-service");

        return ResponseEntity.ok(
                accountService.getAccount(accountNumber)
        );
    }

    /*
     * Internal SAGA step 1: deduct sender balance.
     * Allowed client: transaction-service.
     */
    @PutMapping("/internal/{accountNumber}/deduct")
    public ResponseEntity<String> deductBalanceInternal(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable String accountNumber,
            @RequestParam BigDecimal amount) {

        requireServiceClient(jwt, "transaction-service");

        accountService.deductBalance(accountNumber, amount);

        return ResponseEntity.ok("Balance deducted successfully");
    }

    /*
     * Internal SAGA step 4: credit receiver or compensate sender.
     * Allowed client: transaction-service.
     */
    @PutMapping("/internal/{accountNumber}/credit")
    public ResponseEntity<String> creditBalanceInternal(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable String accountNumber,
            @RequestParam BigDecimal amount,
            @RequestParam String transactionId) {

        requireServiceClient(jwt, "transaction-service");

        accountService.creditBalance(
                accountNumber,
                amount,
                transactionId
        );

        return ResponseEntity.ok("Balance credited successfully");
    }

    private void requireServiceClient(Jwt jwt, String... allowedClients) {

        String clientId = jwt.getClaimAsString("azp");

        if (clientId == null ||
                java.util.Arrays.stream(allowedClients)
                        .noneMatch(clientId::equals)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Service is not authorized to access this endpoint"
            );
        }
    }

}
