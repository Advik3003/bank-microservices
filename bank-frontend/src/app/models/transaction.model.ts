export interface TransactionRequest {
  accountNumber: string;
  type: TransactionType;
  amount: number;
  targetAccountNumber?: string;
  description?: string;
}

export interface TransactionResponse {
  id: number;
  transactionId: string;
  accountNumber: string;
  type: TransactionType;
  amount: number;
  targetAccountNumber?: string;
  description?: string;
  status: TransactionStatus;
  createdAt: string;
}

export type TransactionType = 'DEPOSIT' | 'WITHDRAWAL' | 'TRANSFER';
export type TransactionStatus = 'COMPLETED' | 'FAILED' | 'PENDING';
