import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { AccountService } from '../../../services/account.service';
import { TransactionService } from '../../../services/transaction.service';
import { AccountResponse } from '../../../models/account.model';
import { TransactionResponse } from '../../../models/transaction.model';

@Component({
  selector: 'app-transaction-history',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatSelectModule,
    MatFormFieldModule,
    MatProgressSpinnerModule,
    MatChipsModule,
  ],
  templateUrl: './transaction-history.component.html',
  styleUrl: './transaction-history.component.scss',
})
export class TransactionHistoryComponent implements OnInit {
  accounts: AccountResponse[] = [];
  transactions: TransactionResponse[] = [];
  filteredTransactions: TransactionResponse[] = [];
  accountControl = new FormControl('');
  filterType = '';
  loading = true;
  loadingTxns = false;

  constructor(
    private accountService: AccountService,
    private transactionService: TransactionService
  ) {}

  ngOnInit(): void {
    this.accountService.getAllAccounts().subscribe({
      next: (data) => {
        this.accounts = data;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      },
    });

    this.accountControl.valueChanges.subscribe((accNum) => {
      if (accNum) {
        this.loadTransactions(accNum);
      }
    });
  }

  loadTransactions(accountNumber: string): void {
    this.loadingTxns = true;
    this.transactionService.getTransactionsByAccount(accountNumber).subscribe({
      next: (data) => {
        this.transactions = data;
        this.applyFilter();
        this.loadingTxns = false;
      },
      error: () => {
        this.loadingTxns = false;
      },
    });
  }

  setFilter(type: string): void {
    this.filterType = this.filterType === type ? '' : type;
    this.applyFilter();
  }

  applyFilter(): void {
    if (!this.filterType) {
      this.filteredTransactions = this.transactions;
    } else {
      this.filteredTransactions = this.transactions.filter(t => t.type === this.filterType);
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

  getTotalAmount(type: string): number {
    return this.transactions
      .filter(t => t.type === type)
      .reduce((sum, t) => sum + t.amount, 0);
  }
}
