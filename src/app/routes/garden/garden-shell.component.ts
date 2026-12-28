import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatIcon } from '@angular/material/icon';
import { MatAnchor } from '@angular/material/button';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { GardenStoreService } from './services/garden-store.service';

interface GardenNavItem {
  label: string;
  route: string;
  icon: string;
  exact?: boolean;
}

@Component({
  selector: 'app-garden-shell',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatIcon,
    MatAnchor,
    MatProgressBar,
    MatProgressSpinner,
  ],
  template: `
    <div class="garden-scope">
      <div class="garden-subnav">
        <a mat-button routerLink="/" class="back-link">
          <mat-icon>arrow_back</mat-icon>
          Labs
        </a>

        <nav class="garden-nav-tabs" aria-label="Garden planner sections">
          @for (item of navItems; track item.route) {
            <a
              class="garden-tab"
              [routerLink]="item.route"
              routerLinkActive="active"
              [routerLinkActiveOptions]="{ exact: !!item.exact }"
            >
              <mat-icon>{{ item.icon }}</mat-icon>
              <span>{{ item.label }}</span>
              @if (item.route === 'tasks' && store.stats().dueToday > 0) {
                <span class="garden-tab-badge">{{ store.stats().dueToday }}</span>
              }
            </a>
          }
        </nav>

      </div>

      @if (store.syncing()) {
        <mat-progress-bar
          mode="indeterminate"
          class="garden-progress-bar"
          aria-label="Loading garden data"
        ></mat-progress-bar>
      }

      <main class="garden-outlet">
        <router-outlet />
      </main>

      <footer class="garden-footer">
        <span class="garden-sync-pill" [class.live]="store.isCloudActive() && !store.syncing()">
          @if (store.syncing()) {
            <mat-progress-spinner
              mode="indeterminate"
              diameter="14"
              aria-label="Syncing garden data"
            ></mat-progress-spinner>
            Syncing…
          } @else {
            <mat-icon>{{ store.isCloudActive() ? 'cloud_done' : 'lock' }}</mat-icon>
            {{ store.isCloudActive() ? 'Cloud Sync' : 'Sign in required' }}
          }
        </span>
      </footer>
    </div>
  `,
  styles: [`
    .garden-subnav {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 8px 14px;
      margin-bottom: 18px;
      border-radius: 14px;
      background: var(--mat-sys-surface-container);
      border: 1px solid var(--mat-sys-outline-variant);
      flex-wrap: wrap;
    }

    .garden-progress-bar {
      margin-bottom: 16px;
      border-radius: 999px;
      overflow: hidden;
    }

    .garden-nav-tabs {
      display: flex;
      align-items: center;
      gap: 4px;
      flex: 1;
      overflow-x: auto;
      scrollbar-width: none;
    }

    .garden-tab {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 7px 12px;
      border-radius: 999px;
      text-decoration: none;
      color: var(--mat-sys-on-surface-variant);
      font-size: 0.88rem;
      font-weight: 500;
      white-space: nowrap;
      transition: background 140ms ease, color 140ms ease;

      mat-icon { font-size: 18px; width: 18px; height: 18px; }
      &:hover { background: var(--mat-sys-surface-container-high); color: var(--mat-sys-on-surface); }
      &.active {
        background: var(--mat-sys-primary-container);
        color: var(--mat-sys-on-primary-container);
        font-weight: 600;
      }
    }

    .garden-tab-badge {
      min-width: 18px;
      height: 18px;
      padding: 0 5px;
      border-radius: 999px;
      background: var(--mat-sys-error);
      color: var(--mat-sys-on-error);
      font-size: 0.7rem;
      font-weight: 700;
      display: grid;
      place-items: center;
    }

    .garden-footer {
      display: flex;
      justify-content: flex-end;
      padding-top: 16px;
      margin-top: 24px;
      border-top: 1px solid var(--mat-sys-outline-variant);
    }

    .garden-sync-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 0.76rem;
      font-weight: 600;
      background: var(--mat-sys-surface-container-high);
      color: var(--mat-sys-on-surface-variant);
      white-space: nowrap;

      mat-icon { font-size: 15px; width: 15px; height: 15px; }
      &.live {
        background: rgba(74, 158, 107, 0.22);
        color: #8ee0ad;
      }
    }
  `],
})
export class GardenShellComponent {
  readonly store = inject(GardenStoreService);

  readonly navItems: GardenNavItem[] = [
    { label: 'Overview', route: '/garden', icon: 'space_dashboard', exact: true },
    { label: 'Beds', route: 'beds', icon: 'grid_view' },
    { label: 'Plants', route: 'plants', icon: 'local_florist' },
    { label: 'Tasks', route: 'tasks', icon: 'water_drop' },
    { label: 'Journal', route: 'journal', icon: 'menu_book' },
    { label: 'Settings', route: 'settings', icon: 'tune' },
  ];
}
