import { Injectable, OnDestroy, computed, inject, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';

export type ThemePreference = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'theme-preference';
const LIGHT_CLASS = 'light-theme';
const DARK_CLASS = 'dark-theme';
const LIGHT_THEME_COLOR = '#f1fee0';
const DARK_THEME_COLOR = '#0c1605';

@Injectable({
  providedIn: 'root',
})
export class ThemeService implements OnDestroy {
  private readonly document = inject(DOCUMENT);
  private readonly mediaQuery =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null;

  private readonly systemPrefersDark = signal<boolean>(this.mediaQuery?.matches ?? true);
  readonly preference = signal<ThemePreference>(this.readStoredPreference());
  readonly isDark = computed<boolean>(() => {
    const pref = this.preference();
    if (pref === 'dark') return true;
    if (pref === 'light') return false;
    return this.systemPrefersDark();
  });

  private readonly handleSystemChange = (event: MediaQueryListEvent) => {
    this.systemPrefersDark.set(event.matches);
    if (this.preference() === 'system') {
      this.applyTheme();
    }
  };

  constructor() {
    this.mediaQuery?.addEventListener('change', this.handleSystemChange);
    this.applyTheme();
  }

  ngOnDestroy(): void {
    this.mediaQuery?.removeEventListener('change', this.handleSystemChange);
  }

  toggle(): void {
    this.setPreference(this.isDark() ? 'light' : 'dark');
  }

  setPreference(preference: ThemePreference): void {
    this.preference.set(preference);
    this.writeStoredPreference(preference);
    this.applyTheme();
  }

  private applyTheme(): void {
    const root = this.document.documentElement;
    const pref = this.preference();

    root.classList.remove(LIGHT_CLASS, DARK_CLASS);
    if (pref === 'light') {
      root.classList.add(LIGHT_CLASS);
    } else if (pref === 'dark') {
      root.classList.add(DARK_CLASS);
    }

    const metaTags = this.document.querySelectorAll('meta[name="theme-color"]');
    if (metaTags.length > 0) {
      const color = this.isDark() ? DARK_THEME_COLOR : LIGHT_THEME_COLOR;
      metaTags.forEach((meta) => {
        if (pref !== 'system') {
          meta.setAttribute('content', color);
        } else if (meta.getAttribute('media') === '(prefers-color-scheme: light)') {
          meta.setAttribute('content', LIGHT_THEME_COLOR);
        } else if (meta.getAttribute('media') === '(prefers-color-scheme: dark)') {
          meta.setAttribute('content', DARK_THEME_COLOR);
        } else {
          meta.setAttribute('content', color);
        }
      });
    }
  }

  private readStoredPreference(): ThemePreference {
    try {
      const value = this.document.defaultView?.localStorage?.getItem(STORAGE_KEY);
      if (value === 'light' || value === 'dark') {
        return value;
      }
    } catch {
      // Ignore storage access errors (e.g. private browsing)
    }
    return 'system';
  }

  private writeStoredPreference(preference: ThemePreference): void {
    try {
      const storage = this.document.defaultView?.localStorage;
      if (!storage) return;
      if (preference === 'system') {
        storage.removeItem(STORAGE_KEY);
      } else {
        storage.setItem(STORAGE_KEY, preference);
      }
    } catch {
      // Ignore storage access errors
    }
  }
}
