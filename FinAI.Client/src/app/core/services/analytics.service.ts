import { Injectable, inject } from '@angular/core';
import { ApiService } from '../api.service';
import { AccountAnalytics, NetWorthPoint } from '../models/analytics.models';

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly api = inject(ApiService);

  getAccountAnalytics(accountId: string) {
    return this.api.get<AccountAnalytics>(`analytics/accounts/${accountId}`);
  }

  getNetWorth() {
    return this.api.get<NetWorthPoint[]>('analytics/net-worth');
  }
}
