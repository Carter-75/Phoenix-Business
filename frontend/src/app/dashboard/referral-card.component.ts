import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../services/api.service';

/**
 * "Refer a business" card: the signed-in account's personal referral
 * code, its referral stats, and its bank payout setup. The code is a
 * $150-off-setup coupon the account owns; when a referred client passes
 * their trial into paid billing, the owner earns $150, paid
 * automatically to their linked bank through Stripe Connect. Data comes
 * from GET referrals/me (which mints the code on first call and
 * refreshes the payout status); the setup button starts Stripe-hosted
 * onboarding via POST referrals/connect/onboard.
 */
@Component({
  selector: 'app-referral-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngIf="info()" class="bg-white/5 border border-white/10 rounded-2xl p-6 sm:p-8 backdrop-blur-sm mb-12 text-left max-w-lg mx-auto">
      <div class="flex items-center gap-3 mb-2">
        <i class="fa-solid fa-user-group text-orange-500"></i>
        <h3 class="text-lg font-black text-white uppercase tracking-tight">Refer a Business, Earn $150</h3>
      </div>
      <p class="text-slate-400 text-sm mb-5">
        Share your code with a business that needs a website. They get $150 off their setup fee when they use it at checkout, and you get $150 in real money, paid straight to your bank account, when they become a paying client after their free trial.
      </p>

      <label class="block text-left text-[11px] font-bold uppercase tracking-widest text-white/50 mb-1">Your referral code</label>
      <div class="flex gap-2 mb-4">
        <div class="flex-1 px-4 py-3 rounded-xl bg-black/30 border border-white/10 text-base font-mono font-bold tracking-widest text-orange-300 flex items-center">
          {{ info().code }}
        </div>
        <button type="button" (click)="copyCode()" class="press-spring px-5 py-3 bg-orange-600 hover:bg-orange-500 text-white transition-all rounded-lg text-xs font-bold uppercase tracking-widest">
          {{ copied() ? 'Copied' : 'Copy' }}
        </button>
      </div>

      <div class="rounded-xl bg-black/30 border border-white/10 p-4 mb-4">
        <ng-container *ngIf="connectStatus() === 'active'; else setupNeeded">
          <div class="flex items-center gap-2 text-sm text-emerald-400 font-bold">
            <i class="fa-solid fa-circle-check"></i>
            <span>Bank payouts are on</span>
          </div>
          <p class="text-xs text-slate-400 mt-1">Referral rewards are paid to your bank automatically. Nothing else to do.</p>
        </ng-container>
        <ng-template #setupNeeded>
          <div class="flex items-center gap-2 text-sm text-white font-bold">
            <i class="fa-solid fa-building-columns text-orange-500"></i>
            <span>{{ connectStatus() === 'pending' ? 'Finish linking your bank' : 'Link your bank to get paid' }}</span>
          </div>
          <p class="text-xs text-slate-400 mt-1 mb-3">Rewards can only be paid once your bank is linked. Stripe collects the details securely; Phoenix never sees them.</p>
          <button type="button" (click)="startOnboarding()" [disabled]="onboardBusy()"
                  class="press-spring px-5 py-3 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white transition-all rounded-lg text-xs font-bold uppercase tracking-widest">
            {{ onboardBusy() ? 'Opening...' : 'Set Up Bank Payouts' }}
          </button>
          <div *ngIf="onboardError()" class="text-xs text-red-400 font-bold mt-2">{{ onboardError() }}</div>
        </ng-template>
        <div *ngIf="info().stats.pendingPayoutCents > 0" class="text-xs text-orange-300 font-bold mt-3">
          Waiting to be paid: {{ money(info().stats.pendingPayoutCents) }}
        </div>
      </div>

      <div *ngIf="info().stats.referred > 0" class="flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-300">
        <span>Referred: <strong class="text-white">{{ info().stats.referred }}</strong></span>
        <span>In trial: <strong class="text-white">{{ info().stats.pending }}</strong></span>
        <span>Earned: <strong class="text-emerald-400">{{ money(info().stats.earnedTotalCents) }}</strong></span>
      </div>
      <p *ngIf="info().stats.referred === 0" class="text-xs text-slate-500">No referrals yet. Your first one is one conversation away.</p>
    </div>
  `
})
export class ReferralCardComponent implements OnInit {
  private api = inject(ApiService);

  info = signal<any>(null);
  copied = signal(false);
  onboardBusy = signal(false);
  onboardError = signal('');

  ngOnInit() {
    this.api.get<any>('referrals/me').subscribe({
      next: (r) => { if (r && r.success) this.info.set(r); },
      error: () => this.info.set(null)
    });
  }

  connectStatus(): string {
    return this.info()?.connect?.status || 'not_started';
  }

  startOnboarding() {
    this.onboardBusy.set(true);
    this.onboardError.set('');
    this.api.post<any>('referrals/connect/onboard', {}).subscribe({
      next: (r) => {
        if (r && r.url) {
          window.location.href = r.url;
        } else {
          this.onboardBusy.set(false);
          this.onboardError.set('Could not start payout setup. Please try again in a moment.');
        }
      },
      error: () => {
        this.onboardBusy.set(false);
        this.onboardError.set('Could not start payout setup. Please try again in a moment.');
      }
    });
  }

  async copyCode() {
    const code = this.info()?.code;
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    } catch {
      this.copied.set(false);
    }
  }

  money(cents: number): string {
    return '$' + (Math.max(0, cents || 0) / 100).toFixed(2);
  }
}
