import { describe, expect, it } from 'vitest';
import type { Application } from '../../types/application';
import { getStats, isFollowUpDue, safeUrl, statusPatch, toCsv } from './logic';

const app = (over: Partial<Application> = {}): Application => ({
  id: '1',
  company: 'Acme',
  role: 'Dev',
  link: '',
  status: 'saved',
  appliedAt: '',
  followUpAt: null,
  notes: '',
  jdText: '',
  matchScore: 70,
  gaps: [],
  cv: {} as Application['cv'],
  createdAt: '',
  updatedAt: '',
  ...over,
});

describe('statusPatch', () => {
  it('applying sets the date and a follow-up 7 days later', () => {
    expect(statusPatch(app(), 'applied', '2026-11-07')).toEqual({ status: 'applied', appliedAt: '2026-11-07', followUpAt: '2026-11-14' });
  });
  it('keeps the original applied date when going back to applied', () => {
    const p = statusPatch(app({ status: 'interview', appliedAt: '2026-11-01' }), 'applied', '2026-11-09');
    expect(p.appliedAt).toBe('2026-11-01');
    expect(p.followUpAt).toBe('2026-11-08');
  });
  it('any other status clears the follow-up', () => {
    expect(statusPatch(app({ status: 'applied', followUpAt: '2026-11-14' }), 'interview', '2026-11-09')).toEqual({ status: 'interview', followUpAt: null });
  });
});

describe('isFollowUpDue', () => {
  const applied = app({ status: 'applied', appliedAt: '2026-11-07', followUpAt: '2026-11-14' });
  it('is due on and after the follow-up date, not before', () => {
    expect(isFollowUpDue(applied, '2026-11-13')).toBe(false);
    expect(isFollowUpDue(applied, '2026-11-14')).toBe(true);
    expect(isFollowUpDue(applied, '2026-12-01')).toBe(true);
  });
  it('is never due once the status moved on', () => {
    expect(isFollowUpDue({ ...applied, status: 'interview' }, '2026-12-01')).toBe(false);
  });
});

describe('getStats', () => {
  it('counts sent applications and the reply rate', () => {
    const s = getStats([app({ status: 'applied' }), app({ status: 'rejected' }), app({ status: 'interview' }), app({ status: 'saved' })], '2026-11-20');
    expect(s).toMatchObject({ sent: 3, interviews: 1, rejected: 1, responseRate: 67 });
  });
  it('has no reply rate before anything was sent', () => {
    expect(getStats([app()], '2026-11-20').responseRate).toBeNull();
  });
});

describe('toCsv', () => {
  it('neutralises spreadsheet formulas and escapes quotes', () => {
    const csv = toCsv([app({ company: '=HYPERLINK("x")', notes: 'a, "b"' })]);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(csv).toContain('"a, ""b"""');
  });
});

describe('safeUrl', () => {
  it('only allows web links', () => {
    expect(safeUrl('javascript:alert(1)')).toBeNull();
    expect(safeUrl('data:text/html,hi')).toBeNull();
    expect(safeUrl('example.com/job')).toBe('https://example.com/job');
    expect(safeUrl('https://x.co')).toBe('https://x.co');
    expect(safeUrl('  ')).toBeNull();
  });
});
