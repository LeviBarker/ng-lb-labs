import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  const storageKey = 'theme-preference';
  let originalMatchMedia: typeof window.matchMedia;
  let listeners: Array<(event: MediaQueryListEvent) => void>;
  let mockMatches: boolean;

  beforeEach(() => {
    localStorage.removeItem(storageKey);
    document.documentElement.classList.remove('light-theme', 'dark-theme');
    listeners = [];
    mockMatches = true;
    originalMatchMedia = window.matchMedia;

    window.matchMedia = jasmine.createSpy('matchMedia').and.callFake((query: string) => ({
      matches: mockMatches,
      media: query,
      onchange: null,
      addEventListener: (_type: string, cb: (event: MediaQueryListEvent) => void) => {
        listeners.push(cb);
      },
      removeEventListener: (_type: string, cb: (event: MediaQueryListEvent) => void) => {
        listeners = listeners.filter((l) => l !== cb);
      },
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }));

    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    localStorage.removeItem(storageKey);
    document.documentElement.classList.remove('light-theme', 'dark-theme');
  });

  it('defaults to system preference when no preference is stored', () => {
    mockMatches = true;
    const service = TestBed.inject(ThemeService);

    expect(service.preference()).toBe('system');
    expect(service.isDark()).toBe(true);
    expect(document.documentElement.classList.contains('light-theme')).toBe(false);
    expect(document.documentElement.classList.contains('dark-theme')).toBe(false);
  });

  it('reacts to system color scheme changes while in system mode', () => {
    mockMatches = true;
    const service = TestBed.inject(ThemeService);
    expect(service.isDark()).toBe(true);

    listeners.forEach((cb) => cb({ matches: false } as MediaQueryListEvent));
    expect(service.isDark()).toBe(false);
  });

  it('toggles from dark to light and persists preference', () => {
    mockMatches = true;
    const service = TestBed.inject(ThemeService);

    service.toggle();

    expect(service.preference()).toBe('light');
    expect(service.isDark()).toBe(false);
    expect(document.documentElement.classList.contains('light-theme')).toBe(true);
    expect(document.documentElement.classList.contains('dark-theme')).toBe(false);
    expect(localStorage.getItem(storageKey)).toBe('light');
  });

  it('toggles from light back to dark and persists preference', () => {
    localStorage.setItem(storageKey, 'light');
    const service = TestBed.inject(ThemeService);
    expect(service.isDark()).toBe(false);

    service.toggle();

    expect(service.preference()).toBe('dark');
    expect(service.isDark()).toBe(true);
    expect(document.documentElement.classList.contains('dark-theme')).toBe(true);
    expect(document.documentElement.classList.contains('light-theme')).toBe(false);
    expect(localStorage.getItem(storageKey)).toBe('dark');
  });

  it('ignores system changes when an explicit preference is set', () => {
    mockMatches = true;
    const service = TestBed.inject(ThemeService);
    service.setPreference('light');

    listeners.forEach((cb) => cb({ matches: true } as MediaQueryListEvent));
    expect(service.isDark()).toBe(false);
    expect(document.documentElement.classList.contains('light-theme')).toBe(true);
  });

  it('clears storage and classes when reset to system', () => {
    localStorage.setItem(storageKey, 'dark');
    const service = TestBed.inject(ThemeService);
    expect(document.documentElement.classList.contains('dark-theme')).toBe(true);

    service.setPreference('system');

    expect(localStorage.getItem(storageKey)).toBeNull();
    expect(document.documentElement.classList.contains('dark-theme')).toBe(false);
    expect(document.documentElement.classList.contains('light-theme')).toBe(false);
  });
});
