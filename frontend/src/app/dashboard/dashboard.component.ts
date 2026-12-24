import { Component, inject, OnInit, signal, effect, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink, Router } from '@angular/router';
import { ApiService } from '../services/api.service';
import { PhoenixSettingsService } from '../services/phoenix-settings.service';
import { SkeletonComponent } from '../shared/skeleton/skeleton.component';
import { AddonsCardComponent } from './addons-card.component';
import { ReferralCardComponent } from './referral-card.component';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, SkeletonComponent, AddonsCardComponent, ReferralCardComponent],
  template: `
    <section class="min-h-screen pt-32 sm:pt-48 pb-24 px-4 sm:px-6 relative flex flex-col items-center justify-start">
      <div class="blur-glow w-[500px] h-[500px] bg-orange-600/5 top-[-10%] right-[-10%] absolute pointer-events-none"></div>
      
      <div class="max-w-2xl w-full relative z-10 text-center">
        <!-- SUCCESS STATE -->
        <ng-container *ngIf="isSuccess()">
          <div class="mb-8 inline-flex items-center justify-center w-24 h-24 rounded-full bg-green-500/10 border border-green-500/20 text-green-500">
            <i class="fa-solid fa-check text-4xl"></i>
          </div>
          <h1 class="text-5xl font-black text-white tracking-tighter uppercase mb-6">Payment <span class="text-green-500">Successful</span></h1>
          <p class="text-xl text-slate-400 mb-12 font-medium">Your onboarding is complete. Please check your email for the next steps.</p>
          
          <div class="bg-white/5 border border-white/10 rounded-2xl p-8 backdrop-blur-sm mb-12">
            <div class="flex items-start gap-4 text-left">
              <i class="fa-solid fa-circle-exclamation text-orange-500 mt-1"></i>
              <div>
                <h3 class="text-white font-bold mb-2">Check Your Spam Folder</h3>
                <p class="text-slate-400 text-sm">We've just sent your welcome packet and a digital copy of your service agreement. If you don't see it in your inbox within 5 minutes, please check your spam or junk folder. <strong class="text-orange-400">Additionally, you will receive an email in a few weeks with a unique link to rate your finished project. Please keep an eye on your inbox (and spam folder) for that as well.</strong></p>
              </div>
            </div>
          </div>

          <div class="flex flex-col sm:flex-row gap-6 justify-center">

            <a routerLink="/" class="px-8 py-4 bg-white/5 hover:bg-white/10 border border-white/10 transition-all rounded-full flex items-center justify-center gap-3 text-white font-bold uppercase tracking-widest text-sm">
              Return Home
            </a>
          </div>
        </ng-container>

        <!-- CANCELLATION SUCCESS STATE -->
        <ng-container *ngIf="isCancellationSuccess()">
          <div class="mb-8 inline-flex items-center justify-center w-24 h-24 rounded-full bg-red-500/10 border border-red-500/20 text-red-500">
            <i class="fa-solid fa-check text-4xl"></i>
          </div>
          <h1 class="text-5xl font-black text-white tracking-tighter uppercase mb-6">Service <span class="text-red-500">Terminated</span></h1>
          <p class="text-xl text-slate-400 mb-12 font-medium">Your cancellation has been processed successfully.</p>
          
          <div class="flex justify-center">
            <a routerLink="/" class="px-8 py-4 bg-white/5 hover:bg-white/10 border border-white/10 transition-all rounded-full flex items-center justify-center gap-3 text-white font-bold uppercase tracking-widest text-sm">
              Return Home
            </a>
          </div>
        </ng-container>

        <!-- STANDARD PORTAL STATE -->
        <ng-container *ngIf="!isSuccess() && !isCancellationSuccess()">
          <div class="mb-8 inline-flex items-center justify-center w-24 h-24 rounded-full bg-orange-600/10 border border-orange-500/20 text-orange-500">
            <i class="fa-solid fa-user-astronaut text-4xl"></i>
          </div>
          <h1 class="text-5xl font-black text-white tracking-tighter uppercase mb-6">Client <span class="text-orange-500">Portal</span></h1>
          <p class="text-xl text-slate-400 mb-12 font-medium">Manage your active projects, view termination options, and download invoices.</p>
          
          <div *ngIf="loadingContracts()" class="max-w-4xl mx-auto text-left py-4">
            <app-skeleton variant="cards" [count]="2"></app-skeleton>
          </div>

          <div *ngIf="groupBuyEntries().length > 0" class="text-left bg-white/5 rounded-2xl border border-orange-500/25 p-6 max-w-4xl mx-auto mb-8 w-full">
            <h3 class="text-lg font-bold text-white mb-3"><i class="fa-solid fa-users text-orange-500 mr-2"></i>My Group Buys</h3>
            <div *ngFor="let entry of groupBuyEntries()" class="py-3 border-t border-white/10 first:border-t-0">
              <p class="text-white font-semibold">{{ entry.event?.name }} <span class="text-orange-400 text-sm font-bold ml-2">{{ entry.status === 'joined' ? 'Joined, waiting on the group' : entry.status === 'charged' ? 'Discount ready' : entry.status === 'charge_failed' ? 'Payment needs fixing' : entry.status === 'not_charged' ? 'Group did not fill, never charged' : entry.status === 'dropped' ? 'Spot released' : entry.status }}</span></p>
              <p *ngIf="entry.status === 'charged' && entry.couponCode" class="text-slate-300 text-sm mt-1">Your code: <span class="font-mono text-white tracking-widest">{{ entry.couponCode }}</span> ({{ entry.event?.percentOff }}% off up to {{ gbMoney(entry.event?.capSetupCents) }} setup / {{ gbMoney(entry.event?.capMonthlyCents) }} monthly). Enter it at checkout.</p>
              <p *ngIf="entry.status === 'joined'" class="text-slate-400 text-sm mt-1">Your card is charged {{ gbMoney(entry.joinPriceCents) }} only if the group fills by the deadline. <a routerLink="/group-buy" class="underline text-orange-300">View or leave the group</a></p>
              <p *ngIf="entry.status === 'charge_failed'" class="text-slate-400 text-sm mt-1">Your saved card could not be charged. <a routerLink="/group-buy" class="underline text-orange-300">Fix payment on the group buy page</a> before {{ entry.fixDeadline | date:'medium' }}.</p>
            </div>
          </div>

          <div *ngIf="!loadingContracts() && contracts().length === 0" class="text-center py-12 bg-white/5 rounded-2xl border border-white/10 max-w-lg mx-auto">
             <i class="fa-solid fa-folder-open text-4xl text-slate-600 mb-4"></i>
             <h3 class="text-xl font-bold text-white mb-2">No Active Projects</h3>
             <p class="text-slate-400 text-sm">You do not have any active websites or contracts right now.</p>
          </div>

          <div *ngIf="!loadingContracts() && contracts().length > 0" class="grid grid-cols-1 md:grid-cols-2 gap-6 text-left max-w-4xl mx-auto">
            
            <div *ngFor="let contract of contracts()" class="bg-white/5 border border-white/10 rounded-2xl p-6 relative overflow-hidden group">
              
              <!-- Review Corner Wrapper -->
              <button type="button" *ngIf="!contract.reviewInfo?.hasReview" class="absolute top-0 right-0 bg-orange-600 text-white text-[8px] font-black uppercase tracking-[0.2em] px-3 py-2 rounded-bl-lg cursor-pointer hover:bg-orange-500 transition-colors z-20 flex items-center gap-2" (click)="goToReview(contract)">
                <i class="fa-solid fa-star" aria-hidden="true"></i> Leave Review
              </button>

              <!-- A handoff means the client was sent to Google to post there; it is not a confirmed review, so it gets its own honest label instead of disappearing or claiming Reviewed (Dec 23, 2026). -->
              <div *ngIf="contract.reviewInfo?.viaGoogle" class="absolute top-0 right-0 bg-white/10 text-white/70 text-[8px] font-black uppercase tracking-[0.2em] px-3 py-1 rounded-bl-lg z-20">
                <i class="fa-solid fa-arrow-up-right-from-square mr-1" aria-hidden="true"></i> Review opened on Google
              </div>
              
              <div *ngIf="contract.reviewInfo?.hasReview && contract.reviewInfo?.rating <= 3.5 && !contract.reviewInfo?.dismissedLowRating" class="absolute top-0 right-0 bg-slate-800 text-white text-[8px] font-black uppercase tracking-[0.2em] px-3 py-2 rounded-bl-lg flex items-center gap-2 z-20 border-b border-l border-white/10">
                <button type="button" class="cursor-pointer hover:text-orange-400 transition-colors uppercase tracking-[0.2em] font-black" (click)="goToReview(contract)">Update Review ({{contract.reviewInfo?.rating}}★)</button>
                <button type="button" aria-label="Dismiss review reminder" class="cursor-pointer hover:text-red-400 text-xs ml-1" (click)="dismissLowRating(contract.reviewInfo?.reviewId)"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
              </div>
              
              <div *ngIf="contract.reviewInfo?.hasReview && (contract.reviewInfo?.rating > 3.5 || contract.reviewInfo?.dismissedLowRating)" class="absolute top-0 right-0 bg-green-500/20 text-green-500 text-[8px] font-black uppercase tracking-[0.2em] px-3 py-1 rounded-bl-lg z-20">
                <i class="fa-solid fa-check mr-1"></i> Reviewed
              </div>

              <!-- Status Badge -->
              <div class="inline-block text-[8px] font-black uppercase tracking-[0.2em] px-3 py-1 rounded-lg mb-2"
                   [ngClass]="{
                     'bg-green-500 text-white': contract.status === 'active',
                     'bg-blue-500 text-white': contract.status === 'bought-out',
                     'bg-red-500 text-white': contract.status === 'cancelled' || contract.status === 'breached'
                   }">
                {{ contract.status }}
              </div>

              <h3 class="text-xl font-black text-white mb-1">{{ contract.projectName || 'Your website project' }}</h3>
              <p class="text-xs text-orange-500 font-bold uppercase tracking-widest mb-6">{{ contract.contractType }}</p>

              <div class="flex flex-col gap-3 mt-auto">
                <button (click)="openCancelModal(contract._id)" class="w-full px-4 py-3 bg-white/10 hover:bg-white/20 text-white transition-all rounded-lg flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-widest">
                  <i class="fa-solid fa-gear"></i> Manage Contract
                </button>
                
                <button (click)="downloadPDF($event, contract._id)" class="w-full px-4 py-3 border border-white/10 hover:border-white/30 text-slate-400 hover:text-white transition-colors rounded-lg flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-widest">
                  <i class="fa-solid fa-download"></i> {{ downloadingPdfId() === contract._id ? 'Downloading...' : 'Download PDF' }}
                </button>
              </div>
            </div>

          </div>

          <!-- ACCOUNT SECURITY -->
          <div *ngIf="api.currentUser()" class="bg-white/5 border border-white/10 rounded-2xl p-6 sm:p-8 backdrop-blur-sm mb-12 text-left max-w-lg mx-auto">
            <div class="flex items-center gap-3 mb-2">
              <i class="fa-solid fa-lock text-orange-500"></i>
              <h3 class="text-lg font-black text-white uppercase tracking-tight">Account Security</h3>
            </div>

            <ng-container *ngIf="hasPasswordAccount(); else googleAccountNote">
              <p class="text-slate-400 text-sm mb-5">You signed up with email and password. To change your password we email you a verification code first, then ask for your current password and your new one.</p>

              <button *ngIf="!showChangePassword()" type="button" (click)="showChangePassword.set(true)" class="px-6 py-3 bg-orange-600 hover:bg-orange-500 text-white transition-all rounded-full text-xs font-bold uppercase tracking-widest">
                Change Password
              </button>

              <div *ngIf="showChangePassword()" class="flex flex-col gap-3">
                <button type="button" (click)="requestChangeCode()" [disabled]="cpSending()" class="px-5 py-3 bg-white/10 hover:bg-white/20 disabled:opacity-50 text-white transition-all rounded-lg text-xs font-bold uppercase tracking-widest">
                  {{ cpSending() ? 'Sending...' : (cpCodeSent() ? 'Resend Verification Code' : 'Email Me a Verification Code') }}
                </button>
                <p *ngIf="cpCodeSent()" class="text-xs text-emerald-400 font-bold">Code sent to {{ api.currentUser()?.email }}. It expires in 15 minutes.</p>

                <label for="cp-current" class="block text-left text-[11px] font-bold uppercase tracking-widest text-white/50 mb-1">Current password</label>
                <input id="cp-current" type="password" [(ngModel)]="cpCurrent" placeholder="Current password" autocomplete="current-password"
                       class="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-orange-500">
                <label for="cp-code" class="block text-left text-[11px] font-bold uppercase tracking-widest text-white/50 mb-1 mt-3">Verification code from email</label>
                <input id="cp-code" type="text" [(ngModel)]="cpCode" placeholder="6-digit code from email" maxlength="6" inputmode="numeric" autocomplete="one-time-code"
                       class="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-orange-500 tracking-[0.3em]">
                <label for="cp-new" class="block text-left text-[11px] font-bold uppercase tracking-widest text-white/50 mb-1 mt-3">New password (at least 6 characters)</label>
                <input id="cp-new" type="password" [(ngModel)]="cpNew" placeholder="New password (at least 6 characters)" autocomplete="new-password"
                       class="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-orange-500">
                <label for="cp-confirm" class="block text-left text-[11px] font-bold uppercase tracking-widest text-white/50 mb-1 mt-3">Confirm new password</label>
                <input id="cp-confirm" type="password" [(ngModel)]="cpConfirm" placeholder="Confirm new password" autocomplete="new-password"
                       class="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-orange-500">

                <div *ngIf="cpError()" class="text-xs text-red-400 font-bold">{{ cpError() }}</div>
                <div *ngIf="cpSuccess()" class="text-xs text-emerald-400 font-bold">{{ cpSuccess() }}</div>

                <div class="flex gap-3 mt-1">
                  <button type="button" (click)="confirmChangePassword()" [disabled]="cpSubmitting()" class="px-6 py-3 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white transition-all rounded-full text-xs font-bold uppercase tracking-widest">
                    {{ cpSubmitting() ? 'Updating...' : 'Update Password' }}
                  </button>
                  <button type="button" (click)="cancelChangePassword()" class="px-6 py-3 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 transition-all rounded-full text-xs font-bold uppercase tracking-widest">
                    Cancel
                  </button>
                </div>
              </div>
            </ng-container>

            <ng-template #googleAccountNote>
              <p class="text-slate-400 text-sm">You sign in with Google, so there is no Phoenix Websites AI password to change. Manage your password in your Google account.</p>
            </ng-template>
          </div>

          <!-- ADD TO YOUR WEBSITE (post-purchase add-ons) -->
          <app-addons-card *ngIf="api.currentUser()"></app-addons-card>

          <!-- REFER A BUSINESS (personal referral code and stats) -->
          <app-referral-card *ngIf="api.currentUser()"></app-referral-card>

          <!-- SITE PHOENIXES (OWNER ONLY) -->
          <div *ngIf="isOwner()" class="bg-white/5 border border-white/10 rounded-2xl p-6 sm:p-8 backdrop-blur-sm mb-12 text-left max-w-lg mx-auto">
            <div class="flex items-center gap-3 mb-2">
              <i class="fa-solid fa-fire text-orange-500"></i>
              <h3 class="text-lg font-black text-white uppercase tracking-tight">Site Phoenixes</h3>
            </div>
            <p class="text-slate-400 text-sm mb-5">The animated phoenixes in the background of the site, for every visitor on every device. This switch is only on your admin account, and it is off by default, so the phoenixes show for no one until you turn them on.</p>
            <div class="flex items-center justify-between gap-4">
              <span class="text-sm font-bold" [class.text-emerald-400]="phoenixSettings.phoenixesEnabled()" [class.text-slate-400]="!phoenixSettings.phoenixesEnabled()">
                {{ phoenixSettings.phoenixesEnabled() ? 'On for everyone' : 'Off for everyone' }}
              </span>
              <button type="button" role="switch" [attr.aria-checked]="phoenixSettings.phoenixesEnabled()"
                      (click)="phoenixSettings.setPhoenixesEnabled(!phoenixSettings.phoenixesEnabled())"
                      [disabled]="phoenixSettings.phoenixesSaving()"
                      class="relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors disabled:opacity-50"
                      [class.bg-emerald-500]="phoenixSettings.phoenixesEnabled()"
                      [class.bg-white/15]="!phoenixSettings.phoenixesEnabled()">
                <span class="inline-block h-6 w-6 transform rounded-full bg-white transition-transform"
                      [class.translate-x-7]="phoenixSettings.phoenixesEnabled()"
                      [class.translate-x-1]="!phoenixSettings.phoenixesEnabled()"></span>
              </button>
            </div>
            <p *ngIf="phoenixSettings.phoenixesError()" class="text-xs text-red-400 font-bold mt-3">{{ phoenixSettings.phoenixesError() }}</p>
          </div>

          <!-- EVERYDAY DEAL (OWNER ONLY) -->
          <div *ngIf="isOwner()" class="bg-white/5 border border-white/10 rounded-2xl p-6 sm:p-8 backdrop-blur-sm mb-12 text-left max-w-lg mx-auto">
            <div class="flex items-center gap-3 mb-2">
              <i class="fa-solid fa-tag text-orange-500"></i>
              <h3 class="text-lg font-black text-white uppercase tracking-tight">Everyday Deal</h3>
            </div>
            <p class="text-slate-400 text-sm mb-5">The discount that runs when no seasonal deal is active. Set it to 0 and there is no everyday deal at all: no discount, and nothing about a deal shows anywhere. Any percentage you set becomes the deal. Seasonal deals still take over on their own dates.</p>
            <div class="flex items-center justify-between gap-4">
              <span class="text-sm font-bold" [class.text-emerald-400]="phoenixSettings.everydayDealPercent() > 0" [class.text-slate-400]="phoenixSettings.everydayDealPercent() === 0">
                {{ phoenixSettings.everydayDealPercent() > 0 ? phoenixSettings.everydayDealPercent() + '% off' : 'Off (0%)' }}
              </span>
              <div class="flex items-center gap-2">
                <input #everydayDealInput type="number" min="0" max="100" step="1" inputmode="numeric"
                       [value]="phoenixSettings.everydayDealPercent()"
                       aria-label="Everyday deal percentage"
                       class="w-20 bg-black/40 border border-white/15 rounded-lg px-3 py-2 text-white text-sm font-bold text-right focus:outline-none focus:border-orange-500/60">
                <span class="text-slate-400 text-sm font-bold">%</span>
                <button type="button"
                        (click)="phoenixSettings.setEverydayDealPercent(everydayDealInput.valueAsNumber)"
                        [disabled]="phoenixSettings.everydaySaving()"
                        class="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-black uppercase tracking-widest transition-colors disabled:opacity-50">
                  {{ phoenixSettings.everydaySaving() ? 'Saving' : 'Save' }}
                </button>
              </div>
            </div>
            <p *ngIf="phoenixSettings.everydayError()" class="text-xs text-red-400 font-bold mt-3">{{ phoenixSettings.everydayError() }}</p>
          </div>

          <!-- AD VIDEO (OWNER ONLY) -->
          <div *ngIf="isOwner()" class="bg-white/5 border border-white/10 rounded-2xl p-6 sm:p-8 backdrop-blur-sm mb-12 text-left max-w-lg mx-auto">
            <div class="flex items-center gap-3 mb-2">
              <i class="fa-solid fa-clapperboard text-orange-500"></i>
              <h3 class="text-lg font-black text-white uppercase tracking-tight">Ad Video</h3>
            </div>
            <p class="text-slate-400 text-sm mb-5">The 31-second Phoenix Websites AI ad, playing in the video slot of the homepage "How I Build" section. It is on by default. When it is on, it takes the slot even if the How I Build video below is also on.</p>
            <div class="flex items-center justify-between gap-4">
              <span class="text-sm font-bold" [class.text-emerald-400]="phoenixSettings.adVideoEnabled()" [class.text-slate-400]="!phoenixSettings.adVideoEnabled()">
                {{ phoenixSettings.adVideoEnabled() ? 'On for everyone' : 'Off for everyone' }}
              </span>
              <button type="button" role="switch" [attr.aria-checked]="phoenixSettings.adVideoEnabled()"
                      (click)="phoenixSettings.setAdVideoEnabled(!phoenixSettings.adVideoEnabled())"
                      [disabled]="phoenixSettings.adVideoSaving()"
                      class="relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors disabled:opacity-50"
                      [class.bg-emerald-500]="phoenixSettings.adVideoEnabled()"
                      [class.bg-white/15]="!phoenixSettings.adVideoEnabled()">
                <span class="inline-block h-6 w-6 transform rounded-full bg-white transition-transform"
                      [class.translate-x-7]="phoenixSettings.adVideoEnabled()"
                      [class.translate-x-1]="!phoenixSettings.adVideoEnabled()"></span>
              </button>
            </div>
            <p *ngIf="phoenixSettings.adVideoError()" class="text-xs text-red-400 font-bold mt-3">{{ phoenixSettings.adVideoError() }}</p>
          </div>

          <!-- HOW I BUILD VIDEO (OWNER ONLY) -->
          <div *ngIf="isOwner()" class="bg-white/5 border border-white/10 rounded-2xl p-6 sm:p-8 backdrop-blur-sm mb-12 text-left max-w-lg mx-auto">
            <div class="flex items-center gap-3 mb-2">
              <i class="fa-solid fa-video text-orange-500"></i>
              <h3 class="text-lg font-black text-white uppercase tracking-tight">How I Build Video</h3>
            </div>
            <p class="text-slate-400 text-sm mb-5">Carter's talking "How I Build" video on the homepage, the full build from start to finish. It is off by default, and it only shows when the Ad Video switch above is off. Turn both off and the section shows no video at all.</p>
            <div class="flex items-center justify-between gap-4">
              <span class="text-sm font-bold" [class.text-emerald-400]="phoenixSettings.howIBuildVideoEnabled()" [class.text-slate-400]="!phoenixSettings.howIBuildVideoEnabled()">
                {{ phoenixSettings.howIBuildVideoEnabled() ? 'On for everyone' : 'Off for everyone' }}
              </span>
              <button type="button" role="switch" [attr.aria-checked]="phoenixSettings.howIBuildVideoEnabled()"
                      (click)="phoenixSettings.setHowIBuildVideoEnabled(!phoenixSettings.howIBuildVideoEnabled())"
                      [disabled]="phoenixSettings.howIBuildVideoSaving()"
                      class="relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors disabled:opacity-50"
                      [class.bg-emerald-500]="phoenixSettings.howIBuildVideoEnabled()"
                      [class.bg-white/15]="!phoenixSettings.howIBuildVideoEnabled()">
                <span class="inline-block h-6 w-6 transform rounded-full bg-white transition-transform"
                      [class.translate-x-7]="phoenixSettings.howIBuildVideoEnabled()"
                      [class.translate-x-1]="!phoenixSettings.howIBuildVideoEnabled()"></span>
              </button>
            </div>
            <p *ngIf="phoenixSettings.howIBuildVideoError()" class="text-xs text-red-400 font-bold mt-3">{{ phoenixSettings.howIBuildVideoError() }}</p>
          </div>

          <button *ngIf="api.currentUser()" (click)="logout()" class="text-slate-500 hover:text-red-400 transition-colors text-xs font-bold uppercase tracking-widest mt-12 block mx-auto">
            Sign Out
          </button>
        </ng-container>

      </div>
    </section>

    <!-- Cancellation & Ownership Modal -->
    <div *ngIf="showCancelModal()" class="fixed inset-0 z-[200] overflow-y-auto">
      <div class="flex min-h-full items-center justify-center p-4 sm:p-6 relative">
        <div class="fixed inset-0 bg-[#020205]/95 backdrop-blur-3xl" (click)="closeCancelModal()"></div>
        <div class="glass-card !bg-[#050505] max-w-[600px] w-full z-10 p-6 sm:p-12 border-red-500/20 relative">
        
        <button (click)="closeCancelModal()" class="absolute top-4 right-4 sm:top-8 sm:right-8 text-white/20 hover:text-white transition-all">
          <i class="fa-solid fa-xmark text-xl"></i>
        </button>

        <header class="mb-10">
          <h2 class="text-3xl font-black uppercase tracking-tighter mb-4 text-white">Manage <span class="text-red-500">Service</span></h2>
          <div class="text-xs font-bold uppercase tracking-[0.2em] text-slate-400 space-y-2">
            
            <p *ngIf="cancelQuote()?.isFreeOrder" class="text-green-400 bg-green-500/10 inline-block px-4 py-2 rounded-lg border border-green-500/20"><i class="fa-solid fa-gift mr-1"></i> Free Promotional Order</p>
            
            <p *ngIf="cancelQuote()?.isOneTimePurchase && !cancelQuote()?.isFreeOrder" class="text-blue-400 bg-blue-500/10 inline-block px-4 py-2 rounded-lg border border-blue-500/20"><i class="fa-solid fa-crown mr-1"></i> Ownership Unlocked</p>

            <p *ngIf="cancelQuote()?.windowStatus === 'in-window' && !cancelQuote()?.isFreeOrder" class="text-green-500 bg-green-500/10 inline-block px-4 py-2 rounded-lg border border-green-500/20"><i class="fa-solid fa-check-circle mr-1"></i> Eligible for 60-30 Day Notice Window (No Penalty)</p>
            
            <p *ngIf="cancelQuote()?.windowStatus === 'too-early'" class="text-orange-500 bg-orange-500/10 inline-block px-4 py-2 rounded-lg border border-orange-500/20"><i class="fa-solid fa-clock mr-1"></i> {{ cancelQuote()?.monthsLeft }} Months Remaining in Contract</p>
            
            <div *ngIf="cancelQuote()?.windowStatus === 'too-late'" class="text-red-500 bg-red-500/10 p-4 rounded-lg border border-red-500/20 text-left">
              <p><i class="fa-solid fa-triangle-exclamation mr-1"></i> Notice Window Missed</p>
              <p class="text-[9px] mt-2 text-red-400/80 normal-case tracking-normal">You are within 30 days of auto-renewal. Cancellations require 30-60 days notice. An automatic 6-month penalty applies.</p>
            </div>
          </div>
        </header>

        <div *ngIf="loadingQuote()" class="py-8 max-w-2xl mx-auto text-left">
          <app-skeleton variant="lines" [count]="4"></app-skeleton>
        </div>

        <!-- FREE ORDER STATE (100% discount promotional orders) -->
        <div *ngIf="!loadingQuote() && cancelQuote()?.isFreeOrder" class="space-y-6">
          <div class="border border-green-500/30 bg-green-500/5 rounded-2xl p-6 relative overflow-hidden">
            <div class="absolute top-0 right-0 bg-green-600 text-white text-[8px] font-black uppercase tracking-[0.2em] px-3 py-1 rounded-bl-lg">Free Order</div>
            <h3 class="text-xl font-black text-white mb-2">{{ cancelQuote()?.projectName || 'Free Promotional Order' }}</h3>
            <p class="text-sm text-slate-400 mb-4 leading-relaxed">{{ cancelQuote()?.message || 'This is a free promotional order with no subscription fees or termination costs.' }}</p>
            
            <div class="bg-white/5 border border-white/10 rounded-lg p-4 mb-6">
              <div class="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span class="text-slate-500 text-xs uppercase tracking-wider">Status</span>
                  <p class="text-green-400 font-bold">{{ cancelQuote()?.status || 'Active' }}</p>
                </div>
                <div>
                  <span class="text-slate-500 text-xs uppercase tracking-wider">Fees</span>
                  <p class="text-white font-bold">$0</p>
                </div>
              </div>
            </div>
            
            <p class="text-xs text-slate-500 mb-6">No monthly billing, no termination fees, and no buyout required for this promotional order.</p>
            
            <button (click)="closeCancelModal()" class="w-full py-4 bg-green-600 hover:bg-green-500 text-white font-black uppercase tracking-widest text-xs rounded-xl transition-colors">
              Return to Dashboard
            </button>
          </div>
        </div>

        <!-- TIER 1 OUTRIGHT OWNERSHIP STATE -->
        <div *ngIf="!loadingQuote() && cancelQuote()?.isOneTimePurchase && !cancelQuote()?.isFreeOrder" class="space-y-6">
          <div class="border border-blue-500/30 bg-blue-500/5 rounded-2xl p-6 relative overflow-hidden">
            <h3 class="text-xl font-black text-white mb-2">Outright Ownership</h3>
            <p class="text-sm text-slate-400 mb-6 leading-relaxed">You have fully purchased and own the rights to your custom website infrastructure. There are no monthly subscriptions, buyout fees, or early termination penalties to worry about.</p>
            
            <button (click)="closeCancelModal()" class="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white font-black uppercase tracking-widest text-xs rounded-xl transition-colors">
              Return to Dashboard
            </button>
          </div>
        </div>

        <div *ngIf="!loadingQuote() && cancelQuote() && !cancelQuote()?.isOneTimePurchase && !cancelQuote()?.isFreeOrder" class="space-y-6">
          
          <!-- OPTION A: BUYOUT -->
          <div class="border border-orange-500/30 bg-orange-500/5 rounded-2xl p-6 relative overflow-hidden group">
            <div class="absolute top-0 right-0 bg-orange-600 text-white text-[8px] font-black uppercase tracking-[0.2em] px-3 py-1 rounded-bl-lg">Recommended</div>
            <h3 class="text-xl font-black text-white mb-2">Option A: Buyout & Keep Website</h3>
            <p class="text-sm text-slate-400 mb-6 leading-relaxed">Pay the 50% website buyout fee to retain full ownership and hosting rights of your custom infrastructure. <span *ngIf="cancelQuote()!.earlyTerminationFee > 0">Includes early termination fee.</span></p>
            
            <div class="flex items-center justify-between mb-6 pb-6 border-b border-white/5">
              <span class="text-xs font-bold uppercase tracking-widest text-slate-500">Total Due</span>
              <span class="text-2xl font-black text-white">{{ cancelQuote()!.totalBuyoutCost | currency }}</span>
            </div>

            <button (click)="processCancellation('buyout')" [disabled]="checkoutLoading()" class="w-full py-4 bg-orange-600 hover:bg-orange-500 text-white font-black uppercase tracking-widest text-xs rounded-xl transition-colors disabled:opacity-50">
              {{ checkoutLoading() ? 'Processing...' : 'Pay & Retain Ownership' }}
            </button>
          </div>

          <!-- OPTION B: SURRENDER -->
          <div class="border border-white/10 bg-white/5 rounded-2xl p-6">
            <h3 class="text-xl font-black text-white mb-2">Option B: Terminate & Surrender</h3>
            <p class="text-sm text-slate-400 mb-6 leading-relaxed">Cancel your service agreement completely. You will instantly lose all access to and ownership of your website and its data.</p>
            
            <div class="flex items-center justify-between mb-6 pb-6 border-b border-white/5">
              <span class="text-xs font-bold uppercase tracking-widest text-slate-500">Early Termination Fee</span>
              <span class="text-2xl font-black text-white">{{ cancelQuote()!.earlyTerminationFee | currency }}</span>
            </div>

            <button (click)="processCancellation('cancel')" [disabled]="checkoutLoading()" class="w-full py-4 border border-red-500/20 hover:bg-red-500/10 text-red-400 font-black uppercase tracking-widest text-xs rounded-xl transition-all disabled:opacity-50">
              {{ checkoutLoading() ? 'Processing...' : (cancelQuote()!.windowStatus === 'in-window' ? 'Confirm Free Cancellation' : 'Pay & Surrender Assets') }}
            </button>
          </div>

        </div>

      </div>
    </div>
  `
})
export class DashboardComponent implements OnInit {
  api = inject(ApiService);
  phoenixSettings = inject(PhoenixSettingsService);
  isOwner = computed(() => !!this.api.currentUser()?.isOwner);
  route = inject(ActivatedRoute);
  router = inject(Router);

