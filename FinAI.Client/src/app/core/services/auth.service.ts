import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { jwtDecode } from 'jwt-decode';
import { ApiService } from '../api.service';
import { AuthResponse, User } from '../models/auth.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  private readonly _token = signal<string | null>(localStorage.getItem('access_token'));
  private readonly _user = signal<User | null>(this.decodeUser(this._token()));

  readonly token = this._token.asReadonly();
  readonly currentUser = this._user.asReadonly();
  readonly isLoggedIn = computed(() => !!this._token());

  login(email: string, password: string) {
    return this.api.post<AuthResponse>('auth/login', { email, password }).pipe(
      tap(res => this.setSession(res))
    );
  }

  register(email: string, password: string, name: string) {
    return this.api.post<AuthResponse>('auth/register', { email, password, name }).pipe(
      tap(res => this.setSession(res))
    );
  }

  logout() {
    const refreshToken = localStorage.getItem('refresh_token');
    if (refreshToken) {
      this.api.post('auth/logout', { refreshToken }).subscribe({ error: () => {} });
    }
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    this._token.set(null);
    this._user.set(null);
    this.router.navigate(['/login']);
  }

  private setSession(res: AuthResponse) {
    localStorage.setItem('access_token', res.token);
    localStorage.setItem('refresh_token', res.refreshToken);
    this._token.set(res.token);
    this._user.set(res.user);
  }

  private decodeUser(token: string | null): User | null {
    if (!token) return null;
    try {
      const payload = jwtDecode<{ id: string; email: string }>(token);
      return { id: payload.id, email: payload.email };
    } catch { return null; }
  }
}
