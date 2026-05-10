import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AccountService } from '../../../services/account.service';
import { NotificationService } from '../../../services/notification.service';

@Component({
  selector: 'app-account-create',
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
  ],
  templateUrl: './account-create.component.html',
  styleUrl: './account-create.component.scss',
})
export class AccountCreateComponent {
  form: FormGroup;
  submitting = false;

  accountTypes = [
    { value: 'SAVINGS', label: 'Savings Account', icon: 'savings', desc: 'Earn interest on your deposits' },
    { value: 'CURRENT', label: 'Current Account', icon: 'account_balance', desc: 'For daily transactions and business' },
    { value: 'FIXED_DEPOSIT', label: 'Fixed Deposit', icon: 'lock', desc: 'Lock your money for higher returns' },
  ];

  constructor(
    private fb: FormBuilder,
    private accountService: AccountService,
    private notification: NotificationService,
    private router: Router
  ) {
    this.form = this.fb.group({
      accountHolderName: ['', [Validators.required, Validators.minLength(2)]],
      accountType: ['SAVINGS', Validators.required],
      initialDeposit: [0, [Validators.min(0)]],
    });
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    this.submitting = true;

    this.accountService.createAccount(this.form.value).subscribe({
      next: (account) => {
        this.notification.success(`Account ${account.accountNumber} created successfully!`);
        this.router.navigate(['/accounts', account.accountNumber]);
      },
      error: (err) => {
        this.submitting = false;
        this.notification.error(err.error?.message || 'Failed to create account');
      },
    });
  }
}
