import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Trainer, TrainerPayload } from '../models/trainer.model';
import { API_BASE_URL } from './api-config';

@Injectable({ providedIn: 'root' })
export class TrainerService {
  private readonly baseUrl = `${API_BASE_URL}/trainers`;

  constructor(private http: HttpClient) {}

  getAll(search?: string, active?: boolean | null): Observable<Trainer[]> {
    let params = new HttpParams();
    if (search?.trim()) params = params.set('search', search.trim());
    if (active !== undefined && active !== null) params = params.set('active', String(active));
    return this.http.get<Trainer[]>(this.baseUrl, { params });
  }

  getById(id: number): Observable<Trainer> {
    return this.http.get<Trainer>(`${this.baseUrl}/${id}`);
  }

  create(payload: TrainerPayload): Observable<Trainer> {
    return this.http.post<Trainer>(this.baseUrl, payload);
  }

  update(id: number, payload: TrainerPayload): Observable<Trainer> {
    return this.http.put<Trainer>(`${this.baseUrl}/${id}`, payload);
  }

  delete(id: number): Observable<string> {
    return this.http.delete(`${this.baseUrl}/${id}`, { responseType: 'text' });
  }
}
