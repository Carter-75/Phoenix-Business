import { Injectable, signal } from '@angular/core';

// Shared trigger for the footer Connect bar: the navbar Connect button
// only scrolls the page down to the bar (Carter, Dec 1, 2026). It does
// NOT open the bar; opening is the footer pill's own click.
@Injectable({ providedIn: 'root' })
export class ConnectBarService {
  readonly scrollRequests = signal(0);

  requestScroll(): void {
    this.scrollRequests.update(n => n + 1);
  }
}
