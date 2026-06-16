import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CurrencyPipe } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AccountService } from '../../../core/services/account.service';
import { Account, ACCOUNT_TYPES, accountTypeLabel } from '../../../core/models/account.models';
import { AddAccountDialogComponent } from '../add-account-dialog/add-account-dialog.component';

@Component({
  selector: 'app-account-list',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatCardModule, MatButtonModule, MatIconModule, MatDialogModule,
    MatFormFieldModule, MatInputModule, MatSelectModule, MatSnackBarModule,
  ],
  template: `
    <div class="page-header">
      <h2>Accounts</h2>
      <button mat-flat-button color="primary" (click)="openAdd()">
        <mat-icon>add</mat-icon> Add Account
      </button>
    </div>

    @if (accounts().length === 0) {
      <div class="empty-state" style="margin-top:60px;">
        <mat-icon>account_balance</mat-icon>
        <p>No accounts yet. Add one to get started.</p>
        <button mat-flat-button color="primary" (click)="openAdd()">Add Account</button>
      </div>
    } @else {
      <div class="accounts-grid">
        @for (acc of accounts(); track acc.id) {
          <mat-card class="account-card" (click)="goDetail(acc.id)">
            <mat-card-content style="padding: 20px;">
              <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                <div>
                  <div class="account-type-badge">{{ typeLabel(acc.type) }}</div>
                  <div class="account-name" style="margin-top: 12px;">{{ acc.name }}</div>
                  @if (acc.institutionName) {
                    <div class="account-institution">{{ acc.institutionName }}</div>
                  }
                </div>
                <button mat-icon-button (click)="deleteAccount($event, acc.id)" style="color:#bdbdbd;">
                  <mat-icon>delete_outline</mat-icon>
                </button>
              </div>
              @if (acc.interestRate) {
                <div style="margin-top: 8px; font-size: 12px; color: #2e7d32;">
                  <mat-icon style="font-size:14px; vertical-align:middle;">trending_up</mat-icon>
                  {{ acc.interestRate }}% APY
                </div>
              }
              <div style="margin-top:12px; font-size:11px; color:#9e9e9e;">Click to view details</div>
            </mat-card-content>
          </mat-card>
        }
      </div>
    }
  `,
})
export class AccountListComponent implements OnInit {
  private readonly accountSvc = inject(AccountService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);

  readonly accounts = signal<Account[]>([]);
  typeLabel = accountTypeLabel;

  ngOnInit() {
    this.load();
  }

  load() {
    this.accountSvc.list().subscribe(a => this.accounts.set(a));
  }

  openAdd() {
    const ref = this.dialog.open(AddAccountDialogComponent, { width: '480px' });
    ref.afterClosed().subscribe(created => {
      if (created) {
        this.load();
        this.snack.open('Account created!', 'OK', { duration: 3000 });
      }
    });
  }

  goDetail(id: string) {
    this.router.navigate(['/accounts', id]);
  }

  deleteAccount(e: Event, id: string) {
    e.stopPropagation();
    if (!confirm('Delete this account and all its data?')) return;
    this.accountSvc.remove(id).subscribe(() => {
      this.load();
      this.snack.open('Account deleted', 'OK', { duration: 3000 });
    });
  }
}
