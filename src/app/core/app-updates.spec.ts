import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  SwUpdate,
  UnrecoverableStateEvent,
  VersionEvent,
  VersionReadyEvent,
} from '@angular/service-worker';
import { Subject } from 'rxjs';
import { AppUpdates, RELOAD_PAGE } from './app-updates';

describe('AppUpdates', () => {
  let versionUpdates: Subject<VersionEvent>;
  let unrecoverable: Subject<UnrecoverableStateEvent>;
  let reload: ReturnType<typeof vi.fn>;

  function start(isEnabled = true): void {
    versionUpdates = new Subject();
    unrecoverable = new Subject();
    reload = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: SwUpdate, useValue: { isEnabled, versionUpdates, unrecoverable } },
        { provide: RELOAD_PAGE, useValue: reload },
      ],
    });
    TestBed.inject(AppUpdates).start();
  }

  function snackBar(): HTMLElement | null {
    return document.querySelector('mat-snack-bar-container');
  }

  afterEach(() => {
    TestBed.inject(MatSnackBar).dismiss();
  });

  const READY: VersionReadyEvent = {
    type: 'VERSION_READY',
    currentVersion: { hash: 'old' },
    latestVersion: { hash: 'new' },
  };

  it('offers to reload when a new version is ready, and reloads on «Оновити»', async () => {
    start();
    versionUpdates.next(READY);
    TestBed.tick();

    expect(snackBar()?.textContent).toContain('Доступна нова версія');
    const action = snackBar()?.querySelector('button');
    expect(action?.textContent).toContain('Оновити');
    action?.click();
    expect(reload).toHaveBeenCalledOnce();
  });

  it('ignores other version events', () => {
    start();
    versionUpdates.next({ type: 'VERSION_DETECTED', version: { hash: 'new' } });
    versionUpdates.next({ type: 'NO_NEW_VERSION_DETECTED', version: { hash: 'old' } });
    expect(TestBed.inject(MatSnackBar)._openedSnackBarRef).toBeNull();
  });

  it('asks for a reload when the cached version cannot be used', () => {
    start();
    unrecoverable.next({ type: 'UNRECOVERABLE_STATE', reason: 'evicted' });
    expect(TestBed.inject(MatSnackBar)._openedSnackBarRef).not.toBeNull();
  });

  it('does nothing without a service worker', () => {
    start(false);
    versionUpdates.next(READY);
    expect(TestBed.inject(MatSnackBar)._openedSnackBarRef).toBeNull();
  });
});
