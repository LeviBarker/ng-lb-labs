import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BackButtonComponent } from './back-button.component';

describe('BackButtonComponent', () => {
  let fixture: ComponentFixture<BackButtonComponent>;
  let component: BackButtonComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BackButtonComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(BackButtonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should render a stroked Material anchor linking home by default', () => {
    const anchor = fixture.nativeElement.querySelector('a.lab-back-button');
    expect(anchor).toBeTruthy();
    expect(anchor.getAttribute('href')).toBe('/');
    expect(anchor.getAttribute('aria-label')).toBe('Back to home');
    expect(anchor.textContent).toContain('Back');
    expect(anchor.querySelector('mat-icon')?.textContent?.trim()).toBe('arrow_back');
  });

  it('should emit clicked when rendered as a button without a route', () => {
    fixture.componentRef.setInput('route', null);
    fixture.componentRef.setInput('ariaLabel', 'Go back');
    fixture.detectChanges();

    const clickedSpy = spyOn(component.clicked, 'emit');
    const button = fixture.nativeElement.querySelector('button.lab-back-button') as HTMLButtonElement;
    expect(button).toBeTruthy();
    button.click();
    expect(clickedSpy).toHaveBeenCalledTimes(1);
  });
});
