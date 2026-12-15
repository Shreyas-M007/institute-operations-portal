import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, FormGroup } from '@angular/forms';
import { parseApiError } from '../../core/models/api-error.model';
import { PHONE_PATTERN, dateRangeValidator } from './form-helpers';

describe('Form helpers and API error parser', () => {
  it('validates batch start/end date ranges cleanly', () => {
    const group = new FormGroup(
      {
        startDate: new FormControl('2026-12-10'),
        endDate: new FormControl('2026-12-05'),
      },
      { validators: dateRangeValidator('startDate', 'endDate') }
    );
    expect(group.hasError('dateRangeInvalid')).toBe(true);

    group.patchValue({ endDate: '2026-12-20' });
    expect(group.hasError('dateRangeInvalid')).toBe(false);
  });

  it('validates 10 to 15 digit phone numbers', () => {
    expect(PHONE_PATTERN.test('+919845011223')).toBe(true);
    expect(PHONE_PATTERN.test('9880100001')).toBe(true);
    expect(PHONE_PATTERN.test('12345')).toBe(false);
    expect(PHONE_PATTERN.test('abc12345678')).toBe(false);
  });

  it('extracts structured backend conflict and validation errors', () => {
    const err = new HttpErrorResponse({
      status: 409,
      error: {
        status: 409,
        error: 'Conflict',
        message: 'Batch BATCH-2026-01 has reached maximum capacity (25/25). Enrolment rejected.',
        fieldErrors: { capacity: 'Full' },
      },
    });
    const parsed = parseApiError(err);
    expect(parsed.status).toBe(409);
    expect(parsed.message).toContain('maximum capacity');
    expect(parsed.fieldErrors['capacity']).toBe('Full');
  });
});
