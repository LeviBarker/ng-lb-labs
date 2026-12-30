import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { WoodBurningComponent } from './wood-burning.component';
import { DailyWeather } from './wood-burning.logic';
import { WoodBurningService } from './wood-burning.service';

const MOCK_WEATHER: DailyWeather = {
  locationLabel: 'Burlington, VT 05401',
  latitude: 44.48,
  longitude: -73.21,
  timezone: 'America/New_York',
  currentTempF: 28,
  apparentTempF: 21,
  humidityPercent: 60,
  windSpeedMph: 10,
  windGustsMph: 15,
  surfacePressureHpa: 1018,
  weatherCode: 3,
  conditionLabel: 'Partly cloudy',
  highTempF: 36,
  lowTempF: 22,
  sunrise: '2026-12-30T07:25',
  sunset: '2026-12-30T16:20',
  hourly: Array.from({ length: 24 }, (_, hour) => ({
    time: `2026-12-30T${String(hour).padStart(2, '0')}:00`,
    hourLabel: hour === 0 ? '12 AM' : hour < 12 ? `${hour} AM` : hour === 12 ? '12 PM' : `${hour - 12} PM`,
    temperatureF: hour >= 12 && hour <= 15 ? 36 : 25,
    apparentTemperatureF: hour >= 12 && hour <= 15 ? 30 : 19,
    humidityPercent: 60,
    windSpeedMph: 10,
    windGustsMph: 15,
    weatherCode: 3,
  })),
};

describe('WoodBurningComponent', () => {
  let component: WoodBurningComponent;
  let fixture: ComponentFixture<WoodBurningComponent>;
  let serviceSpy: jasmine.SpyObj<WoodBurningService>;

  beforeEach(async () => {
    serviceSpy = jasmine.createSpyObj<WoodBurningService>('WoodBurningService', [
      'resolveZipCode',
      'resolveCoordinatesLabel',
      'fetchDailyWeather',
    ]);

    await TestBed.configureTestingModule({
      imports: [WoodBurningComponent],
      providers: [
        provideRouter([]),
        { provide: WoodBurningService, useValue: serviceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(WoodBurningComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('shows validation error for invalid zip code without calling service', async () => {
    component.zipCode.set('123');
    await component.useZipCode();
    fixture.detectChanges();

    expect(serviceSpy.resolveZipCode).not.toHaveBeenCalled();
    expect(component.errorMessage()).toContain('5-digit US zip code');
  });

  it('loads weather and renders burn guidance for a valid zip code', async () => {
    serviceSpy.resolveZipCode.and.resolveTo({
      latitude: 44.48,
      longitude: -73.21,
      label: 'Burlington, VT 05401',
    });
    serviceSpy.fetchDailyWeather.and.resolveTo(MOCK_WEATHER);

    component.zipCode.set('05401');
    await component.useZipCode();
    fixture.detectChanges();

    expect(serviceSpy.resolveZipCode).toHaveBeenCalledWith('05401');
    expect(component.weather()?.locationLabel).toBe('Burlington, VT 05401');
    expect(component.burnPlan()?.shouldBurn).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain('Burlington, VT 05401');
    expect(fixture.nativeElement.textContent).toContain("Today's Hourly Burn Guide");
  });

  it('surfaces service errors cleanly', async () => {
    serviceSpy.resolveZipCode.and.rejectWith(new Error('Could not find US zip code "99999".'));

    component.zipCode.set('99999');
    await component.useZipCode();
    fixture.detectChanges();

    expect(component.errorMessage()).toContain('99999');
    expect(component.weather()).toBeNull();
  });
});
