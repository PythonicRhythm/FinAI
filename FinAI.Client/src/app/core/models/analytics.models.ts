export interface AccountAnalytics {
  accountId: string;
  accountName: string;
  accountType: string;
  currentBalance: number;
  interestRate?: number;
  totalContributions: number;
  rateOfReturn?: number;
  estimatedAnnualInterest?: number;
  snapshots: { date: string; balance: number }[];
}

export interface NetWorthPoint {
  date: string;
  netWorth: number;
}
