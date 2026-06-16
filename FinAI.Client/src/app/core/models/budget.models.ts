export interface Budget {
  id: string;
  userId: string;
  name: string;
  startDate: string;
  endDate: string;
  isRecurring: boolean;
  createdAt: string;
}

export interface BudgetSummary {
  budget: Budget;
  categories: BudgetCategoryRow[];
  totalLimit: number;
  totalSpent: number;
}

export interface BudgetCategoryRow {
  categoryId: string;
  categoryName: string;
  limitAmount: number;
  actualSpent: number;
}
