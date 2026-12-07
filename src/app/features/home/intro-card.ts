import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { DismissedHints } from '../../core/dismissed-hints';
import { injectOpenHelp } from '../help/open-help';

/**
 * «Вперше тут?»: a short note for new users on what the app does. Never blocks the page.
 * «Зрозуміло» closes it for good (remembered in `localStorage`); «Як це працює» opens the
 * full help, which stays available from «?» in the header.
 */
@Component({
  selector: 'app-intro-card',
  imports: [MatButtonModule],
  templateUrl: './intro-card.html',
  styleUrl: './intro-card.scss',
})
export class IntroCard {
  private readonly hints = inject(DismissedHints);

  protected readonly openHelp = injectOpenHelp();

  protected dismissed(): boolean {
    return this.hints.has('intro');
  }

  protected dismiss(): void {
    this.hints.dismiss('intro');
  }
}
