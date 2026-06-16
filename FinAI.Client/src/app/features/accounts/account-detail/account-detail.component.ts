import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CurrencyPipe, DatePipe, NgClass } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { NgApexchartsModule } from 'ng-apexcharts';
import { AccountService } from '../../../core/services/account.service';
import { TransactionService } from '../../../core/services/transaction.service';
import { Account, AccountSnapshot, accountTypeLabel } from '../../../core/models/account.models';
import { Transaction } from '../../../core/models/transaction.models';

@Component({
  selector: 'app-account-detail',
  standalone: true,
  imports: [
    CurrencyPipe, DatePipe, RouterLink, ReactiveFormsModule,
    MatCardModule, MatButtonModule, MatIconModule, MatFormFieldModule,
    MatInputModule, MatSnackBarModule, MatTableModule, NgApexchartsModule,
  ],
  template: `
    <div style="margin-bottom:16px;">
      <a routerLink="/accounts" style="font-size:13px; color:#1565c0;">← Back to Accounts</a>
    </div>

    @if (account()) {
      <div class="page-header">
        <div>
          <div class="account-type-badge">{{ typeLabel(account()!.type) }}</div>
          <h2 style="margin-top:8px;">{{ account()!.name }}</h2>
          @if (account()!.institutionName) {
            <span class="text-muted">{{ account()!.institutionName }}</span>
          }
        </div>
        @if (account()!.interestRate) {
          <div style="text-align:right;">
            <div style="font-size:28px; font-weight:700; color:#2e7d32;">{{ account()!.interestRate }}%</div>
            <div class="text-muted">APY</div>
          </div>
        }
      </div>

      <!-- Balance History Chart -->
      <mat-card style="padding:20px; margin-bottom:20px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
          <div style="font-size:14px; font-weight:600; color:#1a237e;">Balance History</div>
          <div>
            @if (snapshots().length > 0) {
              <span style="font-size:24px; font-weight:700; color:#1a237e;">
                {{ latestBalance() | currency }}
              </span>
              <span class="text-muted" style="margin-left:8px;">current</span>
            }
          </div>
        </div>
        @if (chartSeries().length) {
          <apx-chart
            [series]="chartSeries()"
            [chart]="{ type: 'area', height: 220, toolbar: { show: false } }"
            [xaxis]="{ type: 'datetime', labels: { style: { colors: '#999', fontSize: '11px' } } }"
            [yaxis]="{ labels: { formatter: yFmt, style: { colors: '#999', fontSize: '11px' } } }"
            [colors]="['#1a237e']"
            [fill]="{ type: 'gradient', gradient: { shadeIntensity: 1, opacityFrom: 0.35, opacityTo: 0.05 } }"
            [stroke]="{ curve: 'smooth', width: 2 }"
            [tooltip]="{ x: { format: 'MMM dd, yyyy' }, y: { formatter: yFmt } }"
            [markers]="{ size: 4, colors: ['#1a237e'] }"
            [grid]="{ borderColor: '#f0f0f0' }"
          />
        } @else {
          <div class="empty-state">
            <mat-icon>show_chart</mat-icon>
            <p>No balance snapshots yet. Add one below.</p>
          </div>
        }
      </mat-card>

      <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px;">
        <!-- Add Snapshot -->
        <mat-card style="padding:20px;">
          <div style="font-size:14px; font-weight:600; color:#1a237e; margin-bottom:16px;">Add Balance Snapshot</div>
          <form [formGroup]="snapForm" (ngSubmit)="addSnapshot()" style="display:flex; flex-direction:column; gap:12px;">
            <mat-form-field appearance="outline">
              <mat-label>Date</mat-label>
              <input matInput type="date" formControlName="date" />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Balance ($)</mat-label>
              <input matInput type="number" formControlName="balance" />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Notes (optional)</mat-label>
              <input matInput formControlName="notes" />
            </mat-form-field>
            <button mat-flat-button color="primary" type="submit" [disabled]="snapForm.invalid || savingSnap">
              {{ savingSnap ? 'Saving...' : 'Add Snapshot' }}
            </button>
          </form>
        </mat-card>

        <!-- Recent Transactions -->
        <mat-card style="padding:20px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <div style="font-size:14px; font-weight:600; color:#1a237e;">Recent Transactions</div>
            <a [routerLink]="['/transactions']" [queryParams]="{ accountId: account()!.id }" style="font-size:12px; color:#1565c0;">View all</a>
          </div>
          @if (transactions().length === 0) {
            <p class="text-muted">No transactions yet.</p>
          } @else {
            @for (txn of transactions().slice(0, 6); track txn.id) {
              <div style="display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid #f0f0f0;">
                <div>
                  <div style="font-size:13px; font-weight:500;">{{ txn.description }}</div>
                  <div style="font-size:11px; color:#9e9e9e;">{{ txn.date | date:'MMM d' }}</div>
                </div>
                <div [class]="txn.amount >= 0 ? 'amount-positive' : 'amount-negative'" style="font-size:13px; font-weight:600;">
                  {{ txn.amount | currency }}
                </div>
              </div>
            }
          }
        </mat-card>
      </div>
    }
  `,
})
export class AccountDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly accountSvc = inject(AccountService);
  private readonly txnSvc = inject(TransactionService);
  private readonly fb = inject(FormBuilder);
  private readonly snack = inject(MatSnackBar);

  readonly account = signal<Account | null>(null);
  readonly snapshots = signal<AccountSnapshot[]>([]);
  readonly transactions = signal<Transaction[]>([]);
  readonly chartSeries = signal<{ name: string; data: [number, number][] }[]>([]);
  readonly latestBalance = signal(0);

  savingSnap = false;
  typeLabel = accountTypeLabel;
  readonly yFmt = (v: number) => '$' + v.toLocaleString();

  readonly snapForm = this.fb.nonNullable.group({
    date: [new Date().toISOString().slice(0, 10), Validators.required],
    balance: ['', Validators.required],
    notes: [''],
  });

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.accountSvc.getOne(id).subscribe(a => this.account.set(a));
    this.accountSvc.listSnapshots(id).subscribe(snaps => {
      this.snapshots.set(snaps);
      if (snaps.length > 0) {
        const sorted = [...snaps].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        this.latestBalance.set(sorted[sorted.length - 1].balance);
        const data: [number, number][] = sorted.map(s => [new Date(s.date).getTime(), s.balance]);
        this.chartSeries.set([{ name: 'Balance', data }]);
      }
    });
    this.txnSvc.list({ accountId: id }).subscribe(t => this.transactions.set(t));
  }

  addSnapshot() {
    const id = this.route.snapshot.paramMap.get('id')!;
    const v = this.snapForm.getRawValue();
    this.savingSnap = true;
    this.accountSvc.addSnapshot(id, { date: v.date, balance: v.balance, notes: v.notes || undefined }).subscribe({
      next: () => {
        this.savingSnap = false;
        this.snack.open('Snapshot added!', 'OK', { duration: 2000 });
        this.snapForm.patchValue({ balance: '', notes: '' });
        this.accountSvc.listSnapshots(id).subscribe(snaps => {
          this.snapshots.set(snaps);
          if (snaps.length > 0) {
            const sorted = [...snaps].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
            this.latestBalance.set(sorted[sorted.length - 1].balance);
            const data: [number, number][] = sorted.map(s => [new Date(s.date).getTime(), s.balance]);
            this.chartSeries.set([{ name: 'Balance', data }]);
          }
        });
      },
      error: () => { this.savingSnap = false; },
    });
  }
}
