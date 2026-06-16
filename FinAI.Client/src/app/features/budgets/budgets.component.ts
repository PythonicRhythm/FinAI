import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators, FormArray } from '@angular/forms';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { BudgetService } from '../../core/services/budget.service';
import { CategoryService } from '../../core/services/category.service';
import { Budget, BudgetSummary } from '../../core/models/budget.models';
import { Category } from '../../core/models/category.models';

@Component({
  selector: 'app-budgets',
  standalone: true,
  imports: [
    CurrencyPipe, DatePipe, ReactiveFormsModule,
    MatCardModule, MatButtonModule, MatIconModule, MatFormFieldModule,
    MatInputModule, MatSelectModule, MatProgressBarModule, MatExpansionModule,
    MatSnackBarModule, MatCheckboxModule,
  ],
  template: `
    <div class="page-header">
      <h2>Budgets</h2>
    </div>

    <div style="display:grid; grid-template-columns: 1fr 380px; gap:20px; align-items:start;">
      <!-- Budget List -->
      <div>
        @if (budgets().length === 0 && !showForm()) {
          <div class="empty-state">
            <mat-icon>pie_chart</mat-icon>
            <p>No budgets yet. Create one to start tracking.</p>
            <button mat-flat-button color="primary" (click)="showForm.set(true)">Create Budget</button>
          </div>
        } @else {
          <button mat-stroked-button color="primary" (click)="showForm.set(!showForm())" style="margin-bottom:16px;">
            <mat-icon>{{ showForm() ? 'close' : 'add' }}</mat-icon>
            {{ showForm() ? 'Cancel' : 'New Budget' }}
          </button>
        }

        @for (b of budgets(); track b.id) {
          <mat-card style="margin-bottom:16px; padding:0; overflow:hidden;">
            <div style="padding:20px;">
              <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                <div>
                  <div style="font-size:16px; font-weight:600; color:#1a237e;">{{ b.name }}</div>
                  <div class="text-muted">{{ b.startDate | date:'MMM d' }} – {{ b.endDate | date:'MMM d, yyyy' }}</div>
                </div>
                <div style="display:flex; gap:4px;">
                  @if (b.isRecurring) {
                    <span style="font-size:11px; background:#e8f5e9; color:#2e7d32; padding:3px 8px; border-radius:12px;">Recurring</span>
                  }
                  <button mat-icon-button style="color:#bdbdbd;" (click)="deleteBudget(b.id)">
                    <mat-icon>delete_outline</mat-icon>
                  </button>
                </div>
              </div>
              <button mat-button color="primary" (click)="loadSummary(b.id)" style="margin-top:8px; padding:0;">
                {{ summaries()[b.id] ? 'Refresh' : 'View Summary' }}
              </button>
            </div>

            @if (summaries()[b.id]; as s) {
              <div style="padding: 0 20px 20px;">
                <div style="display:flex; justify-content:space-between; margin-bottom:8px; font-size:13px;">
                  <span>Total: <strong>{{ s.totalSpent | currency }}</strong> of {{ s.totalLimit | currency }}</span>
                  <span [class]="s.totalSpent > s.totalLimit ? 'amount-negative' : 'amount-positive'">
                    {{ s.totalLimit - s.totalSpent | currency }} remaining
                  </span>
                </div>
                <mat-progress-bar
                  [value]="(s.totalSpent / s.totalLimit) * 100"
                  [color]="s.totalSpent > s.totalLimit ? 'warn' : 'primary'"
                  style="margin-bottom:16px;"
                />
                @for (cat of s.categories; track cat.categoryId) {
                  <div class="budget-category-row">
                    <div class="budget-category-header">
                      <span class="cat-name">{{ cat.categoryName }}</span>
                      <span [class]="cat.actualSpent > cat.limitAmount ? 'amount-negative' : 'text-muted'">
                        {{ cat.actualSpent | currency }} / {{ cat.limitAmount | currency }}
                      </span>
                    </div>
                    <mat-progress-bar
                      [value]="Math.min((cat.actualSpent / cat.limitAmount) * 100, 100)"
                      [color]="cat.actualSpent > cat.limitAmount ? 'warn' : 'primary'"
                    />
                  </div>
                }
              </div>
            }
          </mat-card>
        }
      </div>

      <!-- Create Form -->
      @if (showForm()) {
        <mat-card style="padding:20px; position:sticky; top:0;">
          <div style="font-size:15px; font-weight:600; color:#1a237e; margin-bottom:16px;">New Budget</div>
          <form [formGroup]="form" (ngSubmit)="create()" style="display:flex; flex-direction:column; gap:12px;">
            <mat-form-field appearance="outline">
              <mat-label>Budget Name</mat-label>
              <input matInput formControlName="name" />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Start Date</mat-label>
              <input matInput type="date" formControlName="startDate" />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>End Date</mat-label>
              <input matInput type="date" formControlName="endDate" />
            </mat-form-field>
            <mat-checkbox formControlName="isRecurring">Recurring monthly</mat-checkbox>

            <div style="font-size:13px; font-weight:500; margin-top:4px;">Category Limits</div>
            @for (cat of categories(); track cat.id; let i = $index) {
              <div style="display:flex; gap:8px; align-items:center;">
                <span style="flex:1; font-size:13px;">{{ cat.name }}</span>
                <mat-form-field appearance="outline" style="width:120px; margin-bottom:-16px;">
                  <mat-label>Limit $</mat-label>
                  <input matInput type="number" [formControl]="getCatControl(cat.id)" />
                </mat-form-field>
              </div>
            }

            <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || saving" style="margin-top:8px;">
              {{ saving ? 'Creating...' : 'Create Budget' }}
            </button>
          </form>
        </mat-card>
      }
    </div>
  `,
})
export class BudgetsComponent implements OnInit {
  private readonly budgetSvc = inject(BudgetService);
  private readonly categorySvc = inject(CategoryService);
  private readonly fb = inject(FormBuilder);
  private readonly snack = inject(MatSnackBar);

