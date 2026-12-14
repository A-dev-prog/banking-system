package com.banking.payment_service.service;

import com.banking.payment_service.client.AccountServiceClient;
import com.banking.payment_service.dto.*;
import com.banking.payment_service.entity.Payment;
import com.banking.payment_service.enums.PaymentStatus;
import com.banking.payment_service.repository.PaymentRepository;
import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import com.razorpay.Utils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentService {

    @Value("${razorpay.key-id}")
    private String keyId;
    @Value("${razorpay.key-secret}")
    private String keySecret;
    @Value("${razorpay.webhook-secret}")
    private String webhookSecret;

    private final PaymentRepository paymentRepository;
    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final AccountServiceClient accountServiceClient;

    private static final String PAYMENT_COMPLETED_TOPIC = "payment.completed";
    private static final String PAYMENT_FAILED_TOPIC = "payment.failed";

    /*
    Create Razorpay Payment Order

    FLOW:  1. create order in Razorpay
    2. save payment record in DB
    3. return order details to frontend
    4. Frontend show Razorpay checkout
    5. User pays
    6. Razorpay calls webhook
     */

    public PaymentOrderResponse createPaymentOrder(CreatePaymentRequest request)
            throws RazorpayException {

        log.info("Creating payment oredr for account: {} amount: {}",
                request.accountNumber(), request.amount());

        RazorpayClient razorpayClient = new RazorpayClient(keyId, keySecret);

        // converted amount
        int convertedAmount = request.amount()
                .multiply(BigDecimal.valueOf(100))
                .intValueExact();

        JSONObject orderRequest = new JSONObject();
        orderRequest.put("amount", convertedAmount);
        orderRequest.put("currency", "INR");
        orderRequest.put("receipt", "rcpt_" + System.currentTimeMillis() + UUID.randomUUID().toString()
                .replace("-","").substring(0,10));

        Order razorpayOrder = razorpayClient.orders.create(orderRequest);

        log.info("Razorpay order created: {}", razorpayOrder.get("id").toString());

        // Save payment record into db

        Payment payment = new Payment();
        payment.setRazorpayOrderId(razorpayOrder.get("id").toString());
        payment.setAccountNumber(request.accountNumber());
        payment.setAmount(request.amount());
        payment.setCurrency("INR");
        payment.setStatus(PaymentStatus.CREATED);
        payment.setDescription(request.description());

       Payment savedPayment = paymentRepository.save(payment);

       return new PaymentOrderResponse(
               savedPayment.getId(),
               razorpayOrder.get("id").toString(),
               request.amount(),
               "INR",
               "CREATED",
               keyId

       );

    }


    public void handleWebhook(String payload, String signature) {
        try {
            // 1. Verify Razorpay signature first
            verifyWebhookSignature(payload, signature);

            // 2. Parse the verified JSON payload
            JSONObject jsonObject = new JSONObject(payload);
            Map<String, Object> webhookPayload = jsonObject.toMap();

            // 3. Process the verified event
            String event = (String) webhookPayload.get("event");

            log.info("Received verified Razorpay webhook: {}", event);

            if ("payment.captured".equals(event)) {
                handlePaymentSuccess(webhookPayload);
            } else if ("payment.failed".equals(event)) {
                handlePaymentFailure(webhookPayload);
            } else {
                log.info("Ignoring unsupported Razorpay event: {}", event);
            }

        } catch (Exception e) {
            log.error("Webhook processing failed: {}", e.getMessage());
            throw new RuntimeException("Webhook processing failed", e);
        }
    }

    private void verifyWebhookSignature(String payload, String signature)
            throws RazorpayException {

        boolean isValid = Utils.verifyWebhookSignature(
                payload, signature, webhookSecret
        );

        if (!isValid) {
            throw new RazorpayException("Invalid webhook signature");
        }
    }

    private void handlePaymentSuccess(Map<String, Object> payload) {

        try{

           Map<String,Object> paymentData = extractPaymentData(payload);
            String orderId = (String) paymentData.get("order_id");
            String paymentId = (String) paymentData.get("id");

          Payment payment = paymentRepository.findByRazorpayOrderId(orderId)
                  .orElseThrow(() -> new RuntimeException("Payment not found for orderId: " + orderId));

            if (payment.getStatus() == PaymentStatus.COMPLETED) {
                log.info("Payment already completed: {}", payment.getId());
                return;
            }

          payment.setRazorpayPaymentId(paymentId);
          payment.setStatus(PaymentStatus.COMPLETED);
          payment.setFailureReason(null);
          paymentRepository.save(payment);

          // published payment completed event

            Map<String ,Object> event = new HashMap<>();
            event.put("paymentId", payment.getId());
            event.put("accountNumber", payment.getAccountNumber());
            event.put("amount", payment.getAmount());
            event.put("razorpayPaymentId", payment.getRazorpayPaymentId());

            kafkaTemplate.send(PAYMENT_COMPLETED_TOPIC,payment.getId(), event);

            log.info("Payment completed: {} ", payment.getId());



        }catch (Exception e) {
            log.error("Error processing payment webhook", e);
            throw new RuntimeException("Payment webhook processing failed", e);
        }
    }

    private void handlePaymentFailure(Map<String, Object> payload) {

        try{

            Map<String,Object> paymentData = extractPaymentData(payload);
            String orderId = (String) paymentData.get("order_id");

            Payment payment = paymentRepository.findByRazorpayOrderId(orderId)
                    .orElseThrow(() -> new RuntimeException("Payment not found for orderId: " + orderId));

            if (payment.getStatus() == PaymentStatus.FAILED ||
                    payment.getStatus() == PaymentStatus.COMPLETED) {

                log.info("Payment already processed: {}", payment.getId());
                return;
            }

            payment.setStatus(PaymentStatus.FAILED);
            payment.setFailureReason("Payment failed via Razorpay");
            paymentRepository.save(payment);

            // published payment failed event

            Map<String ,Object> event = new HashMap<>();
            event.put("paymentId", payment.getId());
            event.put("accountNumber", payment.getAccountNumber());
            event.put("amount", payment.getAmount());
            event.put("reason", "Payment failed via Razorpay");

            kafkaTemplate.send(PAYMENT_FAILED_TOPIC,payment.getId(), event);

            log.warn("Payment failed: {} ", payment.getId());



        }catch (Exception e) {
            log.error("Error processing payment webhook", e);
            throw new RuntimeException("Payment webhook processing failed", e);
        }
    }

    public PaymentStatusResponse getPaymentStatus(
            String paymentId,
            String email
    ) {

        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() ->
                        new RuntimeException("Payment not found: " + paymentId)
                );

        AccountResponse account = accountServiceClient.getAccount(
                payment.getAccountNumber()
        );

        if (account.email() == null ||
                !account.email().equalsIgnoreCase(email)) {

            throw new AccessDeniedException(
                    "You are not authorized to access this payment"
            );
        }

        return new PaymentStatusResponse(
                payment.getId(),
                payment.getAccountNumber(),
                payment.getAmount(),
                payment.getCurrency(),
                payment.getStatus().name(),
                payment.isAccountCredited(),
                payment.getRazorpayPaymentId(),
                payment.getFailureReason(),
                payment.getCreatedAt(),
                payment.getUpdatedAt()
        );
    }

    private Map<String, Object> extractPaymentData(Map<String, Object> payload) {
        Map<String, Object> entity = (Map<String, Object>) payload.get("payload");

        Map<String, Object> paymentWrapper = (Map<String, Object>) entity.get("payment");

       return (Map<String, Object>) paymentWrapper.get("entity");


    }

    public void markAccountCredited(String paymentId) {

        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() ->
                        new RuntimeException("Payment not found: " + paymentId)
                );

        if (payment.isAccountCredited()) {
            log.info("Account credit already confirmed: {}", paymentId);
            return;
        }

        payment.setAccountCredited(true);
        paymentRepository.save(payment);

        log.info("Account credit confirmed for payment: {}", paymentId);
    }

    public List<PaymentHistoryResponse> getPaymentHistory(
            String accountNumber,
            String email
    ) {

        AccountResponse account = accountServiceClient.getAccount(
                accountNumber
        );

        if (account.email() == null ||
                !account.email().equalsIgnoreCase(email)) {

            throw new AccessDeniedException(
                    "You are not authorized to access this account's payments"
            );
        }

        return paymentRepository
                .findByAccountNumberOrderByCreatedAtDesc(accountNumber)
                .stream()
                .map(payment -> new PaymentHistoryResponse(
                        payment.getId(),
                        payment.getAmount(),
                        payment.getCurrency(),
                        payment.getStatus().name(),
                        payment.getDescription(),
                        payment.getRazorpayPaymentId(),
                        payment.getFailureReason(),
                        payment.isAccountCredited(),
                        payment.getCreatedAt()
                ))
                .toList();
    }
}
