package com.avs.bank.account.event;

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
public class AccountEvent {

    private String accountNumber;
    private String accountHolderName;
    private String accountType;
    private String eventType;
    private BigDecimal balance;
    private LocalDateTime timestamp;
}
