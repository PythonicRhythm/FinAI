export interface Transaction {
  id: string;
  accountId: string;
  categoryId?: string;
  date: string;
  amount: number;
  description: string;
  merchant?: string;
  isManual: boolean;
  createdAt: string;
  category?: { id: string; name: string; color?: string };
}

export interface CreateTransactionDto {
  accountId: string;
  date: string;
  amount: number;
  description: string;
  merchant?: string;
  categoryId?: string;
}
