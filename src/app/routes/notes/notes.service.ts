import { Injectable, inject } from '@angular/core';
import {
  Firestore,
  addDoc,
  collection,
  collectionData,
  deleteDoc,
  doc,
  query,
  updateDoc,
  where,
} from '@angular/fire/firestore';
import { Observable, map, of } from 'rxjs';
import { Note, NoteDraft } from './note.model';

export const LOCAL_NOTES_STORAGE_KEY = 'lb-labs-notes';

@Injectable({ providedIn: 'root' })
export class NotesService {
  private readonly firestore = inject(Firestore);

  loadLocalNotes(): Note[] {
    try {
      const raw = localStorage.getItem(LOCAL_NOTES_STORAGE_KEY);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed
        .filter(
          (item): item is Note =>
            !!item &&
            typeof item.id === 'string' &&
            typeof item.title === 'string' &&
            typeof item.content === 'string' &&
            typeof item.updatedAt === 'number'
        )
        .map((item) => ({ ...item, storage: 'local' as const }))
        .sort((a, b) => b.updatedAt - a.updatedAt);
    } catch {
      return [];
    }
  }

  saveLocalNote(draft: NoteDraft, existingId?: string): Note[] {
    const notes = this.loadLocalNotes();
    const now = Date.now();
    const title = draft.title.trim();
    const content = draft.content.trim();

    let updated: Note[];
    if (existingId) {
      updated = notes.map((note) =>
        note.id === existingId ? { ...note, title, content, updatedAt: now } : note
      );
    } else {
      const newNote: Note = {
        id: this.createLocalId(),
        title,
        content,
        storage: 'local',
        updatedAt: now,
      };
      updated = [newNote, ...notes];
    }

    updated.sort((a, b) => b.updatedAt - a.updatedAt);
    localStorage.setItem(LOCAL_NOTES_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  }

  deleteLocalNote(id: string): Note[] {
    const updated = this.loadLocalNotes().filter((note) => note.id !== id);
    localStorage.setItem(LOCAL_NOTES_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  }

  watchCloudNotes(uid: string | null | undefined): Observable<Note[]> {
    if (!uid) {
      return of([]);
    }
    const notesCol = collection(this.firestore, 'notes');
    const q = query(notesCol, where('uid', '==', uid));
    return collectionData(q, { idField: 'id' }).pipe(
      map((docs) =>
        (docs as Array<Partial<Note> & { id: string }>)
          .map((d) => ({
            id: d.id,
            title: d.title ?? '',
            content: d.content ?? '',
            storage: 'cloud' as const,
            updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : 0,
            uid: d.uid,
          }))
          .sort((a, b) => b.updatedAt - a.updatedAt)
      )
    );
  }

  async saveCloudNote(uid: string, draft: NoteDraft, existingId?: string): Promise<void> {
    const now = Date.now();
    const title = draft.title.trim();
    const content = draft.content.trim();
    const notesCol = collection(this.firestore, 'notes');

    if (existingId) {
      await updateDoc(doc(notesCol, existingId), {
        title,
        content,
        updatedAt: now,
      });
    } else {
      await addDoc(notesCol, {
        title,
        content,
        storage: 'cloud',
        updatedAt: now,
        uid,
      });
    }
  }

  async deleteCloudNote(id: string): Promise<void> {
    const notesCol = collection(this.firestore, 'notes');
    await deleteDoc(doc(notesCol, id));
  }

  private createLocalId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `local-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }
}
