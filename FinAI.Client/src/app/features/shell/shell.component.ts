import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../../core/services/auth.service';

const NAV = [
  { path: '/dashboard', icon: 'dashboard', label: 'Dashboard' },
  { path: '/accounts', icon: 'account_balance', label: 'Accounts' },
  { path: '/transactions', icon: 'receipt_long', label: 'Transactions' },
  { path: '/budgets', icon: 'pie_chart', label: 'Budgets' },
  { path: '/analytics', icon: 'insights', label: 'Analytics' },
];

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatIconModule, MatButtonModule],
  template: `
    <div class="shell-container">
      <aside class="sidenav">
        <div class="sidenav-header">
          <h1>FinAI</h1>
          <span>Personal Finance</span>
        </div>
        <nav class="sidenav-nav">
          @for (item of nav; track item.path) {
            <a class="nav-item" [routerLink]="item.path" routerLinkActive="active">
              <mat-icon>{{ item.icon }}</mat-icon>
              {{ item.label }}
            </a>
          }
        </nav>
        <div class="sidenav-footer">
          <div class="user-name">{{ user()?.name ?? user()?.email }}</div>
          <div class="user-email">{{ user()?.email }}</div>
          <button mat-stroked-button style="color:white; border-color:rgba(255,255,255,0.4); width:100%;" (click)="logout()">
            <mat-icon>logout</mat-icon> Sign Out
          </button>
        </div>
      </aside>
      <main class="main-content">
        <div class="page-container">
          <router-outlet />
        </div>
      </main>
    </div>
  `,
})
export class ShellComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly nav = NAV;
  readonly user = this.auth.currentUser;

  logout() {
    this.auth.logout();
  }
}