  isSuccess = signal(false);
  isCancellationSuccess = signal(false);
  apiUrl = environment.apiUrl;

  showCancelModal = signal(false);
  loadingQuote = signal(false);
  checkoutLoading = signal(false);
  cancelQuote = signal<any>(null);
  downloadingPdfId = signal<string | null>(null);

  contracts = signal<any[]>([]);
  loadingContracts = signal(true);

  // Change password (email/password accounts only; verified by emailed code)
  showChangePassword = signal(false);
  cpSending = signal(false);
  cpCodeSent = signal(false);
  cpSubmitting = signal(false);
  cpError = signal<string | null>(null);
  cpSuccess = signal<string | null>(null);
  cpCurrent = '';
  cpCode = '';
  cpNew = '';
  cpConfirm = '';

  hasPasswordAccount(): boolean {
    const u: any = this.api.currentUser();
    if (!u) return false;
    return !!(u.hasPassword ?? u.password);
  }

  requestChangeCode() {
    this.cpError.set(null);
    this.cpSuccess.set(null);
    this.cpSending.set(true);
    this.api.post<any>('auth/change-password/request-code', {}).subscribe({
      next: () => {
        this.cpSending.set(false);
        this.cpCodeSent.set(true);
      },
      error: (err) => {
        this.cpSending.set(false);
        this.cpError.set(err?.error?.error || 'Could not send the verification code. Please try again.');
      }
    });
  }

