import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { TransactionService } from '../../core/services/transaction.service';
import { AccountService } from '../../core/services/account.service';
import { CategoryService } from '../../core/services/category.service';
import { Transaction } from '../../core/models/transaction.models';
import { Account } from '../../core/models/account.models';
import { Category } from '../../core/models/category.models';
import { AddTransactionDialogComponent } from './add-transaction-dialog/add-transaction-dialog.component';

@Component({
  selector: 'app-transactions',
  standalone: true,
  imports: [
    CurrencyPipe, DatePipe, FormsModule, ReactiveFormsModule,
    MatCardModule, MatButtonModule, MatIconModule, MatFormFieldModule,
    MatInputModule, MatSelectModule, MatTableModule, MatDialogModule,
    MatSnackBarModule,
  ],
  template: `
    <div class="page-header">
      <h2>Transactions</h2>
      <div style="display:flex; gap:8px;">
        <button mat-stroked-button color="primary" (click)="triggerImport()">
          <mat-icon>upload</mat-icon> Import CSV
        </button>
        <button mat-flat-button color="primary" (click)="openAdd()">
          <mat-icon>add</mat-icon> Add Transaction
        </button>
        <input #csvInput type="file" accept=".csv" style="display:none" (change)="onCsvFile($event)" />
      </div>
    </div>

    <!-- Filters -->
    <mat-card style="padding: 16px 20px; margin-bottom: 16px;">
      <div class="filter-bar">
        <mat-form-field appearance="outline" style="min-width:160px;">
          <mat-label>Account</mat-label>
          <mat-select [(value)]="filterAccount" (selectionChange)="applyFilters()">
            <mat-option value="">All Accounts</mat-option>
            @for (acc of accounts(); track acc.id) {
              <mat-option [value]="acc.id">{{ acc.name }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" style="min-width:140px;">
          <mat-label>Category</mat-label>
          <mat-select [(value)]="filterCategory" (selectionChange)="applyFilters()">
            <mat-option value="">All Categories</mat-option>
            @for (cat of categories(); track cat.id) {
              <mat-option [value]="cat.id">{{ cat.name }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>From</mat-label>
          <input matInput type="date" [(ngModel)]="filterFrom" (change)="applyFilters()" [ngModelOptions]="{standalone: true}" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>To</mat-label>
          <input matInput type="date" [(ngModel)]="filterTo" (change)="applyFilters()" [ngModelOptions]="{standalone: true}" />
        </mat-form-field>
        <button mat-icon-button (click)="clearFilters()" matTooltip="Clear filters">
          <mat-icon>clear</mat-icon>
        </button>
      </div>
    </mat-card>

    <mat-card class="data-table-card">
      <table mat-table [dataSource]="transactions()">
        <ng-container matColumnDef="date">
          <th mat-header-cell *matHeaderCellDef>Date</th>
          <td mat-cell *matCellDef="let t">{{ t.date | date:'MMM d, yyyy' }}</td>
        </ng-container>
        <ng-container matColumnDef="description">
          <th mat-header-cell *matHeaderCellDef>Description</th>
          <td mat-cell *matCellDef="let t">
            <div style="font-weight:500;">{{ t.description }}</div>
            @if (t.merchant) { <div style="font-size:11px; color:#9e9e9e;">{{ t.merchant }}</div> }
          </td>
        </ng-container>
        <ng-container matColumnDef="category">
          <th mat-header-cell *matHeaderCellDef>Category</th>
          <td mat-cell *matCellDef="let t">
            @if (t.category) {
              <span style="padding:3px 8px; border-radius:12px; font-size:11px; background:#e3f2fd; color:#1565c0;">
                {{ t.category.name }}
              </span>
            } @else {
              <span style="color:#bdbdbd; font-size:12px;">—</span>
            }
          </td>
        </ng-container>
        <ng-container matColumnDef="amount">
          <th mat-header-cell *matHeaderCellDef style="text-align:right;">Amount</th>
          <td mat-cell *matCellDef="let t" style="text-align:right;">
            <span [class]="t.amount >= 0 ? 'amount-positive' : 'amount-negative'" style="font-weight:600;">
              {{ t.amount | currency }}
            </span>
          </td>
        </ng-container>
        <ng-container matColumnDef="actions">
          <th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let t">
            <button mat-icon-button style="color:#bdbdbd;" (click)="delete(t.id)">
              <mat-icon>delete_outline</mat-icon>
            </button>
          </td>
        </ng-container>
        <tr mat-header-row *matHeaderRowDef="cols"></tr>
        <tr mat-row *matRowDef="let row; columns: cols;"></tr>
      </table>
      @if (transactions().length === 0) {
        <div class="empty-state">
          <mat-icon>receipt_long</mat-icon>
          <p>No transactions match your filters.</p>
        </div>
      }
    </mat-card>
  `,
})
export class TransactionsComponent implements OnInit {
  private readonly txnSvc = inject(TransactionService);
  private readonly accountSvc = inject(AccountService);
  private readonly categorySvc = inject(CategoryService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  private readonly route = inject(ActivatedRoute);

  readonly transactions = signal<Transaction[]>([]);
  readonly accounts = signal<Account[]>([]);
  readonly categories = signal<Category[]>([]);

  filterAccount = '';
  filterCategory = '';
  filterFrom = '';
  filterTo = '';

  cols = ['date', 'description', 'category', 'amount', 'actions'];

  ngOnInit() {
    const qAccountId = this.route.snapshot.queryParamMap.get('accountId');
    if (qAccountId) this.filterAccount = qAccountId;

    this.accountSvc.list().subscribe(a => this.accounts.set(a));
    this.categorySvc.list().subscribe(c => this.categories.set(c));
    this.applyFilters();
  }

  applyFilters() {
    this.txnSvc.list({
      accountId: this.filterAccount || undefined,
      categoryId: this.filterCategory || undefined,
      from: this.filterFrom || undefined,
      to: this.filterTo || undefined,
    }).subscribe(t => this.transactions.set(t));
  }

  clearFilters() {
    this.filterAccount = '';
    this.filterCategory = '';
    this.filterFrom = '';
    this.filterTo = '';
    this.applyFilters();
  }

  openAdd() {
    const ref = this.dialog.open(AddTransactionDialogComponent, {
      width: '480px',
      data: { accounts: this.accounts(), categories: this.categories() },
    });
    ref.afterClosed().subscribe(created => {
      if (created) {
        this.applyFilters();
        this.snack.open('Transaction added!', 'OK', { duration: 2000 });
      }
    });
  }

  delete(id: string) {
    if (!confirm('Delete this transaction?')) return;
    this.txnSvc.remove(id).subscribe(() => {
      this.applyFilters();
      this.snack.open('Deleted', 'OK', { duration: 2000 });
    });
  }

  triggerImport() {
    (document.querySelector('input[type=file]') as HTMLElement)?.click();
  }

  onCsvFile(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (!this.filterAccount) {
      this.snack.open('Select an account filter first to import CSV', 'OK', { duration: 4000 });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      this.txnSvc.importCsv(this.filterAccount, reader.result as string).subscribe({
        next: (res) => {
          this.snack.open(`Imported ${res.imported} transactions!`, 'OK', { duration: 3000 });
          this.applyFilters();
        },
        error: (e) => this.snack.open(e?.error?.error ?? 'Import failed', 'OK', { duration: 4000 }),
      });
    };
    reader.readAsText(file);
  }
}
