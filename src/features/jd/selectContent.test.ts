import { describe, expect, it } from 'vitest';
import { createSampleProfile } from '../../data/sampleProfile';
import type { JdKeyword } from '../../types/jd';
import { LIMITS } from '../cv/buildSelection';
import { selectForJob } from './selectContent';

const kw = (name: string, importance: 'must' | 'nice' = 'must'): JdKeyword => ({ name, importance, soft: false, custom: false });

describe('selectForJob', () => {
  const profile = createSampleProfile();
  const nameOf = (id: string) => profile.projects.find((p) => p.id === id)?.name;

  it('ranks the project that matches the job first', () => {
    const sql = selectForJob(profile, 'tech', [kw('SQL')]);
    expect(nameOf(sql.projectOrder[0])).toBe('Study Planner');
    const js = selectForJob(profile, 'tech', [kw('JavaScript')]);
    expect(nameOf(js.projectOrder[0])).toBe('Campus Helpdesk Tracker');
  });

  it('only ever picks bullets that exist in the profile', () => {
    const all = new Set(profile.projects.flatMap((p) => p.bullets.map((b) => b.id)));
    const sel = selectForJob(profile, 'tech', [kw('React'), kw('Docker')]);
    expect(sel.bulletIds.length).toBeGreaterThan(0);
    expect(sel.bulletIds.every((id) => all.has(id))).toBe(true);
  });

  it('respects the per-mode limits', () => {
    const sel = selectForJob(profile, 'general', [kw('SQL')]);
    expect(sel.projectOrder.length).toBeLessThanOrEqual(LIMITS.general.projects);
    expect(sel.bulletIds.length).toBeLessThanOrEqual(LIMITS.general.projects * LIMITS.general.bullets);
  });

  it('falls back to profile order when there are no keywords, so the CV is never empty', () => {
    const sel = selectForJob(profile, 'tech', []);
    expect(sel.projectOrder).toEqual(profile.projects.slice(0, 3).map((p) => p.id));
    expect(sel.bulletIds.length).toBeGreaterThan(0);
  });

  it('puts skills the job asks for first, without dropping any', () => {
    const sel = selectForJob(profile, 'tech', [kw('Git'), kw('SQL', 'nice')]);
    expect(sel.skillOrder[0]).toBe('Git');
    expect(sel.skillOrder[1]).toBe('SQL');
    expect([...sel.skillOrder].sort()).toEqual([...profile.skills].sort());
  });

  it('explains why a bullet was picked', () => {
    const sel = selectForJob(profile, 'tech', [kw('SQL')]);
    expect(Object.values(sel.why).flat()).toContain('SQL');
  });
});
