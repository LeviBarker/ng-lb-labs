import { Component, effect, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { GardenStoreService } from '../../services/garden-store.service';

@Component({
  selector: 'app-garden-settings',
  standalone: true,
  imports: [FormsModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, MatProgressBarModule, MatSnackBarModule],
  template: `
    <header class="g-page-header">
      <div>
        <h1>Garden Settings</h1>
        <p>Manage your gardener profile, backup data, and Firestore sync status.</p>
      </div>
    </header>

    <div class="settings-grid">
      <section class="g-card settings-card">
        <h2>Gardener Profile</h2>
        @if (store.syncing()) {
          <mat-progress-bar mode="indeterminate" class="profile-progress" aria-label="Loading profile"></mat-progress-bar>
        }
        <form class="profile-form" (ngSubmit)="saveProfile()">
          <mat-form-field appearance="outline">
            <mat-label>Display Name</mat-label>
            <input matInput name="displayName" [(ngModel)]="displayName" [disabled]="store.syncing() || !store.isCloudActive()" maxlength="80" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Hardiness Zone (e.g. 8b)</mat-label>
            <input matInput name="zone" [(ngModel)]="zone" [disabled]="store.syncing() || !store.isCloudActive()" maxlength="20" />
          </mat-form-field>
          <button mat-flat-button type="submit" [disabled]="store.syncing() || !store.isCloudActive()">Save Profile</button>
        </form>
      </section>

      <section class="g-card settings-card">
        <h2>Cloud Sync Status</h2>
        <div class="g-alert" [class.good]="store.isCloudActive()" [class.avoid]="!store.isCloudActive()">
          <mat-icon>{{ store.isCloudActive() ? 'cloud_done' : 'lock' }}</mat-icon>
          <span>
            @if (store.isCloudActive()) {
              Signed in via <strong>ng-lb-labs</strong> — beds, plants, tasks, and journal entries sync live to Cloud Firestore under <code>users/{{ store.currentUser()?.uid }}</code>.
            } @else {
              Sign in with Google in the top toolbar to access and sync your garden data with Cloud Firestore.
            }
          </span>
        </div>

        <h3 class="sub-h">Data Management</h3>
        <div class="actions">
          <button mat-stroked-button type="button" (click)="exportJson()" [disabled]="store.syncing() || !store.isCloudActive()">
            <mat-icon>download</mat-icon>
            Export JSON
          </button>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .settings-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
    @media (max-width: 860px) { .settings-grid { grid-template-columns: 1fr; } }
    .settings-card { padding: 20px; h2 { margin: 0 0 14px; font-size: 1.15rem; font-weight: 500; } }
    .profile-progress { margin-bottom: 12px; border-radius: 999px; overflow: hidden; }
    .profile-form { display: flex; flex-direction: column; gap: 6px; align-items: flex-start; mat-form-field { width: 100%; } }
    .sub-h { margin: 20px 0 10px; font-size: 0.95rem; font-weight: 500; }
    .actions { display: flex; flex-wrap: wrap; gap: 10px; }
  `],
})
export class GardenSettingsComponent {
  readonly store = inject(GardenStoreService);
  private readonly snackBar = inject(MatSnackBar);

  displayName = '';
  zone = '';

  constructor() {
    effect(() => {
      const profile = this.store.profile();
      this.displayName = profile.displayName;
      this.zone = profile.zone ?? '';
    });
  }

  async saveProfile(): Promise<void> {
    await this.store.updateProfile({ displayName: this.displayName, zone: this.zone });
    this.snackBar.open('Profile updated', 'OK', { duration: 2000 });
  }

  exportJson(): void {
    const data = this.store.exportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `verdant-garden-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    this.snackBar.open('Backup exported', 'OK', { duration: 2000 });
  }
}
