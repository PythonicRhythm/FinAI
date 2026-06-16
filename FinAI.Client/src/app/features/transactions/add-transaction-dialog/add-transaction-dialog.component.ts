import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { TransactionService } from '../../../core/services/transaction.service';
import { Account } from '../../../core/models/account.models';
import { Category } from '../../../core/models/category.models';

@Component({
  selector: 'app-add-transaction-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>Add Transaction</h2>
    <mat-dialog-content>
      <form [formGroup]="form" style="display:flex; flex-direction:column; gap:14px; margin-top:8px;">
        <mat-form-field appearance="outline">
          <mat-label>Account</mat-label>
          <mat-select formControlName="accountId">
            @for (acc of data.accounts; track acc.id) {
              <mat-option [value]="acc.id">{{ acc.name }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Date</mat-label>
          <input matInput type="date" formControlName="date" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Amount ($, negative = expense)</mat-label>
          <input matInput type="number" formControlName="amount" placeholder="-45.99" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Description</mat-label>
          <input matInput formControlName="description" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Merchant (optional)</mat-label>
          <input matInput formControlName="merchant" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Category (optional)</mat-label>
          <mat-select formControlName="categoryId">
            <mat-option value="">None</mat-option>
            @for (cat of data.categories; track cat.id) {
              <mat-option [value]="cat.id">{{ cat.name }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-flat-button color="primary" [disabled]="form.invalid || saving" (click)="save()">
        {{ saving ? 'Saving...' : 'Add' }}
      </button>
    </mat-dialog-actions>
  `,
})
export class AddTransactionDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly txnSvc = inject(TransactionService);
  private readonly dialogRef = inject(MatDialogRef<AddTransactionDialogComponent>);
  readonly data: { accounts: Account[]; categories: Category[] } = inject(MAT_DIALOG_DATA);

  saving = false;

  readonly form = this.fb.nonNullable.group({
    accountId: ['', Validators.required],
    date: [new Date().toISOString().slice(0, 10), Validators.required],
    amount: [0, Validators.required],
    description: ['', Validators.required],
    merchant: [''],
    categoryId: [''],
  });

  save() {
    if (this.form.invalid) return;
    this.saving = true;
    const v = this.form.getRawValue();
    this.txnSvc.create({
      accountId: v.accountId,
      date: v.date,
      amount: v.amount,
      description: v.description,
      merchant: v.merchant || undefined,
      categoryId: v.categoryId || undefined,
    }).subscribe({
      next: (txn) => this.dialogRef.close(txn),
      error: () => { this.saving = false; },
    });
  }
}
