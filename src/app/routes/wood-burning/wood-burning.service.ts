import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  DailyWeather,
  HourlyWeather,
  describeWeatherCode,
  formatHourLabel,
} from './wood-burning.logic';

interface ZippopotamResponse {
  places?: Array<{
    'place name': string;
    'state abbreviation': string;
    latitude: string;
    longitude: string;
  }>;
}

interface ReverseGeocodeResponse {
  city?: string;
  locality?: string;
  principalSubdivisionCode?: string;
}

interface OpenMeteoResponse {
  timezone: string;
  current: {
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
    wind_gusts_10m: number;
    surface_pressure: number;
    weather_code: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    apparent_temperature: number[];
    relative_humidity_2m: number[];
    wind_speed_10m: number[];
    wind_gusts_10m: number[];
    weather_code: number[];
  };
  daily: {
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    sunrise: string[];
    sunset: string[];
  };
}

export interface ResolvedLocation {
  latitude: number;
  longitude: number;
  label: string;
}

@Injectable({ providedIn: 'root' })
export class WoodBurningService {
  private readonly http = inject(HttpClient);

  async resolveZipCode(zip: string): Promise<ResolvedLocation> {
    const cleaned = zip.trim();
    if (!/^\d{5}$/.test(cleaned)) {
      throw new Error('Please enter a valid 5-digit US zip code.');
    }

    const url = `https://api.zippopotam.us/us/${encodeURIComponent(cleaned)}`;
    let response: ZippopotamResponse;
    try {
      response = await firstValueFrom(this.http.get<ZippopotamResponse>(url));
    } catch {
      throw new Error(`Could not find US zip code "${cleaned}".`);
    }

    const place = response.places?.[0];
    if (!place) {
      throw new Error(`No location found for zip code "${cleaned}".`);
    }

    return {
      latitude: Number.parseFloat(place.latitude),
      longitude: Number.parseFloat(place.longitude),
      label: `${place['place name']}, ${place['state abbreviation']} ${cleaned}`,
    };
  }

  async resolveCoordinatesLabel(latitude: number, longitude: number): Promise<string> {
    try {
      const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`;
      const response = await firstValueFrom(this.http.get<ReverseGeocodeResponse>(url));
      const city = response.city || response.locality;
      const state = response.principalSubdivisionCode?.split('-')[1];
      if (city && state) {
        return `${city}, ${state}`;
      }
      if (city) {
        return city;
      }
    } catch {
      // Fall back to formatted coordinates below
    }
    return `${latitude.toFixed(2)}°N, ${Math.abs(longitude).toFixed(2)}°${longitude >= 0 ? 'E' : 'W'}`;
  }

  async fetchDailyWeather(location: ResolvedLocation): Promise<DailyWeather> {
    const params = new URLSearchParams({
      latitude: location.latitude.toString(),
      longitude: location.longitude.toString(),
      current:
        'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,surface_pressure,weather_code',
      hourly:
        'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,weather_code',
      daily: 'temperature_2m_max,temperature_2m_min,sunrise,sunset',
      temperature_unit: 'fahrenheit',
      wind_speed_unit: 'mph',
      timezone: 'auto',
      forecast_days: '1',
    });

    const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
    const data = await firstValueFrom(this.http.get<OpenMeteoResponse>(url));

    const hourly: HourlyWeather[] = data.hourly.time.map((time, idx) => ({
      time,
      hourLabel: formatHourLabel(time),
      temperatureF: data.hourly.temperature_2m[idx] ?? data.current.temperature_2m,
      apparentTemperatureF: data.hourly.apparent_temperature[idx] ?? data.current.apparent_temperature,
      humidityPercent: data.hourly.relative_humidity_2m[idx] ?? data.current.relative_humidity_2m,
      windSpeedMph: data.hourly.wind_speed_10m[idx] ?? data.current.wind_speed_10m,
      windGustsMph: data.hourly.wind_gusts_10m[idx] ?? data.current.wind_gusts_10m,
      weatherCode: data.hourly.weather_code[idx] ?? data.current.weather_code,
    }));

    return {
      locationLabel: location.label,
      latitude: location.latitude,
      longitude: location.longitude,
      timezone: data.timezone,
      currentTempF: data.current.temperature_2m,
      apparentTempF: data.current.apparent_temperature,
      humidityPercent: data.current.relative_humidity_2m,
      windSpeedMph: data.current.wind_speed_10m,
      windGustsMph: data.current.wind_gusts_10m,
      surfacePressureHpa: data.current.surface_pressure,
      weatherCode: data.current.weather_code,
      conditionLabel: describeWeatherCode(data.current.weather_code),
      highTempF: data.daily.temperature_2m_max[0] ?? data.current.temperature_2m,
      lowTempF: data.daily.temperature_2m_min[0] ?? data.current.temperature_2m,
      sunrise: data.daily.sunrise[0] ?? '',
      sunset: data.daily.sunset[0] ?? '',
      hourly,
    };
  }
}
