import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatSnackBar, MatSnackBarRef, TextOnlySnackBar } from '@angular/material/snack-bar';
import { SwUpdate, VersionEvent } from '@angular/service-worker';
import { BehaviorSubject, Subject } from 'rxjs';
import { SwUpdateService } from './sw-update.service';

describe('SwUpdateService', () => {
  let service: SwUpdateService;
  let versionUpdates$: Subject<VersionEvent>;
  let isStable$: BehaviorSubject<boolean>;
  let swUpdateMock: {
    isEnabled: boolean;
    versionUpdates: Subject<VersionEvent>;
    checkForUpdate: jasmine.Spy<() => Promise<boolean>>;
    activateUpdate: jasmine.Spy<() => Promise<boolean>>;
  };
  let snackBarMock: jasmine.SpyObj<MatSnackBar>;
  let onAction$: Subject<void>;
  let afterDismissed$: Subject<void>;
  let snackBarRefMock: jasmine.SpyObj<MatSnackBarRef<TextOnlySnackBar>>;

  const versionReadyEvent: VersionEvent = {
    type: 'VERSION_READY',
    currentVersion: { hash: 'old-hash' },
    latestVersion: { hash: 'new-hash' },
  };

  function setup(isEnabled = true) {
    versionUpdates$ = new Subject<VersionEvent>();
    isStable$ = new BehaviorSubject<boolean>(false);
    onAction$ = new Subject<void>();
    afterDismissed$ = new Subject<void>();

    swUpdateMock = {
      isEnabled,
      versionUpdates: versionUpdates$,
      checkForUpdate: jasmine.createSpy('checkForUpdate').and.resolveTo(false),
      activateUpdate: jasmine.createSpy('activateUpdate').and.resolveTo(true),
    };

    snackBarRefMock = jasmine.createSpyObj<MatSnackBarRef<TextOnlySnackBar>>('MatSnackBarRef', [
      'onAction',
      'afterDismissed',
    ]);
    snackBarRefMock.onAction.and.returnValue(onAction$.asObservable());
    snackBarRefMock.afterDismissed.and.returnValue(afterDismissed$.asObservable() as any);

    snackBarMock = jasmine.createSpyObj<MatSnackBar>('MatSnackBar', ['open']);
    snackBarMock.open.and.returnValue(snackBarRefMock);

    TestBed.configureTestingModule({
      providers: [
        SwUpdateService,
        { provide: SwUpdate, useValue: swUpdateMock },
        { provide: MatSnackBar, useValue: snackBarMock },
      ],
    });

    const appRef = TestBed.inject(ApplicationRef);
    Object.defineProperty(appRef, 'isStable', {
      configurable: true,
      value: isStable$.asObservable(),
    });

    service = TestBed.inject(SwUpdateService);
  }

  it('should not subscribe or check for updates when service worker is disabled', () => {
    setup(false);
    service.listenForUpdates();

    isStable$.next(true);
    versionUpdates$.next(versionReadyEvent);

    expect(swUpdateMock.checkForUpdate).not.toHaveBeenCalled();
    expect(snackBarMock.open).not.toHaveBeenCalled();
  });

  it('should check for updates once the app becomes stable', () => {
    setup(true);
    service.listenForUpdates();

    expect(swUpdateMock.checkForUpdate).not.toHaveBeenCalled();

    isStable$.next(true);
    expect(swUpdateMock.checkForUpdate).toHaveBeenCalledTimes(1);
  });

  it('should show a snackbar pop-up when a new version is ready', () => {
    setup(true);
    service.listenForUpdates();

    versionUpdates$.next({
      type: 'VERSION_DETECTED',
      version: { hash: 'new-hash' },
    });
    expect(snackBarMock.open).not.toHaveBeenCalled();

    versionUpdates$.next(versionReadyEvent);
    expect(snackBarMock.open).toHaveBeenCalledOnceWith('A new version is available.', 'Reload', {
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
    });
  });

  it('should not open duplicate snackbars while one is active', () => {
    setup(true);
    service.listenForUpdates();

    versionUpdates$.next(versionReadyEvent);
    versionUpdates$.next(versionReadyEvent);
    expect(snackBarMock.open).toHaveBeenCalledTimes(1);

    afterDismissed$.next();
    versionUpdates$.next(versionReadyEvent);
    expect(snackBarMock.open).toHaveBeenCalledTimes(2);
  });

  it('should activate the update and reload when Reload is clicked', async () => {
    setup(true);
    const reloadSpy = spyOn<any>(service, 'reloadPage');
    service.listenForUpdates();

    versionUpdates$.next(versionReadyEvent);
    onAction$.next();

    await Promise.resolve();
    expect(swUpdateMock.activateUpdate).toHaveBeenCalledTimes(1);
    expect(reloadSpy).toHaveBeenCalledTimes(1);
  });

  it('should ignore repeated listenForUpdates calls', () => {
    setup(true);
    service.listenForUpdates();
    service.listenForUpdates();

    versionUpdates$.next(versionReadyEvent);
    expect(snackBarMock.open).toHaveBeenCalledTimes(1);
  });
});
