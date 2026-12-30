import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButton, MatIconButton } from '@angular/material/button';
import {
  MatCard,
  MatCardContent,
  MatCardHeader,
  MatCardSubtitle,
  MatCardTitle,
} from '@angular/material/card';
import { MatFormField, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { BackButtonComponent } from '../../ui/back-button/back-button.component';
import { BurnPlan, DailyWeather, buildBurnPlan } from './wood-burning.logic';
import { WoodBurningService } from './wood-burning.service';

@Component({
  selector: 'app-wood-burning',
  standalone: true,
  imports: [
    FormsModule,
    BackButtonComponent,
    MatButton,
    MatIconButton,
    MatCard,
    MatCardContent,
    MatCardHeader,
    MatCardSubtitle,
    MatCardTitle,
    MatFormField,
    MatLabel,
    MatSuffix,
    MatInput,
    MatIcon,
    MatProgressSpinner,
  ],
  templateUrl: './wood-burning.component.html',
  styleUrl: './wood-burning.component.css',
})
export class WoodBurningComponent {
  private readonly weatherService = inject(WoodBurningService);

  readonly zipCode = signal('');
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly weather = signal<DailyWeather | null>(null);

  readonly burnPlan = computed<BurnPlan | null>(() => {
    const current = this.weather();
    return current ? buildBurnPlan(current) : null;
  });

  readonly currentTempDisplay = computed(() => {
    const w = this.weather();
    return w ? `${Math.round(w.currentTempF)}°F` : '';
  });

  readonly rangeDisplay = computed(() => {
    const w = this.weather();
    return w ? `${Math.round(w.lowTempF)}°F / ${Math.round(w.highTempF)}°F` : '';
  });

  async useZipCode(): Promise<void> {
    const zip = this.zipCode().trim();
    if (!/^\d{5}$/.test(zip)) {
      this.errorMessage.set('Please enter a valid 5-digit US zip code.');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      const location = await this.weatherService.resolveZipCode(zip);
      const forecast = await this.weatherService.fetchDailyWeather(location);
      this.weather.set(forecast);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to fetch weather for that zip code.';
      this.errorMessage.set(message);
    } finally {
      this.loading.set(false);
    }
  }

  async useBrowserLocation(): Promise<void> {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      this.errorMessage.set('Browser location is not supported on this device. Enter a zip code instead.');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 300000,
        });
      });

      const { latitude, longitude } = position.coords;
      const label = await this.weatherService.resolveCoordinatesLabel(latitude, longitude);
      const forecast = await this.weatherService.fetchDailyWeather({
        latitude,
        longitude,
        label,
      });
      this.weather.set(forecast);
    } catch (err) {
      const geoCode =
        err && typeof err === 'object' && 'code' in err ? (err as { code: number }).code : null;
      if (geoCode === 1) {
        this.errorMessage.set('Location permission denied. Enter a 5-digit US zip code instead.');
      } else if (geoCode === 2 || geoCode === 3) {
        this.errorMessage.set('Could not determine your location right now. Try entering a zip code.');
      } else {
        this.errorMessage.set(
          err instanceof Error ? err.message : 'Could not fetch weather for your location.'
        );
      }
    } finally {
      this.loading.set(false);
    }
  }

  clear(): void {
    this.weather.set(null);
    this.errorMessage.set(null);
  }
}
