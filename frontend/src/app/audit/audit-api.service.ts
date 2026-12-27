import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface TopLeak {
  title: string;
  detail: string;
  severity: string;
  category: string;
}

export interface TeaserResult {
  status: string;
  url?: string;
  score?: number;
  topLeaks?: TopLeak[];
  screenshot?: string | null;
  checkedAt?: string;
  error?: string;
}

// Talks to the Website Checker engine, which lives in this site's own
// backend under /api/checks (moved in from the standalone checker app
// on Dec 26, 2026). The checker API returns teaser fields only: the
// full report exists only in the emailed report, never on screen.
@Injectable({ providedIn: 'root' })
export class AuditApiService {
  private http = inject(HttpClient);

  startCheck(url: string): Observable<{ id: string; status: string }> {
    return this.http.post<{ id: string; status: string }>('/api/checks', { url });
  }

  poll(id: string): Observable<TeaserResult> {
    return this.http.get<TeaserResult>(`/api/checks/${id}`);
  }

  requestReport(id: string, email: string): Observable<{ ok: boolean }> {
    return this.http.post<{ ok: boolean }>(`/api/checks/${id}/report`, { email });
  }

  saveIntent(id: string, intent: string): Observable<{ ok: boolean }> {
    return this.http.post<{ ok: boolean }>(`/api/checks/${id}/intent`, { intent });
  }

  // Real review data for the proof strip. Same public endpoints the
  // /reviews page reads: headline totals (site + Google combined) and
  // the merged public review list.
  getReviewSummary(): Observable<any> {
    return this.http.get<any>('/api/reviews/summary');
  }

  getPublicReviews(): Observable<any[]> {
    return this.http.get<any[]>('/api/reviews/public');
  }
}
