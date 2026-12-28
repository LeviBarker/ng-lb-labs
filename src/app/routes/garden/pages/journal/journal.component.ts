import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { JOURNAL_TYPE_META, JournalEntry, JournalEntryType } from '../../models/garden.models';
import { GardenStoreService } from '../../services/garden-store.service';
import { JournalDialogComponent } from './journal-dialog.component';

@Component({
  selector: 'app-garden-journal',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, MatDialogModule, MatProgressSpinnerModule, MatSnackBarModule],
  template: `
    <header class="g-page-header">
      <div>
        <h1>Journal & Harvests</h1>
        <p>Capture seasonal observations, soil amendments, and harvest weights.</p>
      </div>
      <button mat-flat-button type="button" [disabled]="store.syncing()" (click)="openNewEntry()">
        <mat-icon>add</mat-icon>
        Log Entry
      </button>
    </header>

    <div class="g-filter-chips">
      <button type="button" class="g-filter-chip" [class.active]="selectedType() === 'all'" (click)="selectedType.set('all')">All Entries</button>
      @for (k of entryTypes; track k) {
        <button type="button" class="g-filter-chip" [class.active]="selectedType() === k" (click)="selectedType.set(k)">
          {{ journalMeta[k].label }}
        </button>
      }
    </div>

    @if (store.syncing()) {
      <div class="g-loading" role="status" aria-live="polite">
        <mat-progress-spinner mode="indeterminate" diameter="36"></mat-progress-spinner>
        <span>Loading journal entries…</span>
      </div>
    } @else if (filteredEntries().length === 0) {
      <div class="g-empty">
        <mat-icon>menu_book</mat-icon>
        <h3>Your garden journal is waiting</h3>
        <p>Log harvests, first blooms, and soil notes.</p>
        <button mat-stroked-button type="button" (click)="openNewEntry()">Log first entry</button>
      </div>
    } @else {
      <div class="entries-grid">
        @for (entry of filteredEntries(); track entry.id) {
          <article class="g-card entry-card">
            <div class="top">
              <span class="g-chip"><mat-icon>{{ journalMeta[entry.entryType].icon }}</mat-icon>{{ journalMeta[entry.entryType].label }}</span>
              <div class="right">
                <span class="date">{{ entry.date }}</span>
                <button mat-icon-button type="button" (click)="remove(entry)"><mat-icon>delete_outline</mat-icon></button>
              </div>
            </div>
            <h3>{{ entry.title }}</h3>
            <p class="notes">{{ entry.notes }}</p>
            <div class="footer">
              @if (entry.harvestAmount) { <span class="g-chip terracotta"><mat-icon>scale</mat-icon>{{ entry.harvestAmount }}</span> }
              @if (bedName(entry.bedId); as bn) { <span class="g-chip">{{ bn }}</span> }
            </div>
          </article>
        }
      </div>
    }
  `,
  styles: [`
    .entries-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 16px; }
    .entry-card { padding: 18px; display: flex; flex-direction: column; gap: 8px; h3 { margin: 0; font-size: 1.08rem; font-weight: 500; } }
    .top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .right { display: flex; align-items: center; gap: 4px; }
    .date { font-size: 0.78rem; color: var(--mat-sys-on-surface-variant); }
    .notes { margin: 0; font-size: 0.88rem; color: var(--mat-sys-on-surface-variant); white-space: pre-line; }
    .footer { display: flex; flex-wrap: wrap; gap: 6px; margin-top: auto; padding-top: 4px; }
  `],
})
export class GardenJournalComponent {
  readonly store = inject(GardenStoreService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly journalMeta = JOURNAL_TYPE_META;
  readonly entryTypes: JournalEntryType[] = ['observation', 'harvest', 'milestone', 'soil', 'weather'];
  readonly selectedType = signal<JournalEntryType | 'all'>('all');

  readonly filteredEntries = computed(() => {
    const t = this.selectedType();
    return this.store.journal().filter((e) => t === 'all' || e.entryType === t);
  });

  bedName(bedId?: string): string | undefined {
    return bedId ? this.store.beds().find((b) => b.id === bedId)?.name : undefined;
  }

  openNewEntry(): void {
    this.dialog.open(JournalDialogComponent, { width: '520px', maxWidth: '94vw' }).afterClosed().subscribe(async (result) => {
      if (!result) return;
      await this.store.addJournalEntry(result);
      this.snackBar.open('Journal entry saved', 'OK', { duration: 2000 });
    });
  }

  async remove(entry: JournalEntry): Promise<void> {
    await this.store.deleteJournalEntry(entry.id);
    this.snackBar.open('Entry deleted', 'OK', { duration: 1800 });
  }
}
