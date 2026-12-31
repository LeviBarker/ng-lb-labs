import {
  DailyWeather,
  buildBurnPlan,
  describeWeatherCode,
  evaluateHourIntensity,
  formatHourLabel,
} from './wood-burning.logic';

function makeWeather(overrides: Partial<DailyWeather> & { hourlyTemps?: number[] } = {}): DailyWeather {
  const temps = overrides.hourlyTemps ?? Array.from({ length: 24 }, () => 34);
  const hourly = temps.map((temp, hour) => ({
    time: `2026-12-30T${String(hour).padStart(2, '0')}:00`,
    hourLabel: formatHourLabel(`2026-12-30T${String(hour).padStart(2, '0')}:00`),
    temperatureF: temp,
    apparentTemperatureF: temp - 2,
    humidityPercent: overrides.humidityPercent ?? 55,
    windSpeedMph: overrides.windSpeedMph ?? 8,
    windGustsMph: overrides.windGustsMph ?? 12,
    weatherCode: overrides.weatherCode ?? 3,
  }));

  return {
    locationLabel: overrides.locationLabel ?? 'Portland, OR 97201',
    latitude: 45.52,
    longitude: -122.68,
    timezone: 'America/Los_Angeles',
    currentTempF: overrides.currentTempF ?? temps[12],
    apparentTempF: overrides.apparentTempF ?? temps[12] - 2,
    humidityPercent: overrides.humidityPercent ?? 55,
    windSpeedMph: overrides.windSpeedMph ?? 8,
    windGustsMph: overrides.windGustsMph ?? 12,
    surfacePressureHpa: 1015,
    weatherCode: overrides.weatherCode ?? 3,
    conditionLabel: describeWeatherCode(overrides.weatherCode ?? 3),
    highTempF: overrides.highTempF ?? Math.max(...temps),
    lowTempF: overrides.lowTempF ?? Math.min(...temps),
    sunrise: '2026-12-30T07:50',
    sunset: '2026-12-30T16:35',
    hourly,
  };
}

describe('wood-burning.logic', () => {
  it('formats ISO local hours into 12-hour labels', () => {
    expect(formatHourLabel('2026-12-30T00:00')).toBe('12 AM');
    expect(formatHourLabel('2026-12-30T09:00')).toBe('9 AM');
    expect(formatHourLabel('2026-12-30T12:00')).toBe('12 PM');
    expect(formatHourLabel('2026-12-30T19:00')).toBe('7 PM');
  });

  it('evaluates intensity thresholds properly', () => {
    expect(evaluateHourIntensity(65, 65)).toBe('skip');
    expect(evaluateHourIntensity(54, 52)).toBe('flash');
    expect(evaluateHourIntensity(44, 42)).toBe('light');
    expect(evaluateHourIntensity(32, 29)).toBe('medium');
    expect(evaluateHourIntensity(18, 12)).toBe('high');
  });

  it('recommends skipping on mild days', () => {
    const plan = buildBurnPlan(
      makeWeather({
        hourlyTemps: Array.from({ length: 24 }, () => 68),
        lowTempF: 64,
        highTempF: 74,
        currentTempF: 70,
      })
    );

    expect(plan.shouldBurn).toBeFalse();
    expect(plan.intensity).toBe('skip');
    expect(plan.burnHoursCount).toBe(0);
    expect(plan.stoveTopTempRangeF).toBe('Cold stove');
  });

  it('recommends a short flash fire on cool shoulder-season days', () => {
    const plan = buildBurnPlan(
      makeWeather({
        hourlyTemps: Array.from({ length: 24 }, (_, h) => (h < 3 ? 52 : 62)),
        lowTempF: 52,
        highTempF: 64,
        currentTempF: 58,
      })
    );

    expect(plan.shouldBurn).toBeTrue();
    expect(plan.intensity).toBe('flash');
    expect(plan.durationLabel).toContain('1.5');
    expect(plan.stoveTopTempRangeF).toContain('400');
  });

  it('recommends steady medium burn for cold days', () => {
    const plan = buildBurnPlan(
      makeWeather({
        hourlyTemps: Array.from({ length: 24 }, (_, h) => (h >= 11 && h <= 16 ? 42 : 30)),
        lowTempF: 30,
        highTempF: 42,
        currentTempF: 35,
      })
    );

    expect(plan.shouldBurn).toBeTrue();
    expect(plan.intensity).toBe('medium');
    expect(plan.stoveTopTempRangeF).toBe('500 – 600 °F');
    expect(plan.recommendedWindow).toBeTruthy();
  });

  it('recommends high intensity for deep cold and flags high wind gusts', () => {
    const plan = buildBurnPlan(
      makeWeather({
        hourlyTemps: Array.from({ length: 24 }, () => 18),
        lowTempF: 15,
        highTempF: 24,
        currentTempF: 18,
        windSpeedMph: 18,
        windGustsMph: 30,
      })
    );

    expect(plan.shouldBurn).toBeTrue();
    expect(plan.intensity).toBe('high');
    expect(plan.recommendedWindow).toContain('All day');
    expect(plan.advisories.some((a) => a.includes('wind gusts'))).toBeTrue();
  });

  it('flags sluggish draft on calm, humid startup conditions', () => {
    const plan = buildBurnPlan(
      makeWeather({
        windSpeedMph: 2,
        windGustsMph: 4,
        humidityPercent: 88,
        weatherCode: 45,
      })
    );

    expect(plan.advisories.some((a) => a.includes('Calm winds'))).toBeTrue();
    expect(plan.advisories.some((a) => a.includes('High humidity'))).toBeTrue();
  });
});
