import { ConversionService } from '../services/conversion.service';
import { Component, signal, computed, inject, OnInit, OnDestroy } from '@angular/core';
import { ApiService } from '../services/api.service';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { SafePipe } from '../shared/pipes/safe.pipe';
import { ScrollRevealDirective } from '../shared/directives/scroll-reveal.directive';
import { LightTrackDirective, TiltCardDirective } from '../shared/directives/motion.directives';
import { VoiceCallService } from '../services/voice-call.service';
import { PhoenixSettingsService } from '../services/phoenix-settings.service';
import { SeoService } from '../services/seo.service';
import { GroupBuyStripComponent } from '../shared/group-buy-strip/group-buy-strip.component';
import { LottiePlayerComponent } from '../shared/lottie/lottie-player.component';
import { DealCardComponent } from '../shared/deal-card/deal-card.component';
import { EmailFirstCaptureComponent } from '../shared/email-first-capture/email-first-capture.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, CommonModule, ScrollRevealDirective, LightTrackDirective, TiltCardDirective, SafePipe, GroupBuyStripComponent, LottiePlayerComponent, DealCardComponent, EmailFirstCaptureComponent],
  templateUrl: './home.component.html'
})
export class HomeComponent implements OnInit, OnDestroy {
  private seo = inject(SeoService);
  private conversions = inject(ConversionService);
  public api = inject(ApiService);
  public voiceCall = inject(VoiceCallService);
  // Owner-controlled homepage video switches (site settings). The ad
  // video takes this section's slot when it is on; the talking video
  // shows only when the ad is off and its own switch is on.
  public siteSettings = inject(PhoenixSettingsService);
  
  submitting = signal(false);
  success = signal(false);
  errorMessage = signal('');
  fieldErrors = signal<{ name?: string; email?: string; businessOrWebsite?: string }>({});
  
  // Concept demos, described as what each one actually is (verified
  // against the demo apps on Dec 23, 2026): the ice cream demo is a
  // truck tracker, not a shop; the bakery demo has browsing but no
  // ordering flow; the coffee demo is a roast showcase, not a
  // subscription service. The URLs were always correct.
  clients = [
    {
      name: 'Ice Cream Truck Tracker Concept', 
      type: 'Concept Build: Live Tracker', 
      url: 'https://example1-icecream.vercel.app/',
      desc: 'A working demo for an ice cream truck fleet: live truck search by neighborhood or park, with truck cards showing current location, status, and today\'s route.'
    },
    {
      name: 'Bakery Storefront Concept', 
      type: 'Concept Build: Retail', 
      url: 'https://example2-cookies.vercel.app/',
      desc: 'A working demo storefront for a cookie bakery: warm colors and product browsing with cookie cards, prices, and ingredients, laid out for a small shop.'
    },
    {
      name: 'Coffee Roaster Showcase Concept', 
      type: 'Concept Build: Retail / Showcase', 
      url: 'https://example3-coffee.vercel.app/',
      desc: 'A working demo for a coffee roaster: a roast collection presented with origins, tasting notes, intensity, and prices.'
    }
  ];

