import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  Enrolment,
  EnrolmentCreatePayload,
  EnrolmentUpdatePayload,
} from '../models/enrolment.model';
import { API_BASE_URL } from './api-config';

@Injectable({ providedIn: 'root' })
export class EnrolmentService {
  private readonly baseUrl = `${API_BASE_URL}/enrolments`;

  constructor(private http: HttpClient) {}

  getAll(filters?: { batchId?: number; studentId?: number; status?: string }): Observable<Enrolment[]> {
    let params = new HttpParams();
    if (filters?.batchId != null) params = params.set('batchId', String(filters.batchId));
    if (filters?.studentId != null) params = params.set('studentId', String(filters.studentId));
    if (filters?.status?.trim()) params = params.set('status', filters.status.trim());
    return this.http.get<Enrolment[]>(this.baseUrl, { params });
  }

  getBatchRoster(batchId: number): Observable<Enrolment[]> {
    return this.http.get<Enrolment[]>(`${API_BASE_URL}/batches/${batchId}/roster`);
  }

  getById(id: number): Observable<Enrolment> {
    return this.http.get<Enrolment>(`${this.baseUrl}/${id}`);
  }

  create(payload: EnrolmentCreatePayload): Observable<Enrolment> {
    return this.http.post<Enrolment>(this.baseUrl, payload);
  }

  update(id: number, payload: EnrolmentUpdatePayload): Observable<Enrolment> {
    return this.http.put<Enrolment>(`${this.baseUrl}/${id}`, payload);
  }

  withdraw(enrolment: Enrolment, remarks?: string): Observable<Enrolment> {
    let params = new HttpParams();
    if (remarks?.trim()) {
      params = params.set('remarks', remarks.trim());
    }
    return this.http.patch<Enrolment>(
      `${this.baseUrl}/${enrolment.enrolmentId}/withdraw`,
      null,
      { params }
    );
  }

  delete(id: number): Observable<string> {
    return this.http.delete(`${this.baseUrl}/${id}`, { responseType: 'text' });
  }
}
