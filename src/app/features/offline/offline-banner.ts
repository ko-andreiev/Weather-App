import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Component, computed, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Connectivity } from '../../core/connectivity';

/**
 * Route `data` key for a page that explains being offline itself (the city page says which data
 * it shows instead). The app shell hides the banner on such a page, so the user does not get
 * the same news twice.
 */
export const PAGE_SHOWS_OFFLINE = 'pageShowsOffline';

/**
 * The app-wide "no internet" banner, shown while the browser reports no network
 * (`Connectivity.online`). It goes away by itself when the network is back; "Спробувати ще"
 * checks again at once.
 */
@Component({
  selector: 'app-offline-banner',
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './offline-banner.html',
  styleUrl: './offline-banner.scss',
  // A live region that stays in the DOM, so screen readers announce the banner when it appears.
  host: { 'aria-live': 'polite' },
})
export class OfflineBanner {
  private readonly connectivity = inject(Connectivity);
  private readonly announcer = inject(LiveAnnouncer);

  /** Set on pages that explain being offline themselves (`PAGE_SHOWS_OFFLINE`). */
  readonly suppressed = input(false);

  protected readonly visible = computed(() => !this.connectivity.online() && !this.suppressed());

  protected retry(): void {
    if (!this.connectivity.recheck()) {
      void this.announcer.announce("Досі немає з'єднання з інтернетом");
    }
  }
}
