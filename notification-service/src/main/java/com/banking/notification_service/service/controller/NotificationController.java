package com.banking.notification_service.service.controller;

import com.banking.notification_service.service.entity.UserNotification;
import com.banking.notification_service.service.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public List<UserNotification> getNotifications(
            @AuthenticationPrincipal Jwt jwt) {

        String email = jwt.getClaimAsString("email");

        String accountNumber =
                notificationService.getAccountNumberByEmail(email);

        return notificationService.getNotifications(accountNumber);
    }

    @GetMapping("/unread-count")
    public long getUnreadCount(@AuthenticationPrincipal Jwt jwt) {

        String email = jwt.getClaimAsString("email");

        String accountNumber =
                notificationService.getAccountNumberByEmail(email);

        return notificationService.getUnreadCount(accountNumber);
    }

    @PatchMapping("/{id}/read")
    public void markAsRead(
            @PathVariable("id") String notificationId,
            @AuthenticationPrincipal Jwt jwt) {

        String email = jwt.getClaimAsString("email");

        String accountNumber =
                notificationService.getAccountNumberByEmail(email);

        notificationService.markAsRead(accountNumber, notificationId);
    }
}
