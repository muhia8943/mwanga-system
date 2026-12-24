import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { User, UserRole } from '../models';
import { SupabaseService } from './supabase.service';
import { environment } from '../../../environments/environment';

export interface AuthResult { success: boolean; message?: string; needsConfirmation?: boolean; }

export interface RegisterData {
  fullName: string; email: string; phone: string; idNumber: string; password: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private sb = inject(SupabaseService).client;
  private router = inject(Router);

  private _currentUser = signal<User | null>(null);
  readonly currentUser = computed(() => this._currentUser());
  readonly isAuthenticated = computed(() => !!this._currentUser());
  readonly role = computed<UserRole | null>(() => this._currentUser()?.role ?? null);

  /** Resolves once the stored session (if any) has been restored. Guards await this. */
  readonly ready: Promise<void>;

  constructor() {
    this.ready = this.restoreSession();

    this.sb.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        this._currentUser.set(null);
      } else if (session && (event === 'SIGNED_IN' || event === 'USER_UPDATED')) {
        // Never call Supabase inside this callback directly (can deadlock) — defer it.
        setTimeout(() => this.loadProfile(session.user.id), 0);
      }
    });
  }

  private async restoreSession(): Promise<void> {
    const { data } = await this.sb.auth.getSession();
    if (data.session) await this.loadProfile(data.session.user.id);
  }

  private async loadProfile(userId: string): Promise<User | null> {
    const { data, error } = await this.sb.from('profiles').select('*').eq('id', userId).maybeSingle();
    if (error || !data) { this._currentUser.set(null); return null; }
    const user: User = {
      id: data.id, fullName: data.full_name, email: data.email, phone: data.phone,
      role: data.role, avatarUrl: data.avatar_url ?? undefined, isActive: data.is_active, createdAt: data.created_at,
    };
    this._currentUser.set(user);
    return user;
  }

  async login(email: string, password: string): Promise<AuthResult> {
    const { data, error } = await this.sb.auth.signInWithPassword({ email, password });
    if (error) {
      if (error.name === 'AuthRetryableFetchError' || (error as any).status === 0) {
        return { success: false, message: 'Cannot reach the server. Check your internet connection and your Supabase settings in environment.ts.' };
      }
      const m = error.message.toLowerCase();
      if (m.includes('email not confirmed')) {
        return { success: false, message: 'Please confirm your email address first — check your inbox for the link.' };
      }
      return { success: false, message: 'Invalid email or password.' };
    }
    const user = await this.loadProfile(data.user.id);
    if (!user) {
      await this.sb.auth.signOut();
      return { success: false, message: 'We could not load your account. Please try again.' };
    }
    if (!user.isActive) {
      await this.sb.auth.signOut();
      this._currentUser.set(null);
      return { success: false, message: 'This account has been deactivated. Please contact Mwanga Comforts.' };
    }
    return { success: true };
  }

  async register(d: RegisterData): Promise<AuthResult> {
    const { data, error } = await this.sb.auth.signUp({
      email: d.email,
      password: d.password,
      options: {
        data: { full_name: d.fullName, phone: d.phone, id_number: d.idNumber },
        emailRedirectTo: `${environment.siteUrl}/auth/login`,
      },
    });
    if (error) return { success: false, message: error.message };
    // With email confirmation on, an already-registered email returns a user with no identities.
    if (data.user && data.user.identities && data.user.identities.length === 0) {
      return { success: false, message: 'An account with this email already exists. Try signing in.' };
    }
    return { success: true, needsConfirmation: !data.session };
  }

  async requestPasswordReset(email: string): Promise<AuthResult> {
    const { error } = await this.sb.auth.resetPasswordForEmail(email, {
      redirectTo: `${environment.siteUrl}/auth/reset-password`,
    });
    return error ? { success: false, message: error.message } : { success: true };
  }

  /** Called from the reset-password page (the emailed link signs the user in temporarily). */
  async updatePassword(newPassword: string): Promise<AuthResult> {
    const { error } = await this.sb.auth.updateUser({ password: newPassword });
    if (error) return { success: false, message: error.message };
    await this.sb.auth.signOut();
    this._currentUser.set(null);
    return { success: true };
  }

  async logout(): Promise<void> {
    await this.sb.auth.signOut();
    this._currentUser.set(null);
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
