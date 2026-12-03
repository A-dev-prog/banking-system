package com.banking.notification_service.service.repository;

import com.banking.notification_service.service.entity.UserNotification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UserNotificationRepository extends JpaRepository<UserNotification, String> {

    List<UserNotification> findByAccountNumberOrderByCreatedAtDesc(
            String accountNumber
    );

    long countByAccountNumberAndReadFalse(String accountNumber);
}
