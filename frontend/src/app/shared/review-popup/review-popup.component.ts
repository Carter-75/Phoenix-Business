import { Component, inject, OnInit, signal, effect, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../services/api.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-review-popup',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Corner Sliding Popup -->
    <div *ngIf="showCornerPopup()" (click)="goToReviews()" class="fixed bottom-6 right-6 z-[150] bg-[#0a0a0f] border border-orange-500/30 rounded-xl p-4 shadow-2xl transition-all hover:-translate-y-1 hover:border-orange-500/60 group cursor-pointer" style="animation: slide-up 0.5s ease-out forwards;">
      <div class="flex items-center gap-4">
        
        <div class="w-12 h-12 rounded-full bg-orange-600/20 text-orange-500 flex items-center justify-center shrink-0">
          <i class="fa-solid fa-star text-xl"></i>
        </div>
        
        <div class="pr-6">
          <h4 class="text-white font-black uppercase tracking-widest text-xs group-hover:text-orange-400 transition-colors">
            {{ isUpdateMode() ? 'Update Your Review' : 'How did we do?' }}
          </h4>
          <p class="text-slate-400 text-[10px] uppercase tracking-widest mt-1">
            {{ isUpdateMode() ? 'We noticed a low rating.' : 'Tap to review ' + (activeItem()?.projectName || 'your order') }}
          </p>
        </div>
        
        <button class="absolute top-2 right-2 text-slate-500 hover:text-white p-1" (click)="dismissCorner($event)">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
    </div>
  `,
  styles: [`
    @keyframes slide-up {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `]
})
export class ReviewPopupComponent implements OnInit {
  api = inject(ApiService);
  router = inject(Router);

  showCornerPopup = signal(false);

  rawItems = signal<any[]>([]);

  // Per-contract dismissals, persisted in localStorage. Dismissal used
  // to be one in-memory flag for the whole account: dismissing the ask
  // for one service hid the ask for every service, and a reload brought
  // them all back (Dec 23, 2026). Now each service's ask is its own.
  dismissedIds = signal<string[]>(this.loadDismissed());

  private loadDismissed(): string[] {
    try {
      const parsed = JSON.parse(localStorage.getItem('phx-review-dismissed') || '[]');
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }

  reviewItems = computed(() => {
    return this.rawItems().filter(item => {
      // A cancelled or breached contract is not a completed service;
      // never prompt for it.
      if (item.contractStatus === 'cancelled' || item.contractStatus === 'breached') return false;
      // Contracts already handed off to Google are done here (the same
      // predicate the leave-review page uses; this popup used to lack
      // it, so a handed-off contract with a stored rating could
      // resurface as an update prompt).
      if (item.viaGoogle) return false;
      // Keep if no review exists
      if (!item.hasReview) return true;
      // Keep if review exists, is <= 3.5, and has NOT been dismissed
      if (item.hasReview && item.rating <= 3.5 && !item.dismissedLowRating) return true;
      return false;
    });
  });

  // The one service this prompt is about: the first eligible item the
  // client has not dismissed. Prompts are keyed per service, so one
  // service's state never speaks for another's.
  activeItem = computed(() => {
    const dismissed = this.dismissedIds();
    return this.reviewItems().find(item => !dismissed.includes(String(item.contractId))) || null;
  });

  isUpdateMode = computed(() => {
    const item = this.activeItem();
    if (!item) return false;
    return item.hasReview && item.rating <= 3.5;
  });

  constructor() {
    effect(() => {
      const user = this.api.currentUser();
      if (user) {
        this.checkEligibility();
      }
    });
  }

  ngOnInit() {
    if (this.api.currentUser()) {
      this.checkEligibility();
    }
  }

  checkEligibility() {
    this.api.get<any[]>('reviews/status').subscribe({
      next: (res: any) => {
        this.rawItems.set(res);
        const active = this.activeItem();
        if (active) {
          // Auto-route only when the URL names this specific contract.
          // A bare success=true used to route the client into a review
          // prompt for whichever unreviewed contract happened to be
          // first on the account, including unrelated older ones
          // (Dec 23, 2026).
          const params = new URLSearchParams(window.location.search);
          if (params.get('success') === 'true' && params.get('contractId') === String(active.contractId)) {
            this.goToReviews();
          } else {
            this.showCornerPopup.set(true);
          }
        } else {
          this.showCornerPopup.set(false);
        }
      },
      error: (err: any) => console.error('Error checking review eligibility:', err)
    });
  }

  goToReviews() {
    const active = this.activeItem();
    this.showCornerPopup.set(false);
    if (active) {
      this.router.navigate(['/leave-review'], { queryParams: { contractId: active.contractId } });
    } else {
      this.router.navigate(['/leave-review']);
    }
  }

  dismissCorner(event: Event) {
    event.stopPropagation();
    const active = this.activeItem();
    if (active) {
      const next = [...this.dismissedIds(), String(active.contractId)];
      this.dismissedIds.set(next);
      try {
        localStorage.setItem('phx-review-dismissed', JSON.stringify(next));
      } catch {}
    }
    // If another service is still waiting for its one ask, the popup
    // now speaks for that service instead; otherwise it closes.
    this.showCornerPopup.set(!!this.activeItem());
  }
}