  confirmChangePassword() {
    this.cpError.set(null);
    this.cpSuccess.set(null);
    if (!this.cpCode || this.cpCode.trim().length !== 6) {
      this.cpError.set('Enter the 6-digit code from your email.');
      return;
    }
    if (!this.cpCurrent) {
      this.cpError.set('Enter your current password.');
      return;
    }
    if (!this.cpNew || this.cpNew.length < 6) {
      this.cpError.set('New password must be at least 6 characters long.');
      return;
    }
    if (this.cpNew !== this.cpConfirm) {
      this.cpError.set('New password and confirmation do not match.');
      return;
    }
    this.cpSubmitting.set(true);
    this.api.post<any>('auth/change-password/confirm', {
      code: this.cpCode.trim(),
      currentPassword: this.cpCurrent,
      newPassword: this.cpNew
    }).subscribe({
      next: () => {
        this.cpSubmitting.set(false);
        this.cpSuccess.set('Password changed successfully. A confirmation email is on its way.');
        this.cpCurrent = '';
        this.cpCode = '';
        this.cpNew = '';
        this.cpConfirm = '';
        this.cpCodeSent.set(false);
      },
      error: (err) => {
        this.cpSubmitting.set(false);
        this.cpError.set(err?.error?.error || 'Could not change your password. Please try again.');
      }
    });
  }

