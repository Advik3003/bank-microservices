import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { AccountService } from '../../../services/account.service';
import { TransactionService } from '../../../services/transaction.service';
import { NotificationService } from '../../../services/notification.service';
import { AccountResponse } from '../../../models/account.model';
import { TransactionType } from '../../../models/transaction.model';

@Component({
  selector: 'app-transaction-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatDividerModule,
  ],
  templateUrl: './transaction-form.component.html',
  styleUrl: './transaction-form.component.scss',
})
export class TransactionFormComponent implements OnInit {
  form: FormGroup;
  accounts: AccountResponse[] = [];
  submitting = false;
  loading = true;
  selectedAccount: AccountResponse | null = null;

  transactionTypes: { value: TransactionType; label: string; icon: string; color: string }[] = [
    { value: 'DEPOSIT', label: 'Deposit', icon: 'arrow_downward', color: '#2e7d32' },
    { value: 'WITHDRAWAL', label: 'Withdrawal', icon: 'arrow_upward', color: '#c62828' },
    { value: 'TRANSFER', label: 'Transfer', icon: 'swap_horiz', color: '#1565c0' },
  ];

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private accountService: AccountService,
    private transactionService: TransactionService,
    private notification: NotificationService
  ) {
    this.form = this.fb.group({
      accountNumber: ['', Validators.required],
      type: ['DEPOSIT' as TransactionType, Validators.required],
      amount: [null, [Validators.required, Validators.min(0.01)]],
      targetAccountNumber: [''],
      description: [''],
    });
  }

  ngOnInit(): void {
    this.loadAccounts();
    this.form.get('accountNumber')?.valueChanges.subscribe((accNum) => {
      this.selectedAccount = this.accounts.find(a => a.accountNumber === accNum) || null;
    });
  }

  loadAccounts(): void {
    this.loading = true;
    this.accountService.getAllAccounts().subscribe({
      next: (data) => {
        this.accounts = data;
        this.loading = false;
        this.applyQueryParams();
      },
      error: () => {
        this.loading = false;
      },
    });
  }

  applyQueryParams(): void {
    const params = this.route.snapshot.queryParams;
    if (params['account']) {
      this.form.get('accountNumber')?.setValue(params['account']);
    }
    if (params['type']) {
      this.form.get('type')?.setValue(params['type']);
    }
  }

  get isTransfer(): boolean {
    return this.form.get('type')?.value === 'TRANSFER';
  }

  get targetAccounts(): AccountResponse[] {
    const sourceNum = this.form.get('accountNumber')?.value;
    return this.accounts.filter(a => a.accountNumber !== sourceNum);
  }

  getSelectedTypeConfig() {
    return this.transactionTypes.find(t => t.value === this.form.get('type')?.value);
  }

  onSubmit(): void {
    if (this.form.invalid) return;

    if (this.isTransfer && !this.form.get('targetAccountNumber')?.value) {
      this.notification.error('Please select a target account for transfer');
      return;
    }

    this.submitting = true;
    const request = { ...this.form.value };
    if (!this.isTransfer) {
      delete request.targetAccountNumber;
    }

    this.transactionService.createTransaction(request).subscribe({
      next: (txn) => {
        const typeLabel = txn.type.charAt(0) + txn.type.slice(1).toLowerCase();
        this.notification.success(`${typeLabel} of ${txn.amount} completed successfully!`);
        this.router.navigate(['/accounts', txn.accountNumber]);
      },
      error: (err) => {
        this.submitting = false;
        const msg = err.error?.message || err.error || 'Transaction failed';
        this.notification.error(typeof msg === 'string' ? msg : 'Transaction failed');
      },
    });
  }
}
