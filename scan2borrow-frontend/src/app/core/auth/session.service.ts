import { DOCUMENT } from '@angular/common';
import { inject, Injectable, signal } from '@angular/core';
import { ApiClient } from '../api/api-client';
import { ThemeService } from '../services/theme.service';

export interface SessionIdentity {
  role: string;
  name?: string;
  access_profile?: string;
  barcode?: string;
  user_id?: number;
  photo_path?: string;
  theme_preference?: 'light' | 'dark' | string;
  [key: string]: unknown;
}

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly api = inject(ApiClient);
  private readonly document = inject(DOCUMENT);
  private readonly theme = inject(ThemeService);
  readonly identity = signal<SessionIdentity | null>(null);

  async load(): Promise<SessionIdentity | null> {
    const response = await this.api.get<SessionIdentity>('/scan2borrow/api/auth/session');
    if (response.ok === false) {
      this.identity.set(null);
      this.theme.reset();
      return null;
    }
    const value = (response.data ?? (response as unknown as SessionIdentity)) || null;
    this.identity.set(value);
    if (value?.role) {
      this.theme.syncFromSession(value.theme_preference);
    } else {
      this.theme.reset();
    }
    this.cacheIdentity(value);
    return value;
  }

  current(): SessionIdentity | null {
    return this.identity();
  }

  csrf(): string {
    return this.document.querySelector<HTMLMetaElement>('meta[name="csrf"]')?.content || '';
  }

  homePathFor(session: SessionIdentity | null | undefined): string {
    switch (session?.role) {
      case 'student':
        return '/student/dashboard';
      case 'teacher':
        return '/teacher/dashboard';
      case 'guest':
        return '/guest/dashboard';
      case 'admin':
        return session.access_profile === 'library_aide'
          ? '/staff/aide/dashboard'
          : '/staff/dashboard';
      case 'librarian':
        return '/staff/dashboard';
      default:
        return '/login';
    }
  }

  clear(): void {
    this.identity.set(null);
    this.theme.reset();
    try {
      globalThis.sessionStorage?.removeItem('scan2borrow.session');
      globalThis.sessionStorage?.removeItem('scan2borrow.nav.role');
      globalThis.sessionStorage?.removeItem('scan2borrow.nav.access_profile');
    } catch {
      // Storage may be unavailable in restricted contexts.
    }
  }

  private cacheIdentity(session: SessionIdentity | null): void {
    if (!session?.role || session.role === 'guest') return;
    try {
      globalThis.sessionStorage?.setItem('scan2borrow.nav.role', session.role);
      globalThis.sessionStorage?.setItem(
        'scan2borrow.nav.access_profile',
        String(session.access_profile || ''),
      );
    } catch {
      // Ignore storage errors.
    }
  }
}
