package com.banking.transaction_service.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/test/kafka")
@RequiredArgsConstructor
public class KafkaProducerTestController {

    private final KafkaTemplate<String, Object> kafkaTemplate;

    @PostMapping("/publish")
    public ResponseEntity<String> publishTestMessage() throws Exception {

        Map<String, String> message = Map.of(
                "testId", "PRODUCER-TEST-02",
                "message", "Spring Boot Kafka producer reliability test"
        );

        kafkaTemplate.send(
                "producer.reliability.test",
                "PRODUCER-TEST-02",
                message
        ).get();

        return ResponseEntity.ok("Test message published successfully");
    }
}
