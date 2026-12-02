package com.banking.account_service.repository;

import com.banking.account_service.entity.AccountCredit;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AccountCreditRepository extends JpaRepository<AccountCredit, String > {

    boolean existsByTransactionId(String transactionId);
}
