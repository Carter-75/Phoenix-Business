import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ScrollRevealDirective } from '../shared/directives/scroll-reveal.directive';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-terms',
  standalone: true,
  imports: [CommonModule, RouterLink, ScrollRevealDirective],
  template: `
    <section class="min-h-screen pt-28 sm:pt-40 pb-16 sm:pb-24 px-4 sm:px-6 bg-slate-950 relative overflow-hidden">
      <div class="blur-glow w-[500px] h-[500px] bg-orange-600/5 top-[-10%] right-[-10%]"></div>
      
      <div class="max-w-4xl mx-auto relative z-10">
        <h1 class="text-3xl sm:text-5xl font-black text-white tracking-tighter uppercase mb-8 sm:mb-12">Terms of <span class="text-orange-500">Service</span></h1>
        
        <div class="space-y-8 sm:space-y-12 text-slate-400 font-medium leading-relaxed text-sm sm:text-base">
          <div class="space-y-3 sm:space-y-4">
            <h2 class="text-xl sm:text-2xl font-black text-white uppercase tracking-tight">1. The Agreement</h2>
            <p>By engaging with Phoenix Websites AI ("we", "us", "our"), you agree to enter into a legally binding service agreement. These terms apply to all clients, visitors, and users of our digital infrastructure and software engineering services.</p>
          </div>

          <div class="space-y-4">
            <h2 class="text-2xl font-black text-white uppercase tracking-tight">2. Contractual Commitment &amp; Two-Component Architecture</h2>
            <p>Unless otherwise agreed in a separate signed master statement of work, all website platform tiers require a mandatory minimum commitment of twelve (12) consecutive months. Every engagement consists of two distinct components:</p>
            <ul class="list-disc ml-6 space-y-2">
              <li><strong>Initial Development &amp; Setup Fee:</strong> A one-time fee due at checkout covering bespoke engineering, architectural scaffolding, UI/UX implementation, third-party API configurations, and deployment.</li>
              <li><strong>Recurring Managed Cloud Care &amp; Maintenance:</strong> Ongoing monthly managed cloud hosting, SSL lifecycle management, daily automated backups, 24/7 uptime monitoring, security patching, and included maintenance hours. First monthly billing begins approximately thirty (30) days post-purchase via Stripe deferred subscription trial.</li>
              <li><strong>Lifetime Price Lock Guarantee:</strong> Your monthly care rate for this specific website is permanently locked in for the duration of continuous subscription and will never increase.</li>
            </ul>
          </div>

          <div class="space-y-4">
            <h2 class="text-2xl font-black text-white uppercase tracking-tight">3. Automatic Renewal &amp; Statutory Notice Window (Wis. Stat. § 134.49 Compliance)</h2>
            <p>To prevent disruption of mission-critical business websites, subscriptions automatically renew for successive twelve (12) month periods upon expiration of the initial term.</p>
            <p><strong>Notice Procedure &amp; Zero-Penalty Non-Renewal:</strong> In compliance with Wisconsin business contract standards (Wis. Stat. § 134.49(3) &amp; (4)), Phoenix Websites AI delivers written statutory reminder notifications via electronic mail to the client's registered email address between fifteen (15) and sixty (60) days prior to the non-renewal notice deadline. To decline renewal, the client must submit notice of non-renewal at least thirty (30) days prior to the annual expiration date via the authenticated client portal or by emailing <a href="mailto:hello@phoenixwebsites.ai" class="text-orange-400 underline font-bold">hello&#64;phoenixwebsites.ai</a>. Upon timely non-renewal, all services remain 100% active through the final day of the current term, terminating automatically with zero ($0) early-termination liquidated damages or cancellation penalties.</p>
            <p><strong>Late Notice of Non-Renewal:</strong> If notice of non-renewal is submitted later than thirty (30) days prior to the annual expiration date, later notice also adds a charge of <strong>50% of the next 12-month term</strong>.</p>
          </div>

          <div class="space-y-4">
            <h2 class="text-2xl font-black text-white uppercase tracking-tight">4. Early Termination &amp; Stipulated Liquidated Damages (Wassenaar v. Panos Standard)</h2>
            <p>In the event of an early termination of the 12-month commitment initiated by the client prior to the standard notice window, the client shall be responsible for early-termination liquidated damages equal to <strong>50% of the remaining monthly retainer fees</strong> through the end of the current commitment term.</p>
            <p><strong>Compensatory Justification under Wisconsin Law:</strong> Pursuant to the Wisconsin Supreme Court reasonableness standard in <em>Wassenaar v. Panos</em>, 111 Wis. 2d 518, 331 N.W.2d 326 (1983), the parties expressly acknowledge and agree that:</p>
            <ul class="list-disc ml-6 space-y-1 text-xs">
              <li>Phoenix heavily discounts upfront custom software engineering and setup costs based on the client's reciprocal commitment to a 12-month term;</li>
              <li>Early termination causes immediate compensatory harm through unrecovered upfront engineering labor amortization, reserved edge-infrastructure capacity, and onboarding overhead;</li>
              <li>The 50% formula reasonably forecasts actual compensatory damages by deducting the estimated 50% in variable ongoing fulfillment and server bandwidth costs avoided by Phoenix upon cancellation;</li>
              <li>Actual damages arising from premature contract cancellation are uncertain and difficult to ascertain with mathematical precision. This stipulated sum represents a reasonable forecast of just compensation and not a penalty.</li>
            </ul>
          </div>

          <div class="space-y-4">
            <h2 class="text-2xl font-black text-white uppercase tracking-tight">5. Website Source Code Buyout &amp; IP Transfer</h2>
            <p>During the active subscription term, the client receives an exclusive commercial license to use the deployed website while hosted on Phoenix infrastructure. The client may at any time voluntarily elect a permanent <strong>Website Source Code Buyout</strong>.</p>
            <p><strong>Nature of the Buyout Fee:</strong> The Buyout Fee is exactly <strong>50% of the original one-time setup fee</strong>. The parties agree that this fee is <em>separate and independent consideration</em> for the permanent purchase, copyright assignment, and transfer of the uncompiled source code, database schemas, and bespoke assets, and for the permanent deactivation of automated licensing checks, not liquidated damages or a cancellation penalty. Upon payment, full intellectual property rights and deployment independence are irreversibly transferred to the client.</p>
          </div>

          <div class="space-y-4">
            <h2 class="text-2xl font-black text-white uppercase tracking-tight">6. Payment, Delinquency Charges &amp; Consumer Disclosures</h2>
            <p>All payments are securely tokenized and processed through Stripe. In the event of an overdue balance following a 10-day cure period:</p>
            <ul class="list-disc ml-6 space-y-2">
              <li><strong>Commercial / Business Accounts:</strong> Overdue commercial balances shall accrue a monthly late finance charge of <strong>1.5% per month (18% per annum)</strong> or a $25 administrative delinquency fee, whichever is greater, not to exceed the maximum rate permitted by Wisconsin law (Wis. Stat. § 138.05).</li>
              <li><strong>Consumer Accounts:</strong> For transactions entered into by an individual primarily for personal, family, or household purposes governed by the Wisconsin Consumer Act (Wis. Stat. § 422.203 &amp; DFI guidelines), delinquency charges shall not exceed the statutory maximum of the lesser of <strong>$10.00 or 1% of the unpaid installment</strong> per month (12% per annum).</li>
            </ul>
          </div>

          <div class="space-y-4">
            <h2 class="text-2xl font-black text-white uppercase tracking-tight">7. Payment Disputes &amp; Chargeback Cost Recovery</h2>
            <p>Clients are expected to contact Phoenix in good faith to resolve any billing inquiries prior to initiating third-party payment disputes. In the event of an improper, bad-faith, or fraudulent chargeback filed for services properly performed under this Agreement, the client shall remain fully liable for the outstanding balance plus the actual third-party payment network dispute processing fee assessed by Stripe ($15.00) and substantiated administrative costs incurred in resolving the improper dispute. This provision does not penalize or impair any legitimate statutory or regulatory dispute rights.</p>
          </div>

          <div class="space-y-4">
            <h2 class="text-2xl font-black text-white uppercase tracking-tight">8. Collection Costs &amp; Reasonable Attorney Fees</h2>
            <p>For commercial accounts, in the event of a material payment default requiring referral to third-party collection agencies or legal enforcement in court, the client agrees to pay all reasonable collection agency commissions, court costs, and reasonable attorney fees incurred by Phoenix Websites AI in enforcing this Agreement.</p>
          </div>

          <div class="space-y-4">
            <h2 class="text-2xl font-black text-white uppercase tracking-tight">9. Service Scope, Base Inclusions &amp; Optional Support Add-Ons</h2>
            <p>The base monthly managed cloud care fee includes cloud edge hosting, SSL certificates, automated daily snapshots, uptime monitoring, and base tier maintenance. Optional support duration add-ons (6-Month Extended Support, 12-Month Dedicated Care, or 24-Month Long-Term Architecture Assurance) represent distinct, optional add-on commitments providing priority ticket triage, multi-browser compatibility patching, dependency vulnerability updates, and allocated minor monthly requests (up to 1.5 engineering hours per request; expiring monthly with zero rollover). Optional support add-ons do not automatically renew and conclude strictly at the end of their contracted duration, at which time monthly support billing ceases in Stripe without affecting the underlying base website agreement.</p>
            <p><strong>Deterministic 24-Month Support Rule &amp; Year 2 Transition:</strong> For clients selecting 24-Month Architecture Assurance alongside a 12-month base website agreement, the client receives our lowest monthly support rate in consideration of the 24-month duration commitment. If the base website agreement renews at Month 12, support continues seamlessly in hosted mode through Month 24. If the client submits a timely non-renewal of the base website at Month 12, Phoenix cloud hosting terminates with zero continuing hosting charges, and the remaining 12 months of support automatically transition into <strong>Self-Hosted / Transition Support</strong> for Months 13–24 at the client's contracted locked monthly rate. Self-hosted transition support covers source-code bug fixes, dependency updates, security patches, deployment troubleshooting on client infrastructure, and 6 minor requests per month. Normal contract completion includes delivery of compiled production runtime assets under a non-exclusive deployment license; transfer of the uncompiled source code repository and complete intellectual property assignment remains governed exclusively by the optional 50% setup Buyout Fee under Section 5.</p>
            <p><strong>Support Early Termination:</strong> Early termination of an optional support add-on is subject to liquidated damages of 50% of the remaining monthly support commitment fees pursuant to Wis. Sup. Ct. <em>Wassenaar v. Panos</em>, which is calculated separately from base website liquidated damages and buyout fees.</p>
            <p><strong>Website Makeover (One-Time Service):</strong> The Website Makeover is a standalone one-time improvement service performed on a website the client already owns and hosts elsewhere. It is sold for a single flat payment (list price $549, with any active site-wide promotion applied at checkout) and creates no subscription, no monthly fee, no 12-month commitment, no renewal, and no early termination or buyout terms: those provisions of this Agreement apply only to the subscription website packages. The Makeover covers improvements to the existing site only (such as speed, phone experience, contact paths, trust elements, design polish, and search basics); it is not a rebuild, does not include hosting, and does not include ongoing care. Before work starts, Phoenix reviews the client's site and emails the improvement plan; if the site needs a full rebuild instead, Phoenix says so in that plan before performing work outside the Makeover's scope.</p>
          </div>

          <div class="space-y-4">
            <h2 class="text-2xl font-black text-white uppercase tracking-tight">10. Limitation of Liability</h2>
            <p><strong>IN NO EVENT SHALL PHOENIX WEBSITES AI BE LIABLE FOR ANY INDIRECT, CONSEQUENTIAL, INCIDENTAL, SPECIAL, OR PUNITIVE DAMAGES</strong> (INCLUDING LOST PROFITS, LOST DATA, OR BUSINESS INTERRUPTION) ARISING OUT OF OR RELATED TO THIS AGREEMENT. OUR TOTAL AGGREGATE LIABILITY ARISING FROM OR RELATED TO THIS AGREEMENT SHALL BE STRICTLY LIMITED TO THE TOTAL FEES ACTUALLY PAID BY CLIENT TO PHOENIX IN THE THREE (3) MONTHS PRECEDING THE CLAIM.</p>
          </div>

          <div class="space-y-4">
            <h2 class="text-2xl font-black text-white uppercase tracking-tight">11. Governing Law &amp; Venue</h2>
            <p>This Agreement shall be governed by and construed in accordance with the laws of the State of Wisconsin, without regard to conflict of laws principles. The parties submit to the exclusive personal jurisdiction of the state and federal courts located in Wisconsin for any actions arising hereunder.</p>
          </div>

          <div class="space-y-4">
            <h2 class="text-2xl font-black text-white uppercase tracking-tight">12. Disclaimer of Warranties &amp; Legal Status</h2>
            <p><strong>"AS-IS" PROVISION:</strong> Except as expressly provided in a written Service Level Agreement, all services are provided "AS-IS" and "AS-AVAILABLE." Phoenix disclaims all warranties of merchantability and fitness for a particular purpose. While these terms have been crafted under authoritative Wisconsin statutory and judicial standards, they do not constitute formal legal advice to client; clients are encouraged to consult their own counsel.</p>
          </div>

          <div class="space-y-4">
            <h2 class="text-2xl font-black text-white uppercase tracking-tight">13. Client Communication Policy</h2>
            <p><strong>Subject-Line Words:</strong> To make sure your messages reach the right workflow and are read, every email you send to Phoenix Websites AI must include one of the following words as a standalone word anywhere in the subject line: <strong>NEW</strong> (a new inquiry), <strong>OUTREACH</strong> (a reply to our outreach), or <strong>ORDER</strong> (a message about your order or project). All other subject text is welcome; the word simply has to be present. Email that does not include one of these subject words may not be routed to our team and may not be read.</p>
            <p><strong>Warning and 5-Day Response Window:</strong> If communication about your project breaks down under this policy, we will send a warning email to your registered email address explaining what happened. You will have five (5) days from that warning to reply with ORDER in the subject line to keep or restart your project.</p>
            <p><strong>Archiving, Cancellation, and Refund:</strong> If we do not receive a reply with ORDER in the subject line within the 5-day window, your project will be archived (your project data is retained and is not permanently deleted), your subscription will be cancelled, and a refund will be issued automatically for the amounts you have paid, minus a startup fee equal to the lesser of $100.00 or 50% of the total amount you have actually paid. The startup fee covers setup and administrative costs already incurred on your project, including account provisioning, project scaffolding, and onboarding work performed before the cancellation. If you have paid nothing, no startup fee applies and no refund is due.</p>
            <p><strong>Reviews:</strong> Nothing in this policy prohibits, restricts, or penalizes honest reviews. If you leave a review on phoenixwebsites.ai, it will remain public and searchable even if your project is archived under this policy. If your project is archived, a short factual note will be added to your review stating that the project was archived under this communication policy after a 5-day notice went unanswered, and the review will no longer be counted in our displayed rating totals and averages.</p>
            <p><strong>Scope:</strong> This communication policy applies to paid engagements; free or promotional orders are exempt.</p>
          </div>

          <div class="space-y-4">
            <h2 class="text-2xl font-black text-white uppercase tracking-tight">14. Group Buys and Event Emails</h2>
            <p>Phoenix Websites AI occasionally runs group buys: a small number of customers join to unlock a group discount, and nobody is charged unless the group reaches its stated size by its stated deadline, exactly as described on the group buy page at the time of joining. A group buy sells a discount only; it does not include a website by itself.</p>
            <p>By creating an account and accepting these Terms, you agree to receive occasional group buy and event announcement emails from us. You may stop those announcement emails at any time by replying to any announcement with the word UNSUBSCRIBE, or by using the unsubscribe link included in every announcement email. Unsubscribing stops announcement emails only; transactional emails about your orders, account, and policies will still be sent.</p>
          </div>

          <div class="space-y-4">
            <h2 class="text-2xl font-black text-white uppercase tracking-tight">15. Referral Program</h2>
            <p>Phoenix Websites AI runs a referral program open to anyone with a Phoenix account. Every account has one personal referral code, shown on the account dashboard.</p>
            <p><strong>Discount for the referred client:</strong> When a new client enters a referral code at checkout, that client receives $150 off their setup fee.</p>
            <p><strong>Reward for the referrer:</strong> When a referred client signs and then pays their first monthly subscription invoice after the free trial period, the referrer earns a $150 reward. One reward is paid per referred client. You may not use your own referral code: self-referrals receive no discount and earn no reward.</p>
            <p><strong>How rewards are paid:</strong> Rewards are paid in money, automatically, to the bank account you link for payouts. The link is set up through Stripe's secure hosted payout setup; Phoenix never receives or stores your bank account details. You must link a bank account to receive a reward, and an earned reward waits until you do. Payouts are funded from our payment processor balance first and, if that balance is short, from our linked business bank account, which can add a few business days. Once a payout is sent, arrival timing follows standard bank processing.</p>
            <p><strong>Program changes:</strong> Phoenix may change the reward amounts or end the program for future referrals at any time by updating this section. Rewards already earned are paid under the terms in effect when they were earned.</p>
          </div>

          <div class="space-y-4">
            <h2 class="text-2xl font-black text-white uppercase tracking-tight">16. Your Google Business Profile</h2>
            <p><strong>Your profile is yours:</strong> Your Google Business Profile belongs to you. You own it, you control it, and you stay in charge of it, including your business details, hours, and photos. Where your website shows Google reviews, those reviews come from your Google Business Profile.</p>
            <p><strong>What Phoenix sets up:</strong> Phoenix Websites AI sets up everything on the website side, including connecting your website to your profile so your reviews can appear on your site.</p>
            <p><strong>Verification is the owner's step:</strong> Google requires the business owner to verify the profile before it goes public, and Google only allows the business owner to complete that verification (usually a short video recorded on the owner's phone at the business). Because of Google's rule, completing verification is your responsibility; Phoenix Websites AI cannot complete it for you. A step by step verification guide is included in the emails you receive from us.</p>
            <p><strong>Reviews switch on after verification:</strong> Once your profile is verified, your Google reviews appear on your website automatically. Until then, the Google reviews section of your website stays in an under construction state. An unverified profile does not affect the rest of your website or any other part of your service.</p>
          </div>
        </div>

        <footer class="mt-24 pt-12 border-t border-white/5 flex flex-col gap-12">
          <div class="flex flex-col sm:flex-row justify-between gap-8 items-start sm:items-center">
            <div>
              <p class="text-white/30 text-sm font-medium">Questions regarding this policy?</p>
              <p class="text-white font-bold mt-1 tracking-widest uppercase">hello&#64;phoenixwebsites.ai</p>
            </div>
            <a routerLink="/" class="group flex items-center gap-4 text-xs font-black uppercase tracking-[0.4em] text-white/50 hover:text-white transition-all">
              Return Home
              <div class="w-8 h-[1px] bg-white/20 group-hover:w-12 group-hover:bg-white transition-all duration-500"></div>
            </a>
          </div>
          <div class="text-white/30 text-[10px] font-black uppercase tracking-widest">
            Last Updated: December 26, 2026 • Phoenix Websites AI
          </div>
        </footer>
      </div>
    </section>
  `
})
export class TermsComponent implements OnInit {
  api = inject(ApiService);
  prices = signal<any>({
    simple_setup: 1499,
    simple_monthly: 99,
    essential_setup: 2499,
    essential_monthly: 199,
    professional_setup: 3499,
    professional_monthly: 299,
    enterprise_setup: 14999,
    enterprise_monthly: 999
  });


  ngOnInit() {
    this.api.get<any>('stripe/pricing').subscribe({
      next: (data) => {
        const pct = data.discountPercentage || 0;
        const formatPrice = (cents: number) => cents ? Math.round(cents * (1 - pct / 100)) / 100 : 0;
        
        this.prices.set({
          simple_setup: formatPrice(data.basePrices.simple_setup),
          simple_monthly: formatPrice(data.basePrices.simple_monthly),
          essential_setup: formatPrice(data.basePrices.essential_setup),
          essential_monthly: formatPrice(data.basePrices.essential_monthly),
          professional_setup: formatPrice(data.basePrices.professional_setup),
          professional_monthly: formatPrice(data.basePrices.professional_monthly),
          enterprise_setup: formatPrice(data.basePrices.enterprise_setup),
          enterprise_monthly: formatPrice(data.basePrices.enterprise_monthly)
        });
      },
      error: () => console.error('Failed to load dynamic pricing for terms')
    });
  }
}
