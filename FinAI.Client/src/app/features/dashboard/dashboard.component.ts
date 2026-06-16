import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { NgApexchartsModule } from 'ng-apexcharts';
import { AccountService } from '../../core/services/account.service';
import { TransactionService } from '../../core/services/transaction.service';
import { AnalyticsService } from '../../core/services/analytics.service';
import { BudgetService } from '../../core/services/budget.service';
import { Account } from '../../core/models/account.models';
import { Transaction } from '../../core/models/transaction.models';
import { NetWorthPoint } from '../../core/models/analytics.models';
import { BudgetSummary } from '../../core/models/budget.models';
import { accountTypeLabel } from '../../core/models/account.models';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CurrencyPipe, DatePipe, RouterLink,
    MatCardModule, MatButtonModule, MatIconModule, MatProgressBarModule,
    NgApexchartsModule,
  ],
  template: `
    <div class="page-header">
      <h2>Welcome back, {{ firstName() }}</h2>
      <button mat-flat-button color="primary" routerLink="/accounts">
        <mat-icon>add</mat-icon> Add Account
      </button>
    </div>

    <!-- Stats -->
    <div class="stats-grid">
      <mat-card class="stat-card">
        <div class="stat-label">Net Worth</div>
        <div class="stat-value">{{ netWorth() | currency }}</div>
        <div class="stat-sub">across {{ accounts().length }} accounts</div>
      </mat-card>
      <mat-card class="stat-card">
        <div class="stat-label">Monthly Spending</div>
        <div class="stat-value amount-negative">{{ monthlySpending() | currency }}</div>
        <div class="stat-sub">this month</div>
      </mat-card>
      <mat-card class="stat-card">
        <div class="stat-label">Monthly Income</div>
        <div class="stat-value amount-positive">{{ monthlyIncome() | currency }}</div>
        <div class="stat-sub">this month</div>
      </mat-card>
      <mat-card class="stat-card">
        <div class="stat-label">Transactions</div>
        <div class="stat-value">{{ recentTxns().length }}</div>
        <div class="stat-sub">last 30 days</div>
      </mat-card>
    </div>

    <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px;">
      <!-- Net Worth Chart -->
      <mat-card style="padding: 20px;">
        <div style="font-size:14px; font-weight:600; color:#1a237e; margin-bottom:12px;">Net Worth Over Time</div>
        @if (chartSeries().length) {
          <apx-chart
            [series]="chartSeries()"
            [chart]="{ type: 'area', height: 200, toolbar: { show: false }, sparkline: { enabled: false } }"
            [xaxis]="{ type: 'datetime', labels: { style: { colors: '#999', fontSize: '10px' } } }"
            [yaxis]="{ labels: { formatter: yFmtK, style: { colors: '#999', fontSize: '10px' } } }"
            [colors]="['#1a237e']"
            [fill]="{ type: 'gradient', gradient: { shadeIntensity: 1, opacityFrom: 0.4, opacityTo: 0.05 } }"
            [stroke]="{ curve: 'smooth', width: 2 }"
            [tooltip]="{ x: { format: 'MMM dd, yyyy' }, y: { formatter: yFmt } }"
            [grid]="{ borderColor: '#f0f0f0' }"
          />
        } @else {
          <div class="empty-state">
            <mat-icon>show_chart</mat-icon>
            <p>Add balance snapshots to see trends</p>
          </div>
        }
      </mat-card>

      <!-- Accounts Summary -->
      <mat-card style="padding: 20px;">
        <div style="font-size:14px; font-weight:600; color:#1a237e; margin-bottom:12px;">Accounts</div>
        @if (accounts().length === 0) {
          <div class="empty-state">
            <mat-icon>account_balance</mat-icon>
            <p>No accounts yet</p>
            <button mat-flat-button color="primary" routerLink="/accounts">Add Account</button>
          </div>
        } @else {
          @for (acc of accounts().slice(0, 5); track acc.id) {
            <div style="display:flex; justify-content:space-between; align-items:center; padding: 10px 0; border-bottom: 1px solid #f0f0f0;">
              <div>
                <div style="font-size:13px; font-weight:500;">{{ acc.name }}</div>
                <div style="font-size:11px; color:#9e9e9e;">{{ typeLabel(acc.type) }}</div>
              </div>
              <div style="font-size:14px; font-weight:600; color:#1a237e;">{{ accountBalances()[acc.id] | currency }}</div>
            </div>
          }
          @if (accounts().length > 5) {
            <a routerLink="/accounts" style="font-size:12px; color:#1565c0; margin-top:8px; display:block;">View all {{ accounts().length }} accounts →</a>
          }
        }
      </mat-card>
    </div>

    <!-- Recent Transactions -->
    <mat-card style="padding: 20px;">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <div style="font-size:14px; font-weight:600; color:#1a237e;">Recent Transactions</div>
        <a routerLink="/transactions" style="font-size:12px; color:#1565c0;">View all</a>
      </div>
      @if (recentTxns().length === 0) {
        <div class="empty-state">
          <mat-icon>receipt_long</mat-icon>
          <p>No transactions yet</p>
          <button mat-flat-button color="primary" routerLink="/transactions">Add Transaction</button>
        </div>
      } @else {
        @for (txn of recentTxns().slice(0, 8); track txn.id) {
          <div style="display:flex; justify-content:space-between; align-items:center; padding: 10px 0; border-bottom: 1px solid #f0f0f0;">
            <div>
              <div style="font-size:13px; font-weight:500;">{{ txn.description }}</div>
              <div style="font-size:11px; color:#9e9e9e;">{{ txn.date | date:'MMM d, yyyy' }} · {{ txn.category?.name ?? 'Uncategorized' }}</div>
            </div>
            <div [class]="txn.amount >= 0 ? 'amount-positive' : 'amount-negative'" style="font-size:14px; font-weight:600;">
              {{ txn.amount | currency }}
            </div>
          </div>
        }
      }
    </mat-card>
  `,
})
export class DashboardComponent implements OnInit {
  private readonly accountSvc = inject(AccountService);
  private readonly txnSvc = inject(TransactionService);
  private readonly analyticsSvc = inject(AnalyticsService);
  private readonly budgetSvc = inject(BudgetService);
  private readonly auth = inject(AuthService);

