import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuditApiService, TeaserResult } from './audit-api.service';
import { EmailFirstCaptureComponent } from '../shared/email-first-capture/email-first-capture.component';
import { ConversionService } from '../services/conversion.service';
import { SeoService } from '../services/seo.service';

type Phase = 'form' | 'running' | 'teaser' | 'sent' | 'error';

const STAGES = [
  'Checking speed',
  'Checking the phone experience',
  'Checking customer basics',
  'Checking local presence'
];

// The one-tap question asked during the wait (added Dec 27, 2026 from
// the behavior research: ask after the visitor has committed, not on
// landing). Keys are what the backend stores; labels are what shows.
const INTENT_OPTIONS = [
  { key: 'not-enough-customers', label: 'Not enough calls or customers' },
  { key: 'looks-outdated', label: 'My site looks outdated' },
  { key: 'just-curious', label: 'Just curious how it scores' },
  { key: 'thinking-new-site', label: 'Thinking about a new website' }
];

// The Website Checker, native to the main site (moved in Dec 26, 2026;
// before that it lived on its own subdomain). The flow and copy are the
// checker's own: one score, the top problems, the phone screenshot, and
// the full report by email only.
@Component({
  selector: 'app-audit',
  standalone: true,
  imports: [FormsModule, EmailFirstCaptureComponent],
  template: `
  <main class="min-h-screen bg-[#020205] text-white pt-20 sm:pt-36 pb-32 px-6 sm:px-12 lg:px-24">
    <div class="max-w-3xl mx-auto">
      @if (phase() === 'form' || phase() === 'error') {
        <section class="text-center">
          <div class="flex items-center justify-center gap-4 mb-6">
            <div class="w-12 h-[1px] bg-orange-600"></div>
            <span class="text-orange-600 font-black uppercase tracking-[0.4em] text-xs">The Free Website Audit</span>
            <div class="w-12 h-[1px] bg-orange-600"></div>
          </div>
          <h1 class="text-4xl sm:text-6xl font-black uppercase tracking-tight leading-tight">Get your free website <span class="text-[#FF4D00]">audit</span></h1>
          <p class="mt-6 text-white/70 text-base sm:text-lg leading-relaxed max-w-xl mx-auto">
            Your website could be costing you customers, and you might not even know it. Paste your
            website address and find out what is holding your site back: one honest score, the biggest
            problems, and a photo of what your customers see on their phones, in about 30 seconds.
          </p>
          <div class="max-w-xl mx-auto text-left mt-8">
            <label for="siteUrl" class="block text-sm font-semibold mb-2">Your website address <span class="text-[#FF4D00]" aria-hidden="true">*</span></label>
          </div>
          <form (ngSubmit)="run()" novalidate class="mt-3 flex flex-col sm:flex-row gap-3 max-w-xl mx-auto">
            <input id="siteUrl" type="url" name="siteUrl" [(ngModel)]="siteUrl" required
                   placeholder="yourbusiness.com"
                   class="flex-1 rounded-full bg-white/5 border border-white/15 px-5 py-4 text-base placeholder:text-zinc-500 focus:outline-none focus:border-[#FF4D00]"
                   autocomplete="url" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go"
                   (paste)="onPaste()" />
            <button type="submit"
                    class="rounded-full bg-[#FF4D00] hover:bg-[#EA580C] transition-colors px-7 py-4 font-bold text-white whitespace-nowrap">
              Get My Free Audit
            </button>
          </form>
          @if (formError()) {
            <p class="mt-5 text-[#DC2626] font-semibold" role="alert">{{ formError() }}</p>
          }
          @if (phase() === 'error') {
            <p class="mt-5 text-[#DC2626] font-semibold">{{ errorMsg() }}</p>
          }
          <p class="mt-6 text-sm text-zinc-400">Your score and the biggest problems costing you customers appear right here in about 30 seconds. Free, and no purchase required.</p>
          <p class="mt-3 text-sm text-zinc-400">No website, just a Facebook page? <a href="/#audit-form" class="underline underline-offset-4 hover:text-white">Request a free audit instead</a>.</p>
          <!-- Email-first capture (Jan 1, 2027): the parallel door on
               this page, aimed at visitors with no website to paste
               into the audit. The audit flow itself is unchanged. -->
          <div class="mt-10 max-w-xl mx-auto">
            <app-email-first-capture source="audit" variant="audit"></app-email-first-capture>
          </div>
          @if (proofCount() > 0) {
            <div class="mt-10 max-w-xl mx-auto">
              <p class="text-sm text-zinc-300"><span class="text-[#FF4D00]">{{ starsFor(proofAverage()) }}</span> {{ proofAverage() }} average from {{ proofCount() }} review{{ proofCount() === 1 ? '' : 's' }}</p>
              <div class="mt-4 space-y-3 text-left">
                @for (r of proofReviews(); track r.name + r.text) {
                  <figure class="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <blockquote class="text-sm text-zinc-200 leading-relaxed">&ldquo;{{ r.text }}&rdquo;</blockquote>
                    <figcaption class="text-xs text-zinc-400 mt-2">{{ r.name }} <span class="text-[#FF4D00]">{{ starsFor(r.rating) }}</span></figcaption>
                  </figure>
                }
              </div>
            </div>
          }
        </section>
      }

      @if (phase() === 'running') {
        <section class="text-center pt-16">
          <div class="mx-auto w-14 h-14 rounded-full border-4 border-white/10 border-t-[#FF4D00] animate-spin"></div>
          <h2 class="text-2xl sm:text-3xl font-black mt-8">{{ stages[stageIdx()] }}...</h2>
          <p class="text-zinc-400 mt-3">Checking {{ checkedUrl() }}. This takes about 30 seconds.</p>
          <div class="mt-8 flex justify-center gap-2">
            @for (s of stages; track s; let i = $index) {
              <span class="h-2 w-10 rounded-full" [class]="i <= stageIdx() ? 'bg-[#FF4D00]' : 'bg-white/10'"></span>
            }
          </div>
          @if (elapsed() >= 50) {
            <p class="text-zinc-400 mt-6">Still working. Some sites take a little longer, and your score is next.</p>
          }
          @if (!intentAnswer()) {
            <div class="mt-12 max-w-xl mx-auto">
              <p class="font-bold">While you wait, one tap: what made you check your site today?</p>
              <div class="mt-4 grid gap-2 text-left">
                @for (opt of intentOptions; track opt.key) {
                  <button type="button" (click)="answerIntent(opt.key)"
                          class="rounded-full border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold hover:border-[#FF4D00] transition-colors">
                    {{ opt.label }}
                  </button>
                }
              </div>
            </div>
          } @else {
            <p class="text-zinc-400 mt-12 text-sm">Thanks, noted. Your score is on its way.</p>
          }
        </section>
      }

      @if (phase() === 'teaser' && result()) {
        <section>
          <div class="glass-card rounded-3xl text-center">
            <p class="text-xs uppercase tracking-widest text-zinc-400">Your Website Score</p>
            <p class="font-black leading-none mt-3">
              <span class="text-7xl sm:text-8xl" [class]="scoreClass()">{{ result()!.score }}</span>
              <span class="text-2xl text-zinc-400"> / 100</span>
            </p>
            <p class="text-zinc-400 mt-3">for {{ hostOf(result()!.url) }}</p>

            @if (result()!.screenshot) {
              <figure class="mt-8">
                <img [src]="result()!.screenshot" alt="Your homepage as it appears on a phone"
                     class="mx-auto w-52 sm:w-60 rounded-2xl border border-white/15 shadow-2xl" />
                <figcaption class="text-sm text-zinc-400 mt-3">This is what your customers see.</figcaption>
              </figure>
            }
          </div>

          <h2 class="text-2xl font-black mt-12">{{ leakHeading() }}</h2>
          <div class="mt-4 space-y-3">
            @for (leak of result()!.topLeaks; track leak.title; let i = $index) {
              <article class="rounded-2xl border border-white/10 bg-white/[0.03] p-5 flex gap-4">
                <span class="font-black text-[#FF4D00] text-xl leading-none mt-1">{{ i + 1 }}</span>
                <div>
                  <h3 class="font-bold leading-snug">{{ leak.title }}</h3>
                  <p class="text-zinc-400 text-sm leading-relaxed mt-1">{{ leak.detail }}</p>
                </div>
              </article>
            }
            @if (!result()!.topLeaks?.length) {
              <p class="text-zinc-300">Nothing major turned up on the free checks. The full report still covers the smaller stuff worth polishing.</p>
            }
          </div>

          <div class="glass-card rounded-3xl mt-10">
            <h2 class="text-2xl font-black">Get the full report by email</h2>
            <p class="text-zinc-300 mt-2 leading-relaxed">
              Every check we ran, what is already working, and the order to fix things in.
              It goes to your inbox only. It never appears on this screen.
            </p>
            <form (ngSubmit)="sendReport()" class="mt-5">
              <label class="block text-sm font-semibold" for="reportEmail">Get your full report by email, plus occasional tips and offers from Phoenix Websites AI</label>
              <div class="flex flex-col sm:flex-row gap-3 mt-3">
                <input id="reportEmail" type="email" name="email" [(ngModel)]="email" required
                       placeholder="you@yourbusiness.com"
                       class="flex-1 rounded-full bg-white/5 border border-white/15 px-5 py-4 text-base placeholder:text-zinc-500 focus:outline-none focus:border-[#FF4D00]"
                       autocomplete="email" />
                <button type="submit" [disabled]="submitting()"
                        class="rounded-full bg-[#FF4D00] hover:bg-[#EA580C] transition-colors px-7 py-4 font-bold text-white whitespace-nowrap disabled:opacity-50">
                  {{ submitting() ? 'Sending...' : 'Email my full report' }}
                </button>
              </div>
              @if (reportError()) {
                <p class="mt-3 text-[#DC2626] font-semibold text-sm">{{ reportError() }}</p>
              }
            </form>
          </div>

          <div class="rounded-3xl bg-zinc-900 border border-white/10 p-6 sm:p-8 mt-6">
            <h2 class="text-xl font-black">What Phoenix would fix first</h2>
            <p class="text-zinc-300 mt-2 leading-relaxed">
              Start with the top of your list. Those are the leaks losing you calls and customers today,
              and they are the first things we tackle on every site we rebuild or repair.
            </p>
            <a href="/services" class="inline-block mt-4 rounded-full bg-[#FF4D00] hover:bg-[#EA580C] transition-colors px-6 py-3 font-bold text-white">
              See how Phoenix can fix this
            </a>
          </div>

          <p class="text-center mt-8">
            <button (click)="reset()" class="text-sm text-zinc-400 underline underline-offset-4 hover:text-white">Check another website</button>
          </p>
        </section>
      }

      @if (phase() === 'sent') {
        <section class="text-center pt-10">
          <div class="mx-auto w-16 h-16 rounded-full bg-[#FF4D00]/15 border border-[#FF4D00]/40 flex items-center justify-center">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5" stroke="#FF4D00" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </div>
          <h2 class="text-3xl font-black mt-6">Your report is on its way</h2>
          <p class="text-zinc-300 mt-3 max-w-md mx-auto leading-relaxed">
            It is headed to {{ email }} from Phoenix Websites AI. If it is not in your inbox in a few
            minutes, check the spam folder.
          </p>
          <div class="rounded-3xl bg-zinc-900 border border-white/10 p-6 sm:p-8 mt-10 text-left max-w-xl mx-auto">
            <h3 class="text-xl font-black">What Phoenix would fix first</h3>
            <p class="text-zinc-300 mt-2 leading-relaxed">The top of the list in your report. Want it handled for you?</p>
            <a href="/services" class="inline-block mt-4 rounded-full bg-[#FF4D00] hover:bg-[#EA580C] transition-colors px-6 py-3 font-bold text-white">
              See how Phoenix can fix this
            </a>
          </div>
          <p class="mt-8">
            <button (click)="reset()" class="text-sm text-zinc-400 underline underline-offset-4 hover:text-white">Check another website</button>
          </p>
        </section>
      }

      <p class="text-center text-sm text-zinc-400 mt-16">
        Rather hand it over? <a href="/#audit-form" class="underline underline-offset-4 hover:text-white">Request a free audit instead</a>.
      </p>
    </div>
  </main>
  `
})
export class AuditComponent implements OnInit, OnDestroy {
  private api = inject(AuditApiService);
  private conversions = inject(ConversionService);
  private seo = inject(SeoService);

