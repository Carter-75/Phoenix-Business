import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeoService } from '../services/seo.service';

// The portfolio, folded into the main site (Dec 26, 2026). This page
// carries what used to live on the standalone carter-portfolio.fyi
// site: who Carter is, the work, the skills, and how to hire the
// business. The standalone site stays up until its domain lapses.
@Component({
  selector: 'app-portfolio',
  standalone: true,
  imports: [RouterLink],
  template: `
  <main class="min-h-screen bg-[#020205] text-white pt-40 pb-32 px-6 sm:px-12 lg:px-24">
    <div class="max-w-5xl mx-auto">

      <!-- Intro -->
      <section class="text-center">
        <div class="flex items-center justify-center gap-4 mb-6">
          <div class="w-12 h-[1px] bg-orange-600"></div>
          <span class="text-orange-600 font-black uppercase tracking-[0.4em] text-xs">The Portfolio</span>
          <div class="w-12 h-[1px] bg-orange-600"></div>
        </div>
        <h1 class="text-4xl sm:text-6xl font-black uppercase tracking-tight leading-tight">Carter <span class="text-[#FF4D00]">Moyer</span></h1>
        <p class="mt-6 text-white/70 text-base sm:text-lg leading-relaxed max-w-2xl mx-auto">
          Founder &amp; Engineer at Phoenix Websites AI. Full-stack software engineer in
          La Crosse, Wisconsin, building custom websites, web applications, and AI products
          for small businesses, and shipping them live.
        </p>
        <p class="mt-4 text-zinc-400 text-sm sm:text-base">
          Graduated in Computer Science, University of Wisconsin-La Crosse, December 2026.
        </p>
        <div class="mt-8 flex flex-wrap justify-center gap-3">
          <a href="https://www.linkedin.com/in/carter-moyer-66993b24a" target="_blank" rel="noopener" class="rounded-full border border-white/15 bg-white/5 hover:border-[#FF4D00]/60 px-6 py-3 text-xs font-black uppercase tracking-widest transition-colors">LinkedIn</a>
          <a href="https://github.com/Carter-75" target="_blank" rel="noopener" class="rounded-full border border-white/15 bg-white/5 hover:border-[#FF4D00]/60 px-6 py-3 text-xs font-black uppercase tracking-widest transition-colors">GitHub</a>
          <a href="mailto:hello@phoenixwebsites.ai" class="rounded-full border border-white/15 bg-white/5 hover:border-[#FF4D00]/60 px-6 py-3 text-xs font-black uppercase tracking-widest transition-colors">hello@phoenixwebsites.ai</a>
        </div>
      </section>

      <!-- How I work -->
      <section class="mt-24">
        <h2 class="text-2xl sm:text-3xl font-black uppercase tracking-tight">How I <span class="text-[#FF4D00]">work</span></h2>
        <div class="glass-card rounded-3xl mt-6">
          <h3 class="text-xl font-bold">Spec-Driven Agentic Development</h3>
          <p class="text-zinc-300 mt-3 leading-relaxed">
            Three years of building software this way: every project starts as a detailed written
            specification with acceptance criteria, balancing the four variables of scope, quality,
            resources, and time. AI coding agents generate the implementation against that spec.
            I direct the agents, then review, verify, test, and debug every change before it ships,
            and I stay accountable for every line in production.
          </p>
          <p class="text-zinc-300 mt-3 leading-relaxed">
            The design principles I build to are high cohesion and loose coupling: each part of a
            system does one job well, and parts connect cleanly so a change in one place does not
            break another.
          </p>
        </div>
      </section>

      <!-- Selected work -->
      <section class="mt-24">
        <h2 class="text-2xl sm:text-3xl font-black uppercase tracking-tight">Selected <span class="text-[#FF4D00]">work</span></h2>
        <div class="grid gap-5 sm:grid-cols-2 mt-6">
          <article class="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
            <h3 class="text-lg font-bold">Phoenix Websites AI</h3>
            <p class="text-zinc-400 text-sm leading-relaxed mt-2">
              The platform this site runs on: a production client system with Google and email
              sign-in, Stripe billing and subscriptions, contracts generated automatically on
              every purchase, token-gated client reviews, and scheduled jobs for renewals.
              Angular, Node.js, Express, and MongoDB on Vercel.
            </p>
          </article>
          <article class="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
            <h3 class="text-lg font-bold">Phoenix Mail</h3>
            <p class="text-zinc-400 text-sm leading-relaxed mt-2">
              A production inbox and outreach platform at mail.phoenixwebsites.ai. It syncs two
              Zoho mailboxes, threads conversations, classifies incoming mail, and pushes
              notifications to the phone the moment new mail lands.
            </p>
            <a href="https://mail.phoenixwebsites.ai" target="_blank" rel="noopener" class="inline-block mt-3 text-sm font-bold text-[#FF4D00] hover:text-[#EA580C] transition-colors">mail.phoenixwebsites.ai</a>
          </article>
          <article class="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
            <h3 class="text-lg font-bold">The Website Checker</h3>
            <p class="text-zinc-400 text-sm leading-relaxed mt-2">
              A free audit tool that scores a website out of 100 across speed, phone experience,
              customer basics, local presence, and technical health, then emails the full report.
              It started on its own subdomain and now runs natively on this site.
            </p>
            <a routerLink="/audit" class="inline-block mt-3 text-sm font-bold text-[#FF4D00] hover:text-[#EA580C] transition-colors">Try the free audit</a>
          </article>
          <article class="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
            <h3 class="text-lg font-bold">Phoenix Fall</h3>
            <p class="text-zinc-400 text-sm leading-relaxed mt-2">
              A free action game from Phoenix Websites AI, with skill-based in-game challenges
              and printed phoenix rewards for winners. Client gifts and game rewards are kept
              fully separate.
            </p>
            <a routerLink="/phoenix-fall" class="inline-block mt-3 text-sm font-bold text-[#FF4D00] hover:text-[#EA580C] transition-colors">See the game</a>
          </article>
          <article class="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
            <h3 class="text-lg font-bold">Dream Chat</h3>
            <p class="text-zinc-400 text-sm leading-relaxed mt-2">
              A public, no-login AI chat product grounded in a source-labeled
              knowledge base with keyword retrieval over chunked content, so answers cite
              documented research instead of free generation. Rate limited, with optional
              accounts that save conversations. It started on its own domain and now runs
              natively on this site.
            </p>
            <a routerLink="/dreams" class="inline-block mt-3 text-sm font-bold text-[#FF4D00] hover:text-[#EA580C] transition-colors">Open Dream Chat</a>
          </article>
          <article class="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
            <h3 class="text-lg font-bold">Wild Rise Sourdough</h3>
            <p class="text-zinc-400 text-sm leading-relaxed mt-2">
              A client bakery website with online ordering, PayPal checkout, cash at pickup,
              order notifications, and Google sign-in, built for a cottage food bakery in
              Ripon, Wisconsin.
            </p>
            <a href="https://wildrisesourdough.com" target="_blank" rel="noopener" class="inline-block mt-3 text-sm font-bold text-[#FF4D00] hover:text-[#EA580C] transition-colors">wildrisesourdough.com</a>
          </article>
        </div>
      </section>

      <!-- Experience -->
      <section class="mt-24">
        <h2 class="text-2xl sm:text-3xl font-black uppercase tracking-tight">Experience</h2>
        <div class="space-y-5 mt-6">
          <article class="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
            <div class="flex flex-wrap items-baseline justify-between gap-2">
              <h3 class="text-lg font-bold">Founder &amp; Engineer, Phoenix Websites AI</h3>
              <span class="text-xs font-bold uppercase tracking-widest text-zinc-400">February 2025 to present</span>
            </div>
            <p class="text-zinc-400 text-sm leading-relaxed mt-2">
              Founded and operate an AI-native web development business selling custom websites
              and full-stack web applications to small-business clients, delivered in two to
              five weeks and supported after launch. Every project is built spec-driven, with
              agent-generated code reviewed, verified, and tested before it ships.
            </p>
          </article>
          <article class="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
            <div class="flex flex-wrap items-baseline justify-between gap-2">
              <h3 class="text-lg font-bold">AI Trainer &amp; Code Evaluator, Outlier</h3>
              <span class="text-xs font-bold uppercase tracking-widest text-zinc-400">November 2025 to present</span>
            </div>
            <p class="text-zinc-400 text-sm leading-relaxed mt-2">
              Review and rate model-generated responses and code for accuracy, clarity, and
              correctness, evaluating and debugging code and LLM outputs.
            </p>
          </article>
        </div>
      </section>

      <!-- Skills -->
      <section class="mt-24">
        <h2 class="text-2xl sm:text-3xl font-black uppercase tracking-tight">Skills</h2>
        <div class="grid gap-5 sm:grid-cols-2 mt-6">
          <div class="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
            <h3 class="text-sm font-black uppercase tracking-widest text-[#FF4D00]">Languages</h3>
            <p class="text-zinc-300 text-sm leading-relaxed mt-3">JavaScript, TypeScript, Java, Python, C, SQL, HTML5, CSS3</p>
          </div>
          <div class="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
            <h3 class="text-sm font-black uppercase tracking-widest text-[#FF4D00]">Frameworks</h3>
            <p class="text-zinc-300 text-sm leading-relaxed mt-3">Angular, React, Next.js, Node.js, Express, Mongoose, Tailwind CSS</p>
          </div>
          <div class="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
            <h3 class="text-sm font-black uppercase tracking-widest text-[#FF4D00]">Data, cloud, and DevOps</h3>
            <p class="text-zinc-300 text-sm leading-relaxed mt-3">MongoDB, MySQL, REST APIs, Git and GitHub, GitHub Actions CI/CD, Vercel, Stripe API, OpenAI API</p>
          </div>
          <div class="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
            <h3 class="text-sm font-black uppercase tracking-widest text-[#FF4D00]">AI practice</h3>
            <p class="text-zinc-300 text-sm leading-relaxed mt-3">Spec-Driven Agentic Development, specification writing and acceptance criteria, directing AI coding agents, AI code review and verification, LLM evaluation, context grounding and retrieval</p>
          </div>
        </div>
        <p class="text-zinc-400 text-sm leading-relaxed mt-6">
          Education: Graduated in Computer Science, University of Wisconsin-La Crosse, December 2026.
          Certification: Microsoft Office Specialist in Excel, Word, and PowerPoint.
        </p>
      </section>

      <!-- CTA -->
      <section class="glass-card rounded-3xl mt-24 text-center">
        <h2 class="text-2xl sm:text-3xl font-black">Want work like this for your business?</h2>
        <p class="text-zinc-300 mt-3 leading-relaxed max-w-xl mx-auto">
          Every project above was specified, built, verified, and shipped the same way.
          Start with the packages, or run the free audit on your current site first.
        </p>
        <div class="mt-6 flex flex-wrap justify-center gap-3">
          <a routerLink="/services" class="rounded-full bg-[#FF4D00] hover:bg-[#EA580C] transition-colors px-7 py-4 font-bold text-white">See the website packages</a>
          <a routerLink="/audit" class="rounded-full border border-white/15 bg-white/5 hover:border-[#FF4D00]/60 px-7 py-4 font-bold transition-colors">Run the free audit</a>
          <a href="https://carter-portfolio.fyi" target="_blank" rel="noopener" class="rounded-full border border-white/15 bg-white/5 hover:border-[#FF4D00]/60 px-7 py-4 font-bold transition-colors">Check out more projects on my portfolio</a>
        </div>
      </section>

    </div>
  </main>
  `
})
export class PortfolioComponent implements OnInit {
  private seo = inject(SeoService);

