import { Injectable, signal } from '@angular/core';

// Shared trigger for the footer Connect bar (redesigned Nov 30, 2026):
// the navbar Connect button asks the footer bar to expand and scroll
// into view, since the slide-out panel it used to open is gone.
@Injectable({ providedIn: 'root' })
export class ConnectBarService {
  readonly openRequests = signal(0);

  requestOpen(): void {
    this.openRequests.update(n => n + 1);
  }
}
