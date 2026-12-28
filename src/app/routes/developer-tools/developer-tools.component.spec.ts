import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DeveloperToolsComponent } from './developer-tools.component';

describe('DeveloperToolsComponent', () => {
  let component: DeveloperToolsComponent;
  let fixture: ComponentFixture<DeveloperToolsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DeveloperToolsComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(DeveloperToolsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render the Developer Tools heading and shared Material back button', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Developer Tools');
    expect(compiled.querySelector('app-back-button a.lab-back-button')).toBeTruthy();
  });

  it('should convert Unix seconds, Unix ms, and ISO strings in Date Converter', () => {
    component.dateInput.set('1700000000');
    let converted = component.dateConversion();
    expect(converted.error).toBeNull();
    expect(converted.result?.unixSeconds).toBe('1700000000');
    expect(converted.result?.unixMs).toBe('1700000000000');
    expect(converted.result?.iso).toBe('2023-11-14T22:13:20.000Z');

    component.dateInput.set('1700000000000');
    converted = component.dateConversion();
    expect(converted.result?.unixSeconds).toBe('1700000000');

    component.dateInput.set('2026-01-15T12:00:00.000Z');
    converted = component.dateConversion();
    expect(converted.error).toBeNull();
    expect(converted.result?.iso).toBe('2026-01-15T12:00:00.000Z');

    component.dateInput.set('not-a-real-date');
    converted = component.dateConversion();
    expect(converted.result).toBeNull();
    expect(converted.error).toBeTruthy();
  });

  it('should encode and decode UTF-8 Base64 values', () => {
    component.base64Input.set('Hello labs');
    component.encodeBase64();
    expect(component.base64Error()).toBeNull();
    expect(component.base64Output()).toBe('SGVsbG8gbGFicw==');

    component.base64Input.set('SGVsbG8gbGFicw==');
    component.decodeBase64();
    expect(component.base64Error()).toBeNull();
    expect(component.base64Output()).toBe('Hello labs');
  });

  it('should encode and decode URL values', () => {
    component.urlInput.set('hello world?a=1&b=2');
    component.encodeUrl();
    expect(component.urlOutput()).toBe('hello%20world%3Fa%3D1%26b%3D2');

    component.urlInput.set('hello%20world%3Fa%3D1%26b%3D2');
    component.decodeUrl();
    expect(component.urlError()).toBeNull();
    expect(component.urlOutput()).toBe('hello world?a=1&b=2');
  });

  it('should format, minify, and validate JSON', () => {
    component.jsonInput.set('{"a":1,"b":[2,3]}');
    component.formatJson();
    expect(component.jsonValid()).toBeTrue();
    expect(component.jsonError()).toBeNull();
    expect(component.jsonInput()).toContain('\n  "a": 1');

    component.minifyJson();
    expect(component.jsonInput()).toBe('{"a":1,"b":[2,3]}');

    component.jsonInput.set('{invalid');
    component.formatJson();
    expect(component.jsonValid()).toBeFalse();
    expect(component.jsonError()).toBeTruthy();
  });

  it('should generate a valid v4 UUID', () => {
    const first = component.generatedUuid();
    component.generateUuid();
    const second = component.generatedUuid();
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    expect(first).toMatch(uuidPattern);
    expect(second).toMatch(uuidPattern);
  });

  it('should populate screen and browser info signals on init', () => {
    expect(component.screen().viewportWidth).toBeGreaterThan(0);
    expect(component.screen().viewportHeight).toBeGreaterThan(0);
    expect(component.browser().userAgent).toBe(navigator.userAgent);
    expect(component.browser().language).toBe(navigator.language);
  });

  it('should refresh screen dimensions when refreshAll is called', () => {
    component.screen.set({
      ...component.screen(),
      viewportWidth: 0,
    });

    component.refreshAll();

    expect(component.screen().viewportWidth).toBe(window.innerWidth);
  });
});
