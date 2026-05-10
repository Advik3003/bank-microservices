import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AccountService } from '../../../services/account.service';
import { AccountResponse } from '../../../models/account.model';

@Component({
  selector: 'app-account-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatChipsModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './account-list.component.html',
  styleUrl: './account-list.component.scss',
})
export class AccountListComponent implements OnInit {
  accounts: AccountResponse[] = [];
  loading = true;

  constructor(private accountService: AccountService) {}

  ngOnInit(): void {
    this.loadAccounts();
  }

  loadAccounts(): void {
    this.loading = true;
    this.accountService.getAllAccounts().subscribe({
      next: (data) => {
        this.accounts = data;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      },
    });
  }

  getTypeIcon(type: string): string {
    switch (type) {
      case 'SAVINGS': return 'savings';
      case 'CURRENT': return 'account_balance';
      case 'FIXED_DEPOSIT': return 'lock';
      default: return 'account_balance';
    }
  }

  getTypeColor(type: string): string {
    switch (type) {
      case 'SAVINGS': return 'primary';
      case 'CURRENT': return 'accent';
      case 'FIXED_DEPOSIT': return 'orange';
      default: return 'primary';
    }
  }
}
