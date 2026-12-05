import { Component, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterLink, RouterOutlet } from '@angular/router';
import { OfflineBanner, PAGE_SHOWS_OFFLINE } from './features/offline/offline-banner';

/** App shell: the toolbar, the "no internet" banner and the current page. */
@Component({
  imports: [RouterOutlet, RouterLink, MatToolbarModule, MatIconModule, OfflineBanner],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  /** The current page explains being offline itself, so the banner stays hidden. */
  protected readonly pageShowsOffline = signal(false);

  protected onPageChange(outlet: RouterOutlet): void {
    this.pageShowsOffline.set(outlet.activatedRouteData[PAGE_SHOWS_OFFLINE] === true);
  }
}
