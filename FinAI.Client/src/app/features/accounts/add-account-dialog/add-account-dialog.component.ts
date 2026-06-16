import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { AccountService } from '../../../core/services/account.service';
import { ACCOUNT_TYPES } from '../../../core/models/account.models';

@Component({
  selector: 'app-add-account-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>Add Account</h2>
    <mat-dialog-content>
      <form [formGroup]="form" style="display:flex; flex-direction:column; gap:16px; margin-top:8px;">
        <mat-form-field appearance="outline">
          <mat-label>Account Name</mat-label>
          <input matInput formControlName="name" placeholder="e.g. Chase Checking" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Type</mat-label>
          <mat-select formControlName="type">
            @for (t of types; track t.value) {
              <mat-option [value]="t.value">{{ t.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Institution Name (optional)</mat-label>
          <input matInput formControlName="institutionName" placeholder="e.g. Chase Bank" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Interest Rate / APY % (optional)</mat-label>
          <input matInput type="number" formControlName="interestRate" placeholder="e.g. 4.5" />
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-flat-button color="primary" [disabled]="form.invalid || saving" (click)="save()">
        {{ saving ? 'Saving...' : 'Create Account' }}
      </button>
    </mat-dialog-actions>
  `,
})
export class AddAccountDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly accountSvc = inject(AccountService);
  private readonly dialogRef = inject(MatDialogRef<AddAccountDialogComponent>);

  readonly types = ACCOUNT_TYPES;
  saving = false;

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    type: ['CHECKING', Validators.required],
    institutionName: [''],
    interestRate: [''],
  });

  save() {
    if (this.form.invalid) return;
    this.saving = true;
    const v = this.form.getRawValue();
    this.accountSvc.create({
      name: v.name,
      type: v.type,
      institutionName: v.institutionName || undefined,
      interestRate: v.interestRate || undefined,
    }).subscribe({
      next: (acc) => this.dialogRef.close(acc),
      error: () => { this.saving = false; },
    });
  }
}
