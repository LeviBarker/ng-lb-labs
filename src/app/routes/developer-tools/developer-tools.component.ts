import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatCard, MatCardActions, MatCardContent, MatCardHeader, MatCardSubtitle, MatCardTitle } from '@angular/material/card';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTab, MatTabGroup } from '@angular/material/tabs';
import { BackButtonComponent } from '../../ui/back-button/back-button.component';

interface NetworkConnection {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
  addEventListener?: (type: string, listener: EventListenerOrEventListenerObject) => void;
  removeEventListener?: (type: string, listener: EventListenerOrEventListenerObject) => void;
}

interface BatteryManager {
  charging: boolean;
  chargingTime: number;
  dischargingTime: number;
  level: number;
  addEventListener: (type: string, listener: EventListenerOrEventListenerObject) => void;
  removeEventListener: (type: string, listener: EventListenerOrEventListenerObject) => void;
}

interface NavigatorWithExtras extends Navigator {
  connection?: NetworkConnection;
  deviceMemory?: number;
  getBattery?: () => Promise<BatteryManager>;
}

interface GeoState {
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude: number | null;
  altitudeAccuracy: number | null;
  heading: number | null;
  speed: number | null;
  timestamp: number;
}

interface ScreenState {
  viewportWidth: number;
  viewportHeight: number;
  screenWidth: number;
  screenHeight: number;
  availWidth: number;
  availHeight: number;
  devicePixelRatio: number;
  colorDepth: number;
  orientation: string;
}

interface BrowserState {
  userAgent: string;
  language: string;
  languages: string;
  platform: string;
  cookieEnabled: boolean;
  doNotTrack: string;
  hardwareConcurrency: number | null;
  deviceMemory: number | null;
  maxTouchPoints: number;
  timezone: string;
  isOnline: boolean;
}

interface NetworkState {
  supported: boolean;
  effectiveType: string;
  downlink: number | null;
  rtt: number | null;
  saveData: boolean | null;
}

interface BatteryState {
  supported: boolean;
  level: number | null;
  charging: boolean | null;
  chargingTime: number | null;
  dischargingTime: number | null;
}

interface PreferencesState {
  colorScheme: string;
  reducedMotion: boolean;
  storageSupported: boolean;
  storageUsageMb: string | null;
  storageQuotaMb: string | null;
}

export interface DateConversionResult {
  unixSeconds: string;
  unixMs: string;
  iso: string;
  utc: string;
  local: string;
  relative: string;
}

@Component({
  selector: 'app-developer-tools',
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    FormsModule,
    BackButtonComponent,
    MatButton,
    MatIconButton,
    MatCard,
    MatCardActions,
    MatCardContent,
    MatCardHeader,
    MatCardSubtitle,
    MatCardTitle,
    MatFormField,
    MatLabel,
    MatIcon,
    MatInput,
    MatProgressBar,
    MatTab,
    MatTabGroup,
  ],
  templateUrl: './developer-tools.component.html',
  styleUrl: './developer-tools.component.css',
})
export class DeveloperToolsComponent implements OnInit, OnDestroy {
  private readonly snackBar = inject(MatSnackBar);

  readonly geoSupported = typeof navigator !== 'undefined' && 'geolocation' in navigator;
  readonly clipboardSupported = typeof navigator !== 'undefined' && 'clipboard' in navigator;

  // Date converter state
  readonly dateInput = signal<string>(new Date().toISOString());
  readonly dateConversion = computed<{ result: DateConversionResult | null; error: string | null }>(() =>
    this.convertDateInput(this.dateInput())
  );

  // Base64 state
  readonly base64Input = signal('');
  readonly base64Output = signal('');
  readonly base64Error = signal<string | null>(null);

  // URL encode/decode state
  readonly urlInput = signal('');
  readonly urlOutput = signal('');
  readonly urlError = signal<string | null>(null);

