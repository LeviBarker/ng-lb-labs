import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { TASK_TYPE_META, TaskPriority, TaskType } from '../../models/garden.models';
import { GardenStoreService } from '../../services/garden-store.service';

@Component({
  selector: 'app-task-dialog',
  standalone: true,
  imports: [FormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <h2 mat-dialog-title>New Care Task</h2>
    <mat-dialog-content>
      <form class="g-dialog-grid" id="taskForm" (ngSubmit)="save()">
        <mat-form-field appearance="outline" class="span-2">
          <mat-label>Task Title</mat-label>
          <input matInput name="title" [(ngModel)]="title" required maxlength="120" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Type</mat-label>
          <mat-select name="type" [(ngModel)]="type">
            @for (key of taskTypes; track key) {
              <mat-option [value]="key">{{ taskMeta[key].label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Priority</mat-label>
          <mat-select name="priority" [(ngModel)]="priority">
            <mat-option value="low">Low</mat-option>
            <mat-option value="medium">Medium</mat-option>
            <mat-option value="high">High</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Due Date</mat-label>
          <input matInput type="date" name="dueDate" [(ngModel)]="dueDate" required />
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
        <mat-form-field appearance="outline" class="span-2">
          <mat-label>Notes (optional)</mat-label>
          <textarea matInput name="notes" [(ngModel)]="notes" rows="2" maxlength="400"></textarea>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close type="button">Cancel</button>
      <button mat-flat-button type="submit" form="taskForm" [disabled]="!title.trim() || !dueDate">Add Task</button>
    </mat-dialog-actions>
  `,
})
export class TaskDialogComponent {
  readonly store = inject(GardenStoreService);
  private readonly dialogRef = inject(MatDialogRef<TaskDialogComponent>);
  readonly taskMeta = TASK_TYPE_META;
  readonly taskTypes: TaskType[] = ['water', 'fertilize', 'prune', 'harvest', 'plant', 'pest-control', 'other'];

  title = '';
  type: TaskType = 'water';
  priority: TaskPriority = 'medium';
  dueDate = new Date().toISOString().slice(0, 10);
  bedId = '';
  notes = '';

  save(): void {
    if (!this.title.trim() || !this.dueDate) return;
    this.dialogRef.close({
      title: this.title.trim(),
      type: this.type,
      priority: this.priority,
      dueDate: this.dueDate,
      bedId: this.bedId || undefined,
      notes: this.notes.trim(),
      completed: false,
      completedAt: null,
    });
  }
}
