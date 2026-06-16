import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { ApiService } from '../api.service';
import { Transaction, CreateTransactionDto } from '../models/transaction.models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class TransactionService {
  private readonly api = inject(ApiService);
  private readonly http = inject(HttpClient);

  list(filters?: { accountId?: string; categoryId?: string; from?: string; to?: string }) {
    let params = new HttpParams();
    if (filters?.accountId) params = params.set('accountId', filters.accountId);
    if (filters?.categoryId) params = params.set('categoryId', filters.categoryId);
    if (filters?.from) params = params.set('from', filters.from);
    if (filters?.to) params = params.set('to', filters.to);
    return this.http.get<Transaction[]>(`${environment.apiUrl}/transactions`, { params });
  }

  create(dto: CreateTransactionDto) {
    return this.api.post<Transaction>('transactions', {
      ...dto,
      amount: dto.amount.toString(),
    });
  }

  update(id: string, dto: Partial<CreateTransactionDto>) {
    return this.api.put<Transaction>(`transactions/${id}`, {
      ...dto,
      amount: dto.amount?.toString(),
    });
  }

  remove(id: string) {
    return this.api.delete<void>(`transactions/${id}`);
  }

  importCsv(accountId: string, csvText: string) {
    return this.http.post<{ imported: number }>(
      `${environment.apiUrl}/transactions/import-csv?accountId=${accountId}`,
      csvText,
      { headers: { 'Content-Type': 'text/plain' } }
    );
  }
}
