import { AfterViewInit, Component, ElementRef, HostListener, OnDestroy, ViewChild, effect, inject, signal } from '@angular/core';
import { ConnectBarService } from './connect-bar.service';

interface ConnectLink {
  label: string;
  url: string;
  icon: string;
}

// Connect bar, redesigned Nov 30, 2026 to Carter's spec (replaces the
// right slide-out panel): the footer Connect pill expands horizontally
// in place into a glass strip of icon-only buttons for the same 11
// links. The strip scrolls sideways when the icons overflow (touch
// swipe, mouse hold-and-drag, or the arrow buttons inside the bar).
// Arrows follow scroll position: only > at the start, only < at the
// end, both in the middle, and none at all when every icon fits,
// which is the normal case on a wide desktop window.
@Component({
  selector: 'app-connect-panel',
  standalone: true,
  template: `
    <div class="cbar" [class.expanded]="expanded()" #barRoot (click)="onBarClick()">
      @if (!expanded()) {
        <button type="button" class="cbar-pill press-spring" (click)="open()" aria-expanded="false" aria-label="Connect with Phoenix Websites AI: open our social links">
          <i class="fa-solid fa-share-nodes" aria-hidden="true"></i>
          <span class="cbar-pill-text">Connect: Social Links</span>
        </button>
      }

      <button type="button" class="cbar-arrow" [class.cbar-arrow-on]="expanded() && canLeft()" (click)="scrollByAmount(-1)" aria-label="Scroll connect links back" tabindex="{{ expanded() && canLeft() ? 0 : -1 }}">
        <i class="fa-solid fa-chevron-left" aria-hidden="true"></i>
      </button>

      <div class="cbar-scroll" #scrollEl (scroll)="updateArrows()" role="group" aria-label="Phoenix Websites AI platforms" [attr.inert]="expanded() ? null : ''">
        @for (page of pages; track $index) {
          <div class="cbar-page">
            @for (link of page; track link.url) {
              <a [href]="link.url" target="_blank" rel="noopener noreferrer" draggable="false" class="cbar-icon" [attr.aria-label]="link.label" [title]="link.label" (click)="onLinkClick()">
                <i [class]="link.icon" aria-hidden="true"></i>
              </a>
            }
          </div>
        }
      </div>

      <button type="button" class="cbar-arrow" [class.cbar-arrow-on]="expanded() && canRight()" (click)="scrollByAmount(1)" aria-label="Scroll connect links forward" tabindex="{{ expanded() && canRight() ? 0 : -1 }}">
        <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
      </button>
    </div>
  `,
  styles: [`
    /* The host must never be crushed by a flex parent: in the footer
       row at desktop widths the bar was squeezed to ~143px while the
       pill inside keeps its natural ~248px, so the collapsed Connect
       pill spilled outside the outlined bar (verified at 1024px and
       1440px, Dec 23, 2026). flex: none keeps the bar its real size
       and lets the footer row wrap instead. */
    :host {
      display: block;
      flex: none;
    }
    .cbar {
      display: inline-flex;
      align-items: center;
      /* No gap while collapsed: the hidden arrows and icon strip
         are zero-width then, but their gaps still counted and
         pushed the pill off center (Carter, Dec 1, 2026). */
      gap: 0;
      max-width: calc(100vw - 2rem);
      padding: 0.4rem;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.15);
      background: rgba(5, 5, 8, 0.55);
      backdrop-filter: blur(18px);
      text-align: left;
      transition: border-color 0.3s;
    }
    .cbar.expanded {
      border-color: rgba(255, 77, 0, 0.45);
      gap: 0.35rem;
    }
    .cbar-pill {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.6rem;
      flex: none;
      border: none;
      background: none;
      cursor: pointer;
      padding: 0.55rem calc(0.9rem + 13px) 0.55rem 0.9rem;
      border-radius: 999px;
      color: rgba(255, 255, 255, 0.85);
      font-size: 10px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.35em;
      transition: color 0.25s;
    }
    .cbar-pill:hover { color: #fb923c; }
    /* The word Connect carries 0.35em tracking, which also adds
       space after the final letter and pushes the visible word off
       center inside the pill; the negative margin cancels that
       trailing space so the word sits centered (Carter, Dec 1, 2026). */
    .cbar-pill-text { margin-right: -0.35em; }
    .cbar-scroll {
      display: flex;
      align-items: center;
      overflow-x: auto;
      overflow-y: hidden;
      scrollbar-width: none;
      -ms-overflow-style: none;
      max-width: 0;
      opacity: 0;
      transition: max-width var(--dur-slow, 0.55s) var(--ease-spring-soft, ease), opacity 0.3s;
      cursor: grab;
      touch-action: pan-x pan-y;
      scroll-snap-type: x mandatory;
    }
    .cbar-scroll::-webkit-scrollbar { display: none; }
    .cbar-scroll.dragging { cursor: grabbing; scroll-behavior: auto; scroll-snap-type: none; }
    .cbar.expanded .cbar-scroll {
      max-width: 9.25rem;
      opacity: 1;
    }
    /* Pages of 3 icons (Carter, Dec 1, 2026): every page is evenly
       centered, including the last page when it holds only 1 or 2. */
    .cbar-page {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      flex: 0 0 100%;
      scroll-snap-align: start;
    }
    .cbar-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 2.75rem;
      height: 2.75rem;
      flex: none;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.12);
      background: rgba(255, 255, 255, 0.04);
      color: rgba(255, 255, 255, 0.85);
      font-size: 1.05rem;
      text-decoration: none;
      transition: border-color 0.25s, color 0.25s, box-shadow 0.25s;
    }
    .cbar-icon:hover {
      border-color: rgba(255, 77, 0, 0.6);
      color: #fb923c;
      box-shadow: 0 0 18px rgba(255, 77, 0, 0.25);
    }
    .cbar-arrow {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 0;
      height: 2.75rem;
      flex: none;
      border: none;
      background: none;
      color: #fb923c;
      font-size: 0.8rem;
      cursor: pointer;
      opacity: 0;
      visibility: hidden;
      overflow: hidden;
      transition: opacity 0.25s, visibility 0.25s, width 0.25s;
    }
    /* Off arrows take no layout space: while the bar is collapsed
       they used to sit invisibly to the right of the pill, stretching
       the outlined bar and pushing the Connect word visibly left of
       center inside it (Carter, Dec 1, 2026). */
    .cbar-arrow-on {
      width: 2rem;
      opacity: 1;
      visibility: visible;
    }
    @media (prefers-reduced-motion: reduce) {
      .cbar-scroll { transition: none; }
    }
  `]
})
export class ConnectPanelComponent implements AfterViewInit, OnDestroy {
  private readonly barService = inject(ConnectBarService);

