import { DOCUMENT } from '@angular/common';
import { computed, inject, Injectable, signal } from '@angular/core';
import { ApiClient } from '../api/api-client';

export type ThemeMode = 'light' | 'dark';

export interface ThemePreferencePayload {
  authenticated?: boolean;
  theme_preference?: string;
  theme?: string;
}

export function normalizeThemeMode(value: unknown): ThemeMode {
  return String(value ?? '').trim().toLowerCase() === 'dark' ? 'dark' : 'light';
}

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly api = inject(ApiClient);
  private readonly document = inject(DOCUMENT);

  readonly theme = signal<ThemeMode>('light');
  readonly isDark = computed(() => this.theme() === 'dark');
  readonly saving = signal(false);
  readonly feedback = signal('');
  readonly error = signal('');

  apply(mode: ThemeMode): void {
    const normalized: ThemeMode = mode === 'dark' ? 'dark' : 'light';
    this.theme.set(normalized);
    const root = this.document.documentElement;
    root.setAttribute('data-theme', normalized);
    root.setAttribute('data-bs-theme', normalized);
    root.style.colorScheme = normalized;
  }

  syncFromSession(themePreference: unknown): void {
    this.apply(normalizeThemeMode(themePreference));
  }

  reset(): void {
    this.feedback.set('');
    this.error.set('');
    this.apply('light');
  }

  async load(): Promise<ThemeMode> {
    try {
      const response = await this.api.get<ThemePreferencePayload>('/scan2borrow/api/preferences/theme');
      const raw = response.data?.theme_preference ?? response.data?.theme;
      const mode = normalizeThemeMode(raw);
      this.apply(mode);
      return mode;
    } catch {
      return this.theme();
    }
  }

  async setTheme(next: ThemeMode): Promise<boolean> {
    const previous = this.theme();
    const target: ThemeMode = next === 'dark' ? 'dark' : 'light';
    this.saving.set(true);
    this.feedback.set('');
    this.error.set('');
    this.apply(target);

    try {
      const response = await this.api.post<ThemePreferencePayload>('/scan2borrow/api/preferences/theme', {
        theme: target,
      });
      const saved = normalizeThemeMode(response.data?.theme_preference ?? target);
      this.apply(saved);
      this.feedback.set(
        response.message || (saved === 'dark' ? 'Dark mode saved to your account.' : 'Light mode saved to your account.'),
      );
      return true;
    } catch (err) {
      this.apply(previous);
      this.error.set(err instanceof Error ? err.message : 'Unable to save appearance preference.');
      return false;
    } finally {
      this.saving.set(false);
    }
  }

  toggle(): Promise<boolean> {
    return this.setTheme(this.isDark() ? 'light' : 'dark');
  }
}
