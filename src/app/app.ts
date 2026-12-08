import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterLink, RouterOutlet } from '@angular/router';
import { TemperatureUnitPreference } from './core/temperature-unit-preference';
import { injectOpenHelp } from './features/help/open-help';
import { OfflineBanner, PAGE_SHOWS_OFFLINE } from './features/offline/offline-banner';
import { PAGE_HAS_SKY } from './shared/sky';

/**
 * App shell: the toolbar with the °C / °F switch and the help button, the "no internet" banner
 * and the current page.
 * Pages marked with `PAGE_HAS_SKY` draw a sky behind themselves; the shell then switches to the
 * sky theme (light text, see `.sky-theme` in styles.scss) and a transparent toolbar.
 */
@Component({
  imports: [
    RouterOutlet,
    RouterLink,
    MatButtonModule,
    MatButtonToggleModule,
    MatToolbarModule,
    MatIconModule,
    OfflineBanner,
  ],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
  host: {
    '[class.sky-theme]': 'skyPage()',
  },
})
export class App {
  /** The current page explains being offline itself, so the banner stays hidden. */
  protected readonly pageShowsOffline = signal(false);
  /** The current page is drawn on the sky. */
  protected readonly skyPage = signal(false);
  protected readonly openHelp = injectOpenHelp();
  protected readonly temperatureUnit = inject(TemperatureUnitPreference);

  protected onPageChange(outlet: RouterOutlet): void {
    const data = outlet.activatedRouteData;
    this.pageShowsOffline.set(data[PAGE_SHOWS_OFFLINE] === true);
    this.skyPage.set(data[PAGE_HAS_SKY] === true);
  }
}
