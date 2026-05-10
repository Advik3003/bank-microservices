import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./components/dashboard/dashboard.component').then(m => m.DashboardComponent),
  },
  {
    path: 'accounts',
    loadComponent: () =>
      import('./components/accounts/account-list/account-list.component').then(m => m.AccountListComponent),
  },
  {
    path: 'accounts/new',
    loadComponent: () =>
      import('./components/accounts/account-create/account-create.component').then(m => m.AccountCreateComponent),
  },
  {
    path: 'accounts/:accountNumber',
    loadComponent: () =>
      import('./components/accounts/account-detail/account-detail.component').then(m => m.AccountDetailComponent),
  },
  {
    path: 'transactions',
    loadComponent: () =>
      import('./components/transactions/transaction-form/transaction-form.component').then(m => m.TransactionFormComponent),
  },
  {
    path: 'transactions/history',
    loadComponent: () =>
      import('./components/transactions/transaction-history/transaction-history.component').then(m => m.TransactionHistoryComponent),
  },
];
