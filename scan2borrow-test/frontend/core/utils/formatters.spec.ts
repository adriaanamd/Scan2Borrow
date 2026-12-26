import { formatDate, formatPeso, statusClass } from '@app/core/utils/formatters';

describe('formatters', () => {
  it('formats valid dates as short US dates and preserves invalid or empty values', () => {
    expect(formatDate('')).toBe('');
    expect(formatDate(null)).toBe('');
    expect(formatDate('not-a-date')).toBe('not-a-date');
    expect(formatDate('2026-04-15T12:00:00Z')).toMatch(/Apr\s+15,\s+2026/);
  });

  it('formats peso amounts with two decimals', () => {
    expect(formatPeso(0)).toBe('\u20B10.00');
    expect(formatPeso(25.5)).toBe('\u20B125.50');
    expect(formatPeso('120')).toBe('\u20B1120.00');
  });

  it('maps borrowing statuses to bootstrap badge classes', () => {
    expect(statusClass('Borrowed')).toBe('primary');
    expect(statusClass('Overdue')).toBe('danger');
    expect(statusClass('Pending')).toBe('warning text-dark');
    expect(statusClass('Returned')).toBe('success');
    expect(statusClass('Unknown')).toBe('secondary');
  });
});
