import { describe, expect, it } from 'vitest';
import { addDays, prettyDate, toISODate } from './dates';

describe('dates', () => {
  it('adds days across month, year and leap-year boundaries', () => {
    expect(addDays('2026-11-07', 7)).toBe('2026-11-14');
    expect(addDays('2026-12-28', 7)).toBe('2027-01-04');
    expect(addDays('2028-02-25', 5)).toBe('2028-03-01');
  });
  it('formats local dates without shifting the day (no UTC drift)', () => {
    expect(toISODate(new Date(2026, 0, 1, 23, 59))).toBe('2026-01-01');
    expect(prettyDate('2026-11-07')).toBe('7 Nov 2026');
    expect(prettyDate('')).toBe('');
  });
});
