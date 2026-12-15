import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Student, StudentPayload } from '../models/student.model';
import { API_BASE_URL } from './api-config';

@Injectable({ providedIn: 'root' })
export class StudentService {
  private readonly baseUrl = `${API_BASE_URL}/students`;

  constructor(private http: HttpClient) {}

  getAll(search?: string, status?: string): Observable<Student[]> {
    let params = new HttpParams();
    if (search?.trim()) params = params.set('search', search.trim());
    if (status?.trim()) params = params.set('status', status.trim());
    return this.http.get<Student[]>(this.baseUrl, { params });
  }

  getById(id: number): Observable<Student> {
    return this.http.get<Student>(`${this.baseUrl}/${id}`);
  }

  create(payload: StudentPayload): Observable<Student> {
    return this.http.post<Student>(this.baseUrl, payload);
  }

  update(id: number, payload: StudentPayload): Observable<Student> {
    return this.http.put<Student>(`${this.baseUrl}/${id}`, payload);
  }

  delete(id: number): Observable<string> {
    return this.http.delete(`${this.baseUrl}/${id}`, { responseType: 'text' });
  }
}
