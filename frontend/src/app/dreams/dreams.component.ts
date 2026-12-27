import { Component, OnInit, signal, inject, effect, ElementRef, ViewChild, AfterViewChecked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DreamsApiService } from './dreams-api.service';
import { DreamsAuthService } from './dreams-auth.service';
import { SeoService } from '../services/seo.service';

interface Msg { role: 'user' | 'assistant'; content: string; }
interface ConvoMeta { id: string; title: string; archived: boolean; updatedAt: string; }

const WELCOME: Msg = {
  role: 'assistant',
  content: 'Welcome to Dream Chat. Tell me a dream you remember, ask how to lucid dream, or pick a topic below. I answer from a large library of dream science, firsthand accounts, traditions, and declassified Gateway material, and I keep those sources labeled so you can tell them apart.'
};

// Dream Chat, native to the main site (moved in Dec 26, 2026; before
// that it lived on its own domain, dreamchat.fyi). The features and
// behavior are the standalone app's own: guest chat with no sign up,
// optional accounts that save conversations (rename, archive,
// delete), and answers grounded in the labeled Dreams corpus. The
// look is the Phoenix design language.
@Component({
  selector: 'app-dreams',
  standalone: true,
  imports: [FormsModule, RouterLink],
  styles: [`
    .dream-scroll { scrollbar-width: thin; scrollbar-color: rgba(255, 77, 0, 0.45) transparent; }
    .dream-scroll::-webkit-scrollbar { width: 6px; }
    .dream-scroll::-webkit-scrollbar-thumb { background: rgba(255, 77, 0, 0.45); border-radius: 3px; }
    .dream-stars {
      background-image:
        radial-gradient(2px 2px at 20px 30px, rgba(255,255,255,0.8), transparent),
        radial-gradient(1.5px 1.5px at 130px 80px, rgba(255,255,255,0.5), transparent),
        radial-gradient(1px 1px at 70px 140px, rgba(255,255,255,0.7), transparent),
        radial-gradient(2px 2px at 220px 50px, rgba(255,255,255,0.6), transparent),
        radial-gradient(1px 1px at 300px 120px, rgba(255,255,255,0.7), transparent),
        radial-gradient(1.5px 1.5px at 350px 20px, rgba(255,255,255,0.5), transparent);
      background-size: 420px 200px;
    }
  `],
  template: `
  <main class="relative min-h-screen bg-[#020205] text-white pt-40 pb-24 px-4 sm:px-8 overflow-x-hidden">
    <div class="dream-stars absolute inset-0 pointer-events-none opacity-60" aria-hidden="true"></div>
    <div class="relative max-w-6xl mx-auto">
      <header class="text-center">
        <div class="flex items-center justify-center gap-4 mb-6">
          <div class="w-12 h-[1px] bg-orange-600"></div>
          <span class="text-orange-600 font-black uppercase tracking-[0.4em] text-xs">Free. No sign up needed.</span>
          <div class="w-12 h-[1px] bg-orange-600"></div>
        </div>
        <h1 class="text-5xl sm:text-7xl font-black uppercase tracking-tight leading-none">Dream <span class="text-[#FF4D00]">Chat</span></h1>
        <p class="mt-6 text-white/70 text-base sm:text-lg leading-relaxed max-w-2xl mx-auto">
          Ask about your dreams, learn to lucid dream, explore sleep paralysis, the Gateway Process, Mall World,
          and the stories people swear are real. Answers come from a labeled library: documented research, videos,
          firsthand accounts, and traditions, kept separate so you always know what kind of claim you are hearing.
        </p>
        @if (auth.accountsOn()) {
          <div class="mt-6 flex items-center justify-center gap-3 flex-wrap">
            @if (auth.user()) {
              <span class="text-sm text-zinc-300">{{ auth.user() }}</span>
              <button type="button" (click)="signOut()" class="rounded-full border border-white/20 hover:border-[#FF4D00] transition-colors px-4 py-2 text-sm">Sign out</button>
            } @else {
              <button type="button" (click)="openAuth()" class="rounded-full border border-[#FF4D00]/60 hover:bg-[#FF4D00]/10 transition-colors px-5 py-2 text-sm font-bold">Sign in to save your chats</button>
            }
          </div>
        }
      </header>

      <!-- Ad slot: top banner. Paste AdSense code here when ads go live. -->
      <div class="mt-10 border border-dashed border-white/15 rounded-2xl min-h-[90px] flex items-center justify-center text-zinc-500 text-[11px] font-black uppercase tracking-[0.3em]" aria-hidden="true">Advertisement</div>

      <div class="mt-6 flex flex-col lg:flex-row gap-4 items-start">
        @if (auth.user()) {
          <button type="button" class="lg:hidden rounded-full border border-white/20 px-4 py-2 text-sm" (click)="sidebarOpen.set(!sidebarOpen())">
            {{ sidebarOpen() ? 'Close chats' : 'Your chats' }}
          </button>
          <aside class="w-full lg:w-72 shrink-0 rounded-3xl border border-white/10 bg-white/[0.03] p-4 max-h-[74vh] overflow-y-auto dream-scroll"
                 [class.hidden]="!sidebarOpen()" [class.lg:block]="true">
            <button type="button" (click)="newChat()" class="w-full rounded-full bg-[#FF4D00] hover:bg-[#EA580C] transition-colors px-5 py-3 font-bold text-white">+ New chat</button>
            <p class="text-[11px] font-black uppercase tracking-[0.25em] text-zinc-400 mt-6 mb-2">Your conversations</p>
            <div class="flex flex-col gap-1">
              @for (c of convos(); track c.id) {
                <div class="rounded-2xl px-3 py-2 border" [class]="c.id === currentId() ? 'bg-[#FF4D00]/10 border-[#FF4D00]/40' : 'border-transparent hover:bg-white/[0.04]'">
                  @if (renamingId() === c.id) {
                    <form class="flex gap-2" (ngSubmit)="commitRename(c)">
                      <input name="rename" [ngModel]="renameDraft()" (ngModelChange)="renameDraft.set($event)" maxlength="120"
                             class="flex-1 min-w-0 rounded-lg bg-white/5 border border-white/20 px-2 py-1 text-sm focus:outline-none focus:border-[#FF4D00]">
                      <button type="submit" class="rounded-lg bg-[#FF4D00] hover:bg-[#EA580C] transition-colors px-3 py-1 text-sm font-bold">Save</button>
                    </form>
                  } @else {
                    <button type="button" class="block w-full text-left text-sm py-1 leading-snug" (click)="openConvo(c)">{{ c.title }}</button>
                    <div class="flex gap-1 mt-0.5">
                      <button type="button" class="text-xs text-zinc-400 hover:text-white px-1.5 py-1" (click)="startRename(c)">Rename</button>
                      <button type="button" class="text-xs text-zinc-400 hover:text-white px-1.5 py-1" (click)="archiveConvo(c, true)">Archive</button>
                      <button type="button" class="text-xs text-[#DC2626] hover:text-white px-1.5 py-1" (click)="askDelete(c)">Delete</button>
                    </div>
                    @if (confirmDeleteId() === c.id) {
                      <div class="flex flex-wrap items-center gap-2 mt-2 text-xs text-zinc-300">
                        <span>Delete this chat for good?</span>
                        <button type="button" class="rounded-lg border border-[#DC2626]/60 text-[#DC2626] px-2.5 py-1 font-bold" (click)="doDelete(c)">Yes, delete</button>
                        <button type="button" class="rounded-lg border border-white/20 px-2.5 py-1" (click)="askDelete(c)">Keep</button>
                      </div>
                    }
                  }
                </div>
              }
              @if (!convos().length) {
                <p class="text-sm text-zinc-500 leading-relaxed">No saved chats yet. Ask something and it will be kept here.</p>
              }
            </div>

            <button type="button" class="mt-5 text-sm text-[#FF4D00] hover:text-[#EA580C]" (click)="toggleArchived()">
              {{ showArchived() ? 'Hide archived' : 'Show archived' }}
            </button>
            @if (showArchived()) {
              <div class="flex flex-col gap-1 mt-2 opacity-90">
                @for (c of archivedConvos(); track c.id) {
                  <div class="rounded-2xl px-3 py-2 border border-transparent hover:bg-white/[0.04]">
                    <button type="button" class="block w-full text-left text-sm py-1 leading-snug" (click)="openConvo(c)">{{ c.title }}</button>
                    <div class="flex gap-1 mt-0.5">
                      <button type="button" class="text-xs text-zinc-400 hover:text-white px-1.5 py-1" (click)="archiveConvo(c, false)">Unarchive</button>
                      <button type="button" class="text-xs text-[#DC2626] hover:text-white px-1.5 py-1" (click)="askDelete(c)">Delete</button>
                    </div>
                    @if (confirmDeleteId() === c.id) {
                      <div class="flex flex-wrap items-center gap-2 mt-2 text-xs text-zinc-300">
                        <span>Delete this chat for good?</span>
                        <button type="button" class="rounded-lg border border-[#DC2626]/60 text-[#DC2626] px-2.5 py-1 font-bold" (click)="doDelete(c)">Yes, delete</button>
                        <button type="button" class="rounded-lg border border-white/20 px-2.5 py-1" (click)="askDelete(c)">Keep</button>
                      </div>
                    }
                  </div>
                }
                @if (!archivedConvos().length) {
                  <p class="text-sm text-zinc-500">Nothing archived.</p>
                }
              </div>
            }
          </aside>
        }

        <section class="flex-1 min-w-0 w-full rounded-3xl border border-white/10 bg-white/[0.03] p-4 sm:p-5 shadow-2xl">
          @if (notice()) {
            <div class="rounded-xl border border-[#EA580C]/50 bg-[#EA580C]/10 px-4 py-3 mb-3 text-sm text-orange-100">{{ notice() }}</div>
          }
          @if (savedToast()) {
            <div class="rounded-xl border border-[#FF4D00]/50 bg-[#FF4D00]/10 px-4 py-3 mb-3 text-sm">{{ savedToast() }}</div>
          }
          <div #scrollBox class="dream-scroll overflow-y-auto flex flex-col gap-3 p-1 h-[min(56dvh,560px)]">
            @for (m of messages(); track $index) {
              <div class="flex" [class.justify-end]="m.role === 'user'">
                <div class="max-w-[88%] sm:max-w-[82%] px-4 py-3"
                     [class]="m.role === 'user'
                       ? 'bg-[#FF4D00]/15 border border-[#FF4D00]/40 rounded-2xl rounded-br-md'
                       : 'bg-white/[0.05] border border-white/10 rounded-2xl rounded-bl-md'">
                  <p class="text-[10px] font-black uppercase tracking-[0.25em] mb-1" [class]="m.role === 'user' ? 'text-[#FF4D00]' : 'text-zinc-400'">{{ m.role === 'user' ? 'You' : 'Dream Guide' }}</p>
                  <p class="whitespace-pre-wrap leading-relaxed text-[15px] [overflow-wrap:anywhere]">{{ m.content }}</p>
                </div>
              </div>
            }
            @if (sending()) {
              <div class="flex">
                <div class="bg-white/[0.05] border border-white/10 rounded-2xl rounded-bl-md px-4 py-3 text-zinc-400 italic">Dreaming up an answer...</div>
              </div>
            }
          </div>

          <div class="flex flex-nowrap lg:flex-wrap gap-2 my-4 overflow-x-auto lg:overflow-visible pb-1">
            @for (chip of chips; track chip) {
              <button type="button" (click)="useChip(chip)" class="shrink-0 whitespace-nowrap rounded-full border border-white/20 hover:border-[#FF4D00] hover:bg-[#FF4D00]/10 transition-colors px-4 py-2 text-sm">{{ chip }}</button>
            }
          </div>

          @if (!auth.user() && auth.accountsOn() && hasUnsaved()) {
            <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FF4D00]/40 bg-[#FF4D00]/10 px-4 py-3 mb-3 text-sm">
              <span>Want to keep this conversation?</span>
              <button type="button" (click)="openAuth()" class="rounded-full bg-[#FF4D00] hover:bg-[#EA580C] transition-colors px-4 py-2 font-bold">Save this conversation</button>
            </div>
          }

          <form class="flex gap-2" (ngSubmit)="send()">
            <input name="draft" [ngModel]="draft()" (ngModelChange)="draft.set($event)"
                   placeholder="Tell me your dream, or ask a question..." autocomplete="off" maxlength="2000"
                   class="flex-1 min-w-0 rounded-full bg-white/5 border border-white/15 px-5 py-3.5 text-base placeholder:text-zinc-500 focus:outline-none focus:border-[#FF4D00]">
            <button type="submit" [disabled]="sending() || !draft().trim()"
                    class="rounded-full bg-[#FF4D00] hover:bg-[#EA580C] transition-colors px-6 py-3.5 font-bold text-white disabled:opacity-50">Send</button>
          </form>
          <p class="text-center text-xs text-zinc-500 mt-3">Free to use. A daily limit per visitor keeps the lights on.@if (!auth.user() && auth.accountsOn()) { Sign in to save your conversations.}</p>
        </section>
      </div>

      <!-- Ad slot: bottom rectangle. Paste AdSense code here when ads go live. -->
      <div class="mt-6 border border-dashed border-white/15 rounded-2xl min-h-[120px] flex items-center justify-center text-zinc-500 text-[11px] font-black uppercase tracking-[0.3em]" aria-hidden="true">Advertisement</div>

      <footer class="text-center text-sm text-zinc-400 leading-relaxed mt-10 max-w-3xl mx-auto">
        <p>Dream Chat shares dream content and sleep information for curiosity and learning. It is not medical advice. If sleep problems affect your health or daily life, talk with a clinician or a sleep specialist.</p>
        <p class="text-zinc-500 mt-3">Built from a unified dreams knowledge base. Sources stay labeled: [Documented], [Video], [Reddit / firsthand], [Tradition], [Research claim - contested], [Guide].</p>
        <p class="text-zinc-500 mt-3">On your phone? Use your browser menu and choose "Add to Home screen" or "Install app" to keep Dream Chat on your home screen like an app.</p>
        <p class="mt-3"><a routerLink="/dreams/privacy" class="text-[#FF4D00] hover:text-[#EA580C] underline underline-offset-4">Privacy policy</a></p>
      </footer>
    </div>

    @if (showAuth()) {
      <div class="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4" (click)="closeAuth()">
        <div class="relative w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-3xl border border-white/10 bg-zinc-950 p-7 shadow-2xl" (click)="$event.stopPropagation()">
          <button type="button" class="absolute top-3 right-4 text-zinc-400 hover:text-white text-xl leading-none" (click)="closeAuth()" aria-label="Close">x</button>
          <h2 class="text-2xl font-black">{{ authMode() === 'register' ? 'Save your dream chats' : 'Welcome back' }}</h2>
          <p class="text-zinc-400 text-sm mt-1 mb-5">Just your email. No username, nothing else.</p>

          <div class="flex justify-center min-h-[44px]">
            <div #googleBtn></div>
          </div>
          <div class="flex items-center gap-3 text-zinc-500 text-xs my-5">
            <span class="flex-1 h-px bg-white/10"></span><span>or</span><span class="flex-1 h-px bg-white/10"></span>
          </div>

          <form (ngSubmit)="submitAuth()">
            <label class="block text-sm text-zinc-300 mb-4">Email
              <input type="email" name="authEmail" [ngModel]="authEmail()" (ngModelChange)="authEmail.set($event)" autocomplete="email" required
                     class="block w-full mt-1.5 rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-base text-white focus:outline-none focus:border-[#FF4D00]">
            </label>
            <label class="block text-sm text-zinc-300 mb-4">Password
              <input type="password" name="authPassword" [ngModel]="authPassword()" (ngModelChange)="authPassword.set($event)"
                     [attr.autocomplete]="authMode() === 'register' ? 'new-password' : 'current-password'" required
                     class="block w-full mt-1.5 rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-base text-white focus:outline-none focus:border-[#FF4D00]">
            </label>
            @if (authError()) {
              <p class="text-[#DC2626] text-sm mb-4 leading-relaxed">{{ authError() }}</p>
            }
            <button type="submit" class="w-full rounded-full bg-[#FF4D00] hover:bg-[#EA580C] transition-colors px-6 py-3.5 font-bold text-white disabled:opacity-50" [disabled]="authBusy()">
              {{ authMode() === 'register' ? 'Create account' : 'Sign in' }}
            </button>
          </form>

          @if (authMode() === 'register') {
            <p class="text-center text-sm text-zinc-400 mt-5">Already have an account? <button type="button" class="text-[#FF4D00] hover:text-[#EA580C]" (click)="switchMode('login')">Sign in</button></p>
          } @else {
            <p class="text-center text-sm text-zinc-400 mt-5">New here? <button type="button" class="text-[#FF4D00] hover:text-[#EA580C]" (click)="switchMode('register')">Create an account</button></p>
          }
        </div>
      </div>
    }
  </main>
  `
})
export class DreamsComponent implements OnInit, AfterViewChecked {
  private api = inject(DreamsApiService);
  protected auth = inject(DreamsAuthService);
  private seo = inject(SeoService);
  @ViewChild('scrollBox') private scrollBox?: ElementRef<HTMLDivElement>;
  @ViewChild('googleBtn') private googleBtn?: ElementRef<HTMLDivElement>;

