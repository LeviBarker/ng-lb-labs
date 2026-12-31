import { ComponentFixture, TestBed } from '@angular/core/testing';
import { User } from '@angular/fire/auth';
import { patchState } from '@ngrx/signals';
import { LoginStore } from '../../slices/login/login.store';

import { HomeComponent } from './home.component';

describe('HomeComponent', () => {
  let component: HomeComponent;
  let fixture: ComponentFixture<HomeComponent>;
  let loginStore: InstanceType<typeof LoginStore>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeComponent]
    })
    .compileComponents();

    loginStore = TestBed.inject(LoginStore);
    patchState(loginStore, { user: null, isLoading: false });

    fixture = TestBed.createComponent(HomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show a single lock icon in the button and italic sign-in hint on protected cards when signed out', () => {
    const cards = Array.from(fixture.nativeElement.querySelectorAll('mat-card')) as HTMLElement[];
    const gardenCard = cards.find((card) => card.textContent?.includes('Garden Planner'));
    const devToolsCard = cards.find((card) => card.textContent?.includes('Developer Tools'));

    expect(gardenCard).toBeDefined();
    expect(gardenCard?.classList.contains('route-card-locked')).toBeTrue();
    const gardenLockIcons = Array.from(gardenCard?.querySelectorAll('mat-icon') ?? [])
      .filter((icon) => icon.textContent?.trim() === 'lock');
    expect(gardenLockIcons.length).toBe(1);
    const hint = gardenCard?.querySelector('.route-lock-hint') as HTMLElement | null;
    expect(hint?.textContent).toContain('Sign in with Google to open');
    expect(hint ? getComputedStyle(hint).fontStyle : '').toBe('italic');
    expect((gardenCard?.querySelector('button') as HTMLButtonElement).disabled).toBeTrue();
    expect(gardenCard?.querySelector('button mat-icon')?.textContent?.trim()).toBe('lock');

    expect(devToolsCard).toBeDefined();
    expect(devToolsCard?.classList.contains('route-card-locked')).toBeFalse();
    expect(devToolsCard?.querySelector('.route-lock-hint')).toBeNull();
    expect((devToolsCard?.querySelector('button') as HTMLButtonElement).disabled).toBeFalse();
    expect(devToolsCard?.querySelector('button mat-icon')?.textContent?.trim()).toBe('launch');
  });

  it('should unlock protected cards when signed in', () => {
    patchState(loginStore, { user: { uid: 'test-user' } as User, isLoading: false });
    fixture.detectChanges();

    const cards = Array.from(fixture.nativeElement.querySelectorAll('mat-card')) as HTMLElement[];
    const gardenCard = cards.find((card) => card.textContent?.includes('Garden Planner'));

    expect(gardenCard).toBeDefined();
    expect(gardenCard?.classList.contains('route-card-locked')).toBeFalse();
    expect(gardenCard?.querySelector('.route-lock-hint')).toBeNull();
    expect((gardenCard?.querySelector('button') as HTMLButtonElement).disabled).toBeFalse();
    expect(gardenCard?.querySelector('button mat-icon')?.textContent?.trim()).toBe('launch');
  });

  it('should constrain the home screen container to a 650px max-width', () => {
    const container = fixture.nativeElement.querySelector('.home-container') as HTMLElement | null;
    expect(container).not.toBeNull();
    expect(getComputedStyle(container!).maxWidth).toBe('650px');
  });

  it('should filter lab cards with the search bar and clear the search', () => {
    const input = fixture.nativeElement.querySelector('input[aria-label="Search labs"]') as HTMLInputElement;
    expect(input).not.toBeNull();

    input.value = 'garden';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    let cards = Array.from(fixture.nativeElement.querySelectorAll('mat-card')) as HTMLElement[];
    expect(cards.length).toBe(1);
    expect(cards[0].textContent).toContain('Garden Planner');

    input.value = 'nonexistent-lab-xyz';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    cards = Array.from(fixture.nativeElement.querySelectorAll('mat-card')) as HTMLElement[];
    expect(cards.length).toBe(0);
    expect(fixture.nativeElement.querySelector('.home-empty-state')?.textContent).toContain('No labs match');

    const clearButton = fixture.nativeElement.querySelector('button[aria-label="Clear search"]') as HTMLButtonElement;
    clearButton.click();
    fixture.detectChanges();

    cards = Array.from(fixture.nativeElement.querySelectorAll('mat-card')) as HTMLElement[];
    expect(cards.length).toBe(component.visibleRoutes.length);
  });
});
