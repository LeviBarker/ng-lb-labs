import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import {
  MatCard,
  MatCardActions,
  MatCardContent,
  MatCardHeader,
  MatCardSubtitle,
  MatCardTitle,
} from '@angular/material/card';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatTooltip } from '@angular/material/tooltip';
import { Subscription } from 'rxjs';
import { LoginStore } from '../../slices/login/login.store';
import { BackButtonComponent } from '../../ui/back-button/back-button.component';
import { Note, NoteStorage } from './note.model';
import { NotesService } from './notes.service';

@Component({
  selector: 'app-notes',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    BackButtonComponent,
    MatButton,
    MatIconButton,
    MatButtonToggle,
    MatButtonToggleGroup,
    MatCard,
    MatCardActions,
    MatCardContent,
    MatCardHeader,
    MatCardSubtitle,
    MatCardTitle,
    MatFormField,
    MatIcon,
    MatInput,
    MatLabel,
    MatTooltip,
  ],
  templateUrl: './notes.component.html',
  styleUrl: './notes.component.css',
})
export class NotesComponent {
  private readonly notesService = inject(NotesService);
  protected readonly loginStore = inject(LoginStore);

  private cloudSub?: Subscription;

  readonly title = signal('');
  readonly content = signal('');
  readonly storageTarget = signal<NoteStorage>('local');
  readonly editingNote = signal<Note | null>(null);
  readonly filter = signal<'all' | NoteStorage>('all');
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly statusMessage = signal<string | null>(null);

  readonly localNotes = signal<Note[]>(this.notesService.loadLocalNotes());
  readonly cloudNotes = signal<Note[]>([]);

  readonly isSignedIn = computed(() => Boolean(this.loginStore.user()));
  readonly isCloudUnavailable = computed(() => this.storageTarget() === 'cloud' && !this.isSignedIn());

  readonly canSave = computed(() => {
    const hasContent = this.title().trim().length > 0 || this.content().trim().length > 0;
    return hasContent && !this.isCloudUnavailable() && !this.saving();
  });

  readonly filteredNotes = computed(() => {
    const mode = this.filter();
    let list: Note[];
    if (mode === 'local') {
      list = this.localNotes();
    } else if (mode === 'cloud') {
      list = this.cloudNotes();
    } else {
      list = [...this.localNotes(), ...this.cloudNotes()];
    }
    return [...list].sort((a, b) => b.updatedAt - a.updatedAt);
  });

  constructor() {
    effect((onCleanup) => {
      const uid = this.loginStore.user()?.uid;
      this.cloudSub?.unsubscribe();

      if (!uid) {
        this.cloudNotes.set([]);
        return;
      }

      this.cloudSub = this.notesService.watchCloudNotes(uid).subscribe({
        next: (notes) => {
          this.cloudNotes.set(notes);
        },
        error: (err) => {
          console.error('Error loading cloud notes:', err);
          this.errorMessage.set('Could not load cloud notes right now.');
        },
      });

      onCleanup(() => {
        this.cloudSub?.unsubscribe();
      });
    });
  }

  setStorageTarget(target: NoteStorage): void {
    this.storageTarget.set(target);
    this.errorMessage.set(null);
    this.statusMessage.set(null);
  }

  async saveNote(): Promise<void> {
    this.errorMessage.set(null);
    this.statusMessage.set(null);

    const rawTitle = this.title().trim();
    const rawContent = this.content().trim();
    if (!rawTitle && !rawContent) {
      return;
    }

    const finalTitle = rawTitle || 'Untitled note';
    const target = this.storageTarget();
    const editing = this.editingNote();

    if (target === 'cloud' && !this.loginStore.user()) {
      this.errorMessage.set('Sign in with Google to save notes to the cloud.');
      return;
    }

    this.saving.set(true);
    try {
      const draft = { title: finalTitle, content: rawContent, storage: target };

      if (target === 'local') {
        const existingLocalId = editing?.storage === 'local' ? editing.id : undefined;
        this.localNotes.set(this.notesService.saveLocalNote(draft, existingLocalId));
        if (editing?.storage === 'cloud') {
          await this.notesService.deleteCloudNote(editing.id);
        }
        this.statusMessage.set('Saved to local storage.');
      } else {
        const uid = this.loginStore.user()!.uid;
        const existingCloudId = editing?.storage === 'cloud' ? editing.id : undefined;
        await this.notesService.saveCloudNote(uid, draft, existingCloudId);
        if (editing?.storage === 'local') {
          this.localNotes.set(this.notesService.deleteLocalNote(editing.id));
        }
        this.statusMessage.set('Saved to cloud.');
      }

      this.resetForm();
    } catch (err) {
      console.error('Error saving note:', err);
      this.errorMessage.set(
        target === 'cloud'
          ? 'Could not save note to the cloud. Please try again or save locally.'
          : 'Could not save note to local storage.'
      );
    } finally {
      this.saving.set(false);
    }
  }

  editNote(note: Note): void {
    this.editingNote.set(note);
    this.title.set(note.title);
    this.content.set(note.content);
    this.storageTarget.set(note.storage);
    this.errorMessage.set(null);
    this.statusMessage.set(null);
  }

  cancelEdit(): void {
    this.resetForm();
    this.errorMessage.set(null);
    this.statusMessage.set(null);
  }

  async deleteNote(note: Note): Promise<void> {
    this.errorMessage.set(null);
    this.statusMessage.set(null);

    try {
      if (note.storage === 'local') {
        this.localNotes.set(this.notesService.deleteLocalNote(note.id));
      } else {
        await this.notesService.deleteCloudNote(note.id);
      }

      if (this.editingNote()?.id === note.id) {
        this.resetForm();
      }
      this.statusMessage.set('Note deleted.');
    } catch (err) {
      console.error('Error deleting note:', err);
      this.errorMessage.set('Could not delete note.');
    }
  }

  private resetForm(): void {
    this.editingNote.set(null);
    this.title.set('');
    this.content.set('');
  }
}
