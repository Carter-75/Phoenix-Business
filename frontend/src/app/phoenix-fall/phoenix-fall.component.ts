import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SeoService } from '../services/seo.service';
import { ApiService } from '../services/api.service';

type DesignId = 'articulated' | 'standing' | 'chained';

interface PhoenixDesign {
  id: DesignId;
  name: string;
  tag: string;
  blurb: string;
  sizes: string;
}

interface PhoenixTheme {
  key: string;
  name: string;
  palette: string;
}

@Component({
  selector: 'app-phoenix-fall',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="min-h-screen bg-[#020205] text-white pt-40 pb-32 px-6 sm:px-12 lg:px-24">
      <div class="max-w-[1200px] mx-auto">
        <!-- Breadcrumb -->
        <nav aria-label="Breadcrumb" class="mb-8 text-xs font-black uppercase tracking-[0.3em] text-white/40">
          <ol class="flex items-center gap-3">
            <li><a routerLink="/" class="hover:text-orange-500 transition-colors">Home</a></li>
            <li>/</li>
            <li class="text-orange-500" aria-current="page">Phoenix Fall</li>
          </ol>
        </nav>

        <!-- Hero -->
        <header class="mb-20">
          <div class="flex items-center gap-4 mb-6">
            <div class="w-12 h-[1px] bg-orange-600"></div>
            <span class="text-orange-600 font-black uppercase tracking-[0.4em] text-xs">A Game by Phoenix Websites AI</span>
          </div>
          <h1 class="text-4xl sm:text-6xl lg:text-7xl font-black uppercase tracking-tight mb-8" aria-label="Phoenix Fall">
            Phoenix<br>
            <span class="text-white/70">Fall</span>
          </h1>
          <p class="text-lg sm:text-2xl text-white/80 font-normal leading-relaxed mb-8 max-w-3xl">
            Battle through 10 phoenix realms, defeat the bosses, and rise stronger. Phoenix Fall is our game, and it is free to play.
          </p>
          <div class="flex flex-wrap items-center gap-3 mb-12">
            <span class="px-4 py-2 rounded-full border border-orange-500/40 bg-orange-500/10 text-sm font-bold">Coming soon to Google Play</span>
            <span class="px-4 py-2 rounded-full border border-white/15 bg-white/[0.03] text-sm text-white/70">Free to play</span>
            <span class="px-4 py-2 rounded-full border border-white/15 bg-white/[0.03] text-sm text-white/70">Real phoenix reward, earned in game</span>
          </div>
          <figure class="rounded-3xl overflow-hidden border border-white/10 glass-panel">
            <img src="/assets/phoenix-fall/articulated-classic.webp" alt="The articulated phoenix reward in Classic Flame colors, printed in one piece with every segment jointed" class="w-full h-auto block" loading="eager">
            <figcaption class="px-6 py-4 text-sm text-white/50">The articulated phoenix, in Classic Flame. This will be the reward for finishing the Phoenix Fall challenges once the game launches, printed by us in one piece.</figcaption>
          </figure>
        </header>

        <!-- The game -->
        <section class="mb-20">
          <div class="mb-10">
            <span class="text-orange-600 text-[10px] font-black uppercase tracking-[0.4em] mb-3 block">The Game</span>
            <h2 class="text-3xl sm:text-5xl font-black uppercase tracking-tight">Play as the Phoenix</h2>
          </div>
          <p class="text-base sm:text-lg text-white/70 leading-relaxed max-w-3xl mb-10">
            Phoenix Fall is the game we make here at Phoenix Websites AI, in between building websites for our clients. It is a fast action game built around movement, timing, and picking the right ability at the right moment.
          </p>
          <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div class="p-8 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3">
              <div class="text-orange-500 font-black text-xl">01</div>
              <h3 class="text-lg font-bold">10 Realms, 10 Bosses</h3>
              <p class="text-sm text-white/60 leading-relaxed">Battle through 10 campaign realms, each with its own boss, from the Ember Wastes and Cerulean Depths to the Blood Moon and Abyssal Rift.</p>
            </div>
            <div class="p-8 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3">
              <div class="text-orange-500 font-black text-xl">02</div>
              <h3 class="text-lg font-bold">Campaign and Battle Modes</h3>
              <p class="text-sm text-white/60 leading-relaxed">Fight through the campaign realm by realm, or jump into Battle mode when you want a straight fight.</p>
            </div>
            <div class="p-8 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3">
              <div class="text-orange-500 font-black text-xl">03</div>
              <h3 class="text-lg font-bold">Abilities to Unlock</h3>
              <p class="text-sm text-white/60 leading-relaxed">Fire Breath, Drill Attack, Burst, Phoenix Turret, Rebirth, and Aura, each unlockable and upgradeable as you play.</p>
            </div>
            <div class="p-8 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3">
              <div class="text-orange-500 font-black text-xl">04</div>
              <h3 class="text-lg font-bold">Stronger Every Run</h3>
              <p class="text-sm text-white/60 leading-relaxed">Permanent upgrades for health, speed, damage, and more carry between runs, so every attempt makes the next one stronger.</p>
            </div>
            <div class="p-8 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3">
              <div class="text-orange-500 font-black text-xl">05</div>
              <h3 class="text-lg font-bold">Play Your Way</h3>
              <p class="text-sm text-white/60 leading-relaxed">Create a free account for cloud sync and leaderboards, or just play as a guest with progress saved on your device.</p>
            </div>
            <div class="p-8 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3">
              <div class="text-orange-500 font-black text-xl">06</div>
              <h3 class="text-lg font-bold">Free, Honestly</h3>
              <p class="text-sm text-white/60 leading-relaxed">The game is free. Ads and in-game purchases exist and are optional, and none of them earn the phoenix or move you closer to it. Playing is the only way in.</p>
            </div>
          </div>
        </section>

        <!-- The reward -->
        <section class="mb-20">
          <div class="grid lg:grid-cols-2 gap-10 items-center">
            <div>
              <span class="text-orange-600 text-[10px] font-black uppercase tracking-[0.4em] mb-3 block">The Reward</span>
              <h2 class="text-3xl sm:text-5xl font-black uppercase tracking-tight mb-6" aria-label="Beat the game. Hold the phoenix.">Beat the Game.<br>Hold the Phoenix.</h2>
              <p class="px-5 py-4 rounded-2xl border border-white/15 bg-white/[0.03] text-sm text-white/85 leading-relaxed mb-6">The game is not out yet, and earning has not started. Phoenix Fall is in final testing, and the reward opens when the game launches on Google Play. Everything in this section describes how earning will work at launch.</p>
              <div class="space-y-4 text-base text-white/70 leading-relaxed">
                <p>This is a real, physical phoenix, 3D printed by us in one single piece. Every one of its roughly 20 segments moves on its own joint, so it flexes, curls, and poses however you set it down. Curled up, the standard size runs about 240mm across. It is the bird from the game, printed to live on your desk.</p>
                <p>You cannot buy one. When the game launches, completing the full challenge set inside Phoenix Fall earns one, free. The full challenge list will be published inside the game and in the official rules at launch. It is the same list for everyone, and everyone who finishes it earns one. No luck, no drawing, no purchase necessary.</p>
                <p>The phoenix itself is free. When earning opens at launch, you only cover shipping, at the actual cost, shown up front before you claim.</p>
              </div>
              <p class="mt-6 px-5 py-4 rounded-2xl border border-orange-500/30 bg-orange-500/10 text-sm text-white/85 leading-relaxed">
                The phoenix is earned by playing, never sold and never a prize for buying anything. Players who earn one pay only shipping at cost.
              </p>
            </div>
            <figure class="rounded-3xl overflow-hidden border border-white/10 glass-panel">
              <img src="/assets/phoenix-fall/articulated-obsidian.webp" alt="The articulated phoenix in Obsidian Ember colors, black and charcoal with ember orange tips" class="w-full h-auto block" loading="lazy">
              <figcaption class="px-6 py-4 text-sm text-white/50">The same articulated phoenix in Obsidian Ember. Players who earn one pick their color theme when they claim.</figcaption>
            </figure>
          </div>
        </section>

        <!-- How earning works -->
        <section class="mb-20">
          <div class="mb-10">
            <span class="text-orange-600 text-[10px] font-black uppercase tracking-[0.4em] mb-3 block">Step-By-Step</span>
            <h2 class="text-3xl sm:text-5xl font-black uppercase tracking-tight">How Earning Works</h2>
          </div>
          <div class="grid sm:grid-cols-3 gap-4">
            <div class="p-5 rounded-2xl bg-white/[0.02] border border-white/5">
              <div class="text-orange-500 text-xs font-black uppercase tracking-widest mb-2">Step 1 / Play</div>
              <p class="text-sm text-white/70 leading-relaxed">Phoenix Fall is free on Google Play when it launches. Download it and play.</p>
            </div>
            <div class="p-5 rounded-2xl bg-white/[0.02] border border-white/5">
              <div class="text-orange-500 text-xs font-black uppercase tracking-widest mb-2">Step 2 / Complete the Challenges</div>
              <p class="text-sm text-white/70 leading-relaxed">The full challenge list lives inside the game, under Challenges. Finish the whole set.</p>
            </div>
            <div class="p-5 rounded-2xl bg-white/[0.02] border border-white/5">
              <div class="text-orange-500 text-xs font-black uppercase tracking-widest mb-2">Step 3 / Claim Yours</div>
              <p class="text-sm text-white/70 leading-relaxed">When the game is live: pick your color theme, cover the shipping (actual cost, shown before you confirm), and we print and send your phoenix.</p>
            </div>
          </div>
          <p class="text-sm text-white/50 leading-relaxed mt-8 max-w-3xl">Eligibility, shipping scope, and claim details will be published in the official rules when the game launches.</p>
        </section>

        <!-- The phoenix family -->
        <section class="mb-20">
          <div class="mb-10">
            <span class="text-orange-600 text-[10px] font-black uppercase tracking-[0.4em] mb-3 block">Printed by Us</span>
            <h2 class="text-3xl sm:text-5xl font-black uppercase tracking-tight">The Phoenix Family</h2>
          </div>
          <p class="text-base sm:text-lg text-white/70 leading-relaxed max-w-3xl mb-8">
            The articulated phoenix has company. We print three phoenix designs, each in five color themes and three sizes. The articulated one is the game reward. All three are also the coming gift line for our website clients, explained below. For now, they are here to look at.
          </p>
          <div class="flex flex-wrap gap-3 mb-8" role="tablist" aria-label="Phoenix designs">
            <button *ngFor="let d of designs" type="button" role="tab" [attr.aria-selected]="design() === d.id" (click)="design.set(d.id)"
              class="px-5 py-3 rounded-full border text-sm font-bold transition-colors press-spring"
              [ngClass]="design() === d.id ? 'border-orange-500/60 bg-orange-500/15 text-white' : 'border-white/15 bg-white/[0.03] text-white/60 hover:text-white'">
              {{ d.name }}
            </button>
          </div>
          <div class="mb-8 max-w-3xl">
            <h3 class="text-xl font-bold mb-2">{{ activeDesign().name }}<span aria-hidden="true" class="text-white/30 mx-2">&middot;</span><span class="text-white/40 text-sm font-normal uppercase tracking-widest">{{ activeDesign().tag }}</span></h3>
            <p class="text-sm text-white/60 leading-relaxed mb-2">{{ activeDesign().blurb }}</p>
            <p class="text-sm text-white/50">{{ activeDesign().sizes }}</p>
          </div>
          <div class="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <figure *ngFor="let t of themes" class="rounded-2xl overflow-hidden border border-white/10 bg-white/[0.02]">
              <img [src]="'/assets/phoenix-fall/' + design() + '-' + t.key + '.webp'" [alt]="activeDesign().name + ' in ' + t.name + ' colors'" class="w-full h-auto block" loading="lazy">
              <figcaption class="px-4 py-3">
                <div class="text-sm font-bold">{{ t.name }}</div>
                <div class="text-xs text-white/50">{{ t.palette }}</div>
              </figcaption>
            </figure>
          </div>
        </section>

        <!-- One business, both sides -->
        <section class="mb-20">
          <div class="mb-10">
            <span class="text-orange-600 text-[10px] font-black uppercase tracking-[0.4em] mb-3 block">Phoenix Websites AI</span>
            <h2 class="text-3xl sm:text-5xl font-black uppercase tracking-tight">One Business, Both Sides</h2>
          </div>
          <p class="text-base sm:text-lg text-white/70 leading-relaxed max-w-3xl mb-10">
            Phoenix Websites AI is one business with two sides. We build websites for clients, and we make Phoenix Fall. Client work and the game's earnings land in the same business, and the phoenix is where the two sides shake hands. It goes out two doors:
          </p>
          <div class="grid md:grid-cols-2 gap-6">
            <div class="p-8 rounded-2xl bg-white/[0.02] border border-orange-500/20 space-y-3">
              <h3 class="text-lg font-bold">Players Earn One</h3>
              <p class="text-sm text-white/60 leading-relaxed">When the game launches, finishing the full challenge set earns you the articulated phoenix, printed for you. The phoenix itself is free; you only cover shipping, at the actual cost, shown up front before you claim. Skill is the only way in. Nothing you can buy, in the game or on this website, earns it or moves you closer, and watching ads never does either.</p>
            </div>
            <div class="p-8 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3">
              <h3 class="text-lg font-bold">Clients Will Receive One</h3>
              <p class="text-sm text-white/60 leading-relaxed">We are preparing a gift for our website clients: a complimentary 3D printed phoenix, printed in the client's choice of design and color theme. No charge, no shipping charge, ever. The gift program has not started yet, so there is no picking yet, the phoenixes above are here to look at. When it opens, it is a gift and only a gift. It is not the game reward, and it never counts toward the game challenges.</p>
            </div>
          </div>
          <p class="mt-8 px-5 py-4 rounded-2xl border border-white/10 bg-white/[0.03] text-sm text-white/80 leading-relaxed max-w-3xl">
            Client gifts and game rewards are separate. Buying a website does not earn game rewards, and playing the game does not require buying anything.
          </p>
          <p class="text-sm text-white/50 leading-relaxed mt-8 max-w-3xl">
            Why do it this way? A free phoenix worth earning gives players a reason to finish the challenges and tell their friends. And a client who opens a box and finds a phoenix remembers who built their website. The bird is good for both sides, so both sides feed the same business.
          </p>
        </section>

        <!-- Launch notify -->
        <section class="mb-20 p-8 sm:p-12 rounded-3xl glass-panel border border-orange-500/20">
          <div class="max-w-3xl">
            <span class="text-orange-500 text-[10px] font-black uppercase tracking-[0.3em] mb-4 block">Launch News</span>
            <h2 class="text-2xl sm:text-4xl font-black uppercase tracking-tight mb-4">Be Told When It Lands</h2>
            <p class="text-sm text-white/70 leading-relaxed mb-8">
              Phoenix Fall is in final testing before its Google Play launch. Leave your email and we will tell you when it goes live. You will also join the Phoenix mailing list, which sends a holiday note and a monthly email, with one-click unsubscribe in every one.
            </p>
            <ng-container *ngIf="signupState() !== 'done'; else signupDone">
              <div class="space-y-2">
                <label for="launch-email" class="block text-sm font-bold text-white/85">Email address <span class="text-orange-500" aria-hidden="true">*</span></label>
              <form (ngSubmit)="subscribe()" class="flex flex-col sm:flex-row gap-4">
                <input id="launch-email" type="email" [(ngModel)]="email" name="email" required placeholder="you@example.com" autocomplete="email"
                  class="flex-1 rounded-xl bg-black/40 border border-white/15 px-4 py-3 text-white placeholder-white/60 focus:border-orange-500 focus:outline-none" />
                <button type="submit" [disabled]="signupState() === 'sending'" class="btn-fire press-spring disabled:opacity-50">
                  {{ signupState() === 'sending' ? 'Joining...' : 'Tell me at launch' }}
                </button>
              </form>
              <p *ngIf="signupState() === 'error'" class="text-sm text-red-400 mt-4">{{ signupError() }}</p>
              </div>
            </ng-container>
            <ng-template #signupDone>
              <p class="text-sm text-white/80 leading-relaxed border border-orange-500/30 bg-orange-500/10 rounded-2xl px-5 py-4">You are on the list. We will email you when Phoenix Fall goes live on Google Play.</p>
            </ng-template>
          </div>
        </section>

        <!-- Websites side note -->
        <section class="text-center py-14 px-8 rounded-3xl glass-panel border border-white/5">
          <h2 class="text-2xl sm:text-4xl font-black uppercase tracking-tight mb-5">Here for a Website Instead?</h2>
          <p class="text-base text-white/70 max-w-xl mx-auto mb-8">
            The game is our side project. The day job is building websites and web apps for small businesses, and soon every one of them will come with a phoenix in the box.
          </p>
          <a routerLink="/services" class="btn-ghost press-spring">See website packages</a>
        </section>

        <p class="text-center text-sm text-white/40 mt-14">Phoenix Fall and every phoenix on this page are made by Phoenix Websites AI in La Crosse, Wisconsin.</p>
      </div>
    </div>
  `
})
export class PhoenixFallComponent implements OnInit {
  private seo = inject(SeoService);
  private api = inject(ApiService);

  design = signal<DesignId>('articulated');
  signupState = signal<'idle' | 'sending' | 'done' | 'error'>('idle');
  signupError = signal('');
  email = '';

  designs: PhoenixDesign[] = [
    {
      id: 'articulated',
      name: 'The Articulated Phoenix',
      tag: 'The game reward',
      blurb: 'Printed in a single piece, with about 20 interlocking segments sculpted as flame feathers. Every segment moves, so it flexes, curls, and poses however you set it down.',
      sizes: 'Sizes: Small about 180mm, Standard about 240mm, Large fills the print plate (footprint, curled).'
    },
    {
      id: 'standing',
      name: 'The Standing Phoenix',
      tag: 'Statue',
      blurb: 'The friendly desk phoenix. A statue on a round base, one layered wing up, tail feathers curling around its feet.',
      sizes: 'Sizes: Small 100mm, Standard 140mm, Large 200mm tall.'
    },
    {
      id: 'chained',
      name: 'The Chained Phoenix',
      tag: 'Statue',
      blurb: 'The dramatic one. Wings up, heavy dark chains draped over them, and one link snapped at the front with flames coming through the break.',
      sizes: 'Sizes: Small 100mm, Standard 140mm, Large 200mm tall.'
    }
  ];

  themes: PhoenixTheme[] = [
    { key: 'classic', name: 'Classic Flame', palette: 'Red, orange, and yellow, with translucent flame fins' },
    { key: 'obsidian', name: 'Obsidian Ember', palette: 'Sparkle black and grey, translucent ember fins' },
    { key: 'frost', name: 'Frost', palette: 'Matte white, translucent ice blue fins' },
    { key: 'cosmic', name: 'Cosmic Violet', palette: 'Lavender and pink, glow in the dark crest' },
    { key: 'emerald', name: 'Emerald Grove', palette: 'Green and olive, oak accents, transparent leaf fins' }
  ];

  activeDesign(): PhoenixDesign {
    return this.designs.find(d => d.id === this.design()) || this.designs[0];
  }

  ngOnInit() {
    this.seo.updateMeta({
      title: 'Phoenix Fall, a Free Action Game from Phoenix Websites AI',
      description: 'Phoenix Fall is a free action game for Android from Phoenix Websites AI. Battle through 10 phoenix realms, beat the bosses, and complete the in-game challenges to earn a real 3D printed articulated phoenix, free. No purchase necessary.',
      canonicalUrl: 'https://phoenixwebsites.ai/phoenix-fall',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'VideoGame',
        'name': 'Phoenix Fall',
        'applicationCategory': 'Game',
        'operatingSystem': 'Android',
        'gamePlatform': 'Google Play',
        'publisher': {
          '@type': 'Organization',
          'name': 'Phoenix Websites AI',
          'url': 'https://phoenixwebsites.ai'
        },
        'description': 'A fast action game: battle through 10 phoenix realms, defeat the bosses, and rise stronger. Free to play. Completing the in-game challenge set earns a real 3D printed articulated phoenix, free, no purchase necessary.',
        'offers': {
          '@type': 'Offer',
          'priceCurrency': 'USD',
          'price': '0'
        }
      }
    });
  }

  subscribe() {
    const value = this.email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      this.signupError.set('Email address: enter a valid email address, like you@example.com.');
      this.signupState.set('error');
      return;
    }
    this.signupState.set('sending');
    this.signupError.set('');
    this.api.post<any>('leads/game-launch', { email: value }).subscribe({
      next: () => this.signupState.set('done'),
      error: (err) => {
        this.signupState.set('error');
        this.signupError.set((err && err.error && err.error.error) || 'That did not go through. Please try again.');
      }
    });
  }
}
