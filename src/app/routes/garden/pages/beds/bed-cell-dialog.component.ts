import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { BedCell, GardenBed, GrowthStage, Plant } from '../../models/garden.models';
import { CompanionAlert, GardenStoreService } from '../../services/garden-store.service';

export interface BedCellDialogData {
  bed: GardenBed;
  row: number;
  col: number;
  cell?: BedCell;
}

export type BedCellDialogResult =
  | { action: 'save'; cell: BedCell }
  | { action: 'clear' };

@Component({
  selector: 'app-bed-cell-dialog',
  standalone: true,
  imports: [
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIconModule,
  ],
  template: `
    <div class="dlg-head">
      <div>
        <div class="kicker">{{ data.bed.name }} · Row {{ data.row + 1 }}, Col {{ data.col + 1 }}</div>
        <h2 mat-dialog-title>{{ data.cell ? 'Edit Square' : 'Plant Square' }}</h2>
      </div>
      @if (selectedPlant(); as p) {
        <div class="header-photo" [style.border-color]="p.color" [style.background]="p.color">
          @if (store.getPlantImage(p) && !brokenImages.has(p.id)) {
            <img [src]="store.getPlantImage(p)" [alt]="p.name" (error)="onImgError(p.id)" />
          } @else {
            <span>{{ p.name.charAt(0).toUpperCase() }}</span>
          }
        </div>
      }
    </div>

    <mat-dialog-content class="dlg-body">
      <div>
        <div class="sec-label">Quick pick</div>
        <div class="quick-grid">
          @for (p of quickPlants(); track p.id) {
            <button
              type="button"
              class="pick-btn"
              [class.selected]="plantId() === p.id"
              (click)="plantId.set(p.id)"
            >
              @if (store.getPlantImage(p) && !brokenImages.has(p.id)) {
                <img class="pick-thumb" [src]="store.getPlantImage(p)" [alt]="p.name" (error)="onImgError(p.id)" />
              } @else {
                <span class="pick-thumb pick-init" [style.background]="p.color">{{ p.name.charAt(0).toUpperCase() }}</span>
              }
              {{ p.name }}
            </button>
          }
        </div>
      </div>

      <div class="g-dialog-grid">
        <mat-form-field appearance="outline" class="span-2">
          <mat-label>Plant</mat-label>
          <mat-select [ngModel]="plantId()" (ngModelChange)="plantId.set($event)" required>
            @for (p of store.allPlants(); track p.id) {
              <mat-option [value]="p.id">{{ p.name }} ({{ p.spacingPerSqFt }}/sq ft · {{ p.category }})</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Growth Stage</mat-label>
          <mat-select [(ngModel)]="status">
            <mat-option value="seedling">Seedling</mat-option>
            <mat-option value="growing">Growing</mat-option>
            <mat-option value="flowering">Flowering</mat-option>
            <mat-option value="harvest-ready">Harvest Ready</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Planted Date</mat-label>
          <input matInput type="date" [(ngModel)]="plantedDate" required />
        </mat-form-field>

        <mat-form-field appearance="outline" class="span-2">
          <mat-label>Square Notes (optional)</mat-label>
          <textarea matInput [(ngModel)]="notes" rows="2" maxlength="300"></textarea>
        </mat-form-field>
      </div>

      @if (liveAlerts().length > 0) {
        <div class="alerts">
          <div class="sec-label">Neighbor compatibility</div>
          @for (alert of liveAlerts(); track alert.neighborName) {
            <div class="g-alert" [class]="alert.relation">
              <mat-icon>{{ alert.relation === 'good' ? 'check_circle' : 'warning' }}</mat-icon>
              <span>
                @if (alert.relation === 'good') {
                  Thrives next to <strong>{{ alert.neighborName }}</strong>
                } @else {
                  Avoid planting next to <strong>{{ alert.neighborName }}</strong>
                }
              </span>
            </div>
          }
        </div>
      }

      @if (selectedPlant(); as p) {
        <div class="summary">
          <div class="spec-grid">
            <div><span>Spacing</span><strong>{{ p.spacingPerSqFt }} / sq ft</strong></div>
            <div><span>Water</span><strong>Every {{ p.waterFrequencyDays }}d</strong></div>
            <div><span>Harvest</span><strong>~{{ p.daysToHarvest }}d</strong></div>
          </div>
        </div>
      }
    </mat-dialog-content>

    <mat-dialog-actions class="g-cell-dialog-actions">
      <div class="g-cell-primary-actions">
        <button mat-button mat-dialog-close type="button">Cancel</button>
        <button mat-flat-button type="button" [disabled]="!plantId() || !plantedDate" (click)="save()">
          {{ data.cell ? 'Save Changes' : 'Plant Square' }}
        </button>
      </div>
      @if (data.cell) {
        <button mat-stroked-button color="warn" type="button" (click)="clear()">
          <mat-icon>delete_outline</mat-icon>
          Clear Square
        </button>
      }
    </mat-dialog-actions>
  `,
  styles: [`
    .dlg-head { display: flex; justify-content: space-between; align-items: center; padding: 18px 24px 0; gap: 12px; h2 { margin: 2px 0 0; padding: 0; } }
    .kicker { font-size: 0.72rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: #6cc992; }
    .header-photo { width: 48px; height: 48px; border-radius: 10px; overflow: hidden; border: 2px solid var(--mat-sys-outline-variant); flex-shrink: 0; display: grid; place-items: center; color: #fff; font-weight: 600; img { width: 100%; height: 100%; object-fit: cover; } }
    .dlg-body { display: flex; flex-direction: column; gap: 12px; padding-top: 12px !important; }
    .sec-label { font-size: 0.75rem; font-weight: 600; color: var(--mat-sys-on-surface-variant); margin-bottom: 6px; }
    .quick-grid { display: flex; flex-wrap: wrap; gap: 6px; }
    .pick-btn { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px 4px 4px; border-radius: 999px; border: 1px solid var(--mat-sys-outline-variant); background: var(--mat-sys-surface-container-high); color: var(--mat-sys-on-surface); font-family: inherit; font-size: 0.78rem; cursor: pointer; }
    .pick-btn.selected { background: var(--mat-sys-primary-container); border-color: var(--mat-sys-primary); color: var(--mat-sys-on-primary-container); }
    .pick-thumb { width: 22px; height: 22px; border-radius: 50%; object-fit: cover; display: block; }
    .pick-init { display: grid; place-items: center; color: #fff; font-size: 0.7rem; font-weight: 700; }
    .alerts { display: flex; flex-direction: column; gap: 6px; }
    .summary { padding: 10px 12px; border-radius: 10px; background: var(--mat-sys-surface-container-low); }
    .spec-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; div { display: flex; flex-direction: column; } span { font-size: 0.72rem; color: var(--mat-sys-on-surface-variant); } strong { font-size: 0.85rem; } }
  `],
})
export class BedCellDialogComponent {
  readonly store = inject(GardenStoreService);
  readonly data = inject<BedCellDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<BedCellDialogComponent, BedCellDialogResult>);

  readonly plantId = signal<string>(this.data.cell?.plantId ?? '');
  readonly brokenImages = new Set<string>();
  status: GrowthStage = this.data.cell?.status ?? 'seedling';
  plantedDate = this.data.cell?.plantedDate ?? new Date().toISOString().slice(0, 10);
  notes = this.data.cell?.notes ?? '';

  readonly quickPlants = computed(() => this.store.allPlants().slice(0, 8));
  readonly selectedPlant = computed<Plant | undefined>(() => {
    const id = this.plantId();
    return id ? this.store.plantMap().get(id) : undefined;
  });

  readonly liveAlerts = computed<CompanionAlert[]>(() => {
    const plant = this.selectedPlant();
    if (!plant) return [];
    const alerts: CompanionAlert[] = [];
    const seen = new Set<string>();
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nCell = this.data.bed.cells[`${this.data.row + dr}_${this.data.col + dc}`];
      if (!nCell) continue;
      const neighbor = this.store.plantMap().get(nCell.plantId);
      if (!neighbor || neighbor.id === plant.id || seen.has(neighbor.name)) continue;
      const isGood = plant.companions.includes(neighbor.name) || neighbor.companions.includes(plant.name);
      const isAvoid = plant.avoid.includes(neighbor.name) || neighbor.avoid.includes(plant.name);
      if (isAvoid) { alerts.push({ neighborName: neighbor.name, relation: 'avoid' }); seen.add(neighbor.name); }
      else if (isGood) { alerts.push({ neighborName: neighbor.name, relation: 'good' }); seen.add(neighbor.name); }
    }
    return alerts;
  });

  onImgError(plantId: string): void {
    this.brokenImages.add(plantId);
  }

  save(): void {
    const id = this.plantId();
    if (!id || !this.plantedDate) return;
    const trimmedNotes = this.notes.trim();
    const cell: BedCell = {
      plantId: id,
      plantedDate: this.plantedDate,
      status: this.status,
      ...(trimmedNotes ? { notes: trimmedNotes } : {}),
    };
    this.dialogRef.close({
      action: 'save',
      cell,
    });
  }

  clear(): void {
    this.dialogRef.close({ action: 'clear' });
  }
}
