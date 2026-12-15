import { HttpErrorResponse } from '@angular/common/http';

export interface ApiErrorResponse {
  timestamp?: string;
  status: number;
  error: string;
  message: string;
  path?: string;
  fieldErrors?: Record<string, string>;
}

export interface ParsedApiError {
  status: number;
  message: string;
  fieldErrors: Record<string, string>;
}

export function parseApiError(err: unknown, fallback = 'An unexpected error occurred.'): ParsedApiError {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return {
        status: 0,
        message: 'Cannot reach the Spring Boot API at http://localhost:8080. Ensure the backend server is running.',
        fieldErrors: {},
      };
    }
    const body = err.error as Partial<ApiErrorResponse> | string | null;
    if (body && typeof body === 'object') {
      return {
        status: body.status ?? err.status,
        message: body.message || err.message || fallback,
        fieldErrors: body.fieldErrors ?? {},
      };
    }
    if (typeof body === 'string' && body.trim()) {
      return { status: err.status, message: body, fieldErrors: {} };
    }
    return { status: err.status, message: err.message || fallback, fieldErrors: {} };
  }
  return { status: 500, message: fallback, fieldErrors: {} };
}