  protected messages = signal<Msg[]>([WELCOME]);
  protected draft = signal('');
  protected sending = signal(false);
  protected notice = signal('');

  // Conversations
  protected convos = signal<ConvoMeta[]>([]);
  protected archivedConvos = signal<ConvoMeta[]>([]);
  protected currentId = signal<string | null>(null);
  protected showArchived = signal(false);
  protected sidebarOpen = signal(false);
  protected hasUnsaved = signal(false);
  protected savedToast = signal('');
  protected renamingId = signal<string | null>(null);
  protected renameDraft = signal('');
  protected confirmDeleteId = signal<string | null>(null);

  // Auth modal
  protected showAuth = signal(false);
  protected authMode = signal<'login' | 'register'>('register');
  protected authEmail = signal('');
  protected authPassword = signal('');
  protected authError = signal('');
  protected authBusy = signal(false);

  protected chips = [
    'Interpret my dream',
    'How do I lucid dream?',
    'What is the Gateway Process?',
    'What is Mall World?'
  ];

  constructor() {
    this.auth.init();
    effect(() => {
      const user = this.auth.user();
      if (user) {
        this.loadConvos();
      } else {
        this.convos.set([]);
        this.archivedConvos.set([]);
        this.currentId.set(null);
      }
    });
  }

