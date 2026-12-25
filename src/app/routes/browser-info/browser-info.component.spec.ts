import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BrowserInfoComponent } from './browser-info.component';

describe('BrowserInfoComponent', () => {
  let component: BrowserInfoComponent;
  let fixture: ComponentFixture<BrowserInfoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BrowserInfoComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(BrowserInfoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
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
