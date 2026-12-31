export type BurnIntensity = 'skip' | 'flash' | 'light' | 'medium' | 'high';

export interface HourlyWeather {
  time: string; // ISO local datetime string from Open-Meteo, e.g. "2026-12-30T14:00"
  hourLabel: string; // e.g. "2 PM"
  temperatureF: number;
  apparentTemperatureF: number;
  humidityPercent: number;
  windSpeedMph: number;
  windGustsMph: number;
  weatherCode: number;
}

export interface DailyWeather {
  locationLabel: string;
  latitude: number;
  longitude: number;
  timezone: string;
  currentTempF: number;
  apparentTempF: number;
  humidityPercent: number;
  windSpeedMph: number;
  windGustsMph: number;
  surfacePressureHpa: number;
  weatherCode: number;
  conditionLabel: string;
  highTempF: number;
  lowTempF: number;
  sunrise: string;
  sunset: string;
  hourly: HourlyWeather[];
}

export interface HourlyBurnGuidance {
  time: string;
  hourLabel: string;
  temperatureF: number;
  windSpeedMph: number;
  intensity: BurnIntensity;
  intensityLabel: string;
}

export interface BurnPlan {
  shouldBurn: boolean;
  intensity: BurnIntensity;
  intensityLabel: string;
  verdictHeadline: string;
  verdictSummary: string;
  recommendedWindow: string;
  durationLabel: string;
  stoveTopTempRangeF: string;
  flueTempRangeF: string;
  draftNote: string;
  advisories: string[];
  tips: string[];
  hourlyPlan: HourlyBurnGuidance[];
  burnHoursCount: number;
}

export function formatHourLabel(isoLocal: string): string {
  const match = isoLocal.match(/T(\d{2}):/);
  if (!match) {
    return isoLocal;
  }
  const hour24 = Number.parseInt(match[1], 10);
  if (hour24 === 0) return '12 AM';
  if (hour24 === 12) return '12 PM';
  return hour24 < 12 ? `${hour24} AM` : `${hour24 - 12} PM`;
}

export function describeWeatherCode(code: number): string {
  if (code === 0) return 'Clear';
  if (code <= 3) return 'Partly cloudy';
  if (code === 45 || code === 48) return 'Foggy';
  if (code >= 51 && code <= 57) return 'Drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snow';
  if (code >= 80 && code <= 82) return 'Rain showers';
  if (code >= 85 && code <= 86) return 'Snow showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Variable';
}

export function evaluateHourIntensity(tempF: number, apparentTempF: number): BurnIntensity {
  const effective = Math.min(tempF, apparentTempF + 2);
  if (effective >= 58) return 'skip';
  if (effective >= 49) return 'flash';
  if (effective >= 39) return 'light';
  if (effective >= 26) return 'medium';
  return 'high';
}

export function getIntensityLabel(intensity: BurnIntensity): string {
  switch (intensity) {
    case 'skip':
      return 'Off';
    case 'flash':
      return 'Flash';
    case 'light':
      return 'Light';
    case 'medium':
      return 'Medium';
    case 'high':
      return 'High';
  }
}

function findPrimaryWindow(hourlyPlan: HourlyBurnGuidance[]): string {
  const burnIndices = hourlyPlan
    .map((h, i) => (h.intensity !== 'skip' ? i : -1))
    .filter((i) => i >= 0);

  if (burnIndices.length === 0) {
    return 'No burn window needed today';
  }

  if (burnIndices.length >= 20) {
    return 'All day (continuous cycling)';
  }

  // Find longest contiguous run of burn hours
  let bestStart = burnIndices[0];
  let bestEnd = burnIndices[0];
  let curStart = burnIndices[0];
  let curEnd = burnIndices[0];

  for (let i = 1; i < burnIndices.length; i++) {
    if (burnIndices[i] === curEnd + 1) {
      curEnd = burnIndices[i];
    } else {
      if (curEnd - curStart > bestEnd - bestStart) {
        bestStart = curStart;
        bestEnd = curEnd;
      }
      curStart = burnIndices[i];
      curEnd = burnIndices[i];
    }
  }
  if (curEnd - curStart > bestEnd - bestStart) {
    bestStart = curStart;
    bestEnd = curEnd;
  }

  const startLabel = hourlyPlan[bestStart].hourLabel;
  const endHour = hourlyPlan[Math.min(bestEnd + 1, hourlyPlan.length - 1)].hourLabel;
  const extraRuns = burnIndices.length > bestEnd - bestStart + 1;
  return extraRuns ? `${startLabel} – ${endHour} (primary)` : `${startLabel} – ${endHour}`;
}