  // JSON formatter state
  readonly jsonInput = signal('');
  readonly jsonError = signal<string | null>(null);
  readonly jsonValid = signal(false);

  // UUID generator state
  readonly generatedUuid = signal(this.createUuid());

  // Browser info state
  readonly geo = signal<GeoState | null>(null);
  readonly geoError = signal<string | null>(null);
  readonly geoLoading = signal(false);
  readonly watchingGeo = signal(false);

  readonly screen = signal<ScreenState>(this.readScreenState());
  readonly browser = signal<BrowserState>(this.readBrowserState());
  readonly network = signal<NetworkState>(this.readNetworkState());
  readonly batteryLoading = signal(false);
  readonly battery = signal<BatteryState>({
    supported: false,
    level: null,
    charging: null,
    chargingTime: null,
    dischargingTime: null,
  });
  readonly storageLoading = signal(false);
  readonly preferences = signal<PreferencesState>({
    colorScheme: 'unknown',
    reducedMotion: false,
    storageSupported: false,
    storageUsageMb: null,
    storageQuotaMb: null,
  });
  readonly clipboardLoading = signal(false);
  readonly clipboardText = signal<string | null>(null);
  readonly clipboardError = signal<string | null>(null);

  readonly coordinatesText = computed(() => {
    const g = this.geo();
    return g ? `${g.latitude.toFixed(6)}, ${g.longitude.toFixed(6)}` : null;
  });

  private watchId: number | null = null;
  private batteryManager: BatteryManager | null = null;
  private colorSchemeQuery: MediaQueryList | null = null;
  private reducedMotionQuery: MediaQueryList | null = null;

  private readonly handleResize = () => this.screen.set(this.readScreenState());
  private readonly handleOnlineChange = () =>
    this.browser.update((state) => ({ ...state, isOnline: navigator.onLine }));
  private readonly handleNetworkChange = () => this.network.set(this.readNetworkState());
  private readonly handleBatteryChange = () => this.updateBatteryState();
  private readonly handleMediaChange = () => this.updatePreferencesState();

  ngOnInit(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('online', this.handleOnlineChange);
    window.addEventListener('offline', this.handleOnlineChange);

    const nav = navigator as NavigatorWithExtras;
    nav.connection?.addEventListener?.('change', this.handleNetworkChange);

    if (window.matchMedia) {
      this.colorSchemeQuery = window.matchMedia('(prefers-color-scheme: dark)');
      this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.colorSchemeQuery.addEventListener('change', this.handleMediaChange);
      this.reducedMotionQuery.addEventListener('change', this.handleMediaChange);
    }

    this.updatePreferencesState();
    void this.initStorageEstimate();
    void this.initBattery();
  }

  ngOnDestroy(): void {
    this.stopWatchingLocation();
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('online', this.handleOnlineChange);
    window.removeEventListener('offline', this.handleOnlineChange);

    const nav = navigator as NavigatorWithExtras;
    nav.connection?.removeEventListener?.('change', this.handleNetworkChange);

    this.colorSchemeQuery?.removeEventListener('change', this.handleMediaChange);
    this.reducedMotionQuery?.removeEventListener('change', this.handleMediaChange);

    if (this.batteryManager) {
      this.batteryManager.removeEventListener('levelchange', this.handleBatteryChange);
      this.batteryManager.removeEventListener('chargingchange', this.handleBatteryChange);
      this.batteryManager.removeEventListener('chargingtimechange', this.handleBatteryChange);
      this.batteryManager.removeEventListener('dischargingtimechange', this.handleBatteryChange);
    }
  }

  // Developer utility actions
  setDateNow(): void {
    this.dateInput.set(new Date().toISOString());
  }

  clearDateInput(): void {
    this.dateInput.set('');
  }

