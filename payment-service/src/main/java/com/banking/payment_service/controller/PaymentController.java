package com.banking.payment_service.controller;

import com.banking.payment_service.dto.CreatePaymentRequest;
import com.banking.payment_service.dto.PaymentHistoryResponse;
import com.banking.payment_service.dto.PaymentOrderResponse;
import com.banking.payment_service.dto.PaymentStatusResponse;
import com.banking.payment_service.repository.PaymentRepository;
import com.banking.payment_service.service.PaymentService;
import com.razorpay.RazorpayException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/payments")
@RequiredArgsConstructor
@Slf4j
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping("/create-order")
    public ResponseEntity<PaymentOrderResponse> createPaymentOrder(
            @Valid @RequestBody CreatePaymentRequest request) throws RazorpayException {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(paymentService.createPaymentOrder(request));

    }

    @PostMapping("/webhook")
    public ResponseEntity<String > handleWebhook(
            @RequestBody String payload,
            @RequestHeader("X-Razorpay-Signature") String signature) {

        paymentService.handleWebhook(payload, signature);
        return ResponseEntity.ok("Webhook processed");

    }

    @GetMapping("/{paymentId}")
    public ResponseEntity<PaymentStatusResponse> getPaymentStatus(
            @PathVariable String paymentId,
            @AuthenticationPrincipal Jwt jwt
    ) {
        String userEmail = jwt.getClaimAsString("email");

        return ResponseEntity.ok(
                paymentService.getPaymentStatus(paymentId, userEmail)
        );
    }

    @GetMapping("/account/{accountNumber}")
    public ResponseEntity<List<PaymentHistoryResponse>> getPaymentHistory(
            @PathVariable String accountNumber,
            @AuthenticationPrincipal Jwt jwt
    ) {
        String userEmail = jwt.getClaimAsString("email");

        return ResponseEntity.ok(
                paymentService.getPaymentHistory(accountNumber, userEmail)
        );
    }
}
