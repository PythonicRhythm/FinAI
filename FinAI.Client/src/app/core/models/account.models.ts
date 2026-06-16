export const ACCOUNT_TYPES = [
  { value: 'CHECKING', label: 'Checking' },
  { value: 'SAVINGS', label: 'Savings' },
  { value: 'TRADITIONAL_401K', label: 'Traditional 401(k)' },
  { value: 'ROTH_401K', label: 'Roth 401(k)' },
  { value: 'TRADITIONAL_IRA', label: 'Traditional IRA' },
  { value: 'ROTH_IRA', label: 'Roth IRA' },
  { value: 'BROKERAGE', label: 'Brokerage' },
  { value: 'HSA', label: 'HSA' },
  { value: 'MONEY_MARKET', label: 'Money Market' },
  { value: 'OTHER', label: 'Other' },
];

export interface Account {
  id: string;
  userId: string;
  name: string;
  type: string;
  institutionName?: string;
  accountNumber?: string;
  interestRate?: number;
  createdAt: string;
}

export interface AccountSnapshot {
  id: string;
  accountId: string;
  date: string;
  balance: number;
  notes?: string;
  createdAt: string;
}

export function accountTypeLabel(type: string): string {
  return ACCOUNT_TYPES.find(t => t.value === type)?.label ?? type;
}
