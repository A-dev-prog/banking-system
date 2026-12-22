package com.banking.account_service.service;

import com.banking.account_service.dtos.AccountResponse;
import com.banking.account_service.dtos.CreateAccountRequest;
import com.banking.account_service.ecxeption.DuplicateEmailException;
import com.banking.account_service.ecxeption.InsufficientBalanceException;
import com.banking.account_service.entity.Account;
import com.banking.account_service.entity.AccountCredit;
import com.banking.account_service.enums.AccountStatus;
import com.banking.account_service.enums.AccountType;
import com.banking.account_service.repository.AccountCreditRepository;
import com.banking.account_service.repository.AccountRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class AccountService {

    private final AccountRepository accountRepository;
    private final AccountCreditRepository accountCreditRepository;
    private static SecureRandom random = new SecureRandom();
    private final KafkaTemplate<String, Object> kafkaTemplate;




    // account create
    public AccountResponse createAccount(CreateAccountRequest request) {

        log.info("Creating account for: {}", request.email());

        if (accountRepository.existsByEmail(request.email())) {

            throw new DuplicateEmailException(
                    "Account already exists for email: " + request.email()
            );        }

        Account account = Account.builder()
                .email(request.email())
                .accountHolderName(request.accountHolderName())
                .phone(request.phone())
                .accountType(request.accountType())
                .status(AccountStatus.ACTIVE)
                .balance(request.initialDeposit())
                .accountNumber(generateAccountNumber())
                .dailyTransactionLimit(
                        request.accountType() == AccountType.SAVINGS
                                ? new BigDecimal("100000") : new BigDecimal("200000")
                )
                .build();

        Account savedAccount = accountRepository.save(account);
        log.info("Account created for: {}", savedAccount.getEmail());

        return mapToResponse(savedAccount);

    }

    //getting an account


    public AccountResponse getAccount(String accountNumber) {
        Account account = accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Account not found: " + accountNumber
                ));

        return mapToResponse(account);
    }

    public AccountResponse getAccountForOwner(
            String accountNumber,
            String authenticatedEmail) {

        Account account = accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Account not found"
                ));

        if (!account.getEmail().equalsIgnoreCase(authenticatedEmail)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not authorized to access this account"
            );
        }

        return mapToResponse(account);
    }

    public BigDecimal getBalanceForOwner(
            String accountNumber,
            String authenticatedEmail) {

        Account account = accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Account not found"
                ));

        if (!account.getEmail().equalsIgnoreCase(authenticatedEmail)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not authorized to access this account"
            );
        }

        return account.getBalance();
    }


    public BigDecimal getBalance(String accountNumber) {
        Account account = accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(()-> new RuntimeException("Account not found"));

        return account.getBalance();
    }

    /*
    Block account -> called by Fraud detection via Kafka
     */
    public void blockAccount(String accountNumber) {
        log.info("Blocking account for: {}", accountNumber);
        Account account = accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(()-> new RuntimeException("Account not found"));

        account.setStatus(AccountStatus.BLOCKED);
        accountRepository.save(account);
        log.info("Account blocked: {}", accountNumber);

    }

    /*
    Deduct balance from sender account.
    called by transaction service.
     */

    @Transactional
    public void deductBalance(String accountNumber , BigDecimal amount) {

        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Debit amount must be greater than zero");
        }
        log.info("Deducting balance {} form account: {}",amount, accountNumber);
        Account account = accountRepository.findByAccountNumberForUpdate(accountNumber)
                .orElseThrow(()-> new RuntimeException("Account not found"));

        if(account.getStatus() != AccountStatus.ACTIVE) {
            throw new RuntimeException("Account is not ACTIVE"+account.getAccountNumber());
        }

        if(account.getBalance().compareTo(amount) < 0){
            throw new InsufficientBalanceException(
                    "Insufficient funds for account " + account.getAccountNumber()
            );
        }

        account.setBalance(account.getBalance().subtract(amount));
        accountRepository.save(account);
        log.info("Balance updated. New balance is: {}", account.getBalance());

    }

    /*
      creditBalance
      called by transaction via Kafka
     */

    @Transactional
    public void creditBalance(
            String accountNumber,
            BigDecimal amount,
            String transactionId
    ) {

        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException(
                    "Credit amount must be greater than zero"
            );
        }
        if (transactionId == null || transactionId.isBlank()) {
            throw new IllegalArgumentException(
                    "Transaction ID cannot be empty"
            );
        }
        Account account = accountRepository
                .findByAccountNumberForUpdate(accountNumber)
                .orElseThrow(() -> new RuntimeException("Account not found"));

        if (accountCreditRepository.existsByTransactionId(transactionId)) {

            log.warn("Duplicate credit ignored for transaction: {}", transactionId);

            return;
        }

        AccountCredit credit = AccountCredit.builder()
                .transactionId(transactionId)
                .accountNumber(accountNumber)
                .amount(amount)
                .build();

        accountCreditRepository.save(credit);

        account.setBalance(account.getBalance().add(amount));
        accountRepository.save(account);

        log.info("Credit successful. Transaction: {}, account: {}, new balance: {}",
                transactionId, accountNumber, account.getBalance());
    }


    private String generateAccountNumber() {
        String accountNumber;
        do {
            long number = random.nextLong(1_000_000_000_000L);
            accountNumber = String.format("%012d", number);
        }while (accountRepository.existsByAccountNumber(accountNumber));

        return accountNumber;
    }

    public AccountResponse getAccountByEmail(String email) {

        Account account = accountRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Account not found for email: " + email
                ));

        return mapToResponse(account);
    }

    private AccountResponse mapToResponse(Account account) {

        return new AccountResponse(
                account.getId(),
                account.getAccountNumber(),
                account.getAccountHolderName(),
                account.getEmail(),
                account.getPhone(),
                account.getAccountType(),
                account.getStatus(),
                account.getBalance(),
                account.getDailyTransactionLimit(),
                account.getCreatedAt()

        );
    }

}


