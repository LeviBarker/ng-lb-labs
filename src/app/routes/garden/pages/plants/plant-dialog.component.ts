import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { GrowingSeason, PlantCategory, SunExposure } from '../../models/garden.models';

@Component({
  selector: 'app-plant-dialog',
  standalone: true,
  imports: [FormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <h2 mat-dialog-title>Add Custom Plant</h2>
    <mat-dialog-content>
      <div class="preview-row">
        @if (previewSrc()) {
          <img class="thumb" [src]="previewSrc()" alt="Plant preview" (error)="imageBroken = true" />
        } @else {
          <div class="thumb placeholder" [style.background]="color">{{ (name.trim().charAt(0) || 'P').toUpperCase() }}</div>
        }
        <div class="hint">
          <strong>Plant Image</strong>
          <span>Paste a public image URL (http/https) below to display a photo.</span>
        </div>
      </div>

      <form class="g-dialog-grid" id="plantForm" (ngSubmit)="save()">
        <mat-form-field appearance="outline" class="span-2">
          <mat-label>Image URL (optional)</mat-label>
          <input matInput type="url" name="imageUrl" [(ngModel)]="imageUrl" (ngModelChange)="imageBroken = false" maxlength="500" placeholder="https://example.com/my-plant.jpg" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Plant Name</mat-label>
          <input matInput name="name" [(ngModel)]="name" required maxlength="80" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Category</mat-label>
          <mat-select name="category" [(ngModel)]="category">
            <mat-option value="vegetable">Vegetable</mat-option>
            <mat-option value="herb">Herb</mat-option>
            <mat-option value="flower">Flower</mat-option>
            <mat-option value="fruit">Fruit</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Sun Requirement</mat-label>
          <mat-select name="sun" [(ngModel)]="sun">
            <mat-option value="full-sun">Full Sun</mat-option>
            <mat-option value="partial-shade">Partial Shade</mat-option>
            <mat-option value="full-shade">Full Shade</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Primary Season</mat-label>
          <mat-select name="season" [(ngModel)]="season">
            <mat-option value="spring">Spring</mat-option>
            <mat-option value="summer">Summer</mat-option>
            <mat-option value="fall">Fall</mat-option>
            <mat-option value="winter">Winter</mat-option>
            <mat-option value="all-season">All Season</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Water Every (days)</mat-label>
          <input matInput type="number" name="waterFrequencyDays" [(ngModel)]="waterFrequencyDays" min="1" max="30" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Days to Harvest</mat-label>
          <input matInput type="number" name="daysToHarvest" [(ngModel)]="daysToHarvest" min="1" max="365" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Plants per sq ft</mat-label>
          <input matInput type="number" name="spacingPerSqFt" [(ngModel)]="spacingPerSqFt" min="1" max="36" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Accent Color</mat-label>
          <input matInput type="color" name="color" [(ngModel)]="color" />
        </mat-form-field>
        <mat-form-field appearance="outline" class="span-2">
          <mat-label>Good Companions (comma-separated)</mat-label>
          <input matInput name="companionsText" [(ngModel)]="companionsText" />
        </mat-form-field>
        <mat-form-field appearance="outline" class="span-2">
          <mat-label>Growing Notes</mat-label>
          <textarea matInput name="notes" [(ngModel)]="notes" rows="2" maxlength="500"></textarea>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Cancel</button>
      <button mat-flat-button type="submit" form="plantForm" [disabled]="!name.trim()">Save Plant</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .preview-row { display: flex; align-items: center; gap: 12px; padding: 10px; margin-bottom: 12px; border-radius: 10px; background: var(--mat-sys-surface-container-low); border: 1px solid var(--mat-sys-outline-variant); }
    .thumb { width: 56px; height: 56px; border-radius: 10px; object-fit: cover; flex-shrink: 0; }
    .placeholder { display: grid; place-items: center; color: #fff; font-size: 1.4rem; font-weight: 600; }
    .hint { display: flex; flex-direction: column; gap: 2px; font-size: 0.8rem; color: var(--mat-sys-on-surface-variant); strong { color: var(--mat-sys-on-surface); } }
  `],
})
export class PlantDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<PlantDialogComponent>);

  name = '';
  category: PlantCategory = 'vegetable';
  sun: SunExposure = 'full-sun';
  season: GrowingSeason = 'spring';
  waterFrequencyDays = 2;
  daysToHarvest = 60;
  spacingPerSqFt = 4;
  color = '#3f7a4d';
  imageUrl = '';
  imageBroken = false;
  companionsText = '';
  notes = '';

  previewSrc(): string {
    if (this.imageBroken) return '';
    const t = this.imageUrl.trim();
    return t && /^https?:\/\//i.test(t) ? t : '';
  }

  save(): void {
    if (!this.name.trim()) return;
    const cleaned = this.imageUrl.trim();
    this.dialogRef.close({
      name: this.name.trim(),
      category: this.category,
      sun: this.sun,
      season: this.season,
      waterFrequencyDays: Math.min(30, Math.max(1, Number(this.waterFrequencyDays) || 2)),
      daysToHarvest: Math.min(365, Math.max(1, Number(this.daysToHarvest) || 60)),
      spacingPerSqFt: Math.min(36, Math.max(1, Number(this.spacingPerSqFt) || 1)),
      companions: this.companionsText.split(',').map((s) => s.trim()).filter(Boolean),
      avoid: [],
      color: this.color || '#3f7a4d',
      icon: 'spa',
      imageUrl: cleaned && /^https?:\/\//i.test(cleaned) ? cleaned : undefined,
      notes: this.notes.trim(),
    });
  }
}
