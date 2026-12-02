package com.banking.transaction_service.exception;

public class TransactionExceptionHandler extends RuntimeException {
    public TransactionExceptionHandler(String message) {
        super(message);
    }
}
