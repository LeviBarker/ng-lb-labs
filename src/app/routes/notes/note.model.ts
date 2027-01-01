export type NoteStorage = 'local' | 'cloud';

export interface Note {
  id: string;
  title: string;
  content: string;
  storage: NoteStorage;
  updatedAt: number;
  uid?: string;
}

export interface NoteDraft {
  title: string;
  content: string;
  storage: NoteStorage;
}
