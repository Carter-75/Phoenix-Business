import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService, CartItem } from '../services/api.service';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="min-h-screen pt-32 pb-20 px-6">
      <div class="max-w-2xl mx-auto">

        <!-- Back Button -->
        <button (click)="goBack()" class="mb-8 flex items-center gap-2 text-xs font-black uppercase tracking-widest text-white/40 hover:text-white transition-colors cursor-pointer py-3 px-4 -ml-4 rounded-lg hover:bg-white/5">
          ← Back
        </button>

        <!-- Header -->
        <h1 class="text-4xl font-black uppercase tracking-tight mb-2">Checkout Review</h1>
        <p class="text-white/40 text-sm mb-10">Review your items before proceeding to payment.</p>

        <!-- Empty Cart -->
        <div *ngIf="cartItems().length === 0" class="text-center py-20">
          <p class="mb-4 opacity-30"><i class="fa-solid fa-cart-shopping text-5xl text-white" aria-hidden="true"></i></p>
          <p class="text-white/40 text-lg mb-4">Your cart is empty</p>
          <button (click)="goBack()" class="text-orange-400 text-sm font-bold uppercase tracking-widest hover:text-orange-300 transition-colors">
            Browse Services
          </button>
        </div>

        <!-- Cart Items -->
        <div *ngIf="cartItems().length > 0" class="space-y-4 mb-8">
          <div *ngFor="let item of cartItems(); let i = index"
               class="flex items-center justify-between p-5 rounded-2xl bg-white/[0.03] border border-white/10 hover:border-white/15 transition-all">
            <div class="flex-1 min-w-0">
              <!-- Data block -->
              <ng-container *ngIf="item.type !== 'service'">
                <p class="font-bold text-white text-sm">{{ item.blockLabel || 'Data Block' }}</p>
                <p class="text-[10px] uppercase tracking-widest text-white/30 font-bold mt-1">
                  {{ item.totalRecords || (item.recordIds?.length || 0) }} records
                </p>
              </ng-container>
              <!-- Service tier -->
              <ng-container *ngIf="item.type === 'service'">
                <p class="font-bold text-white text-sm">{{ item.tierName || 'Service Plan' }}</p>
                <p class="text-[10px] uppercase tracking-widest text-white/30 font-bold mt-1" *ngIf="item.monthlyPrice">
                  {{ monthlyTotal() | currency }} / month after the 30-day subscription trial
                </p>
                <p class="text-[10px] uppercase tracking-widest text-white/30 font-bold mt-1" *ngIf="!item.monthlyPrice">
                  Service Plan
                </p>
              </ng-container>
            </div>
            <div class="flex items-center gap-4 ml-4">
              <span class="text-xl font-black text-orange-500" *ngIf="item.price">{{ subtotal() | currency }} setup</span>
              <span class="text-xl font-black text-orange-500" *ngIf="!item.price && item.type !== 'service'">\${{ dataBlockPrice }}</span>
              <button (click)="removeItem(i)" aria-label="Remove item" class="w-8 h-8 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 hover:text-red-300 transition-all text-xs flex items-center justify-center cursor-pointer">
                ✕
              </button>
            </div>
          </div>
        </div>

        <!-- Discount Code Section -->
        <div *ngIf="cartItems().length > 0" class="rounded-2xl bg-white/[0.03] border border-white/10 p-6 mb-8">
          <label for="checkout-discount" class="block text-[10px] font-black uppercase tracking-widest text-white/30 mb-3">Discount / Access Code (Optional)</label>
          
          <!-- Applied discount -->
          <div *ngIf="appliedDiscount()" class="flex items-center justify-between p-4 rounded-xl bg-green-500/10 border border-green-500/20">
            <div class="flex items-center gap-3">
              <span class="text-green-400 text-lg">✓</span>
              <div>
                <p class="text-green-400 font-bold text-xs uppercase tracking-widest">{{ appliedDiscount()!.code }}</p>
                <p class="text-green-400/60 text-[10px]">{{ appliedDiscount()!.percentage }}% off applied</p>
              </div>
            </div>
            <button (click)="removeDiscount()" class="text-green-400/50 hover:text-red-400 text-xs transition-colors cursor-pointer">Remove</button>
          </div>

          <!-- Welcome discount, applied automatically (no code exists for the customer to see or type) -->
          <div *ngIf="!appliedDiscount() && welcomeAuto()" class="flex items-center justify-between p-4 rounded-xl bg-green-500/10 border border-green-500/20">
            <div class="flex items-center gap-3">
              <span class="text-green-400 text-lg">✓</span>
              <div>
                <p class="text-green-400 font-bold text-xs uppercase tracking-widest">Welcome discount</p>
                <p class="text-green-400/60 text-[10px]">{{ welcomeAuto()!.percent }}% off, applied automatically. It is on your account, no code needed.</p>
              </div>
            </div>
            <button (click)="welcomeAuto.set(null)" class="text-green-400/50 hover:text-red-400 text-xs transition-colors cursor-pointer">Use a code instead</button>
          </div>

          <!-- Discount input -->
          <div *ngIf="!appliedDiscount() && !welcomeAuto()" class="flex gap-3">
            <input id="checkout-discount" [(ngModel)]="discountInput" 
                   (keydown.enter)="applyDiscount()"
                   placeholder="Enter code" 
                   class="flex-1 px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-white text-sm font-semibold uppercase tracking-widest outline-none focus:border-orange-500/40 transition-colors"
                   [disabled]="discountLoading()" />
            <button (click)="applyDiscount()" 
                    [disabled]="discountLoading()"
                    class="px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-[10px] font-black uppercase tracking-widest transition-all disabled:opacity-50 cursor-pointer">
              {{ discountLoading() ? '...' : 'Apply' }}
            </button>
          </div>
          <p *ngIf="discountError()" class="text-red-400 text-xs mt-2">{{ discountError() }}</p>
        </div>

        <!-- Total + Pay -->
        <div *ngIf="cartItems().length > 0" class="rounded-2xl bg-white/[0.03] border border-white/10 p-6">
          <div class="space-y-3 mb-6">
            <div class="flex items-center justify-between text-xs text-white/50 uppercase tracking-wider font-semibold">
              <span>Setup Subtotal</span>
              <span class="font-mono text-white/70">{{ subtotal() | currency }}</span>
            </div>

            <!-- Coupon Reduction Line Item -->
            <div *ngIf="(appliedDiscount() || welcomeAuto()) && couponSavings() > 0" class="flex items-center justify-between text-xs text-emerald-400 font-bold">
              <span>{{ savingsLabel() }}:</span>
              <span class="font-mono text-emerald-400">-{{ couponSavings() | currency }}</span>
            </div>

            <div class="pt-3 border-t border-white/10 flex items-center justify-between">
              <span class="text-white/70 font-bold text-sm uppercase tracking-widest">Setup due today</span>
              <div class="text-right">
                <span *ngIf="(appliedDiscount() || welcomeAuto()) && couponSavings() > 0" class="text-white/30 line-through text-base mr-3">{{ subtotal() | currency }}</span>
                <span class="text-3xl font-black text-white">{{ finalTotal() | currency }}</span>
              </div>
            </div>
          </div>

          <!-- Monthly Recurring Care with Coupon Reduction -->
          <div class="p-4 rounded-xl bg-black/40 border border-white/5 mb-6 space-y-1.5 text-xs">
            <div class="flex justify-between items-center text-white/70">
              <span>Monthly Recurring Cloud Care:</span>
              <span class="text-white font-mono font-bold">{{ monthlyTotal() | currency }}/mo</span>
            </div>
            <div *ngIf="(appliedDiscount() || welcomeAuto()) && monthlyCouponSavings() > 0" class="flex justify-between items-center text-emerald-400 font-bold">
              <span>{{ monthlySavingsLabel() }}:</span>
              <span class="font-mono">-{{ monthlyCouponSavings() | currency }}/mo</span>
            </div>
            <p class="text-[11px] text-white/50 pt-1">First monthly payment due after 30-day deferred trial. 12-month initial commitment.</p>
          </div>
          <p *ngIf="cartItems().length !== 1" class="text-orange-400 mb-4">Check out one website plan at a time. Remove extra plans before continuing.</p>
          <p class="text-sm text-white/70 mb-4">Non-renewal notice is due 60 to 30 days before expiry. Earlier cancellation costs 50% of the remaining current term. Later notice also adds 50% of the next 12-month term. The trial does not waive these fees.</p>
          <label class="flex gap-3 text-sm text-white/80 mb-6">
            <input type="checkbox" [(ngModel)]="acceptedContract" />
            <span>I have read and accept the <a routerLink="/terms" target="_blank" class="underline">service terms</a>, <a routerLink="/privacy" target="_blank" class="underline">privacy policy</a> and <a routerLink="/refunds" target="_blank" class="underline">refund policy</a>, including the recurring charge, 12-month commitment, renewal and cancellation terms.</span>
          </label>
          <p *ngIf="pricingError()" class="text-red-400 mb-4">{{ pricingError() }}</p>
          <button (click)="proceedToPayment()" 
                  [disabled]="paymentLoading() || !pricing() || !acceptedContract || cartItems().length !== 1"
                  class="w-full py-4 rounded-2xl bg-gradient-to-r from-orange-600 to-red-600 text-white font-black uppercase tracking-widest text-sm hover:shadow-[0_8px_30px_rgba(234,88,12,0.4)] hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">
            {{ paymentLoading() ? 'Processing...' : 'Continue to secure payment' }}
          </button>
        </div>

      </div>
    </div>
  `
})
export class CheckoutComponent implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);

  cartItems = computed(() => this.api.dataCart());
  appliedDiscount = computed(() => this.api.appliedDiscount());

  dataBlockPrice = 137; // Default, can be overridden
  discountInput = '';
  // The signed-in account's welcome discount, fetched on load and
  // applied to the shown totals automatically. The server applies the
  // real coupon at checkout; the code is never shown to the customer.
  welcomeAuto = signal<{ percent: number } | null>(null);
  discountLoading = signal(false);
  discountError = signal<string | null>(null);
  paymentLoading = signal(false);

  acceptedContract = false;
  pricing = signal<any>(null);
  pricingError = signal('');
  private amount(kind: 'setup' | 'monthly', extra = true): number {
    const config = this.pricing();
    if (!config) return 0;
    const percent = Math.min(100, (config.discountPercentage || 0) + (extra ? (this.appliedDiscount()?.percentage || this.welcomeAuto()?.percent || 0) : 0));
    return this.cartItems().reduce((total, item) => total + Math.round((config.basePrices[item.tierId + '_' + kind] || 0) * (1 - percent / 100)), 0) / 100;
  }
  subtotal = computed(() => this.amount('setup', false));
  finalTotal = computed(() => this.amount('setup'));
  couponSavings = computed(() => Math.max(0, Math.round((this.subtotal() - this.finalTotal()) * 100) / 100));

  monthlySubtotal = computed(() => this.amount('monthly', false));
  monthlyTotal = computed(() => this.amount('monthly'));
  monthlyCouponSavings = computed(() => Math.max(0, Math.round((this.monthlySubtotal() - this.monthlyTotal()) * 100) / 100));

  ngOnInit() {
    // Fetch dynamic pricing
    this.api.get<any>('stripe/pricing').subscribe({
      next: (data) => {
        this.pricing.set(data);
      },
      error: () => this.pricingError.set("Current prices could not be loaded. Reload before paying.")
    });

    const savedDiscount = this.appliedDiscount();
    if (savedDiscount) {
      this.api.post<any>('stripe/validate-discount', { code: savedDiscount.code, email: this.api.currentUser()?.email }).subscribe({
        error: () => {
          this.api.setDiscount(null);
        }
      });
    } else if (this.api.currentUser()) {
      this.api.get<any>('stripe/welcome-offer').subscribe({
        next: (res) => {
          if (res && res.percent) this.welcomeAuto.set({ percent: res.percent });
        },
        error: () => { /* the offer is a bonus; checkout works without it */ }
      });
    }
  }

  savingsLabel(): string {
    const d = this.appliedDiscount();
    if (d) return `Coupon Reduction (${d.code} -${d.percentage}%)`;
    return `Welcome Discount (-${this.welcomeAuto()?.percent || 0}%)`;
  }

  monthlySavingsLabel(): string {
    const d = this.appliedDiscount();
    if (d) return `Coupon Monthly Reduction (${d.code})`;
    return `Welcome Monthly Reduction (-${this.welcomeAuto()?.percent || 0}%)`;
  }

  removeItem(index: number) {
    this.api.removeCartItem(index);
  }

  applyDiscount() {
    const code = this.discountInput.trim().toUpperCase();
    if (!code) {
      this.discountError.set('Please enter a discount code first.');
      return;
    }
    this.discountLoading.set(true);
    this.discountError.set(null);

    this.api.post<any>('stripe/validate-discount', { code, email: this.api.currentUser()?.email }).subscribe({
      next: (res) => {
        if (res.valid) {
          this.api.setDiscount({ code, percentage: res.percentage });
          this.discountInput = '';
        }
        this.discountLoading.set(false);
      },
      error: (err) => {
        this.discountError.set(err.error?.error || 'Invalid code');
        this.discountLoading.set(false);
      }
    });
  }

  removeDiscount() {
    this.api.setDiscount(null);
  }

  proceedToPayment() {
    if (!this.acceptedContract || !this.pricing() || this.cartItems().length !== 1) return;
    if (!this.api.currentUser()) { this.api.loginWithGoogle('/checkout'); return; }
    this.paymentLoading.set(true);
    const user = this.api.currentUser();
    const discount = this.appliedDiscount();

    // Send ALL cart items in one unified request
    this.api.post<{ url: string }>('stripe/unified-checkout', {
      cartItems: this.cartItems(),
      email: user?.email,
      name: `${user?.firstName || ''} ${user?.lastName || ''}`.trim(),
      businessName: user?.businessName || '',
      acceptedContract: this.acceptedContract,
      contractTimestamp: new Date().toISOString(),
      discountCode: discount?.code || undefined
    }).subscribe({
      next: (res) => {
        window.open(res.url, '_blank');
        this.paymentLoading.set(false);
      },
      error: (err) => {
        this.paymentLoading.set(false);
        alert(err.error?.error || 'Failed to initialize checkout. Please try again.');
      }
    });
  }
  goBack() {
    window.history.back();
  }
}
