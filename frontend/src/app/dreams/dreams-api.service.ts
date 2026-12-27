import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

// Talks to the Dream Chat engine, which lives in this site's own
// backend under /api/dreams (moved in from the standalone Dream Chat
// app on Dec 26, 2026). The standalone app called /api/status,
// /api/chat, /api/auth/*, and /api/conversations/*; the same handlers
// answer under this prefix so they never collide with the main
// site's own /api/auth accounts.
@Injectable({ providedIn: 'root' })
export class DreamsApiService {
  private http = inject(HttpClient);

  private readonly apiUrl = '/api/dreams';

  getData<T>(endpoint: string): Observable<T> {
    return this.http.get<T>(`${this.apiUrl}/${endpoint}`, { withCredentials: true });
  }

  postData<T>(endpoint: string, body: any): Observable<T> {
    return this.http.post<T>(`${this.apiUrl}/${endpoint}`, body, { withCredentials: true });
  }

  putData<T>(endpoint: string, body: any): Observable<T> {
    return this.http.put<T>(`${this.apiUrl}/${endpoint}`, body, { withCredentials: true });
  }

  patchData<T>(endpoint: string, body: any): Observable<T> {
    return this.http.patch<T>(`${this.apiUrl}/${endpoint}`, body, { withCredentials: true });
  }

  deleteData<T>(endpoint: string): Observable<T> {
    return this.http.delete<T>(`${this.apiUrl}/${endpoint}`, { withCredentials: true });
  }
}
