package com.avs.bank.transaction.dto;

import com.avs.bank.transaction.model.TransactionStatus;
import com.avs.bank.transaction.model.TransactionType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TransactionResponse {

    private Long id;
    private String transactionId;
    private String accountNumber;
    private TransactionType type;
    private BigDecimal amount;
    private String targetAccountNumber;
    private String description;
    private TransactionStatus status;
    private LocalDateTime createdAt;
}
