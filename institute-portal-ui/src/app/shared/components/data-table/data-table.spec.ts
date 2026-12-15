import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { DataTable } from './data-table';

describe('DataTable', () => {
  it('debounces non-empty search emissions and emits empty clears immediately', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(DataTable);
    const component = fixture.componentInstance;
    const emitted: string[] = [];
    component.searchChange.subscribe((val) => emitted.push(val));

    component.onInputChange('Java');
    expect(emitted).toEqual([]);

    vi.advanceTimersByTime(250);
    expect(emitted).toEqual(['Java']);

    component.onInputChange('');
    expect(emitted).toEqual(['Java', '']);
    vi.useRealTimers();
  });
});
