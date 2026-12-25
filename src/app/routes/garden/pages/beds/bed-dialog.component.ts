import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  GardenBed,
  SOIL_LABELS,
  SUN_LABELS,
  SoilType,
  SunExposure,
} from '../../models/garden.models';

@Component({
  selector: 'app-bed-dialog',
  standalone: true,
  imports: [
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ isEdit ? 'Edit Garden Bed' : 'New Garden Bed' }}</h2>
    <mat-dialog-content>
      <form class="g-dialog-grid" id="bedForm" (ngSubmit)="save()">
        <mat-form-field appearance="outline" class="span-2">
          <mat-label>Bed Name</mat-label>
          <input matInput name="name" [(ngModel)]="name" required maxlength="80" placeholder="e.g. South Raised Bed" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Width (columns, ft)</mat-label>
          <input matInput type="number" name="cols" [(ngModel)]="cols" min="1" max="12" required />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Length (rows, ft)</mat-label>
          <input matInput type="number" name="rows" [(ngModel)]="rows" min="1" max="12" required />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Sun Exposure</mat-label>
          <mat-select name="sunExposure" [(ngModel)]="sunExposure">
            @for (key of sunKeys; track key) {
              <mat-option [value]="key">{{ sunLabels[key] }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Soil Type</mat-label>
          <mat-select name="soilType" [(ngModel)]="soilType">
            @for (key of soilKeys; track key) {
              <mat-option [value]="key">{{ soilLabels[key] }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="span-2">
          <mat-label>Description (optional)</mat-label>
          <textarea matInput name="description" [(ngModel)]="description" rows="2" maxlength="300"></textarea>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Cancel</button>
      <button mat-flat-button type="submit" form="bedForm" [disabled]="!name.trim()">
        {{ isEdit ? 'Save Changes' : 'Create Bed' }}
      </button>
    </mat-dialog-actions>
  `,
})
export class BedDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<BedDialogComponent>);
  private readonly data = inject<GardenBed | null>(MAT_DIALOG_DATA, { optional: true });

  readonly isEdit = Boolean(this.data);
  readonly sunLabels = SUN_LABELS;
  readonly soilLabels = SOIL_LABELS;
  readonly sunKeys: SunExposure[] = ['full-sun', 'partial-shade', 'full-shade'];
  readonly soilKeys: SoilType[] = ['raised-mix', 'loamy', 'compost-rich', 'sandy', 'clay'];

  name = this.data?.name ?? '';
  description = this.data?.description ?? '';
  cols = this.data?.cols ?? 4;
  rows = this.data?.rows ?? 3;
  sunExposure: SunExposure = this.data?.sunExposure ?? 'full-sun';
  soilType: SoilType = this.data?.soilType ?? 'raised-mix';

  save(): void {
    if (!this.name.trim()) return;
    this.dialogRef.close({
      name: this.name.trim(),
      description: this.description.trim(),
      cols: Math.min(12, Math.max(1, Math.round(Number(this.cols) || 4))),
      rows: Math.min(12, Math.max(1, Math.round(Number(this.rows) || 3))),
      sunExposure: this.sunExposure,
      soilType: this.soilType,
    });
  }
}
