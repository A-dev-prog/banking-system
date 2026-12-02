package com.banking.account_service;

import com.banking.account_service.entity.Account;
import com.banking.account_service.entity.AccountCredit;
import com.banking.account_service.repository.AccountCreditRepository;
import com.banking.account_service.repository.AccountRepository;
import com.banking.account_service.service.AccountService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.*;


@SpringBootTest
class AccountServiceApplicationTests {

	@MockitoBean
	private AccountRepository accountRepository;

	@MockitoBean
	private AccountCreditRepository accountCreditRepository;

	@Autowired
	private AccountService accountService;

	@Test
	void duplicateCreditShouldNotIncreaseBalanceTwice() {

		String accountNumber = "876503162527";
		String transactionId = "PAYMENT-TEST-001";
		BigDecimal amount = new BigDecimal("100.00");

		Account account = new Account();
		account.setAccountNumber(accountNumber);
		account.setBalance(new BigDecimal("1000.00"));

		when(accountRepository.findByAccountNumberForUpdate(accountNumber))
				.thenReturn(Optional.of(account));

		// Simulate that this transaction was already credited
		when(accountCreditRepository.existsByTransactionId(transactionId))
				.thenReturn(true);

		accountService.creditBalance(
				accountNumber,
				amount,
				transactionId
		);

		assertEquals(
				new BigDecimal("1000.00"),
				account.getBalance()
		);

		verify(accountCreditRepository, never()).save(any(AccountCredit.class));
		verify(accountRepository, never()).save(any(Account.class));
	}


	@Test
	void successfulCreditShouldIncreaseBalance() {

		String accountNumber = "876503162527";
		String transactionId = "PAYMENT-TEST-002";
		BigDecimal amount = new BigDecimal("100.00");

		Account account = new Account();
		account.setAccountNumber(accountNumber);
		account.setBalance(new BigDecimal("1000.00"));

		when(accountRepository.findByAccountNumberForUpdate(accountNumber))
				.thenReturn(Optional.of(account));

		when(accountCreditRepository.existsByTransactionId(transactionId))
				.thenReturn(false);

		accountService.creditBalance(
				accountNumber,
				amount,
				transactionId
		);

		// Verify balance increased
		assertEquals(
				new BigDecimal("1100.00"),
				account.getBalance()
		);

		// Verify credit ledger record saved
		verify(accountCreditRepository, times(1))
				.save(any(AccountCredit.class));

		verify(accountRepository, times(1))
				.save(account);
	}


}
