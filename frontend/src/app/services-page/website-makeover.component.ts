import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { SeoService } from '../services/seo.service';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-website-makeover',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main class="min-h-screen bg-[#020205] text-white pt-40 pb-32 px-6 sm:px-12 lg:px-24">
      <div class="max-w-[1200px] mx-auto">
        <!-- Breadcrumb -->
        <nav aria-label="Breadcrumb" class="mb-8 text-xs font-black uppercase tracking-[0.3em] text-white/40">
          <ol class="flex items-center gap-3">
            <li><a routerLink="/" class="hover:text-orange-500 transition-colors">Home</a></li>
            <li>/</li>
            <li><a routerLink="/services" class="hover:text-orange-500 transition-colors">Services</a></li>
            <li>/</li>
            <li class="text-orange-500" aria-current="page">Website Makeover</li>
          </ol>
        </nav>

        <!-- Checkout result banners -->
        <div *ngIf="banner() === 'success'" class="mb-10 p-6 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 text-sm leading-relaxed">
          <strong class="text-emerald-400">Your makeover is ordered.</strong>
          Payment is confirmed and a receipt is on its way to your email. Carter reviews your website next and emails you the improvement plan before any work starts.
        </div>
        <div *ngIf="banner() === 'canceled'" class="mb-10 p-6 rounded-2xl border border-white/15 bg-white/[0.03] text-sm leading-relaxed text-white/70">
          Checkout was canceled, so nothing was charged. Your website details are still in the form below whenever you are ready.
        </div>

        <!-- Hero Header -->
        <header class="mb-16 max-w-4xl">
          <div class="flex items-center gap-4 mb-6">
            <div class="w-12 h-[1px] bg-orange-600"></div>
            <span class="text-orange-600 font-black uppercase tracking-[0.4em] text-xs">For Websites That Already Exist</span>
          </div>
          <h1 class="text-4xl sm:text-6xl lg:text-7xl font-black uppercase tracking-tight mb-8">
            Website<br>
            <span class="text-white/30">Makeover</span>
          </h1>
          <p class="text-lg sm:text-2xl text-white/80 font-normal leading-relaxed mb-8">
            Already have a website, but it is slow, dated, or not bringing in customers? The Website Makeover is a professional improvement pass over the site you already have: speed, phone experience, contact paths, trust elements, and design polish, done for you.
          </p>
          <div class="flex flex-wrap items-center gap-3">
            <span class="px-4 py-2 rounded-full border border-orange-500/40 bg-orange-500/10 text-sm font-bold">
              <ng-container *ngIf="price() && price().discountPercent > 0">
                <span class="line-through text-white/50 mr-2">{{ money(price().basePrice) }}</span>{{ money(price().finalPrice) }} one-time
              </ng-container>
              <ng-container *ngIf="!price() || price().discountPercent === 0">$549.00 one-time</ng-container>
            </span>
            <span class="px-4 py-2 rounded-full border border-white/15 bg-white/[0.03] text-sm text-white/70">No subscription</span>
            <span class="px-4 py-2 rounded-full border border-white/15 bg-white/[0.03] text-sm text-white/70">No monthly fee</span>
            <span *ngIf="price() && price().discountPercent > 0" class="px-4 py-2 rounded-full border border-white/15 bg-white/[0.03] text-sm text-white/70">{{ price().discountPercent }}% off with the current promotion</span>
          </div>
        </header>

        <!-- What the makeover covers -->
        <section class="mb-20">
          <div class="mb-10">
            <span class="text-orange-600 text-[10px] font-black uppercase tracking-[0.4em] mb-3 block">The Improvement Pass</span>
            <h2 class="text-3xl sm:text-5xl font-black uppercase tracking-tight">What Gets Made Better</h2>
          </div>
          <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div class="p-8 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3">
              <div class="text-orange-500 font-black text-xl">01</div>
              <h3 class="text-lg font-bold">Speed Fixes</h3>
              <p class="text-sm text-white/60 leading-relaxed">The heavy images, blocking extras, and slow-loading pieces that make visitors leave get found and fixed, so pages show up fast on phones.</p>
            </div>
            <div class="p-8 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3">
              <div class="text-orange-500 font-black text-xl">02</div>
              <h3 class="text-lg font-bold">Phone Experience</h3>
              <p class="text-sm text-white/60 leading-relaxed">Most of your visitors are on a phone. Layouts, buttons, and text get adjusted so everything fits, reads clearly, and taps easily on a small screen.</p>
            </div>
            <div class="p-8 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3">
              <div class="text-orange-500 font-black text-xl">03</div>
              <h3 class="text-lg font-bold">Tap-to-Call and Contact Paths</h3>
              <p class="text-sm text-white/60 leading-relaxed">Your phone number becomes tappable, your contact options become obvious, and every page gets a clear next step for a customer who is ready to reach out.</p>
            </div>
            <div class="p-8 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3">
              <div class="text-orange-500 font-black text-xl">04</div>
              <h3 class="text-lg font-bold">Trust Elements</h3>
              <p class="text-sm text-white/60 leading-relaxed">Reviews, credentials, guarantees, and a clear offer get surfaced where visitors decide, so your site looks like a business people can rely on.</p>
            </div>
            <div class="p-8 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3">
              <div class="text-orange-500 font-black text-xl">05</div>
              <h3 class="text-lg font-bold">Design Polish</h3>
              <p class="text-sm text-white/60 leading-relaxed">Spacing, headings, buttons, and imagery get a consistent, modern pass, so the site looks current instead of patched together over the years.</p>
            </div>
            <div class="p-8 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3">
              <div class="text-orange-500 font-black text-xl">06</div>
              <h3 class="text-lg font-bold">Search Basics</h3>
              <p class="text-sm text-white/60 leading-relaxed">Page titles and search descriptions get written properly, so what shows up on Google matches what you actually offer.</p>
            </div>
          </div>
          <p class="text-sm text-white/50 leading-relaxed mt-8 max-w-3xl">
            The makeover improves the website you have. It is not a rebuild, it does not move your hosting, and it does not include an ongoing care plan. If your site turns out to need a full rebuild instead, Carter tells you that in the improvement plan, before any work starts, and you can choose one of the <a routerLink="/services" class="text-orange-400 hover:text-orange-300 font-bold">website packages</a> instead.
          </p>
        </section>

        <!-- How it works -->
        <section class="mb-20">
          <div class="mb-10">
            <span class="text-orange-600 text-[10px] font-black uppercase tracking-[0.4em] mb-3 block">Step-By-Step</span>
            <h2 class="text-3xl sm:text-5xl font-black uppercase tracking-tight">How It Works</h2>
          </div>
          <div class="grid sm:grid-cols-3 gap-4">
            <div class="p-5 rounded-2xl bg-white/[0.02] border border-white/5">
              <div class="text-orange-500 text-xs font-black uppercase tracking-widest mb-2">Step 1 / Order</div>
              <p class="text-sm text-white/70 leading-relaxed">Pay the one-time price below and tell us which website to improve. That is the whole commitment: one payment, nothing recurring.</p>
            </div>
            <div class="p-5 rounded-2xl bg-white/[0.02] border border-white/5">
              <div class="text-orange-500 text-xs font-black uppercase tracking-widest mb-2">Step 2 / The Plan</div>
              <p class="text-sm text-white/70 leading-relaxed">Carter reviews your current website personally and emails you the improvement plan, so you see exactly what will be improved before work starts.</p>
            </div>
            <div class="p-5 rounded-2xl bg-white/[0.02] border border-white/5">
              <div class="text-orange-500 text-xs font-black uppercase tracking-widest mb-2">Step 3 / The Makeover</div>
              <p class="text-sm text-white/70 leading-relaxed">The improvements get made to your live site, and you review the result. Your site stays yours, on your hosting, the whole time.</p>
            </div>
          </div>
        </section>

        <!-- Order form -->
        <section class="mb-20 p-8 sm:p-12 rounded-3xl glass-panel border border-orange-500/20">
          <div class="max-w-3xl">
            <span class="text-orange-500 text-[10px] font-black uppercase tracking-[0.3em] mb-4 block">Order the Makeover</span>
            <h2 class="text-2xl sm:text-4xl font-black uppercase tracking-tight mb-4">One Payment. A Better Website.</h2>
            <p class="text-sm text-white/70 leading-relaxed mb-8">
              <ng-container *ngIf="price() && price().discountPercent > 0">
                The list price is {{ money(price().basePrice) }}. The current promotion ({{ price().promotionName }}) takes {{ price().discountPercent }}% off, so you pay <strong class="text-white">{{ money(price().finalPrice) }}</strong> today, once.
              </ng-container>
              <ng-container *ngIf="!price() || price().discountPercent === 0">
                You pay <strong class="text-white">$549.00</strong> today, once.
              </ng-container>
              No subscription starts, no monthly fee follows, and nothing else is charged.
            </p>

            <ng-container *ngIf="api.currentUser(); else signInFirst">
              <form (ngSubmit)="startCheckout()" class="space-y-5">
                <div>
                  <label for="mk-website" class="block text-xs font-black uppercase tracking-widest text-white/60 mb-2">Your current website *</label>
                  <input id="mk-website" type="text" [(ngModel)]="website" name="website" placeholder="yourbusiness.com" autocomplete="url"
                    class="w-full rounded-xl bg-black/40 border border-white/15 px-4 py-3 text-white placeholder-white/30 focus:border-orange-500 focus:outline-none" />
                </div>
                <div>
                  <label for="mk-business" class="block text-xs font-black uppercase tracking-widest text-white/60 mb-2">Business name</label>
                  <input id="mk-business" type="text" [(ngModel)]="businessName" name="businessName" placeholder="Your Business"
                    class="w-full rounded-xl bg-black/40 border border-white/15 px-4 py-3 text-white placeholder-white/30 focus:border-orange-500 focus:outline-none" />
                </div>
                <div>
                  <label for="mk-notes" class="block text-xs font-black uppercase tracking-widest text-white/60 mb-2">Anything that bothers you about the site today?</label>
                  <textarea id="mk-notes" [(ngModel)]="notes" name="notes" rows="3" placeholder="Optional: the things you most want fixed."
                    class="w-full rounded-xl bg-black/40 border border-white/15 px-4 py-3 text-white placeholder-white/30 focus:border-orange-500 focus:outline-none"></textarea>
                </div>
                <label class="flex items-start gap-3 text-sm text-white/70 leading-relaxed cursor-pointer">
                  <input type="checkbox" [(ngModel)]="acceptedTerms" name="acceptedTerms" class="mt-1 accent-orange-600" />
                  <span>I agree to the <a routerLink="/terms" class="text-orange-400 hover:text-orange-300 font-bold">Terms of Service</a> and the <a routerLink="/refunds" class="text-orange-400 hover:text-orange-300 font-bold">Refund Policy</a>. I understand this is a one-time payment for an improvement service on my existing website, with no subscription.</span>
                </label>
                <p *ngIf="errorMsg()" class="text-sm text-red-400">{{ errorMsg() }}</p>
                <button type="submit" [disabled]="submitting()" class="btn-fire press-spring disabled:opacity-50">
                  {{ submitting() ? 'Opening secure checkout...' : 'Pay ' + payLabel() + ' one-time' }}
                </button>
              </form>
            </ng-container>

            <ng-template #signInFirst>
              <p class="text-sm text-white/70 leading-relaxed mb-6">Checkout needs a free Phoenix account, so your order and its confirmation are saved to you. Signing in takes a few seconds, and you come right back to this page.</p>
              <button type="button" (click)="signIn()" class="btn-fire press-spring">Sign in to order</button>
            </ng-template>
          </div>
        </section>

        <!-- Not sure yet -->
        <section class="text-center py-14 px-8 rounded-3xl glass-panel border border-white/5">
          <h2 class="text-2xl sm:text-4xl font-black uppercase tracking-tight mb-5">Not Sure What Your Site Needs?</h2>
          <p class="text-base text-white/70 max-w-xl mx-auto mb-8">
            Run the free instant website check first. It scores your site and shows the top money leaks in plain English, no email required to see your score.
          </p>
          <a href="https://audit.phoenixwebsites.ai" class="btn-ghost press-spring">Run the free website check</a>
        </section>
      </div>
    </main>
  `
})
export class WebsiteMakeoverComponent implements OnInit {
  private seo = inject(SeoService);
  public api = inject(ApiService);
  private route = inject(ActivatedRoute);

  price = signal<any>(null);
  banner = signal<'success' | 'canceled' | null>(null);
  submitting = signal(false);
  errorMsg = signal('');

  website = '';
  businessName = '';
  notes = '';
  acceptedTerms = false;

  money(cents: number): string {
    return '$' + (cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  payLabel(): string {
    const p = this.price();
    return p ? this.money(p.finalPrice) : '$549.00';
  }

  ngOnInit() {
    this.seo.updateMeta({
      title: 'Website Makeover Service | Phoenix Websites AI',
      description: 'Already have a website? The Website Makeover is a one-time improvement pass over your existing site: speed, phone experience, contact paths, trust, and design polish. Flat $549, no subscription.',
      canonicalUrl: 'https://phoenixwebsites.ai/services/website-makeover',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Service',
        'name': 'Website Makeover',
        'provider': {
          '@type': 'Organization',
          'name': 'Phoenix Websites AI',
          'url': 'https://phoenixwebsites.ai'
        },
        'description': 'A one-time improvement service for an existing website: speed fixes, phone experience, tap-to-call and contact paths, trust elements, design polish, and search basics. Flat one-time price, no subscription or monthly fee.',
        'areaServed': 'US',
        'offers': {
          '@type': 'Offer',
          'priceCurrency': 'USD',
          'price': '549',
          'priceRange': '$549 one-time, no subscription'
        }
      }
    });

    const checkout = this.route.snapshot.queryParamMap.get('checkout');
    if (checkout === 'success') this.banner.set('success');
    if (checkout === 'canceled') this.banner.set('canceled');

    this.api.get<any>('stripe/pricing').subscribe({
      next: (res) => { if (res && res.makeover) this.price.set(res.makeover); },
      error: () => { /* fall back to the list price shown in the copy */ }
    });

    const user = this.api.currentUser();
    if (user && user.businessName && !this.businessName) this.businessName = user.businessName;
  }

  signIn() {
    this.api.loginWithGoogle('/services/website-makeover');
  }

  startCheckout() {
    this.errorMsg.set('');
    if (!this.website.trim()) {
      this.errorMsg.set('Enter the website address you want improved.');
      return;
    }
    if (!this.acceptedTerms) {
      this.errorMsg.set('Please accept the Terms of Service and Refund Policy before checkout.');
      return;
    }
    this.submitting.set(true);
    this.api.post<any>('stripe/makeover-checkout', {
      website: this.website.trim(),
      businessName: this.businessName.trim(),
      notes: this.notes.trim(),
      acceptedTerms: true
    }).subscribe({
      next: (res) => {
        if (res && res.url) {
          window.location.href = res.url;
        } else {
          this.submitting.set(false);
          this.errorMsg.set('Checkout did not start. Please try again.');
        }
      },
      error: (err) => {
        this.submitting.set(false);
        if (err && err.status === 401) {
          this.errorMsg.set('Your sign-in expired. Please sign in again to order.');
        } else {
          this.errorMsg.set((err && err.error && err.error.error) || 'Checkout did not start. Please try again.');
        }
      }
    });
  }
}
