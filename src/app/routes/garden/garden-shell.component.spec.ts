import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { GardenShellComponent } from './garden-shell.component';
import { GardenStoreService } from './services/garden-store.service';

describe('GardenShellComponent', () => {
  let fixture: ComponentFixture<GardenShellComponent>;
  let syncing: ReturnType<typeof signal<boolean>>;
  let isCloudActive: ReturnType<typeof signal<boolean>>;

  beforeEach(async () => {
    syncing = signal(false);
    isCloudActive = signal(false);

    await TestBed.configureTestingModule({
      imports: [GardenShellComponent],
      providers: [
        provideRouter([]),
        {
          provide: GardenStoreService,
          useValue: {
            syncing,
            isCloudActive,
            stats: signal({ dueToday: 0 }),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(GardenShellComponent);
    fixture.detectChanges();
  });

  it('should show loading progress bar and spinner while syncing', () => {
    syncing.set(true);
    isCloudActive.set(true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('mat-progress-bar')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('mat-progress-spinner')).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Syncing…');
  });

  it('should show Cloud Sync without loading indicators when synced and signed in', () => {
    syncing.set(false);
    isCloudActive.set(true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('mat-progress-bar')).toBeFalsy();
    expect(fixture.nativeElement.querySelector('mat-progress-spinner')).toBeFalsy();
    expect(fixture.nativeElement.textContent).toContain('Cloud Sync');
  });

  it('should show Sign in required when signed out and not syncing', () => {
    syncing.set(false);
    isCloudActive.set(false);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('mat-progress-bar')).toBeFalsy();
    expect(fixture.nativeElement.textContent).toContain('Sign in required');
    expect(fixture.nativeElement.textContent).not.toContain('Local Sync');
  });
});
