import { DOCUMENT, InjectionToken, Service, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter } from 'rxjs';

/** Reloads the page. A token so tests can watch it (jsdom cannot reload). */
export const RELOAD_PAGE = new InjectionToken<() => void>('RELOAD_PAGE', {
  providedIn: 'root',
  factory: () => {
    const location = inject(DOCUMENT).location;
    return () => location.reload();
  },
});

/**
 * New versions of the app. The service worker downloads a new version in the background; the
 * open tab keeps running the old one until it reloads. This offers that reload in a snack bar.
 */
@Service()
export class AppUpdates {
  private readonly updates = inject(SwUpdate);
  private readonly snackBar = inject(MatSnackBar);
  private readonly reloadPage = inject(RELOAD_PAGE);

  /** Starts listening. Call once at startup; does nothing without a service worker. */
  start(): void {
    if (!this.updates.isEnabled) {
      return;
    }
    this.updates.versionUpdates
      .pipe(filter((event): event is VersionReadyEvent => event.type === 'VERSION_READY'))
      .subscribe(() => this.offerReload('Доступна нова версія'));
    // The cached version is broken (e.g. its files were evicted): only a reload helps.
    this.updates.unrecoverable.subscribe(() =>
      this.offerReload('Застосунок потрібно перезавантажити'),
    );
  }

  private offerReload(message: string): void {
    this.snackBar
      .open(message, 'Оновити')
      .onAction()
      .subscribe(() => this.reloadPage());
  }
}
