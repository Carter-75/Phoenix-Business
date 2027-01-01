import { Component, Input, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { ConversionService } from '../../services/conversion.service';

/**
 * Email-first capture block (Jan 1, 2027 funnel change): one email
 * field, and the visitor immediately gets the offer email with the
 * free audit link and the welcome discount explained. It is the door
 * for people who are not ready to run the audit or fill the full
 * request form, including people with no website yet. It sits next to
 * the audit offer on the homepage hero and on the /audit page; the
 * audit flow itself is untouched (email stays last there).
 *
 * The 5% in the copy is the standard welcome discount from
 * backend/services/welcome.service.js (welcomeOfferFor): it attaches
 * automatically when the person creates their account with this email
 * address and applies at checkout, no code. The copy says exactly
 * that, nothing stronger.
 */
@Component({
  selector: 'app-email-first-capture',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="rounded-[1.75rem] border border-orange-600/30 bg-white/[0.03] backdrop-blur-xl text-left" [class]="compact ? 'p-4 pb-3' : 'p-5 sm:p-6'">
      @if (!done()) {
        @if (compact) {
          <h2 class="text-[15px] font-black text-white leading-snug">Free audit plus 5% off any site</h2>
          <p class="text-xs text-white/60 leading-relaxed mt-1.5">Have a site or not, drop your email: your audit link plus 5% off, sent right away.</p>
        } @else if (variant === 'audit') {
          <h2 class="text-base sm:text-lg font-black text-white leading-snug">No website yet? Start with 5% off</h2>
          <p class="text-sm text-white/60 leading-relaxed mt-2">Drop your email and we will send you how starting works, plus your 5% welcome discount for when you do. Starting a site is the whole point, and the email is the first step.</p>
        } @else {
          <h2 class="text-base sm:text-lg font-black text-white leading-snug">Get a free website audit plus 5% off any site</h2>
          <p class="text-sm text-white/60 leading-relaxed mt-2">Drop your email and we will send you both. Have a website? The audit shows what it is costing you. No website yet? Starting is the whole point, and your 5% is waiting when you do.</p>
        }
        <form (submit)="onSubmit($event)" novalidate class="flex gap-3" [class]="compact ? 'mt-3 flex-row' : 'mt-4 flex-col sm:flex-row'">
          <label class="sr-only" [for]="inputId">Email address</label>
          <input [id]="inputId" name="email" type="email" autocomplete="email" maxlength="254" placeholder="you@business.com"
                 class="flex-1 w-full min-w-0 bg-white/[0.03] border border-white/10 rounded-full px-5 text-sm text-white placeholder:text-zinc-500 focus:border-orange-600 outline-none transition-all"
                 [class]="compact ? 'py-3' : 'py-3.5'">
          <button type="submit" [disabled]="submitting()"
                  class="btn-fire press-spring !text-[11px] whitespace-nowrap disabled:opacity-50"
                  [class]="compact ? '!py-3 !px-5' : '!py-3.5 !px-6'">
            {{ submitting() ? 'Sending...' : (compact ? 'Send' : 'Send my 5% and audit') }}
          </button>
        </form>
        @if (errorMessage()) {
          <p role="alert" class="mt-3 text-sm text-red-300">{{ errorMessage() }}</p>
        }
        @if (compact) {
          <p class="mt-2 text-[10px] text-white/50 leading-relaxed">5% attaches automatically to your free account. No code.</p>
        } @else {
          <p class="mt-3 text-xs text-white/50 leading-relaxed">Your 5% welcome discount attaches automatically when you create your free account with this email. No code to enter, no purchase required.</p>
        }
      } @else {
        <div class="flex items-start gap-3">
          <span class="mt-0.5 w-9 h-9 shrink-0 rounded-full bg-orange-600/15 border border-orange-600/40 flex items-center justify-center">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5" stroke="#FF4D00" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </span>
          <div>
            <h2 class="text-base sm:text-lg font-black text-white leading-snug">Your 5% is locked in</h2>
            <p class="text-sm text-white/60 leading-relaxed mt-1.5">The details are on the way to {{ submittedEmail() }}. Your 5% welcome discount attaches automatically when you create your free account with that email, and applies at checkout on its own.</p>
          </div>
        </div>
        <div class="mt-4 grid gap-2 text-sm">
          <p class="text-white/80"><span class="font-bold text-white">Have a website?</span>
            @if (variant === 'audit') {
              <span class="text-white/60"> Use the audit form above and get your score in about 30 seconds.</span>
            } @else {
              <a routerLink="/audit" class="text-orange-400 underline underline-offset-4 hover:text-orange-300"> Run your free audit now</a><span class="text-white/60"> and get your score in about 30 seconds.</span>
            }
          </p>
          <p class="text-white/80"><span class="font-bold text-white">No website yet?</span>
            <a routerLink="/services" class="text-orange-400 underline underline-offset-4 hover:text-orange-300"> See how starting works</a><span class="text-white/60">, then create your free account and your 5% is already attached.</span>
          </p>
        </div>
      }
    </div>
  `
})
export class EmailFirstCaptureComponent {
  /** Which page the block sits on; stored on the signup so the daily loop counts sources apart. */
  @Input() source: 'home' | 'audit' = 'home';
  /** Copy variant: 'audit' leads with the no-website path, 'home' speaks to both. */
  @Input() variant: 'home' | 'audit' = 'home';
  /** Compact form for the mobile homepage hero, sized to stay usable inside the first screen. */
  @Input() compact = false;

  private api = inject(ApiService);
  private conversions = inject(ConversionService);

  submitting = signal(false);
  done = signal(false);
  errorMessage = signal('');
  submittedEmail = signal('');

  get inputId(): string {
    // The homepage mounts two instances (mobile hero and desktop
    // column), so the size goes into the id to keep ids unique.
    return `email-first-${this.source}-${this.variant}-${this.compact ? 'compact' : 'full'}`;
  }

  onSubmit(event: Event) {
    event.preventDefault();
    if (this.submitting() || this.done()) return;
    const form = event.target as HTMLFormElement;
    const email = String(new FormData(form).get('email') || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.errorMessage.set('Email address: enter a valid email address, like you@business.com.');
      return;
    }
    this.errorMessage.set('');
    this.submitting.set(true);
    const payload = {
      email,
      source: this.source,
      attribution: Object.fromEntries(['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].map(key => [key, new URLSearchParams(location.search).get(key)]))
    };
    this.api.post<{ status: string }>('leads/email-first', payload).subscribe({
      next: () => {
        this.submitting.set(false);
        this.submittedEmail.set(email);
        this.done.set(true);
        // Same Lead event the other capture paths fire. Keyed with a
        // random id: no contact data enters analytics (same rule as
        // the audit form, which keys on its request id).
        this.conversions.lead(`email-first-${this.source}-${crypto.randomUUID()}`);
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(err.error?.error || 'Your email could not be saved. Please try again.');
      }
    });
  }
}