  encodeBase64(): void {
    this.base64Error.set(null);
    try {
      const bytes = new TextEncoder().encode(this.base64Input());
      let binary = '';
      for (const byte of bytes) {
        binary += String.fromCharCode(byte);
      }
      this.base64Output.set(btoa(binary));
    } catch {
      this.base64Output.set('');
      this.base64Error.set('Unable to encode input as Base64.');
    }
  }

  decodeBase64(): void {
    this.base64Error.set(null);
    try {
      const binary = atob(this.base64Input().trim());
      const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
      this.base64Output.set(new TextDecoder().decode(bytes));
    } catch {
      this.base64Output.set('');
      this.base64Error.set('Invalid Base64 input.');
    }
  }

  clearBase64(): void {
    this.base64Input.set('');
    this.base64Output.set('');
    this.base64Error.set(null);
  }

  encodeUrl(): void {
    this.urlError.set(null);
    this.urlOutput.set(encodeURIComponent(this.urlInput()));
  }

  decodeUrl(): void {
    this.urlError.set(null);
    try {
      this.urlOutput.set(decodeURIComponent(this.urlInput()));
    } catch {
      this.urlOutput.set('');
      this.urlError.set('Invalid URL-encoded input.');
    }
  }

  clearUrl(): void {
    this.urlInput.set('');
    this.urlOutput.set('');
    this.urlError.set(null);
  }

  formatJson(): void {
    this.jsonError.set(null);
    this.jsonValid.set(false);
    try {
      const parsed = JSON.parse(this.jsonInput());
      this.jsonInput.set(JSON.stringify(parsed, null, 2));
      this.jsonValid.set(true);
    } catch (err) {
      this.jsonError.set(err instanceof Error ? err.message : 'Invalid JSON.');
    }
  }

  minifyJson(): void {
    this.jsonError.set(null);
    this.jsonValid.set(false);
    try {
      const parsed = JSON.parse(this.jsonInput());
      this.jsonInput.set(JSON.stringify(parsed));
      this.jsonValid.set(true);
    } catch (err) {
      this.jsonError.set(err instanceof Error ? err.message : 'Invalid JSON.');
    }
  }

  clearJson(): void {
    this.jsonInput.set('');
    this.jsonError.set(null);
    this.jsonValid.set(false);
  }

  generateUuid(): void {
    this.generatedUuid.set(this.createUuid());
  }

  private createUuid(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  private convertDateInput(raw: string): { result: DateConversionResult | null; error: string | null } {
    const trimmed = raw.trim();
    if (!trimmed) {
      return { result: null, error: null };
    }

    let date: Date;
    if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
      const num = Number(trimmed);
      const ms = Math.abs(num) >= 1e11 ? num : num * 1000;
      date = new Date(ms);
    } else {
      date = new Date(trimmed);
    }

    if (Number.isNaN(date.getTime())) {
      return {
        result: null,
        error: 'Could not parse date. Try an ISO string, date text, or Unix timestamp.',
      };
    }

    return {
      result: {
        unixSeconds: String(Math.floor(date.getTime() / 1000)),
        unixMs: String(date.getTime()),
        iso: date.toISOString(),
        utc: date.toUTCString(),
        local: date.toLocaleString(),
        relative: this.formatRelativeTime(date.getTime()),
      },
      error: null,
    };
  }

  private formatRelativeTime(timestampMs: number): string {
    const diffSeconds = Math.round((timestampMs - Date.now()) / 1000);
    const abs = Math.abs(diffSeconds);
    if (abs < 5) {
      return 'just now';
    }

    const units: Array<{ label: string; seconds: number }> = [
      { label: 'year', seconds: 31536000 },
      { label: 'month', seconds: 2592000 },
      { label: 'day', seconds: 86400 },
      { label: 'hour', seconds: 3600 },
      { label: 'minute', seconds: 60 },
      { label: 'second', seconds: 1 },
    ];

    for (const unit of units) {
      if (abs >= unit.seconds) {
        const value = Math.floor(abs / unit.seconds);
        const plural = value === 1 ? unit.label : `${unit.label}s`;
        return diffSeconds < 0 ? `${value} ${plural} ago` : `in ${value} ${plural}`;
      }
    }

    return 'just now';
  }

