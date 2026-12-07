import { Injector, inject } from '@angular/core';

/**
 * Returns a function that opens the help dialog. Call in an injection context. The dialog and
 * Material's dialog service load on first use, so they stay out of the initial bundle.
 */
export function injectOpenHelp(): () => void {
  const injector = inject(Injector);
  return () => {
    void import('./help-dialog').then(({ openHelpDialog }) => openHelpDialog(injector));
  };
}
