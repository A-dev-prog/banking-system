package com.banking.notification_service.service.service;

import com.banking.notification_service.service.client.AccountClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailNotificationService {

    private final AccountClient accountClient;
    private final JavaMailSender mailSender;

    public void sendEmail(String accountNumber, String subject, String message) {

        Map<String, Object> account = accountClient.getAccount(accountNumber);

        String email = (String) account.get("email");

        if (email == null || email.isBlank()) {
            throw new IllegalStateException("Email not found for account");
        }

        SimpleMailMessage mail = new SimpleMailMessage();
        mail.setTo(email);
        mail.setSubject(subject);
        mail.setText(message);

        mailSender.send(mail);

        log.info("Email notification sent successfully for account: {}", accountNumber);
    }
}