  ngOnInit() {
    this.seo.updateMeta({
      title: 'Carter Moyer, Founder & Engineer | Phoenix Websites AI',
      description: 'The portfolio of Carter Moyer, founder and engineer of Phoenix Websites AI: full-stack websites, web apps, and AI products, built spec-driven and shipped live from La Crosse, Wisconsin.',
      canonicalUrl: 'https://phoenixwebsites.ai/portfolio',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Person',
        '@id': 'https://phoenixwebsites.ai/#carter-moyer',
        'name': 'Carter Moyer',
        'url': 'https://phoenixwebsites.ai/portfolio',
        'jobTitle': 'Founder and Engineer',
        'description': 'Carter Moyer is the founder and engineer of Phoenix Websites AI, an AI-native web development studio based in La Crosse, Wisconsin.',
        'worksFor': {
          '@id': 'https://phoenixwebsites.ai/#organization'
        },
        'homeLocation': {
          '@type': 'Place',
          'address': {
            '@type': 'PostalAddress',
            'addressLocality': 'La Crosse',
            'addressRegion': 'WI',
            'addressCountry': 'US'
          }
        },
        'sameAs': [
          'https://www.linkedin.com/in/carter-moyer-66993b24a',
          'https://github.com/Carter-75'
        ]
      }
    });
  }
}
