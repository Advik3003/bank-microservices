package com.avs.bank.notification.service;

import com.avs.bank.notification.event.TransactionEvent;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

@Service
@Slf4j
public class NotificationConsumer {

    @KafkaListener(topics = "txn-events", groupId = "notification-group")
    public void handleTransactionEvent(TransactionEvent event) {
        log.info("========== NOTIFICATION ==========");
        log.info("Transaction ID : {}", event.getTransactionId());
        log.info("Account        : {}", event.getAccountNumber());
        log.info("Type           : {}", event.getType());
        log.info("Amount         : {}", event.getAmount());
        log.info("Status         : {}", event.getStatus());

        if (event.getTargetAccountNumber() != null) {
            log.info("Transfer To    : {}", event.getTargetAccountNumber());
        }

        log.info("Timestamp      : {}", event.getTimestamp());
        log.info("==================================");
    }
}
