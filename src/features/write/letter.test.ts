import { describe, expect, it } from 'vitest';
import { createSampleProfile } from '../../data/sampleProfile';
import { analyzeJd } from '../jd/analyzeJd';
import { selectForJob } from '../jd/selectContent';
import { fillTokens } from './answers';
import { buildLetter } from './letter';

const JD = 'Junior Developer\nEssential: React and SQL\nDesirable: Docker';

function make(kind: 'email' | 'letter', over: Partial<Parameters<typeof buildLetter>[0]> = {}) {
  const profile = createSampleProfile();
  const a = analyzeJd(JD);
  const s = selectForJob(profile, a.mode, a.keywords);
  const selection = { mode: a.mode, bulletIds: s.bulletIds, skillOrder: s.skillOrder, projectOrder: s.projectOrder };
  return buildLetter({ profile, selection, jdText: JD, company: 'Acme Ltd', role: 'Junior Developer', kind, availability: '', ...over });
}

describe('buildLetter', () => {
  it('uses only facts from the profile and never claims skills it cannot back up', () => {
    const { body } = make('letter');
    expect(body).toContain('Alex Morgan');
    expect(body).toContain('Acme Ltd');
    expect(body).toMatch(/React/);
    expect(body).not.toMatch(/Docker/); // asked for by the ad, but not in the profile
  });

  it('makes the email shorter than the letter', () => {
    expect(make('email').body.length).toBeLessThan(make('letter').body.length);
  });

  it('warns about missing details instead of guessing', () => {
    const w = make('email', { company: '', role: '' }).warnings.join(' ');
    expect(w).toMatch(/company/i);
    expect(w).toMatch(/role/i);
  });

  it('includes the availability answer only when you wrote one', () => {
    expect(make('letter').body).not.toContain('Availability:');
    expect(make('letter', { availability: 'Weekends and evenings.' }).body).toContain('Availability: Weekends and evenings.');
  });
});

describe('fillTokens', () => {
  it('fills known values and leaves visible tokens for empty ones', () => {
    expect(fillTokens('Why {company} for {role}?', { company: 'Acme', role: '', name: '' })).toBe('Why Acme for {role}?');
  });
});