  readonly expanded = signal(false);
  readonly canLeft = signal(false);
  readonly canRight = signal(false);

  @ViewChild('scrollEl') private scrollEl?: ElementRef<HTMLElement>;
  @ViewChild('barRoot') private barRoot?: ElementRef<HTMLElement>;

  readonly links: ConnectLink[] = [
    { label: 'Free website audit', url: 'https://phoenixwebsites.ai/audit', icon: 'fa-solid fa-fire' },
    { label: 'YouTube', url: 'https://www.youtube.com/@phoenixwebsites', icon: 'fa-brands fa-youtube' },
    { label: 'TikTok', url: 'https://www.tiktok.com/@phoenixwebsites.ai', icon: 'fa-brands fa-tiktok' },
    { label: 'Facebook', url: 'https://www.facebook.com/61595196375218', icon: 'fa-brands fa-facebook-f' },
    { label: 'X', url: 'https://x.com/CarterM75', icon: 'fa-brands fa-x-twitter' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/carter-moyer-66993b24a', icon: 'fa-brands fa-linkedin-in' },
    { label: 'Patreon', url: 'https://www.patreon.com/c/PhoenixWebsites', icon: 'fa-brands fa-patreon' },
    { label: 'Fiverr', url: 'https://www.fiverr.com/ph75nix', icon: 'fa-solid fa-briefcase' },
    { label: 'Gumroad', url: 'https://ph75nix.gumroad.com', icon: 'fa-solid fa-store' },
    { label: 'Product Hunt', url: 'https://www.producthunt.com/@ph75nix', icon: 'fa-brands fa-product-hunt' },
    { label: 'GitHub', url: 'https://github.com/Carter-75', icon: 'fa-brands fa-github' }
  ];

  // Icons are paged 3 at a time (11 links = pages of 3, 3, 3, 2).
  readonly pages: ConnectLink[][] = (() => {
    const out: ConnectLink[][] = [];
    for (let i = 0; i < this.links.length; i += 3) out.push(this.links.slice(i, i + 3));
    return out;
  })();

  private resizeObserver?: ResizeObserver;
  private dragStartX = 0;
  private dragStartScroll = 0;
  private dragging = false;
  private dragMoved = false;
  private detachDrag: (() => void) | null = null;

  constructor() {
    // Navbar Connect button: scroll down to the bar only. It does not
    // open the bar (Carter, Dec 1, 2026); the pill click opens it.
    effect(() => {
      const n = this.barService.scrollRequests();
      if (n > 0) {
        window.setTimeout(() => {
          this.barRoot?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 60);
      }
    });
  }

  ngAfterViewInit(): void {
    window.addEventListener('click', this.swallowOutsideClick, true);
    const el = this.scrollEl?.nativeElement;
    if (!el) return;

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.updateArrows());
      this.resizeObserver.observe(el);
    }

    // Mouse hold-and-drag scrolling (Carter's addition, Nov 30, 2026).
    // Touch devices keep their native swipe; this is pointer-type mouse
    // and pen only. A drag past a few pixels swallows the click that
    // would otherwise fire the icon under the pointer on release.
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || !this.expanded()) return;
      e.preventDefault();
      this.dragging = true;
      this.dragMoved = false;
      this.dragStartX = e.clientX;
      this.dragStartScroll = el.scrollLeft;
      el.classList.add('dragging');
      el.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.dragStartX;
      if (Math.abs(dx) > 5) this.dragMoved = true;
      el.scrollLeft = this.dragStartScroll - dx;
    };
    const onUp = () => {
      this.dragging = false;
      el.classList.remove('dragging');
    };
    const onClickCapture = (e: MouseEvent) => {
      if (this.dragMoved) {
        e.preventDefault();
        e.stopPropagation();
        this.dragMoved = false;
      }
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('click', onClickCapture, true);
    this.detachDrag = () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('click', onClickCapture, true);
    };
  }

  ngOnDestroy(): void {
    window.removeEventListener('click', this.swallowOutsideClick, true);
    this.resizeObserver?.disconnect();
    this.detachDrag?.();
  }

  open(): void {
    this.expanded.set(true);
    window.setTimeout(() => this.updateArrows(), 580);
  }

  // The outlined bar is the button as Carter sees it: a tap
  // anywhere on it while collapsed opens it, not only a tap that
  // lands on the inner pill (Dec 1, 2026).
  onBarClick(): void {
    if (!this.expanded()) this.open();
  }

  close(): void {
    this.expanded.set(false);
  }

  onLinkClick(): void {
    this.close();
  }

  // Carter's rules (Dec 1, 2026): no open/close chevron on the pill,
  // the Connect word is gone entirely while the bar is open, and
  // while the bar is open the first tap anywhere off it ONLY closes
  // it: the tap is swallowed at the window capture phase, before it
  // can reach whatever sits underneath (his everywhere rule for open
  // dropdowns, the Connect bar included). Taps inside the bar pass
  // through untouched.
  private swallowOutsideClick = (event: MouseEvent) => {
    if (!this.expanded()) return;
    const root = this.barRoot?.nativeElement;
    if (root && root.contains(event.target as Node)) return;
    event.preventDefault();
    event.stopPropagation();
    this.close();
  };

  scrollByAmount(dir: 1 | -1): void {
    const el = this.scrollEl?.nativeElement;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth, behavior: 'smooth' });
  }

  updateArrows(): void {
    const el = this.scrollEl?.nativeElement;
    if (!el || !this.expanded()) {
      this.canLeft.set(false);
      this.canRight.set(false);
      return;
    }
    const max = el.scrollWidth - el.clientWidth;
    this.canLeft.set(el.scrollLeft > 4);
    this.canRight.set(max > 4 && el.scrollLeft < max - 4);
  }

  @HostListener('window:resize')
  onResize(): void {
    this.updateArrows();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.close();
  }
}
