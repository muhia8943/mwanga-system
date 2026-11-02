import { Injectable, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { User, UserRole } from '../models';
import { MockDataService } from './mock-data.service';

const STORAGE_KEY = 'mwanga_mms_session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private _currentUser = signal<User | null>(this.restoreSession());
  readonly currentUser = computed(() => this._currentUser());
  readonly isAuthenticated = computed(() => !!this._currentUser());
  readonly role = computed<UserRole | null>(() => this._currentUser()?.role ?? null);

  constructor(private mockData: MockDataService, private router: Router) {}

  private restoreSession(): User | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) as User : null;
    } catch {
      return null;
    }
  }

  login(email: string, password: string): { success: boolean; message?: string } {
    const match = this.mockData.demoUsers.find(
      u => u.email.toLowerCase() === email.toLowerCase() && u.password === password
    );
    if (!match) {
      return { success: false, message: 'Invalid email or password.' };
    }
    const { password: _pw, ...user } = match;
    this._currentUser.set(user);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    return { success: true };
  }

  logout(): void {
    this._currentUser.set(null);
    localStorage.removeItem(STORAGE_KEY);
    this.router.navigate(['/auth/login']);
  }

  homeRouteFor(role: UserRole): string {
    switch (role) {
      case 'member': return '/member/dashboard';
      case 'agent': return '/agent/dashboard';
      case 'admin': return '/admin/dashboard';
    }
  }
}
