export interface AccountRequest {
  accountHolderName: string;
  accountType: AccountType;
  initialDeposit?: number;
}

export interface AccountResponse {
  id: number;
  accountNumber: string;
  accountHolderName: string;
  accountType: AccountType;
  balance: number;
  status: AccountStatus;
  createdAt: string;
  updatedAt: string;
}

export type AccountType = 'SAVINGS' | 'CURRENT' | 'FIXED_DEPOSIT';
export type AccountStatus = 'ACTIVE' | 'INACTIVE' | 'CLOSED';
