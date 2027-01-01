import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Firestore } from '@angular/fire/firestore';
import { provideRouter } from '@angular/router';
import { patchState } from '@ngrx/signals';
import { LoginStore } from '../../slices/login/login.store';
import { NotesComponent } from './notes.component';
import { LOCAL_NOTES_STORAGE_KEY } from './notes.service';

describe('NotesComponent', () => {
  let component: NotesComponent;
  let fixture: ComponentFixture<NotesComponent>;

  beforeEach(async () => {
    localStorage.removeItem(LOCAL_NOTES_STORAGE_KEY);
    await TestBed.configureTestingModule({
      imports: [NotesComponent],
      providers: [
        provideRouter([]),
        { provide: Firestore, useValue: {} },
      ],
    }).compileComponents();

    const loginStore = TestBed.inject(LoginStore);
    patchState(loginStore, () => ({ user: null, isLoading: false }));

    fixture = TestBed.createComponent(NotesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.removeItem(LOCAL_NOTES_STORAGE_KEY);
  });

  it('should create and default to local storage', () => {
    expect(component).toBeTruthy();
    expect(component.storageTarget()).toBe('local');
  });

  it('should save and delete a note in local storage', async () => {
    component.title.set('Shopping');
    component.content.set('Milk and eggs');

    await component.saveNote();

    expect(component.localNotes().length).toBe(1);
    expect(component.localNotes()[0].title).toBe('Shopping');
    expect(component.localNotes()[0].content).toBe('Milk and eggs');
    expect(component.statusMessage()).toBe('Saved to local storage.');

    await component.deleteNote(component.localNotes()[0]);
    expect(component.localNotes().length).toBe(0);
    expect(component.statusMessage()).toBe('Note deleted.');
  });

  it('should disable saving to cloud when signed out', () => {
    component.title.set('Cloud note');
    component.content.set('Requires sign-in');
    component.setStorageTarget('cloud');

    expect(component.isCloudUnavailable()).toBeTrue();
    expect(component.canSave()).toBeFalse();
  });
});
