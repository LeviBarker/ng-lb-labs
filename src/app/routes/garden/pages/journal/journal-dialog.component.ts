import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { JOURNAL_TYPE_META, JournalEntryType } from '../../models/garden.models';
import { GardenStoreService } from '../../services/garden-store.service';

@Component({
  selector: 'app-journal-dialog',
  standalone: true,
  imports: [FormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <h2 mat-dialog-title>Log Journal Entry</h2>
    <mat-dialog-content>
      <form class="g-dialog-grid" id="journalForm" (ngSubmit)="save()">
        <mat-form-field appearance="outline" class="span-2">
          <mat-label>Title</mat-label>
          <input matInput name="title" [(ngModel)]="title" required maxlength="120" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Entry Type</mat-label>
          <mat-select name="entryType" [(ngModel)]="entryType">
            @for (k of entryTypes; track k) {
              <mat-option [value]="k">{{ journalMeta[k].label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Date</mat-label>
          <input matInput type="date" name="date" [(ngModel)]="date" required />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Garden Bed (optional)</mat-label>
          <mat-select name="bedId" [(ngModel)]="bedId">
            <mat-option value="">None</mat-option>
            @for (bed of store.beds(); track bed.id) {
              <mat-option [value]="bed.id">{{ bed.name }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Harvest Yield (optional)</mat-label>
          <input matInput name="harvestAmount" [(ngModel)]="harvestAmount" maxlength="80" placeholder="e.g. 1.2 lbs" />
        </mat-form-field>
        <mat-form-field appearance="outline" class="span-2">
          <mat-label>Notes</mat-label>
          <textarea matInput name="notes" [(ngModel)]="notes" rows="4" required maxlength="1500"></textarea>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Cancel</button>
      <button mat-flat-button type="submit" form="journalForm" [disabled]="!title.trim() || !notes.trim()">Save Entry</button>
    </mat-dialog-actions>
  `,
})
export class JournalDialogComponent {
  readonly store = inject(GardenStoreService);
  private readonly dialogRef = inject(MatDialogRef<JournalDialogComponent>);
  readonly journalMeta = JOURNAL_TYPE_META;
  readonly entryTypes: JournalEntryType[] = ['observation', 'harvest', 'milestone', 'soil', 'weather'];

  title = '';
  entryType: JournalEntryType = 'observation';
  date = new Date().toISOString().slice(0, 10);
  bedId = '';
  harvestAmount = '';
  notes = '';

  save(): void {
    if (!this.title.trim() || !this.notes.trim()) return;
    this.dialogRef.close({
      title: this.title.trim(),
      entryType: this.entryType,
      date: this.date,
      bedId: this.bedId || undefined,
      harvestAmount: this.harvestAmount.trim() || undefined,
      notes: this.notes.trim(),
    });
  }
}
