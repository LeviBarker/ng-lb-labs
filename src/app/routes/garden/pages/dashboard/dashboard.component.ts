import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { GardenStoreService } from '../../services/garden-store.service';
import {
  CareTask,
  GardenBed,
  JOURNAL_TYPE_META,
  SUN_LABELS,
  TASK_TYPE_META,
} from '../../models/garden.models';

@Component({
  selector: 'app-garden-dashboard',
  standalone: true,
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatCheckboxModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
  ],
  template: `
    <header class="g-page-header">
      <div>
        <h1>Good {{ timeOfDay() }}, {{ greetingName() }}</h1>
        @if (store.syncing()) {
          <p>Loading your garden data…</p>
        } @else {
          <p>
            {{ store.stats().plantedSlots }} of {{ store.stats().totalSlots }} square feet planted across
            {{ store.stats().totalBeds }} active garden {{ store.stats().totalBeds === 1 ? 'bed' : 'beds' }}.
          </p>
        }
      </div>
      <div class="header-actions">
        <a mat-stroked-button routerLink="tasks">
          <mat-icon>add_task</mat-icon>
          Care Tasks
        </a>
        <a mat-flat-button routerLink="beds">
          <mat-icon>grid_view</mat-icon>
          Plan Beds
        </a>
      </div>
    </header>

    @if (store.syncing()) {
      <div class="g-loading" role="status" aria-live="polite">
        <mat-progress-spinner mode="indeterminate" diameter="36"></mat-progress-spinner>
        <span>Loading garden overview…</span>
      </div>
    } @else {
      <section class="stats-grid">
        <div class="g-card stat-card">
          <mat-icon class="stat-icon sage">grid_view</mat-icon>
          <div class="stat-value">{{ store.stats().totalBeds }}</div>
          <div class="stat-label">Active Garden Beds</div>
          <div class="stat-hint">{{ store.stats().occupancyPercent }}% space planted</div>
        </div>

        <div class="g-card stat-card">
          <mat-icon class="stat-icon sage">yard</mat-icon>
          <div class="stat-value">{{ store.stats().plantedSlots }}</div>
          <div class="stat-label">Planted Squares</div>
          <div class="stat-hint">{{ store.stats().totalSlots - store.stats().plantedSlots }} open slots</div>
        </div>

        <div class="g-card stat-card">
          <mat-icon class="stat-icon terra">agriculture</mat-icon>
          <div class="stat-value">{{ store.stats().harvestReady }}</div>
          <div class="stat-label">Ready to Harvest</div>
          <div class="stat-hint">Across all beds</div>
        </div>

        <div class="g-card stat-card">
          <mat-icon class="stat-icon amber">water_drop</mat-icon>
          <div class="stat-value">{{ store.stats().dueToday }}</div>
          <div class="stat-label">Tasks Due Today</div>
          <div class="stat-hint">{{ store.stats().openTasksCount }} open total</div>
        </div>
      </section>

      <div class="dash-cols">
        <section class="g-card panel">
          <div class="panel-header">
            <h2>Your Garden Beds</h2>
            <a mat-button routerLink="beds">Open planner</a>
          </div>
          @if (store.beds().length === 0) {
            <div class="g-empty">
              <p>No beds created yet.</p>
              <a mat-stroked-button routerLink="beds">Create your first bed</a>
            </div>
          } @else {
            <div class="beds-list">
              @for (bed of store.beds(); track bed.id) {
                <a class="bed-row" routerLink="beds" [queryParams]="{ bed: bed.id }">
                  <div class="mini-grid" [style.grid-template-columns]="'repeat(' + bed.cols + ', 1fr)'">
                    @for (slot of getBedSlots(bed); track slot.key) {
                      <span class="mini-cell" [style.background]="slot.color || 'rgba(255,255,255,0.08)'"></span>
                    }
                  </div>
                  <div class="bed-row-info">
                    <div class="bed-title">{{ bed.name }}</div>
                    <div class="bed-meta">{{ bed.cols }}×{{ bed.rows }} ft · {{ sunLabels[bed.sunExposure] }}</div>
                    <div class="occ-row">
                      <mat-progress-bar mode="determinate" [value]="getBedOccupancy(bed)"></mat-progress-bar>
                      <span>{{ getBedOccupancy(bed) }}%</span>
                    </div>
                  </div>
                  <mat-icon>chevron_right</mat-icon>
                </a>
              }
            </div>
          }
        </section>

        <section class="g-card panel">
          <div class="panel-header">
            <h2>Upcoming Care</h2>
            <a mat-button routerLink="tasks">View all</a>
          </div>
          @if (upcomingTasks().length === 0) {
            <div class="g-empty">
              <mat-icon>check_circle</mat-icon>
              <p>All caught up!</p>
            </div>
          } @else {
            <div class="task-list">
              @for (task of upcomingTasks(); track task.id) {
                <div class="task-row" [class.overdue]="isOverdue(task.dueDate)">
                  <mat-checkbox [checked]="task.completed" (change)="toggleTask(task)"></mat-checkbox>
                  <div class="task-info">
                    <div class="task-title">{{ task.title }}</div>
                    <div class="task-meta">
                      <span class="g-chip">
                        <mat-icon>{{ taskMeta[task.type].icon }}</mat-icon>
                        {{ taskMeta[task.type].label }}
                      </span>
                      <span class="due-text">{{ formatDueDate(task.dueDate) }}</span>
                    </div>
                  </div>
                </div>
              }
            </div>
          }
        </section>
      </div>

      @if (recentJournal().length > 0) {
        <section class="g-card panel">
          <div class="panel-header">
            <h2>Recent Journal & Harvests</h2>
            <a mat-button routerLink="journal">Open journal</a>
          </div>
          <div class="journal-grid">
            @for (entry of recentJournal(); track entry.id) {
              <div class="journal-item">
                <div class="j-top">
                  <span class="g-chip">
                    <mat-icon>{{ journalMeta[entry.entryType].icon }}</mat-icon>
                    {{ journalMeta[entry.entryType].label }}
                  </span>
                  <span class="due-text">{{ entry.date }}</span>
                </div>
                <h3>{{ entry.title }}</h3>
                <p>{{ entry.notes }}</p>
              </div>
            }
          </div>
        </section>
      }
    }
  `,
  styles: [`
    .header-actions { display: flex; gap: 10px; flex-wrap: wrap; }
    .stats-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; margin-bottom: 18px; }
    @media (max-width: 960px) { .stats-grid { grid-template-columns: repeat(2, 1fr); } }
    @media (max-width: 520px) { .stats-grid { grid-template-columns: 1fr; } }
    .stat-card { padding: 18px; display: flex; flex-direction: column; gap: 4px; }
    .stat-icon { margin-bottom: 6px; &.sage { color: #6cc992; } &.terra { color: #e5936d; } &.amber { color: #e2b857; } }
    .stat-value { font-size: 1.85rem; font-weight: 500; }
    .stat-label { font-size: 0.88rem; font-weight: 500; }
    .stat-hint { font-size: 0.78rem; color: var(--mat-sys-on-surface-variant); }
    .dash-cols { display: grid; grid-template-columns: 1.2fr 1fr; gap: 18px; margin-bottom: 18px; }
    @media (max-width: 960px) { .dash-cols { grid-template-columns: 1fr; } }
    .panel { padding: 18px; }
    .panel-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; h2 { margin: 0; font-size: 1.15rem; font-weight: 500; } }
    .beds-list, .task-list { display: flex; flex-direction: column; gap: 10px; }
    .bed-row { display: flex; align-items: center; gap: 14px; padding: 10px; border-radius: 12px; border: 1px solid var(--mat-sys-outline-variant); text-decoration: none; color: inherit; background: var(--mat-sys-surface-container-low); }
    .bed-row:hover { border-color: var(--mat-sys-primary); }
    .mini-grid { display: grid; gap: 3px; width: 68px; flex-shrink: 0; padding: 4px; border-radius: 8px; background: rgba(0,0,0,0.3); }
    .mini-cell { aspect-ratio: 1; border-radius: 3px; }
    .bed-row-info { flex: 1; min-width: 0; }
    .bed-title { font-weight: 500; }
    .bed-meta { font-size: 0.78rem; color: var(--mat-sys-on-surface-variant); margin-bottom: 6px; }
    .occ-row { display: flex; align-items: center; gap: 8px; font-size: 0.78rem; mat-progress-bar { flex: 1; } }
    .task-row { display: flex; align-items: flex-start; gap: 6px; padding: 8px; border-radius: 10px; border: 1px solid var(--mat-sys-outline-variant); background: var(--mat-sys-surface-container-low); }
    .task-row.overdue { border-color: #f28b82; }
    .task-info { flex: 1; min-width: 0; }
    .task-title { font-weight: 500; margin-bottom: 4px; }
    .task-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .due-text { font-size: 0.76rem; color: var(--mat-sys-on-surface-variant); }
    .journal-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
    @media (max-width: 900px) { .journal-grid { grid-template-columns: 1fr; } }
    .journal-item { padding: 14px; border-radius: 12px; border: 1px solid var(--mat-sys-outline-variant); background: var(--mat-sys-surface-container-low); h3 { margin: 8px 0 4px; font-size: 1rem; font-weight: 500; } p { margin: 0; font-size: 0.84rem; color: var(--mat-sys-on-surface-variant); } }
    .j-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  `],
})
export class GardenDashboardComponent {
  readonly store = inject(GardenStoreService);
  private readonly snackBar = inject(MatSnackBar);

