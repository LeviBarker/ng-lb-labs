import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { CareTask, TASK_TYPE_META } from '../../models/garden.models';
import { GardenStoreService } from '../../services/garden-store.service';
import { TaskDialogComponent } from './task-dialog.component';

type TaskFilter = 'open' | 'today' | 'completed' | 'all';

@Component({
  selector: 'app-garden-tasks',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, MatCheckboxModule, MatDialogModule, MatProgressSpinnerModule, MatSnackBarModule],
  template: `
    <header class="g-page-header">
      <div>
        <h1>Care Tasks</h1>
        <p>Stay on top of watering, feeding, pruning, and harvest reminders.</p>
      </div>
      <button mat-flat-button type="button" [disabled]="store.syncing()" (click)="openNewTask()">
        <mat-icon>add</mat-icon>
        New Task
      </button>
    </header>

    <div class="g-filter-chips">
      @for (f of filters; track f.value) {
        <button type="button" class="g-filter-chip" [class.active]="activeFilter() === f.value" (click)="activeFilter.set(f.value)">
          {{ f.label }}
        </button>
      }
    </div>

    @if (store.syncing()) {
      <div class="g-loading" role="status" aria-live="polite">
        <mat-progress-spinner mode="indeterminate" diameter="36"></mat-progress-spinner>
        <span>Loading care tasks…</span>
      </div>
    } @else if (filteredTasks().length === 0) {
      <div class="g-empty">
        <mat-icon>task_alt</mat-icon>
        <h3>No tasks in this view</h3>
        <p>Add a watering, fertilizing, or harvest reminder.</p>
        <button mat-stroked-button type="button" (click)="openNewTask()">Create task</button>
      </div>
    } @else {
      <div class="g-card tasks-list">
        @for (task of filteredTasks(); track task.id) {
          <div class="task-item" [class.done]="task.completed" [class.overdue]="!task.completed && task.dueDate < today">
            <mat-checkbox [checked]="task.completed" (change)="toggle(task)"></mat-checkbox>
            <div class="task-body">
              <div class="task-title">{{ task.title }}</div>
              @if (task.notes) { <p class="task-notes">{{ task.notes }}</p> }
              <div class="task-meta">
                <span class="g-chip"><mat-icon>{{ taskMeta[task.type].icon }}</mat-icon>{{ taskMeta[task.type].label }}</span>
                <span class="g-chip" [class]="priorityClass(task.priority)">{{ task.priority }}</span>
                @if (bedName(task.bedId); as bn) { <span class="g-chip">{{ bn }}</span> }
                <span class="due">{{ task.dueDate === today ? 'Due Today' : task.dueDate }}</span>
              </div>
            </div>
            <button mat-icon-button type="button" (click)="remove(task)"><mat-icon>delete_outline</mat-icon></button>
          </div>
        }
      </div>
    }
  `,
  styles: [`
    .tasks-list { overflow: hidden; }
    .task-item { display: flex; align-items: flex-start; gap: 8px; padding: 14px 16px 14px 8px; border-bottom: 1px solid var(--mat-sys-outline-variant); }
    .task-item:last-child { border-bottom: none; }
    .task-item.overdue { background: rgba(242, 139, 130, 0.08); }
    .task-item.done { opacity: 0.6; .task-title { text-decoration: line-through; } }
    .task-body { flex: 1; min-width: 0; }
    .task-title { font-weight: 500; margin-bottom: 4px; }
    .task-notes { margin: 0 0 8px; font-size: 0.84rem; color: var(--mat-sys-on-surface-variant); }
    .task-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; text-transform: capitalize; }
    .due { font-size: 0.78rem; color: var(--mat-sys-on-surface-variant); }
  `],
})
export class GardenTasksComponent {
  readonly store = inject(GardenStoreService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly taskMeta = TASK_TYPE_META;
  readonly today = new Date().toISOString().slice(0, 10);
  readonly activeFilter = signal<TaskFilter>('open');
  readonly filters: Array<{ value: TaskFilter; label: string }> = [
    { value: 'open', label: 'Open' },
    { value: 'today', label: 'Due Today & Overdue' },
    { value: 'completed', label: 'Completed' },
    { value: 'all', label: 'All Tasks' },
  ];

  readonly filteredTasks = computed(() => {
    const f = this.activeFilter();
    return this.store.tasks().filter((t) => {
      if (f === 'open') return !t.completed;
      if (f === 'today') return !t.completed && t.dueDate <= this.today;
      if (f === 'completed') return t.completed;
      return true;
    });
  });

  priorityClass(p: CareTask['priority']): string {
    return p === 'high' ? 'danger' : p === 'medium' ? 'amber' : 'sage';
  }

  bedName(bedId?: string): string | undefined {
    return bedId ? this.store.beds().find((b) => b.id === bedId)?.name : undefined;
  }

  openNewTask(): void {
    this.dialog.open(TaskDialogComponent, { width: '500px', maxWidth: '94vw' }).afterClosed().subscribe(async (result) => {
      if (!result) return;
      await this.store.saveTask(result);
      this.snackBar.open('Task added', 'OK', { duration: 2000 });
    });
  }

  async toggle(task: CareTask): Promise<void> {
    await this.store.toggleTask(task);
    this.snackBar.open(task.completed ? 'Task reopened' : 'Task marked complete', 'OK', { duration: 1800 });
  }

  async remove(task: CareTask): Promise<void> {
    await this.store.deleteTask(task.id);
    this.snackBar.open('Task deleted', 'OK', { duration: 1800 });
  }
}
