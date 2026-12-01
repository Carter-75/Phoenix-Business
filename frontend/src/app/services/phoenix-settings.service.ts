import { Injectable, signal, effect, inject } from '@angular/core';
import { ThemePromotionService } from './theme-promotion.service';
import { ApiService } from './api.service';

export interface PhoenixConfig {
  fire: boolean;
  ice: boolean;
  eclipse: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class PhoenixSettingsService {
  private readonly STORAGE_KEY = 'phoenix_settings_v1';
  public themePromo = inject(ThemePromotionService);
  private api = inject(ApiService);

  public fireEnabled = signal(true);
  public iceEnabled = signal(true);
  public eclipseEnabled = signal(true);

  // Master switch for ALL phoenixes, for every visitor. Stored on the
  // server (site settings) and controlled only from the owner's
  // dashboard. Defaults to OFF and stays off until the server value
  // loads, so the phoenixes never flash on for anyone by default.
  public phoenixesEnabled = signal(false);
  public phoenixesSaving = signal(false);
  public phoenixesError = signal<string | null>(null);

  // Everyday deal percentage (Carter, Dec 1, 2026): the discount that
  // runs when no dated seasonal deal is active. Stored on the server
  // (site settings), controlled only from the owner's dashboard.
  // Defaults to 0, and 0 means no everyday deal at all: no discount
  // and nothing about a deal shows. There is no separate toggle;
  // the percentage alone is the control.
  public everydayDealPercent = signal(0);
  public everydaySaving = signal(false);
  public everydayError = signal<string | null>(null);

  constructor() {
    this.loadFromStorage();
    this.loadGlobalSetting();
  }

  private loadGlobalSetting() {
    this.api.get<any>('site-settings').subscribe({
      next: (res) => {
        this.phoenixesEnabled.set(!!res?.phoenixesEnabled);
        const pct = Math.round(Number(res?.everydayDealPercent));
        this.everydayDealPercent.set(Number.isFinite(pct) ? Math.max(0, Math.min(100, pct)) : 0);
      },
      error: () => { /* stays off */ }
    });
  }

  public setEverydayDealPercent(pct: number) {
    const clean = Math.round(Number(pct));
    if (!Number.isFinite(clean) || clean < 0 || clean > 100) {
      this.everydayError.set('Enter a whole number from 0 to 100.');
      return;
    }
    this.everydaySaving.set(true);
    this.everydayError.set(null);
    this.api.patch<any>('site-settings', { everydayDealPercent: clean }).subscribe({
      next: (res) => {
        const saved = Math.round(Number(res?.everydayDealPercent));
        this.everydayDealPercent.set(Number.isFinite(saved) ? saved : clean);
        this.everydaySaving.set(false);
      },
      error: () => {
        this.everydayError.set('Could not save that setting. Try again.');
        this.everydaySaving.set(false);
        this.loadGlobalSetting();
      }
    });
  }

  public setPhoenixesEnabled(enabled: boolean) {
    this.phoenixesSaving.set(true);
    this.phoenixesError.set(null);
    this.api.patch<any>('site-settings', { phoenixesEnabled: enabled }).subscribe({
      next: (res) => {
        this.phoenixesEnabled.set(!!res?.phoenixesEnabled);
        this.phoenixesSaving.set(false);
      },
      error: () => {
        this.phoenixesError.set('Could not save that setting. Try again.');
        this.phoenixesSaving.set(false);
        this.loadGlobalSetting();
      }
    });
  }

  private loadFromStorage() {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const config: PhoenixConfig = JSON.parse(stored);
        this.fireEnabled.set(config.fire ?? true);
        this.iceEnabled.set(config.ice ?? true);
        this.eclipseEnabled.set(config.eclipse ?? true);
      }
    } catch (e) {
      console.warn('Could not load phoenix settings', e);
    }
  }

  public toggleBird(type: 'fire' | 'ice' | 'eclipse') {
    if (type === 'fire') this.fireEnabled.update(v => !v);
    if (type === 'ice') this.iceEnabled.update(v => !v);
    if (type === 'eclipse') this.eclipseEnabled.update(v => !v);
    
    this.saveToStorage();
  }

  private saveToStorage() {
    const config: PhoenixConfig = {
      fire: this.fireEnabled(),
      ice: this.iceEnabled(),
      eclipse: this.eclipseEnabled()
    };
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(config));
    } catch (e) {
      console.warn('Could not save phoenix settings', e);
    }
  }
}
