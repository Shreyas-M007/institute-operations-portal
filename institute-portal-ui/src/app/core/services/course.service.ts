import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Course, CoursePayload } from '../models/course.model';
import { API_BASE_URL } from './api-config';

export interface ExchangeRates {
  base: string;
  date: string;
  rates: Record<string, number>;
}

@Injectable({ providedIn: 'root' })
export class CourseService {
  private readonly baseUrl = `${API_BASE_URL}/courses`;

  constructor(private http: HttpClient) {}

  getAll(search?: string, active?: boolean | null): Observable<Course[]> {
    let params = new HttpParams();
    if (search?.trim()) params = params.set('search', search.trim());
    if (active !== undefined && active !== null) params = params.set('active', String(active));
    return this.http.get<Course[]>(this.baseUrl, { params });
  }

  getExchangeRates(): Observable<ExchangeRates> {
    return this.http.get<ExchangeRates>(`${this.baseUrl}/exchange-rates`);
  }

  getById(id: number): Observable<Course> {
    return this.http.get<Course>(`${this.baseUrl}/${id}`);
  }

  create(payload: CoursePayload): Observable<Course> {
    return this.http.post<Course>(this.baseUrl, payload);
  }

  update(id: number, payload: CoursePayload): Observable<Course> {
    return this.http.put<Course>(`${this.baseUrl}/${id}`, payload);
  }

  delete(id: number): Observable<string> {
    return this.http.delete(`${this.baseUrl}/${id}`, { responseType: 'text' });
  }
}
