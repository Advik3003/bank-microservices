import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AccountService } from '../../../services/account.service';
import { TransactionService } from '../../../services/transaction.service';
import { AccountResponse } from '../../../models/account.model';
import { TransactionResponse } from '../../../models/transaction.model';

@Component({
  selector: 'app-account-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatDividerModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './account-detail.component.html',
  styleUrl: './account-detail.component.scss',
})
export class AccountDetailComponent implements OnInit {
  account: AccountResponse | null = null;
  transactions: TransactionResponse[] = [];
  loading = true;

  constructor(
    private route: ActivatedRoute,
    private accountService: AccountService,
    private transactionService: TransactionService
  ) {}

  ngOnInit(): void {
    const accountNumber = this.route.snapshot.paramMap.get('accountNumber')!;
    this.loadAccount(accountNumber);
  }

  loadAccount(accountNumber: string): void {
    this.loading = true;
    this.accountService.getAccountByNumber(accountNumber).subscribe({
      next: (account) => {
        this.account = account;
        this.loadTransactions(accountNumber);
      },
      error: () => {
        this.loading = false;
      },
    });
  }

  loadTransactions(accountNumber: string): void {
    this.transactionService.getTransactionsByAccount(accountNumber).subscribe({
      next: (txns) => {
        this.transactions = txns;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      },
    });
  }

  getTypeGradient(): string {
    switch (this.account?.accountType) {
      case 'SAVINGS': return 'primary';
      case 'CURRENT': return 'accent';
      case 'FIXED_DEPOSIT': return 'orange';
      default: return 'primary';
    }
  }

  getTransactionIcon(type: string): string {
    switch (type) {
      case 'DEPOSIT': return 'arrow_downward';
      case 'WITHDRAWAL': return 'arrow_upward';
      case 'TRANSFER': return 'swap_horiz';
      default: return 'receipt';
    }
  }

  getTransactionColor(type: string): string {
    switch (type) {
      case 'DEPOSIT': return '#2e7d32';
      case 'WITHDRAWAL': return '#c62828';
      case 'TRANSFER': return '#1565c0';
      default: return '#757575';
    }
  }
}
