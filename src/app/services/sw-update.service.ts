import { DOCUMENT } from '@angular/common';
import { ApplicationRef, DestroyRef, inject, Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatSnackBar, MatSnackBarRef, TextOnlySnackBar } from '@angular/material/snack-bar';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { concat, filter, first, interval } from 'rxjs';

const UPDATE_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;

@Injectable({
  providedIn: 'root',
})
export class SwUpdateService {
  private readonly swUpdate = inject(SwUpdate);
  private readonly snackBar = inject(MatSnackBar);
  private readonly appRef = inject(ApplicationRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);

  private initialized = false;
  private activeSnackBarRef?: MatSnackBarRef<TextOnlySnackBar>;

  listenForUpdates(): void {
    if (!this.swUpdate.isEnabled || this.initialized) {
      return;
    }

    this.initialized = true;

    this.swUpdate.versionUpdates
      .pipe(
        filter((event): event is VersionReadyEvent => event.type === 'VERSION_READY'),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.showUpdatePrompt();
      });

    const appIsStable$ = this.appRef.isStable.pipe(first((isStable) => isStable === true));
    const everySixHours$ = interval(UPDATE_CHECK_INTERVAL_MS);
    concat(appIsStable$, everySixHours$)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        void this.checkForUpdate();
      });
  }

  private showUpdatePrompt(): void {
    if (this.activeSnackBarRef) {
      return;
    }

    const snackBarRef = this.snackBar.open('A new version is available.', 'Reload', {
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
    });

    this.activeSnackBarRef = snackBarRef;

    snackBarRef
      .onAction()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        void this.activateUpdateAndReload();
      });

    snackBarRef
      .afterDismissed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.activeSnackBarRef = undefined;
      });
  }

  private async checkForUpdate(): Promise<void> {
    try {
      await this.swUpdate.checkForUpdate();
    } catch (error) {
      console.error('Failed to check for app updates:', error);
    }
  }

  private async activateUpdateAndReload(): Promise<void> {
    try {
      await this.swUpdate.activateUpdate();
      this.reloadPage();
    } catch (error) {
      console.error('Failed to activate app update:', error);
    }
  }

  protected reloadPage(): void {
    this.document.defaultView?.location.reload();
  }
}