  readonly budgets = signal<Budget[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly summaries = signal<Record<string, BudgetSummary>>({});
  readonly showForm = signal(false);
  saving = false;

  readonly Math = Math;
  readonly categoryLimits: Record<string, any> = {};

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    startDate: ['', Validators.required],
    endDate: ['', Validators.required],
    isRecurring: [false],
  });

  getCatControl(catId: string) {
    if (!this.categoryLimits[catId]) {
      this.categoryLimits[catId] = this.fb.control('');
    }
    return this.categoryLimits[catId];
  }

  ngOnInit() {
    this.budgetSvc.list().subscribe(b => this.budgets.set(b));
    this.categorySvc.list().subscribe(c => {
      this.categories.set(c);
      c.forEach(cat => this.getCatControl(cat.id));
    });
  }

  loadSummary(id: string) {
    this.budgetSvc.getSummary(id).subscribe(s => {
      this.summaries.update(prev => ({ ...prev, [id]: s }));
    });
  }

  create() {
    if (this.form.invalid) return;
    this.saving = true;
    const v = this.form.getRawValue();
    const cats = this.categories()
      .filter(c => this.categoryLimits[c.id]?.value)
      .map(c => ({ categoryId: c.id, limitAmount: String(this.categoryLimits[c.id].value) }));

    this.budgetSvc.create({
      name: v.name,
      startDate: v.startDate,
      endDate: v.endDate,
      isRecurring: String(v.isRecurring),
      categories: cats,
    }).subscribe({
      next: () => {
        this.saving = false;
        this.showForm.set(false);
        this.form.reset({ isRecurring: false });
        this.budgetSvc.list().subscribe(b => this.budgets.set(b));
        this.snack.open('Budget created!', 'OK', { duration: 2000 });
      },
      error: () => { this.saving = false; },
    });
  }

  deleteBudget(id: string) {
    if (!confirm('Delete this budget?')) return;
    this.budgetSvc.remove(id).subscribe(() => {
      this.budgetSvc.list().subscribe(b => this.budgets.set(b));
      this.snack.open('Budget deleted', 'OK', { duration: 2000 });
    });
  }
}
