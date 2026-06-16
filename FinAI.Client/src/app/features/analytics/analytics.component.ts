import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { NgApexchartsModule } from 'ng-apexcharts';
import { AccountService } from '../../core/services/account.service';
import { AnalyticsService } from '../../core/services/analytics.service';
import { Account, accountTypeLabel } from '../../core/models/account.models';
import { AccountAnalytics, NetWorthPoint } from '../../core/models/analytics.models';

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [
    CurrencyPipe, DecimalPipe,
    MatCardModule, MatButtonModule, MatIconModule, MatTableModule,
    MatProgressSpinnerModule, NgApexchartsModule,
  ],
  template: `
    <div class="page-header">
      <h2>Analytics</h2>
    </div>

    <!-- Net Worth Chart -->
    <mat-card style="padding:20px; margin-bottom:20px;">
      <div style="font-size:14px; font-weight:600; color:#1a237e; margin-bottom:16px;">Net Worth Timeline</div>
      @if (netWorthSeries().length) {
        <apx-chart
          [series]="netWorthSeries()"
          [chart]="{ type: 'area', height: 250, toolbar: { show: true } }"
          [xaxis]="{ type: 'datetime', labels: { style: { colors: '#999', fontSize: '11px' } } }"
          [yaxis]="{ labels: { formatter: yFmtAuto, style: { colors: '#999', fontSize: '11px' } } }"
          [colors]="['#1a237e']"
          [fill]="{ type: 'gradient', gradient: { shadeIntensity: 1, opacityFrom: 0.4, opacityTo: 0.05 } }"
          [stroke]="{ curve: 'smooth', width: 2 }"
          [tooltip]="{ x: { format: 'MMM dd, yyyy' }, y: { formatter: yFmt } }"
          [grid]="{ borderColor: '#f0f0f0' }"
        />
      } @else {
        <div class="empty-state">
          <mat-icon>show_chart</mat-icon>
          <p>Add balance snapshots to your accounts to see net worth trends.</p>
        </div>
      }
    </mat-card>

    <!-- Per-Account Analytics -->
    <div style="font-size:15px; font-weight:600; color:#1a237e; margin-bottom:16px;">Account Analytics</div>

    <div class="accounts-grid">
      @for (acc of accounts(); track acc.id) {
        <mat-card style="padding:20px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:16px;">
            <div>
              <div class="account-type-badge">{{ typeLabel(acc.type) }}</div>
              <div style="font-size:15px; font-weight:600; margin-top:8px;">{{ acc.name }}</div>
            </div>
            <button mat-icon-button (click)="loadAnalytics(acc.id)" [disabled]="loading()[acc.id]">
              <mat-icon>refresh</mat-icon>
            </button>
          </div>

          @if (loading()[acc.id]) {
            <div style="text-align:center; padding:20px;">
              <mat-spinner diameter="32" style="margin: 0 auto;" />
            </div>
          } @else if (getAnalytics(acc.id)) {
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px;">
              <div>
                <div style="font-size:11px; color:#9e9e9e; text-transform:uppercase; letter-spacing:.5px;">Balance</div>
                <div style="font-size:20px; font-weight:700; color:#1a237e;">{{ getAnalytics(acc.id)!.currentBalance | currency }}</div>
              </div>
              <div>
                <div style="font-size:11px; color:#9e9e9e; text-transform:uppercase; letter-spacing:.5px;">Contributions</div>
                <div style="font-size:20px; font-weight:700;">{{ getAnalytics(acc.id)!.totalContributions | currency }}</div>
              </div>
              @if (getAnalytics(acc.id)!.rateOfReturn != null) {
                <div>
                  <div style="font-size:11px; color:#9e9e9e; text-transform:uppercase; letter-spacing:.5px;">Rate of Return</div>
                  <div style="font-size:20px; font-weight:700;" [class]="(getAnalytics(acc.id)!.rateOfReturn ?? 0) >= 0 ? 'amount-positive' : 'amount-negative'">
                    {{ (getAnalytics(acc.id)!.rateOfReturn ?? 0) | number:'1.2-2' }}%
                  </div>
                </div>
              }
              @if (getAnalytics(acc.id)!.interestRate) {
                <div>
                  <div style="font-size:11px; color:#9e9e9e; text-transform:uppercase; letter-spacing:.5px;">APY</div>
                  <div style="font-size:20px; font-weight:700; color:#2e7d32;">{{ getAnalytics(acc.id)!.interestRate }}%</div>
                </div>
              }
              @if (getAnalytics(acc.id)!.estimatedAnnualInterest) {
                <div style="grid-column: 1/-1;">
                  <div style="font-size:11px; color:#9e9e9e; text-transform:uppercase; letter-spacing:.5px;">Est. Annual Interest</div>
                  <div style="font-size:20px; font-weight:700; color:#2e7d32;">{{ getAnalytics(acc.id)!.estimatedAnnualInterest | currency }}</div>
                </div>
              }
            </div>
          } @else {
            <button mat-stroked-button color="primary" (click)="loadAnalytics(acc.id)" style="width:100%;">
              Load Analytics
            </button>
          }
        </mat-card>
      }
    </div>
  `,
})
export class AnalyticsComponent implements OnInit {
  private readonly accountSvc = inject(AccountService);
  private readonly analyticsSvc = inject(AnalyticsService);

  readonly accounts = signal<Account[]>([]);
  readonly analytics = signal<Record<string, AccountAnalytics>>({});
  readonly loading = signal<Record<string, boolean>>({});
  readonly netWorthSeries = signal<{ name: string; data: [number, number][] }[]>([]);

  typeLabel = accountTypeLabel;
  readonly yFmt = (v: number) => '$' + v.toLocaleString();
  readonly yFmtAuto = (v: number) => '$' + (v >= 1000 ? (v / 1000).toFixed(1) + 'k' : v.toFixed(0));

  getAnalytics(id: string) { return this.analytics()[id] ?? null; }

  ngOnInit() {
    this.accountSvc.list().subscribe(accs => {
      this.accounts.set(accs);
    });

    this.analyticsSvc.getNetWorth().subscribe(points => {
      if (points.length > 0) {
        const data: [number, number][] = points.map(p => [new Date(p.date).getTime(), p.netWorth]);
        this.netWorthSeries.set([{ name: 'Net Worth', data }]);
      }
    });
  }

  loadAnalytics(accountId: string) {
    this.loading.update(l => ({ ...l, [accountId]: true }));
    this.analyticsSvc.getAccountAnalytics(accountId).subscribe({
      next: (a) => {
        this.analytics.update(prev => ({ ...prev, [accountId]: a }));
        this.loading.update(l => ({ ...l, [accountId]: false }));
      },
      error: () => {
        this.loading.update(l => ({ ...l, [accountId]: false }));
      },
    });
  }
}