  ngOnInit() {
    this.seo.updateMeta({
      title: 'Dream Chat: ask about dreams, lucid dreaming, and the Gateway Process | Phoenix Websites AI',
      description: 'A free dream chat with no sign up. Interpret dreams, learn lucid dreaming, and explore sleep paralysis, Mall World, and the Gateway Process, with sources labeled.',
      canonicalUrl: 'https://phoenixwebsites.ai/dreams',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebApplication',
            'name': 'Dream Chat',
            'url': 'https://phoenixwebsites.ai/dreams',
            'applicationCategory': 'LifestyleApplication',
            'operatingSystem': 'Any',
            'provider': {
              '@type': 'Organization',
              'name': 'Phoenix Websites AI',
              'url': 'https://phoenixwebsites.ai'
            },
            'offers': { '@type': 'Offer', 'price': '0', 'priceCurrency': 'USD' }
          },
          {
            '@type': 'FAQPage',
            'mainEntity': [
              { '@type': 'Question', 'name': 'What is Dream Chat?', 'acceptedAnswer': { '@type': 'Answer', 'text': 'Dream Chat is a free website where you chat with an AI dream guide. It interprets dreams, teaches lucid dreaming, and explains sleep paralysis, Mall World, and the Gateway Process. Answers come from a labeled knowledge base of documented research, videos, firsthand accounts, and traditions.' } },
              { '@type': 'Question', 'name': 'Is Dream Chat free? Do I need an account?', 'acceptedAnswer': { '@type': 'Answer', 'text': 'Yes, chatting is free and no account is needed. You can optionally sign in with Google or an email and password to save your conversations, and rename, archive, or delete them later.' } },
              { '@type': 'Question', 'name': 'Can Dream Chat interpret my dream?', 'acceptedAnswer': { '@type': 'Answer', 'text': 'Yes. Describe your dream and the guide explores its symbols, feelings, and transformations from a few angles, treating meanings as possibilities, not certainties, and drawing on documented interpretation practice and firsthand accounts.' } },
              { '@type': 'Question', 'name': 'What is Mall World?', 'acceptedAnswer': { '@type': 'Answer', 'text': 'Mall World is a shared dream setting many people independently report: an endless mall with shops, food courts, and back rooms that dreamers revisit across many nights. Dream Chat explains the reports and the competing explanations.' } },
              { '@type': 'Question', 'name': 'What is the Gateway Process?', 'acceptedAnswer': { '@type': 'Answer', 'text': 'The Gateway Process is a meditation and consciousness training system from the Monroe Institute, studied in a declassified CIA document. It uses Hemi-Sync audio and Focus levels. Dream Chat separates the documented material from later claims.' } },
              { '@type': 'Question', 'name': 'What is sleep paralysis?', 'acceptedAnswer': { '@type': 'Answer', 'text': 'Sleep paralysis is waking up while the body\'s REM sleep paralysis is still on: you cannot move, and many people sense a presence or see figures such as the Hat Man. Cultures worldwide have folklore for it. Dream Chat explains the science, the folklore, and how people enter or escape it.' } }
            ]
          }
        ]
      }
    });
  }

  ngAfterViewChecked() {
    const el = this.scrollBox?.nativeElement;
    if (el) el.scrollTop = el.scrollHeight;
  }

  // ---------- chat ----------

  useChip(chip: string) {
    if (chip === 'Interpret my dream') {
      this.draft.set('I want help interpreting my dream. Here it is: ');
      return;
    }
    this.draft.set(chip);
    this.send();
  }

  send() {
    const text = this.draft().trim();
    if (!text || this.sending()) return;
    const next = [...this.messages(), { role: 'user' as const, content: text }];
    this.messages.set(next);
    this.draft.set('');
    this.sending.set(true);
    this.api.postData<any>('chat', { messages: next }).subscribe({
      next: (res) => {
        this.sending.set(false);
        if (res && res.configured === false) this.notice.set('The chat is almost ready: connecting the AI key is the last step.');
        this.messages.set([...this.messages(), { role: 'assistant', content: res.reply || 'I went quiet there. Try again.' }]);
        this.afterExchange();
      },
      error: (err) => {
        this.sending.set(false);
        const msg = (err && err.error && err.error.error) || 'Something interrupted the dream. Please try again in a moment.';
        this.messages.set([...this.messages(), { role: 'assistant', content: msg }]);
      }
    });
  }

  private afterExchange() {
    if (this.auth.user()) {
      this.persist();
    } else if (this.auth.accountsOn()) {
      this.hasUnsaved.set(true);
    }
  }

  // Save the open thread to the account (create on first save, then update).
  private persist() {
    const msgs = this.messages();
    const id = this.currentId();
    if (id) {
      this.api.putData<any>(`conversations/${id}`, { messages: msgs }).subscribe({
        next: () => this.loadConvos(),
        error: () => {}
      });
    } else {
      this.api.postData<any>('conversations', { messages: msgs }).subscribe({
        next: (r) => {
          this.currentId.set(r.id);
          this.loadConvos();
          // The auto title lands a few seconds later; pick it up.
          setTimeout(() => this.loadConvos(), 3500);
        },
        error: () => {}
      });
    }
  }

  // ---------- conversation list ----------

  loadConvos() {
    this.api.getData<any>('conversations').subscribe({
      next: (r) => this.convos.set(r.conversations || []),
      error: () => {}
    });
    if (this.showArchived()) this.loadArchived();
  }

  loadArchived() {
    this.api.getData<any>('conversations?archived=1').subscribe({
      next: (r) => this.archivedConvos.set(r.conversations || []),
      error: () => {}
    });
  }

  toggleArchived() {
    this.showArchived.set(!this.showArchived());
    if (this.showArchived()) this.loadArchived();
  }

  newChat() {
    this.messages.set([WELCOME]);
    this.currentId.set(null);
    this.hasUnsaved.set(false);
    this.notice.set('');
    this.sidebarOpen.set(false);
    this.confirmDeleteId.set(null);
    this.renamingId.set(null);
  }

  openConvo(c: ConvoMeta) {
    this.api.getData<any>(`conversations/${c.id}`).subscribe({
      next: (r) => {
        const msgs: Msg[] = Array.isArray(r.messages) && r.messages.length ? r.messages : [WELCOME];
        this.messages.set(msgs);
        this.currentId.set(c.id);
        this.hasUnsaved.set(false);
        this.sidebarOpen.set(false);
        this.confirmDeleteId.set(null);
        this.renamingId.set(null);
      },
      error: () => this.notice.set('That conversation could not be opened.')
    });
  }

  startRename(c: ConvoMeta) {
    this.renamingId.set(c.id);
    this.renameDraft.set(c.title);
    this.confirmDeleteId.set(null);
  }

  commitRename(c: ConvoMeta) {
    const title = this.renameDraft().trim();
    this.renamingId.set(null);
    if (!title || title === c.title) return;
    this.api.patchData<any>(`conversations/${c.id}`, { title }).subscribe({
      next: () => { this.loadConvos(); this.loadArchived(); },
      error: () => this.notice.set('Rename did not save.')
    });
  }

  archiveConvo(c: ConvoMeta, flag: boolean) {
    this.api.patchData<any>(`conversations/${c.id}`, { archived: flag }).subscribe({
      next: () => { this.loadConvos(); this.loadArchived(); },
      error: () => this.notice.set('That did not save.')
    });
  }

  askDelete(c: ConvoMeta) {
    this.confirmDeleteId.set(this.confirmDeleteId() === c.id ? null : c.id);
    this.renamingId.set(null);
  }

  doDelete(c: ConvoMeta) {
    this.api.deleteData<any>(`conversations/${c.id}`).subscribe({
      next: () => {
        this.confirmDeleteId.set(null);
        if (this.currentId() === c.id) this.newChat();
        this.loadConvos();
        this.loadArchived();
      },
      error: () => this.notice.set('Delete did not work.')
    });
  }

  // ---------- auth ----------

  private renderGoogle() {
    setTimeout(() => {
      if (this.googleBtn?.nativeElement) {
        this.auth.renderGoogleButton(this.googleBtn.nativeElement, (email, error) => {
          if (email) {
            this.showAuth.set(false);
            this.afterSignIn();
          } else if (error) {
            this.authError.set(error);
          }
        });
      }
    }, 60);
  }

  openAuth() {
    this.authError.set('');
    this.showAuth.set(true);
    this.renderGoogle();
  }

  closeAuth() {
    this.showAuth.set(false);
    this.authError.set('');
    this.authPassword.set('');
  }

  switchMode(mode: 'login' | 'register') {
    this.authMode.set(mode);
    this.authError.set('');
    this.renderGoogle();
  }

  submitAuth() {
    const email = this.authEmail().trim();
    const password = this.authPassword();
    if (!email || !password || this.authBusy()) return;
    this.authBusy.set(true);
    this.authError.set('');
    const call = this.authMode() === 'register'
      ? this.auth.register(email, password)
      : this.auth.login(email, password);
    call.subscribe({
      next: () => {
        this.authBusy.set(false);
        this.authPassword.set('');
        this.showAuth.set(false);
        this.afterSignIn();
      },
      error: (err) => {
        this.authBusy.set(false);
        this.authError.set((err && err.error && err.error.error) || 'Something went wrong. Try again.');
      }
    });
  }

  // After any successful sign in: if the guest was mid conversation and
  // wanted it kept, save that thread to the account now.
  private afterSignIn() {
    if (this.hasUnsaved() && !this.currentId() && this.messages().length > 1) {
      this.api.postData<any>('conversations', { messages: this.messages() }).subscribe({
        next: (r) => {
          this.currentId.set(r.id);
          this.hasUnsaved.set(false);
          this.savedToast.set('Conversation saved to your account.');
          this.loadConvos();
          setTimeout(() => this.loadConvos(), 3500);
          setTimeout(() => this.savedToast.set(''), 4000);
        },
        error: () => this.notice.set('Signed in, but saving that conversation did not work.')
      });
    } else {
      this.loadConvos();
    }
  }

  signOut() {
    this.auth.logout();
    this.newChat();
  }
}