  readonly sunLabels = SUN_LABELS;
  readonly taskMeta = TASK_TYPE_META;
  readonly journalMeta = JOURNAL_TYPE_META;

  readonly upcomingTasks = computed(() =>
    this.store.tasks().filter((t) => !t.completed).slice(0, 5)
  );
  readonly recentJournal = computed(() => this.store.journal().slice(0, 3));

  readonly greetingName = computed(() => {
    const userName = this.store.currentUser()?.displayName?.trim();
    const profileName = this.store.profile().displayName.trim();
    const raw = userName || profileName;
    if (!raw || raw === 'Home Gardener') return 'Gardener';
    return raw.split(' ')[0];
  });

  timeOfDay(): string {
    const h = new Date().getHours();
    if (h < 12) return 'morning';
    if (h < 17) return 'afternoon';
    return 'evening';
  }

  getBedSlots(bed: GardenBed): Array<{ key: string; color: string | null }> {
    const plantMap = this.store.plantMap();
    const out: Array<{ key: string; color: string | null }> = [];
    for (let r = 0; r < bed.rows; r++) {
      for (let c = 0; c < bed.cols; c++) {
        const key = `${r}_${c}`;
        const cell = bed.cells[key];
        const plant = cell ? plantMap.get(cell.plantId) : undefined;
        out.push({ key, color: plant?.color ?? null });
      }
    }
    return out;
  }

  getBedOccupancy(bed: GardenBed): number {
    const total = bed.rows * bed.cols;
    if (!total) return 0;
    return Math.round((Object.keys(bed.cells ?? {}).length / total) * 100);
  }

  isOverdue(dueDate: string): boolean {
    return dueDate < new Date().toISOString().slice(0, 10);
  }

  formatDueDate(dueDate: string): string {
    const today = new Date().toISOString().slice(0, 10);
    if (dueDate === today) return 'Today';
    if (dueDate < today) return `Overdue (${dueDate})`;
    return `Due ${dueDate}`;
  }

  async toggleTask(task: CareTask): Promise<void> {
    await this.store.toggleTask(task);
    this.snackBar.open(task.completed ? 'Task reopened' : 'Task completed!', 'OK', { duration: 2000 });
  }
}
