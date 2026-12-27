import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ThemePromotionService } from '../../services/theme-promotion.service';

// Deal card (Carter, Dec 3, 2026): the top promo banner is gone. The
// current deal lives here in the homepage hero as a glass card under
// the hero buttons, and as a compact pill in the nav on every page.
// Same data source as the old banner (ThemePromotionService), so the
// card always matches live pricing, and when no deal is running it
// renders nothing at all.
@Component({
  selector: 'app-deal-card',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section *ngIf="banner().discountPercent > 0 && banner().bannerText"
             aria-label="Current promotion"
             class="mt-10 max-w-xl rounded-[1.75rem] border border-[var(--theme-primary)]/30 bg-white/[0.03] backdrop-blur-xl p-6 sm:p-7 shadow-[0_0_45px_var(--theme-glow)]">
      <div class="flex items-center gap-4">
        <span class="flex items-center justify-center w-12 h-12 shrink-0 rounded-2xl bg-[var(--theme-primary)]/15 border border-[var(--theme-primary)]/30">
          <img src="/hero-logo.webp" alt="" aria-hidden="true" class="w-9 h-9 object-contain rounded-xl">
        </span>
        <span class="text-4xl sm:text-5xl font-black tracking-tight text-white">{{ banner().discountPercent }}% OFF</span>
      </div>
      <p class="mt-4 text-sm leading-relaxed text-white/65">
        <span class="font-semibold text-white/90">{{ banner().name }}:</span>
        {{ banner().bannerText }}
      </p>
      <div class="mt-5 flex items-center justify-between gap-4">
        <span *ngIf="banner().endsLabel" class="inline-flex items-center px-2.5 py-1 rounded-full bg-[#DC2626] text-white text-[10px] font-black uppercase tracking-wider whitespace-nowrap">
          {{ banner().endsLabel }}
        </span>
        <span *ngIf="!banner().endsLabel"></span>
        <a [routerLink]="banner().ctaLink || '/services'"
           class="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-white underline underline-offset-4 hover:text-orange-200 transition-colors">
          Claim the deal
          <i class="fas fa-arrow-right text-[9px] text-[var(--theme-primary)]" aria-hidden="true"></i>
        </a>
      </div>
    </section>
  `
})
export class DealCardComponent {
  private themePromo = inject(ThemePromotionService);
  public banner = this.themePromo.bannerContent;
}
