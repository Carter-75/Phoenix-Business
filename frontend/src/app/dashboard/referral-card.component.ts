import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../services/api.service';

/**
 * "Refer a business" card: the signed-in account's personal referral
 * code and its referral stats. The code is a $150-off-setup coupon the
 * account owns; when a referred client passes their trial into paid
 * billing, the owner earns $150 (account credit for clients, cash for
 * everyone else). Data comes from GET referrals/me, which mints the
 * code on first call.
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
        Share your code with a business that needs a website. They get $150 off their setup fee when they use it at checkout, and you get $150 when they become a paying client after their free trial. Rewards arrive as account credit if you are a client, or as cash if you are not.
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

  ngOnInit() {
    this.api.get<any>('referrals/me').subscribe({
      next: (r) => { if (r && r.success) this.info.set(r); },
      error: () => this.info.set(null)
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
