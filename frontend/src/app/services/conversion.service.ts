import { Injectable } from '@angular/core';
@Injectable({ providedIn: 'root' })
export class ConversionService {
  private seen = new Set<string>();
  private send(label: string, id: string, value: number, currency: string, metaEvent?: string) {
    if (!id || !Number.isFinite(value) || value < 0) return;
    const key = 'phoenix_conversion_' + label + '_' + id;
    if (this.seen.has(key)) return;
    try { if (localStorage.getItem(key)) return; } catch { /* Storage is optional. Google also deduplicates transaction IDs. */ }
    const w = window as Window & { gtag?: (...args: unknown[]) => void; fbq?: (...args: unknown[]) => void };
    if (!w.gtag) return;
    w.gtag('event', 'conversion', { send_to: 'AW-18440324740/' + label,
      transaction_id: id, value, currency });
    // Meta mirror of this same conversion, fired only when a Meta event
    // name is passed in. It sits after the dedupe checks above, so it
    // fires exactly when the Google conversion fires and never twice
    // for the same id. The pixel stub queues the call until fbevents.js
    // loads, so calling fbq directly here is safe.
    if (metaEvent && w.fbq) w.fbq('track', metaEvent);
    this.seen.add(key);
    try { localStorage.setItem(key, 'sent'); } catch { /* Keep the in-memory guard. */ }
  }
  lead(id: string) { this.send('B0N5CNP4wPMcEISNhNlE', id, 0, 'USD', 'Lead'); }
  purchase(payment: { paid: boolean; live: boolean; transactionId: string; value: number; currency: string }) {
    if (payment.paid && payment.live && payment.value > 0) this.send('dVihCNb4wPMcEISNhNlE', payment.transactionId, payment.value, payment.currency);
  }
}
