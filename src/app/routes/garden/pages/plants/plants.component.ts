import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Plant, PlantCategory, SUN_LABELS } from '../../models/garden.models';
import { GardenStoreService } from '../../services/garden-store.service';
import { PlantDialogComponent } from './plant-dialog.component';

@Component({
  selector: 'app-garden-plants',
  standalone: true,
  imports: [FormsModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, MatDialogModule, MatProgressSpinnerModule, MatSnackBarModule],
  template: `
    <header class="g-page-header">
      <div>
        <h1>Plant Catalog</h1>
        <p>Browse spacing, watering cadence, harvest timing, and companion pairings.</p>
      </div>
      <button mat-flat-button type="button" [disabled]="store.syncing()" (click)="openAddPlantDialog()">
        <mat-icon>add</mat-icon>
        Add Custom Plant
      </button>
    </header>

    <div class="filter-bar">
      <mat-form-field appearance="outline" class="search-field" subscriptSizing="dynamic">
        <mat-icon matPrefix>search</mat-icon>
        <input matInput placeholder="Search plants or companions…" [ngModel]="search()" (ngModelChange)="search.set($event)" />
      </mat-form-field>

      <div class="g-filter-chips no-margin">
        @for (cat of categories; track cat.value) {
          <button type="button" class="g-filter-chip" [class.active]="selectedCategory() === cat.value" (click)="selectedCategory.set(cat.value)">
            {{ cat.label }}
          </button>
        }
      </div>
    </div>

    @if (store.syncing()) {
      <div class="g-loading" role="status" aria-live="polite">
        <mat-progress-spinner mode="indeterminate" diameter="36"></mat-progress-spinner>
        <span>Loading plant catalog…</span>
      </div>
    } @else {
    <div class="plants-grid">
      @for (plant of filteredPlants(); track plant.id) {
        <article class="g-card plant-card">
          <div class="card-top">
            <div class="photo-wrap" [style.border-color]="plant.color" [style.background]="plant.color">
              @if (store.getPlantImage(plant) && !brokenImages.has(plant.id)) {
                <img class="g-plant-photo" [src]="store.getPlantImage(plant)" [alt]="plant.name" loading="lazy" (error)="onImgError(plant.id)" />
              } @else {
                <span>{{ plant.name.charAt(0).toUpperCase() }}</span>
              }
            </div>
            <div class="heading">
              <h3>{{ plant.name }}</h3>
              @if (plant.scientificName) { <span class="latin">{{ plant.scientificName }}</span> }
            </div>
            @if (plant.isCustom) {
              <button mat-icon-button type="button" (click)="deleteCustomPlant(plant)"><mat-icon>delete_outline</mat-icon></button>
            }
          </div>

          <div class="pills">
            <span class="g-chip">{{ plant.category }}</span>
            <span class="g-chip sage">{{ sunLabels[plant.sun] }}</span>
            <span class="g-chip amber">{{ plant.season }}</span>
          </div>

          <div class="specs">
            <div><span>Spacing</span><strong>{{ plant.spacingPerSqFt }} / ft²</strong></div>
            <div><span>Water</span><strong>Every {{ plant.waterFrequencyDays }}d</strong></div>
            <div><span>Harvest</span><strong>{{ plant.daysToHarvest }}d</strong></div>
          </div>

          @if (plant.notes) { <p class="notes">{{ plant.notes }}</p> }
          @if (plant.companions.length) {
            <div class="pairing good"><mat-icon>check_circle</mat-icon>Pairs with {{ plant.companions.join(', ') }}</div>
          }
          @if (plant.avoid.length) {
            <div class="pairing avoid"><mat-icon>block</mat-icon>Keep away from {{ plant.avoid.join(', ') }}</div>
          }
        </article>
      }
    </div>
    }
  `,
  styles: [`
    .filter-bar { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; margin-bottom: 18px; }
    .search-field { flex: 1; min-width: 220px; max-width: 360px; }
    .no-margin { margin-bottom: 0; }
    .plants-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 16px; }
    .plant-card { padding: 18px; display: flex; flex-direction: column; gap: 10px; }
    .card-top { display: flex; align-items: center; gap: 12px; }
    .photo-wrap { width: 52px; height: 52px; border-radius: 12px; overflow: hidden; flex-shrink: 0; border: 2px solid var(--mat-sys-outline-variant); display: grid; place-items: center; color: #fff; font-weight: 600; font-size: 1.25rem; }
    .heading { flex: 1; min-width: 0; h3 { margin: 0; font-size: 1.05rem; font-weight: 500; } .latin { font-size: 0.78rem; color: var(--mat-sys-on-surface-variant); font-style: italic; } }
    .pills { display: flex; flex-wrap: wrap; gap: 6px; text-transform: capitalize; }
    .specs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; padding: 10px; border-radius: 10px; background: var(--mat-sys-surface-container-low); div { display: flex; flex-direction: column; } span { font-size: 0.72rem; color: var(--mat-sys-on-surface-variant); } strong { font-size: 0.85rem; } }
    .notes { margin: 0; font-size: 0.84rem; color: var(--mat-sys-on-surface-variant); }
    .pairing { display: flex; align-items: flex-start; gap: 6px; font-size: 0.8rem; mat-icon { font-size: 16px; width: 16px; height: 16px; flex-shrink: 0; } &.good mat-icon { color: #6cc992; } &.avoid mat-icon { color: #f28b82; } }
  `],
})
export class GardenPlantsComponent {
  readonly store = inject(GardenStoreService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly sunLabels = SUN_LABELS;
  readonly search = signal('');
  readonly selectedCategory = signal<PlantCategory | 'all'>('all');
  readonly brokenImages = new Set<string>();

  readonly categories: Array<{ value: PlantCategory | 'all'; label: string }> = [
    { value: 'all', label: 'All Plants' },
    { value: 'vegetable', label: 'Vegetables' },
    { value: 'herb', label: 'Herbs' },
    { value: 'flower', label: 'Flowers' },
    { value: 'fruit', label: 'Fruits' },
  ];

  readonly filteredPlants = computed(() => {
    const q = this.search().trim().toLowerCase();
    const cat = this.selectedCategory();
    return this.store.allPlants().filter((p) => {
      if (cat !== 'all' && p.category !== cat) return false;
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || (p.scientificName?.toLowerCase().includes(q) ?? false) || p.companions.some((c) => c.toLowerCase().includes(q));
    });
  });

  onImgError(plantId: string): void {
    this.brokenImages.add(plantId);
  }

  openAddPlantDialog(): void {
    this.dialog.open(PlantDialogComponent, { width: '520px', maxWidth: '94vw' }).afterClosed().subscribe(async (result) => {
      if (!result) return;
      await this.store.addCustomPlant(result);
      this.snackBar.open(`Added "${result.name}"`, 'OK', { duration: 2200 });
    });
  }

  async deleteCustomPlant(plant: Plant): Promise<void> {
    if (!confirm(`Remove custom plant "${plant.name}"?`)) return;
    await this.store.deleteCustomPlant(plant.id);
    this.snackBar.open(`Removed "${plant.name}"`, 'OK', { duration: 2000 });
  }
}
