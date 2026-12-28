import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import {
  BedCell,
  GardenBed,
  GrowthStage,
  Plant,
  SOIL_LABELS,
  SUN_LABELS,
} from '../../models/garden.models';
import { CompanionAlert, GardenStoreService } from '../../services/garden-store.service';
import { BedDialogComponent } from './bed-dialog.component';
import {
  BedCellDialogComponent,
  BedCellDialogData,
  BedCellDialogResult,
} from './bed-cell-dialog.component';

interface GridSlot {
  key: string;
  row: number;
  col: number;
  cell?: BedCell;
  plant?: Plant;
  alerts: CompanionAlert[];
  hasConflict: boolean;
  hasCompanion: boolean;
}

@Component({
  selector: 'app-garden-beds',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, MatDialogModule, MatTooltipModule, MatProgressSpinnerModule, MatSnackBarModule],
  template: `
    <header class="g-page-header">
      <div>
        <h1>Garden Beds</h1>
        <p>Click any square foot to plant, edit growth stage, add notes, or check companion pairings.</p>
      </div>
      <button mat-flat-button type="button" [disabled]="store.syncing()" (click)="openNewBedDialog()">
        <mat-icon>add</mat-icon>
        New Bed
      </button>
    </header>

    @if (store.syncing()) {
      <div class="g-loading" role="status" aria-live="polite">
        <mat-progress-spinner mode="indeterminate" diameter="36"></mat-progress-spinner>
        <span>Loading garden beds…</span>
      </div>
    } @else if (store.beds().length === 0) {
      <div class="g-empty">
        <mat-icon>grid_view</mat-icon>
        <h3>Create your first garden bed</h3>
        <p>Start with a 4×3 raised bed or custom dimensions.</p>
        <button mat-flat-button type="button" (click)="openNewBedDialog()">Add Garden Bed</button>
      </div>
    } @else {
      <div class="g-filter-chips">
        @for (bed of store.beds(); track bed.id) {
          <button
            type="button"
            class="g-filter-chip"
            [class.active]="selectedBed()?.id === bed.id"
            (click)="selectBed(bed.id)"
          >
            {{ bed.name }} · {{ bed.cols }}×{{ bed.rows }} ft
          </button>
        }
      </div>

      @if (selectedBed(); as bed) {
        <section class="g-card bed-canvas">
          <div class="bed-toolbar">
            <div>
              <h2>{{ bed.name }}</h2>
              <div class="bed-badges">
                <span class="g-chip sage"><mat-icon>wb_sunny</mat-icon>{{ sunLabels[bed.sunExposure] }}</span>
                <span class="g-chip"><mat-icon>layers</mat-icon>{{ soilLabels[bed.soilType] }}</span>
                <span class="g-chip">{{ bedPlantedCount() }} / {{ bed.rows * bed.cols }} planted</span>
              </div>
              @if (bed.description) {
                <p class="bed-desc">{{ bed.description }}</p>
              }
            </div>
            <div class="bed-actions">
              <button mat-icon-button type="button" matTooltip="Edit bed" (click)="openEditBedDialog(bed)">
                <mat-icon>edit</mat-icon>
              </button>
              <button mat-icon-button type="button" matTooltip="Delete bed" (click)="deleteBed(bed)">
                <mat-icon>delete_outline</mat-icon>
              </button>
            </div>
          </div>

          <div class="g-soil-frame">
            <div class="g-bed-grid" [style.grid-template-columns]="'repeat(' + bed.cols + ', minmax(112px, 1fr))'">
              @for (slot of gridSlots(); track slot.key) {
                <button
                  type="button"
                  class="g-grid-cell"
                  [class.occupied]="!!slot.plant"
                  [class.conflict]="slot.hasConflict"
                  (click)="openCellDialog(bed, slot)"
                >
                  @if (slot.plant && slot.cell) {
                    <span class="g-plant-circle" [style.border-color]="slot.plant.color" [style.background]="slot.plant.color">
                      @if (store.getPlantImage(slot.plant) && !brokenImages.has(slot.plant.id)) {
                        <img class="g-plant-photo" [src]="store.getPlantImage(slot.plant)" [alt]="slot.plant.name" loading="lazy" (error)="onImgError(slot.plant.id)" />
                      } @else {
                        {{ slot.plant.name.charAt(0).toUpperCase() }}
                      }
                    </span>
                    <span class="plant-name">{{ slot.plant.name }}</span>
                    <span class="g-chip" [class]="stageClass(slot.cell.status)">{{ stageLabel(slot.cell.status) }}</span>
                    @if (slot.cell.notes) {
                      <mat-icon class="note-icon" matTooltip="Has notes">notes</mat-icon>
                    }
                    @if (slot.hasConflict) {
                      <span class="g-compat-badge avoid" matTooltip="Avoid planting near neighbor">!</span>
                    } @else if (slot.hasCompanion) {
                      <span class="g-compat-badge good" matTooltip="Great companion pairing">✓</span>
                    }
                  } @else {
                    <mat-icon class="empty-plus">add</mat-icon>
                    <span class="empty-label">Plant square</span>
                  }
                  <span class="coord">{{ slot.row + 1 }},{{ slot.col + 1 }}</span>
                </button>
              }
            </div>
          </div>
        </section>
      }
    }
  `,
  styles: [`
    .bed-canvas { padding: 20px; }
    .bed-toolbar { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 16px; h2 { margin: 0 0 8px; font-size: 1.3rem; font-weight: 500; } }
    .bed-badges { display: flex; flex-wrap: wrap; gap: 8px; }
    .bed-desc { margin: 8px 0 0; font-size: 0.88rem; color: var(--mat-sys-on-surface-variant); }
    .bed-actions { display: flex; gap: 2px; }
    .plant-name { font-size: 0.82rem; font-weight: 500; line-height: 1.2; }
    .note-icon { position: absolute; bottom: 6px; right: 6px; font-size: 14px; width: 14px; height: 14px; color: var(--mat-sys-on-surface-variant); }
    .empty-plus { color: var(--mat-sys-on-surface-variant); }
    .empty-label { font-size: 0.76rem; color: var(--mat-sys-on-surface-variant); }
    .coord { position: absolute; top: 6px; left: 8px; font-size: 0.68rem; color: var(--mat-sys-on-surface-variant); opacity: 0.7; }
  `],
})
export class GardenBedsComponent {
  readonly store = inject(GardenStoreService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly route = inject(ActivatedRoute);

  readonly sunLabels = SUN_LABELS;
  readonly soilLabels = SOIL_LABELS;
  readonly brokenImages = new Set<string>();
  readonly selectedBedId = signal<string | null>(this.route.snapshot.queryParamMap.get('bed'));

  readonly selectedBed = computed<GardenBed | null>(() => {
    const beds = this.store.beds();
    if (!beds.length) return null;
    const id = this.selectedBedId();
    return beds.find((b) => b.id === id) ?? beds[0];
  });

  readonly bedPlantedCount = computed(() => {
    const bed = this.selectedBed();
    return bed ? Object.keys(bed.cells ?? {}).length : 0;
  });

  readonly gridSlots = computed<GridSlot[]>(() => {
    const bed = this.selectedBed();
    if (!bed) return [];
    const plantMap = this.store.plantMap();
    const out: GridSlot[] = [];
    for (let r = 0; r < bed.rows; r++) {
      for (let c = 0; c < bed.cols; c++) {
        const key = `${r}_${c}`;
        const cell = bed.cells[key];
        const plant = cell ? plantMap.get(cell.plantId) : undefined;
        const alerts = cell ? this.store.getCellCompanionAlerts(bed, r, c) : [];
        out.push({ key, row: r, col: c, cell, plant, alerts, hasConflict: alerts.some((a) => a.relation === 'avoid'), hasCompanion: alerts.some((a) => a.relation === 'good') });
      }
    }
    return out;
  });

  selectBed(bedId: string): void {
    this.selectedBedId.set(bedId);
  }

  onImgError(plantId: string): void {
    this.brokenImages.add(plantId);
  }

  stageLabel(stage: GrowthStage): string {
    return stage === 'harvest-ready' ? 'Harvest' : stage === 'flowering' ? 'Flowering' : stage === 'growing' ? 'Growing' : 'Seedling';
  }

  stageClass(stage: GrowthStage): string {
    return stage === 'harvest-ready' ? 'terracotta' : stage === 'flowering' ? 'amber' : stage === 'growing' ? 'sage' : '';
  }

  openCellDialog(bed: GardenBed, slot: GridSlot): void {
    this.dialog
      .open<BedCellDialogComponent, BedCellDialogData, BedCellDialogResult>(BedCellDialogComponent, {
        width: '540px',
        maxWidth: '94vw',
        data: { bed, row: slot.row, col: slot.col, cell: slot.cell },
      })
      .afterClosed()
      .subscribe(async (result) => {
        if (!result) return;
        if (result.action === 'clear') {
          try {
            await this.store.updateBedCell(bed.id, slot.key, null);
            this.snackBar.open(`Cleared Row ${slot.row + 1}, Col ${slot.col + 1}`, 'OK', { duration: 2000 });
          } catch (err) {
            console.error('Failed to clear garden square', err);
            this.snackBar.open('Could not clear square. Please try again.', 'OK', { duration: 3500 });
          }
          return;
        }
        try {
          await this.store.updateBedCell(bed.id, slot.key, result.cell);
          const name = this.store.plantMap().get(result.cell.plantId)?.name ?? 'Plant';
          this.snackBar.open(`Saved ${name} at Row ${slot.row + 1}, Col ${slot.col + 1}`, 'OK', { duration: 2200 });
        } catch (err) {
          console.error('Failed to save garden square', err);
          this.snackBar.open('Could not save square. Please try again.', 'OK', { duration: 3500 });
        }
      });
  }

  openNewBedDialog(): void {
    this.dialog.open(BedDialogComponent, { width: '500px', maxWidth: '94vw' }).afterClosed().subscribe(async (result) => {
      if (!result) return;
      await this.store.saveBed({ ...result, cells: {} });
      const latest = this.store.beds()[this.store.beds().length - 1];
      if (latest) this.selectBed(latest.id);
      this.snackBar.open(`Created "${result.name}"`, 'OK', { duration: 2200 });
    });
  }

  openEditBedDialog(bed: GardenBed): void {
    this.dialog.open(BedDialogComponent, { width: '500px', maxWidth: '94vw', data: bed }).afterClosed().subscribe(async (result) => {
      if (!result) return;
      await this.store.saveBed({ ...result, cells: bed.cells }, bed.id);
      this.snackBar.open(`Updated "${result.name}"`, 'OK', { duration: 2200 });
    });
  }

  async deleteBed(bed: GardenBed): Promise<void> {
    if (!confirm(`Delete "${bed.name}" and its layout?`)) return;
    await this.store.deleteBed(bed.id);
    this.selectedBedId.set(this.store.beds()[0]?.id ?? null);
    this.snackBar.open(`Deleted "${bed.name}"`, 'OK', { duration: 2200 });
  }
}
