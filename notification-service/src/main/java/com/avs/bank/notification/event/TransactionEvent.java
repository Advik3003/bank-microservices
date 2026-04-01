package com.avs.bank.notification.event;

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
public class TransactionEvent {

    private String transactionId;
    private String accountNumber;
    private String type;
    private BigDecimal amount;
    private String targetAccountNumber;
    private String status;
    private LocalDateTime timestamp;
}