  readonly stages = STAGES;
  phase = signal<Phase>('form');
  stageIdx = signal(0);
  result = signal<TeaserResult | null>(null);
  errorMsg = signal('');
  reportError = signal('');
  submitting = signal(false);
  checkedUrl = signal('');
  formError = signal('');
  elapsed = signal(0);
  intentAnswer = signal('');
  readonly intentOptions = INTENT_OPTIONS;
  // Proof strip state (Dec 27, 2026): real reviews only, shown only
  // when the combined average is at least 4.0. Stays empty, and the
  // strip stays hidden, until real reviews exist.
  proofCount = signal(0);
  proofAverage = signal(0);
  proofReviews = signal<{ name: string; rating: number; text: string }[]>([]);

  siteUrl = '';
  email = '';

  private checkId: string | null = null;
  private pendingIntent: string | null = null;
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private stageTimer: ReturnType<typeof setInterval> | null = null;
  private pollCount = 0;

  ngOnInit() {
    this.seo.updateMeta({
      title: 'Free Website Audit | Phoenix Websites AI',
      description: 'Paste your website address and get one honest score, the biggest problems costing you customers, and the full report by email. A free tool from Phoenix Websites AI.',
      canonicalUrl: 'https://phoenixwebsites.ai/audit',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        'name': 'Phoenix Website Checker',
        'url': 'https://phoenixwebsites.ai/audit',
        'applicationCategory': 'BusinessApplication',
        'operatingSystem': 'Web',
        'provider': {
          '@type': 'Organization',
          'name': 'Phoenix Websites AI',
          'url': 'https://phoenixwebsites.ai'
        },
        'offers': { '@type': 'Offer', 'priceCurrency': 'USD', 'price': '0' }
      }
    });
    this.loadProof();
  }

  private loadProof(): void {
    this.api.getReviewSummary().subscribe({
      next: (s) => {
        const count = s?.combined?.count ?? s?.count ?? 0;
        const average = s?.combined?.average ?? s?.average ?? 0;
        if (!count || average < 4) return;
        this.api.getPublicReviews().subscribe({
          next: (list) => {
            const picks = (list || [])
              .filter(r => (r.rating ?? 0) >= 4 && (r.message || '').trim().length > 0)
              .slice(0, 2)
              .map(r => ({
                name: `${r.firstName || ''} ${(r.lastName || '').charAt(0)}`.trim() + (((r.lastName || '').length) ? '.' : ''),
                rating: r.rating || 0,
                text: (r.message || '').trim().slice(0, 140)
              }));
            if (!picks.length) return;
            this.proofCount.set(count);
            this.proofAverage.set(Math.round(average * 10) / 10);
            this.proofReviews.set(picks);
          },
          error: () => { /* proof is a bonus; the page works without it */ }
        });
      },
      error: () => { /* proof is a bonus; the page works without it */ }
    });
  }

  starsFor(n: number): string {
    const full = Math.max(0, Math.min(5, Math.round(n)));
    return '★'.repeat(full) + '☆'.repeat(5 - full);
  }

  run(): void {
    const url = this.siteUrl.trim();
    if (!url || !url.includes('.')) {
      this.formError.set('Website address: enter your website address, like yourbusiness.com.');
      return;
    }
    this.formError.set('');
    this.errorMsg.set('');
    this.checkedUrl.set(url);
    this.phase.set('running');
    this.stageIdx.set(0);
    this.elapsed.set(0);
    this.intentAnswer.set('');
    this.pendingIntent = null;
    this.pollCount = 0;
    // Stage pacing follows real elapsed time (research, Dec 27, 2026):
    // the old 4-second steps maxed the bar out at 12 seconds while real
    // checks run 30 to 90, which reads as stuck. Thresholds now spread
    // across the honest wait.
    this.stageTimer = setInterval(() => {
      const e = this.elapsed() + 1;
      this.elapsed.set(e);
      this.stageIdx.set(e < 10 ? 0 : e < 25 ? 1 : e < 45 ? 2 : 3);
    }, 1000);

    this.api.startCheck(url).subscribe({
      next: (res) => {
        this.checkId = res.id;
        if (this.pendingIntent) { this.sendIntent(this.pendingIntent); this.pendingIntent = null; }
        this.pollTimer = setInterval(() => this.pollOnce(), 2500);
        this.pollOnce();
      },
      error: (err) => {
        this.stopTimers();
        this.phase.set('error');
        this.errorMsg.set(err?.error?.error || 'The checker is having trouble right now. Try again in a few minutes.');
      }
    });
  }

  private pollOnce(): void {
    if (!this.checkId) return;
    this.pollCount++;
    if (this.pollCount > 40) {
      this.stopTimers();
      this.phase.set('error');
      this.errorMsg.set('That check is taking too long. Try again in a few minutes.');
      return;
    }
    this.api.poll(this.checkId).subscribe({
      next: (res) => {
        if (res.status === 'done') {
          this.stopTimers();
          this.checkedUrl.set(res.url || this.siteUrl);
          this.result.set(res);
          this.phase.set('teaser');
        } else if (res.status === 'failed') {
          this.stopTimers();
          this.phase.set('error');
          this.errorMsg.set(res.error || 'That website could not be checked. Check the address and try again.');
        }
      },
      error: () => { /* a missed poll is not fatal; the next one retries */ }
    });
  }

  sendReport(): void {
    if (!this.checkId || this.submitting()) return;
    this.reportError.set('');
    this.submitting.set(true);
    this.api.requestReport(this.checkId, this.email.trim()).subscribe({
      next: () => {
        this.submitting.set(false);
        // The Meta Lead event, fired the same way the main site fires
        // it on lead capture: through ConversionService, keyed to this
        // check so it can never fire twice for the same report.
        this.conversions.lead(this.checkId as string);
        this.phase.set('sent');
      },
      error: (err) => {
        this.submitting.set(false);
        this.reportError.set(err?.error?.error || 'The report could not be sent just now. Try again in a few minutes.');
      }
    });
  }

  reset(): void {
    this.stopTimers();
    this.checkId = null;
    this.pendingIntent = null;
    this.result.set(null);
    this.siteUrl = '';
    this.email = '';
    this.elapsed.set(0);
    this.intentAnswer.set('');
    this.phase.set('form');
  }

  onPaste(): void {
    // A paste is a ready answer: once the field holds a plausible
    // address, start the check without making them tap again.
    setTimeout(() => {
      const url = this.siteUrl.trim();
      if (url && url.includes('.') && this.phase() !== 'running') this.run();
    }, 0);
  }

  answerIntent(key: string): void {
    if (this.intentAnswer()) return;
    this.intentAnswer.set(key);
    if (this.checkId) this.sendIntent(key);
    else this.pendingIntent = key;
  }

  private sendIntent(key: string): void {
    if (!this.checkId) return;
    this.api.saveIntent(this.checkId, key).subscribe({
      error: () => { /* the answer is a bonus; never block the check on it */ }
    });
  }

  leakHeading(): string {
    const n = this.result()?.topLeaks?.length ?? 0;
    if (n >= 3) return 'Your top three problems costing you customers';
    if (n === 2) return 'Your top two problems costing you customers';
    if (n === 1) return 'Your top problem costing you customers';
    return 'Problems costing you customers';
  }

  scoreClass(): string {
    const s = this.result()?.score ?? 0;
    if (s >= 80) return 'text-white';
    if (s >= 55) return 'text-[#EA580C]';
    return 'text-[#DC2626]';
  }

  hostOf(url?: string): string {
    if (!url) return '';
    try { return new URL(url).hostname; } catch { return url; }
  }

  private stopTimers(): void {
    if (this.pollTimer) { clearInterval(this.pollTimer); this.pollTimer = null; }
    if (this.stageTimer) { clearInterval(this.stageTimer); this.stageTimer = null; }
  }

  ngOnDestroy(): void {
    this.stopTimers();
  }
}
