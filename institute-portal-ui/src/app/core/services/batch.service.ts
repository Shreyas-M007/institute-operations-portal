import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Batch, BatchPayload } from '../models/batch.model';
import { API_BASE_URL } from './api-config';

@Injectable({ providedIn: 'root' })
export class BatchService {
  private readonly baseUrl = `${API_BASE_URL}/batches`;

  constructor(private http: HttpClient) {}

  getAll(filters?: {
    search?: string;
    status?: string;
    courseId?: number;
    trainerId?: number;
  }): Observable<Batch[]> {
    let params = new HttpParams();
    if (filters?.search?.trim()) params = params.set('search', filters.search.trim());
    if (filters?.status?.trim()) params = params.set('status', filters.status.trim());
    if (filters?.courseId != null) params = params.set('courseId', String(filters.courseId));
    if (filters?.trainerId != null) params = params.set('trainerId', String(filters.trainerId));
    return this.http.get<Batch[]>(this.baseUrl, { params });
  }

  getById(id: number): Observable<Batch> {
    return this.http.get<Batch>(`${this.baseUrl}/${id}`);
  }

  create(payload: BatchPayload): Observable<Batch> {
    return this.http.post<Batch>(this.baseUrl, payload);
  }

  update(id: number, payload: BatchPayload): Observable<Batch> {
    return this.http.put<Batch>(`${this.baseUrl}/${id}`, payload);
  }

  delete(id: number): Observable<string> {
    return this.http.delete(`${this.baseUrl}/${id}`, { responseType: 'text' });
  }
}
