package com.banking.transaction_service.enums;

/*
transaction lifecycle flow:

PENDING -> PROCESSING -> COMPLETED (clean transaction)
                      -> PENDING_VERIFICATION (suspicious detected)
                                   --> COMPLETED (verified)
                                   --> FLAGGED (SAGA REFUND)
                      -> FAILED
                      -> FLAGGED
 */
public enum TransactionStatus {

    PENDING,
    PROCESSING,
    PENDING_VERIFICATION,
    CREDIT_PENDING,
    COMPLETED,
    FAILED,
    FLAGGED
}