  cancelChangePassword() {
    this.showChangePassword.set(false);
    this.cpError.set(null);
    this.cpSuccess.set(null);
    this.cpCodeSent.set(false);
    this.cpCurrent = '';
    this.cpCode = '';
    this.cpNew = '';
    this.cpConfirm = '';
  }

  groupBuyEntries = signal<any[]>([]);

  gbMoney(cents: number | null | undefined): string {
    return `$${(((cents || 0) / 100)).toFixed(0)}`;
  }

  constructor() {
    effect(() => {
      if (this.api.currentUser()) {
        this.fetchContracts();
        this.fetchGroupBuys();
      }
    });
  }

  fetchGroupBuys() {
    this.api.get<any>('group-buy/mine').subscribe({
      next: (res) => this.groupBuyEntries.set((res?.entries || []).filter((e: any) => e.status !== 'cancelled_by_buyer')),
      error: () => {}
    });
  }

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      if (params['success'] === 'true') {
        this.isSuccess.set(true);
      }
      if (params['cancellation_success'] === 'true') {
        this.isCancellationSuccess.set(true);
      }
    });
  }

  fetchContracts() {
    // We will fetch contracts, then reviews, and merge them
    this.api.get<any[]>('auth/contracts').subscribe({
      next: (res) => {
        const rawContracts = res;
        this.api.get<any[]>('reviews/status').subscribe({
          next: (reviewStatuses) => {
            const merged = rawContracts.map(c => {
              const reviewInfo = reviewStatuses.find(r => r.contractId === c._id);
              return { ...c, reviewInfo };
            });
            this.contracts.set(merged);
            this.loadingContracts.set(false);
          },
          error: () => {
            // fallback
            this.contracts.set(rawContracts);
            this.loadingContracts.set(false);
          }
        });
      },
      error: (err) => {
        console.error('Failed to load contracts', err);
        this.loadingContracts.set(false);
      }
    });
  }

  goToReview(contract?: any) {
    // Land on the specific contract's review, not whichever unreviewed
    // contract happens to be first in the carousel (Dec 23, 2026).
    if (contract?._id) {
      this.router.navigate(['/leave-review'], { queryParams: { contractId: contract._id } });
    } else {
      this.router.navigate(['/leave-review']);
    }
  }

  dismissLowRating(reviewId: string) {
    if (!reviewId) return;
    this.api.patch<any>(`reviews/${reviewId}/dismiss`, {}).subscribe({
      next: () => {
        // update locally
        this.contracts.update(arr => arr.map(c => {
          if (c.reviewInfo && c.reviewInfo.reviewId === reviewId) {
            c.reviewInfo.dismissedLowRating = true;
          }
          return c;
        }));
      },
      error: (err: any) => console.error('Failed to dismiss', err)
    });
  }

  downloadPDF(event: Event, contractId: string) {
    event.preventDefault();
    if (this.downloadingPdfId()) return;
    this.downloadingPdfId.set(contractId);

    this.api.download(`auth/contract/pdf/${contractId}`).subscribe({
      next: (blob: any) => {
        if (blob.type === 'application/json') {
          alert('PDF not available for this contract.');
          this.downloadingPdfId.set(null);
          return;
        }
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Phoenix_Contract_${contractId}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        this.downloadingPdfId.set(null);
      },
      error: (err) => {
        console.error('Download failed', err);
        alert('Failed to download PDF. Please try again from a desktop computer, or check your email for the attached copy.');
        this.downloadingPdfId.set(null);
      }
    });
  }

  openCancelModal(contractId: string) {
    const user = this.api.currentUser();
    if (!user) return;

    this.showCancelModal.set(true);
    this.loadingQuote.set(true);

    this.api.get<any>(`stripe/cancellation-quote/${contractId}`).subscribe({
      next: (res) => {
        this.cancelQuote.set(res);
        this.loadingQuote.set(false);
      },
      error: (err) => {
        this.loadingQuote.set(false);
        console.error(err);
        alert('Could not fetch cancellation details. Do you have an active subscription?');
        this.closeCancelModal();
      }
    });
  }

  closeCancelModal() {
    this.showCancelModal.set(false);
    this.cancelQuote.set(null);
  }

  processCancellation(type: 'buyout' | 'cancel') {
    this.checkoutLoading.set(true);
    const quote = this.cancelQuote();
    const amount = type === 'buyout' ? quote.totalBuyoutCost : quote.earlyTerminationFee;

    this.api.post<any>('stripe/checkout-cancellation', {
      email: this.api.currentUser()?.email,
      type,
      amount,
      subscriptionId: quote.subscriptionId
    }).subscribe({
      next: (res) => {
        if (res.zeroDollar) {
          window.location.reload();
        } else if (res.url) {
          window.location.href = res.url;
        }
      },
      error: (err) => {
        this.checkoutLoading.set(false);
        console.error(err);
        alert('Failed to initialize secure checkout.');
      }
    });
  }

  logout() {
    this.api.logout();
    window.location.href = '/home';
  }
}
