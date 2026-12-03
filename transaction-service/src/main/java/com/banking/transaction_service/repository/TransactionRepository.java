package com.banking.transaction_service.repository;

import com.banking.transaction_service.entity.Transaction;
import com.banking.transaction_service.enums.TransactionStatus;
import com.banking.transaction_service.enums.TransactionType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface TransactionRepository extends JpaRepository<Transaction,String > {

    List<Transaction> findBySenderAccountNumberOrderByCreatedAtDesc(String accountNumber);

    List<Transaction> findBySenderAccountNumberOrReceiverAccountNumberOrderByCreatedAtDesc(
            String senderAccountNumber,
            String receiverAccountNumber
    );

    Optional<Transaction> findByReferenceNumber(String referenceNumber);

    @Query("""
    SELECT COALESCE(SUM(t.amount), 0)
    FROM Transaction t
    WHERE t.receiverAccountNumber = :accountNumber
    AND t.status = :status
    AND (
        t.type = :depositType
        OR t.type = :transferType
    )
""")
    BigDecimal calculateTotalIncome(
            @Param("accountNumber") String accountNumber,
            @Param("status") TransactionStatus status,
            @Param("depositType") TransactionType depositType,
            @Param("transferType") TransactionType transferType
    );

    @Query("""
    SELECT COALESCE(SUM(t.amount), 0)
    FROM Transaction t
    WHERE t.senderAccountNumber = :accountNumber
    AND t.status = :status
    AND t.type = :transferType
""")
    BigDecimal calculateTotalExpenses(
            @Param("accountNumber") String accountNumber,
            @Param("status") TransactionStatus status,
            @Param("transferType") TransactionType transferType
    );
}
