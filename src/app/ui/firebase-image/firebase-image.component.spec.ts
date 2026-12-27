import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FirebaseImageComponent } from './firebase-image.component';

describe('FirebaseImageComponent', () => {
  let component: FirebaseImageComponent;
  let fixture: ComponentFixture<FirebaseImageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FirebaseImageComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FirebaseImageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show loading state until image loads or errors', () => {
    fixture.componentRef.setInput('url', 'https://example.com/photo.jpg');
    fixture.detectChanges();
    expect(component.isLoading()).toBeTrue();
    expect(fixture.nativeElement.querySelector('mat-progress-spinner')).toBeTruthy();

    component.onLoad();
    fixture.detectChanges();
    expect(component.isLoading()).toBeFalse();
    expect(fixture.nativeElement.querySelector('mat-progress-spinner')).toBeFalsy();
  });
});
