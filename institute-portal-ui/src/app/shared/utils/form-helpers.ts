import { AbstractControl, FormGroup, ValidationErrors } from '@angular/forms';

export const PHONE_PATTERN = /^\+?[0-9]{10,15}$/;

export function dateRangeValidator(startKey: string, endKey: string) {
  return (group: AbstractControl): ValidationErrors | null => {
    const start = group.get(startKey)?.value as string | null;
    const end = group.get(endKey)?.value as string | null;
    if (!start || !end) return null;
    return end < start ? { dateRangeInvalid: true } : null;
  };
}

export function isInvalid(form: FormGroup, controlName: string): boolean {
  const control = form.get(controlName);
  return !!control && control.invalid && (control.dirty || control.touched);
}

export function getControlError(
  form: FormGroup,
  controlName: string,
  label: string,
  serverErrors: Record<string, string> = {}
): string | null {
  if (serverErrors[controlName]) {
    return serverErrors[controlName];
  }
  const control = form.get(controlName);
  if (!control || !control.invalid || (!control.dirty && !control.touched)) {
    return null;
  }
  const errors = control.errors;
  if (!errors) return null;
  if (errors['required']) return `${label} is required.`;
  if (errors['minlength']) {
    return `${label} must be at least ${errors['minlength'].requiredLength} characters.`;
  }
  if (errors['maxlength']) {
    return `${label} must not exceed ${errors['maxlength'].requiredLength} characters.`;
  }
  if (errors['min']) {
    return `${label} must be at least ${errors['min'].min}.`;
  }
  if (errors['max']) {
    return `${label} must not exceed ${errors['max'].max}.`;
  }
  if (errors['email']) {
    return 'Please enter a valid email address.';
  }
  if (errors['pattern']) {
    return `${label} format is invalid.`;
  }
  return `${label} is invalid.`;
}

export function todayIsoDate(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '??';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
