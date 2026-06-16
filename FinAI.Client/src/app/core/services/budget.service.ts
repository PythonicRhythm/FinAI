import { Injectable, inject } from '@angular/core';
import { ApiService } from '../api.service';
import { Budget, BudgetSummary } from '../models/budget.models';

@Injectable({ providedIn: 'root' })
export class BudgetService {
  private readonly api = inject(ApiService);

  list() {
    return this.api.get<Budget[]>('budgets');
  }

  getOne(id: string) {
    return this.api.get<Budget>(`budgets/${id}`);
  }

  getSummary(id: string) {
    return this.api.get<BudgetSummary>(`budgets/${id}/summary`);
  }

  create(body: {
    name: string;
    startDate: string;
    endDate: string;
    isRecurring?: string;
    categories: { categoryId: string; limitAmount: string }[];
  }) {
    return this.api.post<Budget>('budgets', body);
  }

  remove(id: string) {
    return this.api.delete<void>(`budgets/${id}`);
  }
}
