import { Injectable, inject } from '@angular/core';
import { ApiService } from '../api.service';
import { Account, AccountSnapshot } from '../models/account.models';

@Injectable({ providedIn: 'root' })
export class AccountService {
  private readonly api = inject(ApiService);

  list() {
    return this.api.get<Account[]>('accounts');
  }

  getOne(id: string) {
    return this.api.get<Account>(`accounts/${id}`);
  }

  create(body: { name: string; type: string; institutionName?: string; accountNumber?: string; interestRate?: string }) {
    return this.api.post<Account>('accounts', body);
  }

  update(id: string, body: Partial<{ name: string; type: string; institutionName: string; interestRate: string }>) {
    return this.api.put<Account>(`accounts/${id}`, body);
  }

  remove(id: string) {
    return this.api.delete<void>(`accounts/${id}`);
  }

  listSnapshots(id: string) {
    return this.api.get<AccountSnapshot[]>(`accounts/${id}/snapshots`);
  }

  addSnapshot(id: string, body: { date: string; balance: string; notes?: string }) {
    return this.api.post<AccountSnapshot>(`accounts/${id}/snapshots`, body);
  }
}