export function buildBurnPlan(weather: DailyWeather): BurnPlan {
  const hourlyPlan: HourlyBurnGuidance[] = weather.hourly.map((hour) => {
    const intensity = evaluateHourIntensity(hour.temperatureF, hour.apparentTemperatureF);
    return {
      time: hour.time,
      hourLabel: hour.hourLabel,
      temperatureF: Math.round(hour.temperatureF),
      windSpeedMph: Math.round(hour.windSpeedMph),
      intensity,
      intensityLabel: getIntensityLabel(intensity),
    };
  });

  const burnHoursCount = hourlyPlan.filter((h) => h.intensity !== 'skip').length;
  const avgLow = Math.min(weather.lowTempF, weather.currentTempF);
  const maxGust = Math.max(
    weather.windGustsMph,
    ...weather.hourly.map((h) => h.windGustsMph)
  );
  const avgHumidity =
    weather.hourly.length > 0
      ? weather.hourly.reduce((sum, h) => sum + h.humidityPercent, 0) / weather.hourly.length
      : weather.humidityPercent;

  const advisories: string[] = [];
  let draftNote = 'Normal draft expected for lighting and steady burning.';

  if (maxGust >= 25) {
    advisories.push(
      `Strong wind gusts up to ${Math.round(maxGust)} mph — watch for over-drafting or sudden downdrafts. Keep primary air dialed slightly lower.`
    );
    draftNote = 'Gusty draft: avoid wide-open air settings once established.';
  } else if (maxGust >= 16) {
    advisories.push(
      `Breezy gusts (${Math.round(maxGust)} mph) can pull air harder through the chimney; expect slightly faster wood consumption.`
    );
    draftNote = 'Stronger-than-normal draft during gusts.';
  } else if (weather.windSpeedMph <= 4) {
    advisories.push(
      'Calm winds today — pre-warm the flue with kindling or a top-down fire to prevent smoke spillback on startup.'
    );
    draftNote = 'Gentle/sluggish draft at startup.';
  }

  if (avgHumidity >= 80 || weather.weatherCode === 45 || weather.weatherCode === 48) {
    advisories.push(
      `High humidity (${Math.round(avgHumidity)}%) makes cold-flue startups smokier. Use very dry kindling and crack a window briefly while lighting.`
    );
  }

  if (weather.lowTempF >= 62 && burnHoursCount === 0) {
    return {
      shouldBurn: false,
      intensity: 'skip',
      intensityLabel: 'Skip Today',
      verdictHeadline: 'No wood stove burn needed today',
      verdictSummary: `Mild forecast (${Math.round(weather.lowTempF)}°F – ${Math.round(weather.highTempF)}°F). Burning in mild weather risks overheating the house and forces slow, creosote-heavy smoldering.`,
      recommendedWindow: 'None recommended',
      durationLabel: '0 hours',
      stoveTopTempRangeF: 'Cold stove',
      flueTempRangeF: 'N/A',
      draftNote,
      advisories,
      tips: [
        'Use this mild day to inspect door gaskets, empty excess ash (keep ~1 inch bed), or check firewood moisture.',
        'If you feel a brief chill, rely on a sweater or quick passive solar warmth before lighting the stove.',
      ],
      hourlyPlan,
      burnHoursCount,
    };
  }

  if (avgLow >= 50 || burnHoursCount <= 3) {
    return {
      shouldBurn: true,
      intensity: 'flash',
      intensityLabel: 'Flash Fire',
      verdictHeadline: 'One quick, hot flash fire if chilly',
      verdictSummary: `Cool shoulder-season weather (${Math.round(weather.lowTempF)}°F – ${Math.round(weather.highTempF)}°F). A short hot fire takes off the chill without building up creosote.`,
      recommendedWindow: findPrimaryWindow(hourlyPlan),
      durationLabel: '1.5 – 2.5 hours',
      stoveTopTempRangeF: '400 – 500 °F',
      flueTempRangeF: '250 – 375 °F',
      draftNote,
      advisories,
      tips: [
        'Load small, dry splits (top-down start) and let them burn bright instead of choking the air down.',
        'Let the fire burn down to coals completely rather than reloading for a slow overnight smolder.',
      ],
      hourlyPlan,
      burnHoursCount,
    };
  }

  if (avgLow >= 38) {
    return {
      shouldBurn: true,
      intensity: 'light',
      intensityLabel: 'Light–Medium',
      verdictHeadline: 'Light evening or morning burn',
      verdictSummary: `Crisp temperatures dipping to ${Math.round(weather.lowTempF)}°F. Focus heat during the coolest hours and skip burning during the warmer afternoon.`,
      recommendedWindow: findPrimaryWindow(hourlyPlan),
      durationLabel: '3 – 6 hours',
      stoveTopTempRangeF: '450 – 550 °F',
      flueTempRangeF: '275 – 400 °F',
      draftNote,
      advisories,
      tips: [
        'Burn 1–2 small-to-medium loads of seasoned hardwood (< 20% moisture) and avoid long low-air smolders.',
        'Let midday warmth hold the house; light up again after sunset when temps drop.',
      ],
      hourlyPlan,
      burnHoursCount,
    };
  }

  if (avgLow >= 24) {
    return {
      shouldBurn: true,
      intensity: 'medium',
      intensityLabel: 'Steady Medium',
      verdictHeadline: 'Steady evening-to-morning burn',
      verdictSummary: `Cold day with a low near ${Math.round(weather.lowTempF)}°F. Maintain a clean, steady medium burn with a full reload before bed.`,
      recommendedWindow: findPrimaryWindow(hourlyPlan),
      durationLabel: '8 – 12 hours',
      stoveTopTempRangeF: '500 – 600 °F',
      flueTempRangeF: '300 – 450 °F',
      draftNote,
      advisories,
      tips: [
        'Establish a brisk fire for 15–20 minutes after every reload before throttling primary air to your steady setting.',
        'Rake hot coals forward before adding larger overnight splits so they catch evenly.',
      ],
      hourlyPlan,
      burnHoursCount,
    };
  }

  return {
    shouldBurn: true,
    intensity: 'high',
    intensityLabel: 'High Intensity',
    verdictHeadline: 'Full-capacity cold-weather burn',
    verdictSummary: `Deep cold forecast (low near ${Math.round(weather.lowTempF)}°F). Run steady hot cycles around the clock while staying safely below your stove's overfire limit.`,
    recommendedWindow: findPrimaryWindow(hourlyPlan),
    durationLabel: '14 – 24 hours (cycled)',
    stoveTopTempRangeF: '550 – 650 °F',
    flueTempRangeF: '325 – 475 °F',
    draftNote,
    advisories,
    tips: [
      'Use dense, well-seasoned hardwood for maximum BTU output and longest reload intervals.',
      'Never exceed ~700 °F stove-top temp (check your manual for exact overfire limits) and keep the hearth clear.',
      'Verify carbon monoxide and smoke detectors are working during sustained multi-hour burns.',
    ],
    hourlyPlan,
    burnHoursCount,
  };
}
