package com.avs.bank.account.service;

import com.avs.bank.account.dto.AccountRequest;
import com.avs.bank.account.dto.AccountResponse;
import com.avs.bank.account.event.AccountEvent;
import com.avs.bank.account.model.Account;
import com.avs.bank.account.model.AccountStatus;
import com.avs.bank.account.repository.AccountRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class AccountService {

    private final AccountRepository accountRepository;
    private final KafkaTemplate<String, AccountEvent> kafkaTemplate;

    @Transactional
    public AccountResponse createAccount(AccountRequest request) {
        Account account = Account.builder()
                .accountNumber(generateAccountNumber())
                .accountHolderName(request.getAccountHolderName())
                .accountType(request.getAccountType())
                .balance(request.getInitialDeposit() != null ? request.getInitialDeposit() : BigDecimal.ZERO)
                .status(AccountStatus.ACTIVE)
                .build();

        Account saved = accountRepository.save(account);
        log.info("Account created: {}", saved.getAccountNumber());

        publishAccountEvent(saved, "CREATED");

        return mapToResponse(saved);
    }

    @Transactional(readOnly = true)
    public AccountResponse getAccountById(Long id) {
        Account account = accountRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Account not found with id: " + id));
        return mapToResponse(account);
    }

    @Transactional(readOnly = true)
    public AccountResponse getAccountByNumber(String accountNumber) {
        Account account = accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new RuntimeException("Account not found: " + accountNumber));
        return mapToResponse(account);
    }

    @Transactional(readOnly = true)
    public List<AccountResponse> getAllAccounts() {
        return accountRepository.findAll().stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional
    public AccountResponse updateBalance(String accountNumber, BigDecimal amount) {
        Account account = accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new RuntimeException("Account not found: " + accountNumber));

        BigDecimal newBalance = account.getBalance().add(amount);
        if (newBalance.compareTo(BigDecimal.ZERO) < 0) {
            throw new RuntimeException("Insufficient balance in account: " + accountNumber);
        }

        account.setBalance(newBalance);
        Account updated = accountRepository.save(account);
        log.info("Balance updated for account {}: new balance = {}", accountNumber, updated.getBalance());

        publishAccountEvent(updated, "BALANCE_UPDATED");

        return mapToResponse(updated);
    }

    private void publishAccountEvent(Account account, String eventType) {
        try {
            AccountEvent event = AccountEvent.builder()
                    .accountNumber(account.getAccountNumber())
                    .accountHolderName(account.getAccountHolderName())
                    .accountType(account.getAccountType().name())
                    .eventType(eventType)
                    .balance(account.getBalance())
                    .timestamp(LocalDateTime.now())
                    .build();

            kafkaTemplate.send("account-events", account.getAccountNumber(), event);
            log.info("Published account event: {} for {}", eventType, account.getAccountNumber());
        } catch (Exception e) {
            log.warn("Failed to publish account event (non-critical): {}", e.getMessage());
        }
    }

    private AccountResponse mapToResponse(Account account) {
        return AccountResponse.builder()
                .id(account.getId())
                .accountNumber(account.getAccountNumber())
                .accountHolderName(account.getAccountHolderName())
                .accountType(account.getAccountType())
                .balance(account.getBalance())
                .status(account.getStatus())
                .createdAt(account.getCreatedAt())
                .updatedAt(account.getUpdatedAt())
                .build();
    }

    private String generateAccountNumber() {
        String number;
        do {
            number = "AVS" + UUID.randomUUID().toString().replace("-", "").substring(0, 10).toUpperCase();
        } while (accountRepository.existsByAccountNumber(number));
        return number;
    }
}
