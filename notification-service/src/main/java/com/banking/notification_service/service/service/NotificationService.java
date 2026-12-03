package com.banking.notification_service.service.service;

import com.banking.notification_service.service.client.AccountClient;
import com.banking.notification_service.service.entity.UserNotification;
import com.banking.notification_service.service.repository.UserNotificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Service
@Slf4j
@RequiredArgsConstructor
public class NotificationService {

    private final EmailNotificationService emailNotificationService;
    private final UserNotificationRepository userNotificationRepository;
    private final AccountClient accountClient;

    @KafkaListener(topics = "transaction.otp.generated")
    public void consumeOtpGenerated(@Payload Map<String, Object> payload) {

        try {
            String accountNumber = (String) payload.get("accountNumber");
            String otp = (String) payload.get("otp");
            String amount = String.valueOf(payload.get("amount"));
            String reason = (String) payload.get("reason");

            String message = String.format(
                    "Suspicious activity detected on your account. " +
                            "Reason: %s. " +
                            "A transaction of %s is pending verification. " +
                            "Your OTP is: %s. Valid for 5 minutes. " +
                            "If this wasn't you, contact your bank.",
                    reason, amount, otp
            );

            sendAlert(
                    accountNumber,
                    "TRANSACTION VERIFICATION REQUIRED",
                    message
            );

        } catch (Exception e) {
            log.error("Error sending OTP notification", e);
            throw e;
        }
    }

    @KafkaListener(topics = "transaction.completed")
    public void consumeTransactionCompleted(
            @Payload Map<String, Object> payload) {

        log.info("Received transaction.completed event: {}", payload);

        try {
            String senderAccount = (String) payload.get("senderAccountNumber");
            String receiverAccount = (String) payload.get("receiverAccountNumber");
            String amount = String.valueOf(payload.get("amount"));

            sendAlert(senderAccount, "DEBIT ALERT",
                    String.format("%s debited from account %s", amount, senderAccount));

            sendAlert(receiverAccount, "CREDIT ALERT",
                    String.format("%s credited to account %s", amount, receiverAccount));

        } catch (Exception e) {
            log.error("Error sending transaction notification", e);
            throw e;
        }
    }

//    @KafkaListener(topics = "fraud.detected")
//    public void consumeFraudDetection(@Payload Map<String,Object> payload){
//        try {
//            String accountNumber = (String) payload.get("accountNumber");
//            String reason = (String) payload.get("reason");
//
//            sendAlert(
//                    accountNumber,
//                    "SUSPICIOUS ACTIVITY DETECTED",
//                    String.format(
//                            "Your account %s has been blocked. "+
//                            "Reason: %s. "+
//                            "Please contact your bank immediately.",
//                            accountNumber,reason
//                    )
//            );
//
//        }catch (Exception e){
//            log.error("Error sending fraud alert: {}",e.getMessage());
//        }
//    }

    @KafkaListener(topics = "transaction.refunded")
    public void consumeTransactionRefunded(@Payload Map<String,Object> payload){
        try {
            String senderAccount = (String) payload.get("accountNumber");
            String amount = String.valueOf(payload.get("amount"));
            String reason = (String) payload.get("reason");

            sendAlert(
                    senderAccount,
                    "REFUND PROCESSED",
                    String.format(
                            "Your transaction of %s was cancelled. " +
                                    "Reason: %s. " +
                                    "%s has been refunded to your account %s.",
                            amount,reason,amount,senderAccount
                    )
            );

        }catch (Exception e){
            log.error("Error sending refund notification: {}",e.getMessage());
        }
    }

    @KafkaListener(topics = "payment.completed")
    public void consumePaymentCompleted(@Payload Map<String,Object> payload){
        try {
            String accountNumber = (String) payload.get("accountNumber");
            String amount = String.valueOf(payload.get("amount"));

            sendAlert(
                    accountNumber,
                    "PAYMENT SUCCESSFUL",
                    String.format(
                            "Payment of %s completed. "+
                            "RazorpayId: %s",
                            amount,payload.get("razorpayPaymentId")
                    )
            );

        }catch (Exception e) {
            log.error("Error sending payment completed notification", e);
        }
    }

    @KafkaListener(topics = "payment.failed")
    public void consumePaymentFailed(@Payload Map<String,Object> payload){
        try {
            String accountNumber = (String) payload.get("accountNumber");
            String amount = String.valueOf(payload.get("amount"));


            sendAlert(
                    accountNumber,
                    "PAYMENT FAILED",
                    String.format(
                            "Your payment of %s could not be processed. "+
                            "Please try again or contact support.",
                            amount
                    )
            );

        }catch (Exception e){
            log.error("Error sending payment failure notification: {}",e.getMessage());
        }
    }

    private void sendAlert(String accountNumber, String subject, String message) {

        UserNotification notification = new UserNotification();
        notification.setAccountNumber(accountNumber);
        notification.setTitle(subject);
        notification.setMessage(message);

        userNotificationRepository.save(notification);

        try {
            emailNotificationService.sendEmail(accountNumber, subject, message);
        } catch (Exception e) {
            log.error("Email sending failed, but notification was saved: {}",
                    e.getMessage());
        }

        log.info("Notification saved for account: {}", accountNumber);
    }

    public String getAccountNumberByEmail(String email) {

        return accountClient.getAccountByEmail(email)
                .accountNumber();
    }

    public List<UserNotification> getNotifications(String accountNumber) {

        return userNotificationRepository
                .findByAccountNumberOrderByCreatedAtDesc(accountNumber);
    }

    public long getUnreadCount(String accountNumber) {

        return userNotificationRepository
                .countByAccountNumberAndReadFalse(accountNumber);
    }

    public void markAsRead(String accountNumber, String notificationId) {

        UserNotification notification = userNotificationRepository
                .findById(notificationId)
                .orElseThrow(() -> new RuntimeException("Notification not found"));

        if (!notification.getAccountNumber().equals(accountNumber)) {
            throw new RuntimeException("Notification not found");
        }

        notification.setRead(true);

        userNotificationRepository.save(notification);
    }
}
