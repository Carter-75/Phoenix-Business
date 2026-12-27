import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeoService } from '../services/seo.service';

// Dream Chat's own privacy policy, carried over word for word from
// the standalone app (Dec 26, 2026). It covers Dream Chat accounts
// and saved conversations, which live in their own database,
// separate from the main site's accounts and its /privacy policy.
@Component({
  selector: 'app-dreams-privacy',
  standalone: true,
  imports: [RouterLink],
  template: `
  <main class="min-h-screen bg-[#020205] text-white pt-40 pb-24 px-4 sm:px-8">
    <div class="max-w-3xl mx-auto rounded-3xl border border-white/10 bg-white/[0.03] p-6 sm:p-10 leading-relaxed">
      <h1 class="text-3xl sm:text-4xl font-black">Privacy Policy</h1>
      <p class="text-zinc-500 text-sm mt-2">Last updated: October 23, 2026</p>

      <p class="text-zinc-300 mt-6">Dream Chat is a free website for asking questions about dreams and sleep. This page explains, in plain language, what information the site keeps and why.</p>

      <h2 class="text-xl font-bold mt-8 mb-2">Chatting as a guest</h2>
      <p class="text-zinc-300">If you never sign in, the site does not ask for or store your name, email, or account details. Your messages are sent to the AI service that produces the answers, and basic rate limit counters are kept for a short time to prevent abuse.</p>

      <h2 class="text-xl font-bold mt-8 mb-2">If you create an account</h2>
      <p class="text-zinc-300">An account is only an email address, plus either a password (stored as a one way hash, never in plain text) or a Google sign in (Google confirms your email to us; we never see your Google password). That is all an account holds. There is no username and no profile.</p>

      <h2 class="text-xl font-bold mt-8 mb-2">Saved conversations</h2>
      <p class="text-zinc-300">When you are signed in, the conversations you save are stored with your account so you can reopen them later. You can rename, archive, or delete any saved conversation at any time from the sidebar, and deleting a conversation removes it from our database. Saved conversations are private to your account and are not shared with other visitors.</p>

      <h2 class="text-xl font-bold mt-8 mb-2">Cookies</h2>
      <p class="text-zinc-300">The site uses one cookie to keep you signed in. It does not carry advertising or tracking data.</p>

      <h2 class="text-xl font-bold mt-8 mb-2">What we do not do</h2>
      <p class="text-zinc-300">We do not sell your information. We do not share your email or your saved conversations with advertisers or data brokers.</p>

      <h2 class="text-xl font-bold mt-8 mb-2">Deleting your account</h2>
      <p class="text-zinc-300">To delete your account and everything saved with it, email hello&#64;phoenixwebsites.ai from the address on the account and ask for account deletion.</p>

      <h2 class="text-xl font-bold mt-8 mb-2">Questions</h2>
      <p class="text-zinc-300">Contact: hello&#64;phoenixwebsites.ai.</p>

      <p class="mt-8"><a routerLink="/dreams" class="text-[#FF4D00] hover:text-[#EA580C] underline underline-offset-4">Back to Dream Chat</a></p>
    </div>
  </main>
  `
})
export class DreamsPrivacyComponent implements OnInit {
  private seo = inject(SeoService);

  ngOnInit() {
    this.seo.updateMeta({
      title: 'Dream Chat Privacy Policy | Phoenix Websites AI',
      description: 'What Dream Chat keeps and why: guest chat stores nothing, accounts are just an email, and saved conversations stay private to your account.',
      canonicalUrl: 'https://phoenixwebsites.ai/dreams/privacy'
    });
  }
}
