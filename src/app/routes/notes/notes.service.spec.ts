import { TestBed } from '@angular/core/testing';
import { Firestore } from '@angular/fire/firestore';
import { LOCAL_NOTES_STORAGE_KEY, NotesService } from './notes.service';

describe('NotesService', () => {
  let service: NotesService;

  beforeEach(() => {
    localStorage.removeItem(LOCAL_NOTES_STORAGE_KEY);
    TestBed.configureTestingModule({
      providers: [
        NotesService,
        { provide: Firestore, useValue: {} },
      ],
    });
    service = TestBed.inject(NotesService);
  });

  afterEach(() => {
    localStorage.removeItem(LOCAL_NOTES_STORAGE_KEY);
  });

  it('should return empty array when no local notes exist', () => {
    expect(service.loadLocalNotes()).toEqual([]);
  });

  it('should save, update, and delete local notes', () => {
    const afterCreate = service.saveLocalNote({
      title: 'First note',
      content: 'Hello world',
      storage: 'local',
    });

    expect(afterCreate.length).toBe(1);
    expect(afterCreate[0].title).toBe('First note');
    expect(afterCreate[0].content).toBe('Hello world');
    expect(afterCreate[0].storage).toBe('local');

    const createdId = afterCreate[0].id;
    const afterUpdate = service.saveLocalNote(
      {
        title: 'Updated note',
        content: 'Updated body',
        storage: 'local',
      },
      createdId
    );

    expect(afterUpdate.length).toBe(1);
    expect(afterUpdate[0].id).toBe(createdId);
    expect(afterUpdate[0].title).toBe('Updated note');
    expect(afterUpdate[0].content).toBe('Updated body');

    const afterDelete = service.deleteLocalNote(createdId);
    expect(afterDelete).toEqual([]);
    expect(service.loadLocalNotes()).toEqual([]);
  });

  it('should handle corrupted localStorage JSON gracefully', () => {
    localStorage.setItem(LOCAL_NOTES_STORAGE_KEY, '{not-valid-json');
    expect(service.loadLocalNotes()).toEqual([]);
  });
});
