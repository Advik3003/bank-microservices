package com.avs.bank.transaction.service;

import com.avs.bank.transaction.dto.TransactionRequest;
import com.avs.bank.transaction.dto.TransactionResponse;
import com.avs.bank.transaction.event.TransactionEvent;
import com.avs.bank.transaction.model.Transaction;
import com.avs.bank.transaction.model.TransactionStatus;
import com.avs.bank.transaction.model.TransactionType;
import com.avs.bank.transaction.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final KafkaTemplate<String, TransactionEvent> kafkaTemplate;
    private final RestTemplate restTemplate;

    private static final String ACCOUNT_SERVICE_URL = "http://account-service/api/accounts";

    @Transactional
    public TransactionResponse processTransaction(TransactionRequest request) {
        if (request.getType() == TransactionType.TRANSFER && request.getTargetAccountNumber() == null) {
            throw new RuntimeException("Target account is required for transfers");
        }

        BigDecimal balanceChange = switch (request.getType()) {
            case DEPOSIT -> request.getAmount();
            case WITHDRAWAL -> request.getAmount().negate();
            case TRANSFER -> request.getAmount().negate();
        };

        updateAccountBalance(request.getAccountNumber(), balanceChange);

        if (request.getType() == TransactionType.TRANSFER) {
            updateAccountBalance(request.getTargetAccountNumber(), request.getAmount());
        }

        Transaction transaction = Transaction.builder()
                .transactionId(UUID.randomUUID().toString())
                .accountNumber(request.getAccountNumber())
                .type(request.getType())
                .amount(request.getAmount())
                .targetAccountNumber(request.getTargetAccountNumber())
                .description(request.getDescription())
                .status(TransactionStatus.COMPLETED)
                .build();

        Transaction saved = transactionRepository.save(transaction);
        log.info("Transaction completed: {} - {} {} on account {}",
                saved.getTransactionId(), saved.getType(), saved.getAmount(), saved.getAccountNumber());

        publishTransactionEvent(saved);

        return mapToResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<TransactionResponse> getTransactionsByAccount(String accountNumber) {
        return transactionRepository.findByAccountNumberOrderByCreatedAtDesc(accountNumber).stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public TransactionResponse getTransactionById(String transactionId) {
        Transaction transaction = transactionRepository.findByTransactionId(transactionId)
                .orElseThrow(() -> new RuntimeException("Transaction not found: " + transactionId));
        return mapToResponse(transaction);
    }

    private void updateAccountBalance(String accountNumber, BigDecimal amount) {
        String url = ACCOUNT_SERVICE_URL + "/number/" + accountNumber + "/balance?amount=" + amount;
        try {
            restTemplate.put(url, null);
        } catch (Exception e) {
            log.error("Failed to update balance for account {}: {}", accountNumber, e.getMessage());
            throw new RuntimeException("Failed to update account balance: " + e.getMessage());
        }
    }

    private void publishTransactionEvent(Transaction transaction) {
        TransactionEvent event = TransactionEvent.builder()
                .transactionId(transaction.getTransactionId())
                .accountNumber(transaction.getAccountNumber())
                .type(transaction.getType().name())
                .amount(transaction.getAmount())
                .targetAccountNumber(transaction.getTargetAccountNumber())
                .status(transaction.getStatus().name())
                .timestamp(LocalDateTime.now())
                .build();

        kafkaTemplate.send("txn-events", transaction.getAccountNumber(), event);
        log.info("Published transaction event: {}", event.getTransactionId());
    }

    private TransactionResponse mapToResponse(Transaction transaction) {
        return TransactionResponse.builder()
                .id(transaction.getId())
                .transactionId(transaction.getTransactionId())
                .accountNumber(transaction.getAccountNumber())
                .type(transaction.getType())
                .amount(transaction.getAmount())
                .targetAccountNumber(transaction.getTargetAccountNumber())
                .description(transaction.getDescription())
                .status(transaction.getStatus())
                .createdAt(transaction.getCreatedAt())
                .build();
    }
}