  // Browser info actions
  getLocation(): void {
    if (!this.geoSupported) {
      this.geoError.set('Geolocation is not supported in this browser.');
      return;
    }

    this.geoLoading.set(true);
    this.geoError.set(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        this.geo.set(this.mapPosition(position));
        this.geoLoading.set(false);
      },
      (err) => {
        this.geoError.set(this.formatGeoError(err));
        this.geoLoading.set(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }

  toggleWatchLocation(): void {
    if (this.watchingGeo()) {
      this.stopWatchingLocation();
      return;
    }

    if (!this.geoSupported) {
      this.geoError.set('Geolocation is not supported in this browser.');
      return;
    }

    this.geoError.set(null);
    this.geoLoading.set(true);
    this.watchingGeo.set(true);

    this.watchId = navigator.geolocation.watchPosition(
      (position) => {
        this.geo.set(this.mapPosition(position));
        this.geoLoading.set(false);
      },
      (err) => {
        this.geoError.set(this.formatGeoError(err));
        this.geoLoading.set(false);
      },
      { enableHighAccuracy: true, maximumAge: 0 }
    );
  }

  private stopWatchingLocation(): void {
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
    this.watchingGeo.set(false);
  }

  async copyText(text: string, label: string): Promise<void> {
    if (!this.clipboardSupported) {
      this.snackBar.open('Clipboard API is not supported in this browser.', 'Dismiss', { duration: 3000 });
      return;
    }

    try {
      await navigator.clipboard.writeText(text);
      this.snackBar.open(`${label} copied to clipboard`, 'Dismiss', { duration: 2500 });
    } catch {
      this.snackBar.open(`Could not copy ${label.toLowerCase()}`, 'Dismiss', { duration: 3000 });
    }
  }

  async copySnapshot(): Promise<void> {
    const snapshot = {
      capturedAt: new Date().toISOString(),
      geolocation: this.geo(),
      screen: this.screen(),
      browser: this.browser(),
      network: this.network(),
      battery: this.battery(),
      preferences: this.preferences(),
    };
    await this.copyText(JSON.stringify(snapshot, null, 2), 'Browser info JSON');
  }

  async readClipboard(): Promise<void> {
    if (!this.clipboardSupported) {
      this.clipboardError.set('Clipboard API is not supported in this browser.');
      return;
    }

    this.clipboardError.set(null);
    this.clipboardLoading.set(true);
    try {
      const text = await navigator.clipboard.readText();
      this.clipboardText.set(text);
    } catch {
      this.clipboardError.set('Permission denied or clipboard cannot be read in this context.');
    } finally {
      this.clipboardLoading.set(false);
    }
  }

  refreshAll(): void {
    this.screen.set(this.readScreenState());
    this.browser.set(this.readBrowserState());
    this.network.set(this.readNetworkState());
    this.updatePreferencesState();
    this.updateBatteryState();
    void this.initStorageEstimate();
  }

  private mapPosition(position: GeolocationPosition): GeoState {
    const { coords, timestamp } = position;
    return {
      latitude: coords.latitude,
      longitude: coords.longitude,
      accuracy: coords.accuracy,
      altitude: coords.altitude,
      altitudeAccuracy: coords.altitudeAccuracy,
      heading: coords.heading,
      speed: coords.speed,
      timestamp,
    };
  }

  private formatGeoError(err: GeolocationPositionError): string {
    switch (err.code) {
      case err.PERMISSION_DENIED:
        return 'Location permission denied.';
      case err.POSITION_UNAVAILABLE:
        return 'Location information is unavailable.';
      case err.TIMEOUT:
        return 'Location request timed out.';
      default:
        return err.message || 'Unable to retrieve location.';
    }
  }

  private readScreenState(): ScreenState {
    return {
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      screenWidth: window.screen.width,
      screenHeight: window.screen.height,
      availWidth: window.screen.availWidth,
      availHeight: window.screen.availHeight,
      devicePixelRatio: window.devicePixelRatio || 1,
      colorDepth: window.screen.colorDepth,
      orientation: window.screen.orientation?.type ?? 'unknown',
    };
  }

  private readBrowserState(): BrowserState {
    const nav = navigator as NavigatorWithExtras;
    return {
      userAgent: navigator.userAgent,
      language: navigator.language,
      languages: navigator.languages?.join(', ') || navigator.language,
      platform: navigator.platform || 'unknown',
      cookieEnabled: navigator.cookieEnabled,
      doNotTrack: navigator.doNotTrack ?? 'unspecified',
      hardwareConcurrency: navigator.hardwareConcurrency ?? null,
      deviceMemory: nav.deviceMemory ?? null,
      maxTouchPoints: navigator.maxTouchPoints ?? 0,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      isOnline: navigator.onLine,
    };
  }

  private readNetworkState(): NetworkState {
    const nav = navigator as NavigatorWithExtras;
    const conn = nav.connection;
    if (!conn) {
      return {
        supported: false,
        effectiveType: 'N/A',
        downlink: null,
        rtt: null,
        saveData: null,
      };
    }

    return {
      supported: true,
      effectiveType: conn.effectiveType ?? 'unknown',
      downlink: conn.downlink ?? null,
      rtt: conn.rtt ?? null,
      saveData: conn.saveData ?? null,
    };
  }

  private async initBattery(): Promise<void> {
    const nav = navigator as NavigatorWithExtras;
    if (typeof nav.getBattery !== 'function') {
      return;
    }

    this.batteryLoading.set(true);
    try {
      this.batteryManager = await nav.getBattery();
      this.updateBatteryState();
      this.batteryManager.addEventListener('levelchange', this.handleBatteryChange);
      this.batteryManager.addEventListener('chargingchange', this.handleBatteryChange);
      this.batteryManager.addEventListener('chargingtimechange', this.handleBatteryChange);
      this.batteryManager.addEventListener('dischargingtimechange', this.handleBatteryChange);
    } catch {
      // Battery API unavailable or blocked in this context
    } finally {
      this.batteryLoading.set(false);
    }
  }

  private updateBatteryState(): void {
    if (!this.batteryManager) {
      return;
    }
    this.battery.set({
      supported: true,
      level: Math.round(this.batteryManager.level * 100),
      charging: this.batteryManager.charging,
      chargingTime: Number.isFinite(this.batteryManager.chargingTime) ? this.batteryManager.chargingTime : null,
      dischargingTime: Number.isFinite(this.batteryManager.dischargingTime) ? this.batteryManager.dischargingTime : null,
    });
  }

  private updatePreferencesState(): void {
    const isDark = this.colorSchemeQuery?.matches ?? false;
    const reducedMotion = this.reducedMotionQuery?.matches ?? false;
    this.preferences.update((state) => ({
      ...state,
      colorScheme: this.colorSchemeQuery ? (isDark ? 'dark' : 'light') : 'unknown',
      reducedMotion,
    }));
  }

  private async initStorageEstimate(): Promise<void> {
    if (!navigator.storage?.estimate) {
      return;
    }

    this.storageLoading.set(true);
    try {
      const estimate = await navigator.storage.estimate();
      const usageMb = estimate.usage !== undefined ? (estimate.usage / (1024 * 1024)).toFixed(2) : null;
      const quotaMb = estimate.quota !== undefined ? (estimate.quota / (1024 * 1024)).toFixed(0) : null;
      this.preferences.update((state) => ({
        ...state,
        storageSupported: true,
        storageUsageMb: usageMb,
        storageQuotaMb: quotaMb,
      }));
    } catch {
      // Storage estimate unavailable
    } finally {
      this.storageLoading.set(false);
    }
  }
}