  ngOnInit() {
    // Deep links to the audit (the /#audit links on the checker page,
    // older shared links) arrive as a full page load, where nothing
    // scrolls for the hash. Honor it here and land on the form itself
    // (Dec 31, 2026 funnel fix).
    const hash = window.location.hash;
    if (hash === '#audit' || hash === '#audit-form') {
      window.setTimeout(() => this.scrollToAudit(), 350);
    }
    // The sticky mobile audit/packages bar is fixed to the viewport
    // bottom; this body class gives the footer matching bottom padding
    // on phones so the bar never covers footer content.
    document.body.classList.add('home-mobile-cta');
    this.seo.updateMeta({
      title: 'Phoenix Websites AI | AI-Powered Full-Stack Web Development',
      description: 'Phoenix Websites AI builds custom websites and full-stack web applications for clients. AI accelerates development while Carter Moyer, the founder and engineer, provides architecture, quality assurance, and ongoing care.',
      canonicalUrl: 'https://phoenixwebsites.ai/',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Organization',
            '@id': 'https://phoenixwebsites.ai/#organization',
            'name': 'Phoenix Websites AI',
            'url': 'https://phoenixwebsites.ai',
            'logo': 'https://phoenixwebsites.ai/logo.png',
            'email': 'hello@phoenixwebsites.ai',
            'telephone': '+1-760-334-7874',
            'founder': {
              '@type': 'Person',
              'name': 'Carter Moyer',
              'url': 'https://phoenixwebsites.ai/portfolio'
            },
            'sameAs': [
              'https://www.youtube.com/channel/UCfawV121RAj1CYU69Nk69Rg',
              'https://www.patreon.com/PhoenixWebsites'
            ]
          },
          {
            '@type': 'WebSite',
            '@id': 'https://phoenixwebsites.ai/#website',
            'url': 'https://phoenixwebsites.ai',
            'name': 'Phoenix Websites AI',
            'publisher': {
              '@id': 'https://phoenixwebsites.ai/#organization'
            }
          },
          {
            '@type': 'FAQPage',
            '@id': 'https://phoenixwebsites.ai/#faq',
            'mainEntity': [
              {
                '@type': 'Question',
                'name': 'What is Phoenix Websites AI?',
                'acceptedAnswer': {
                  '@type': 'Answer',
                  'text': 'Phoenix Websites AI is an AI-native web development company that builds custom websites and full-stack web applications for clients. AI accelerates development while human oversight is used for architecture, review, quality assurance, and delivery.'
                }
              },
              {
                '@type': 'Question',
                'name': 'Is Phoenix Websites AI a DIY website builder?',
                'acceptedAnswer': {
                  '@type': 'Answer',
                  'text': 'No. Phoenix Websites AI is not a DIY website builder or template marketplace. Clients hire us to handle every phase of design, custom engineering, testing, and managed hosting.'
                }
              },
              {
                '@type': 'Question',
                'name': 'Do customers have to write prompts or build the website themselves?',
                'acceptedAnswer': {
                  '@type': 'Answer',
                  'text': 'No. Customers never write prompts or touch complex code. You provide your business requirements and goals; Carter Moyer handles the AI workflows and the human review himself.'
                }
              },
              {
                '@type': 'Question',
                'name': 'Who owns the finished website and code?',
                'acceptedAnswer': {
                  '@type': 'Answer',
                  'text': 'During the subscription, you receive an exclusive commercial license to use your custom website. Full IP ownership is available via the Source Code Buyout option (50% of original setup fee), which transfers complete rights with zero ongoing obligations.'
                }
              },
              {
                '@type': 'Question',
                'name': 'Can Phoenix Websites AI build full-stack web applications?',
                'acceptedAnswer': {
                  '@type': 'Answer',
                  'text': 'Yes. We engineer complete full-stack web applications, including custom user authentication, database models, client portals, admin dashboards, and third-party API integrations.'
                }
              }
            ]
          }
        ]
      }
    });

    // Health check
    this.api.get('health').subscribe({
      error: () => {}
    });
  }

  onSubmitLead(event: Event) {
    event.preventDefault();
    if (this.submitting()) return;
    this.success.set(false);
    this.errorMessage.set('');
    const form = event.target as HTMLFormElement;
    const formData = new FormData(form);
    const nameValue = String(formData.get('name') || '').trim();
    const emailValue = String(formData.get('email') || '').trim();
    const businessValue = String(formData.get('businessName') || '').trim();
    const websiteValue = String(formData.get('website') || '').trim();
    const errors: { name?: string; email?: string; businessOrWebsite?: string } = {};
    if (!nameValue) errors.name = 'Your name: enter your name, so Carter knows who he is replying to.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) errors.email = 'Email address: enter a valid email address, like you@business.com.';
    // The form asks for the business name OR the website; neither one
    // alone is required, but an empty pair leaves Carter nothing to
    // look up, so the pair is validated together (Dec 23, 2026).
    if (!businessValue && !websiteValue) errors.businessOrWebsite = 'Business name or website: enter at least one of the two, so Carter can find your business.';
    this.fieldErrors.set(errors);
    if (errors.name || errors.email || errors.businessOrWebsite) return;
    
    const payload = {
      name: formData.get('name'),
      email: formData.get('email'),
      businessName: formData.get('businessName'),
      message: formData.get('requirements'),
      website: formData.get('website'),
      formSource: 'audit',
      marketingOptIn: formData.get('marketingOptIn') === 'on',
      attribution: Object.fromEntries(['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].map(key => [key, new URLSearchParams(location.search).get(key)]))
    };

    this.submitting.set(true);
    this.api.post<{requestId: string}>('leads/capture', payload).subscribe({
      next: (result) => {
        this.submitting.set(false);
        this.success.set(true);
        this.fieldErrors.set({});
        form.reset();
        // Fire only after the server confirms durable capture. No contact data enters analytics.
        this.conversions.lead(result.requestId);
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(err.error?.error || 'Your request could not be saved. Please try again.');
      }
    });
  }

  ngOnDestroy() {
    document.body.classList.remove('home-mobile-cta');
  }

  scrollToAudit() {
    // Land on the audit form itself, not the top of the audit section
    // (Dec 31, 2026 funnel fix: visitors were landing on the section
    // heading, above the checker card and the voice card, and never
    // reaching the form). The form card carries scroll-mt-24 so it
    // stops just under the floating nav.
    document.getElementById('audit-form')?.scrollIntoView({ behavior: 'smooth' });
  }

}