  readonly accounts = signal<Account[]>([]);
  readonly recentTxns = signal<Transaction[]>([]);
  readonly accountBalances = signal<Record<string, number>>({});
  readonly netWorthTimeline = signal<NetWorthPoint[]>([]);

  readonly netWorth = signal(0);
  readonly monthlySpending = signal(0);
  readonly monthlyIncome = signal(0);

  readonly chartSeries = signal<{ name: string; data: [number, number][] }[]>([]);
  readonly yFmt = (v: number) => '$' + v.toLocaleString();
  readonly yFmtK = (v: number) => '$' + (v / 1000).toFixed(0) + 'k';

  readonly firstName = () => {
    const user = this.auth.currentUser();
    if (!user) return '';
    return (user as { name?: string; email: string }).name?.split(' ')[0] ?? user.email.split('@')[0];
  };

  typeLabel = accountTypeLabel;

  ngOnInit() {
    this.accountSvc.list().subscribe(accounts => {
      this.accounts.set(accounts);
    });

    const now = new Date();
    const from = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
    this.txnSvc.list({ from }).subscribe(txns => {
      this.recentTxns.set(txns);
      const spending = txns.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
      const income = txns.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);
      this.monthlySpending.set(spending);
      this.monthlyIncome.set(income);
    });

    this.analyticsSvc.getNetWorth().subscribe(points => {
      this.netWorthTimeline.set(points);
      if (points.length > 0) {
        this.netWorth.set(points[points.length - 1].netWorth);
        const series: [number, number][] = points.map(p => [new Date(p.date).getTime(), p.netWorth]);
        this.chartSeries.set([{ name: 'Net Worth', data: series }]);
      }
    });
  }
}
