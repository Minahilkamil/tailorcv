import { describe, expect, it } from 'vitest';
import { createEmptyProfile } from '../../data/emptyProfile';
import { createSampleProfile } from '../../data/sampleProfile';
import type { JdKeyword } from '../../types/jd';
import { computeMatch } from './matchProfile';

const kw = (name: string, importance: 'must' | 'nice' = 'must', soft = false): JdKeyword => ({ name, importance, soft, custom: false });

describe('computeMatch', () => {
  const profile = createSampleProfile();
  const evidence = (name: string) => computeMatch(profile, [kw(name)]).items[0].evidence;

  it('knows when a skill is backed by a project, only listed, or missing', () => {
    expect(evidence('React')).toBe('both'); // in skills and in a project
    expect(evidence('TypeScript')).toBe('skills'); // listed, but no project shows it
    expect(evidence('Docker')).toBe('none');
  });

  it('gives full credit for project evidence, 60% for listed-only, none for missing', () => {
    expect(computeMatch(profile, [kw('React')]).score).toBe(100);
    expect(computeMatch(profile, [kw('TypeScript')]).score).toBe(60);
    expect(computeMatch(profile, [kw('Docker')]).score).toBe(0);
  });

  it('weights must-haves above nice-to-haves', () => {
    expect(computeMatch(profile, [kw('React'), kw('Docker', 'nice')]).score).toBe(75); // 3 of 4
    expect(computeMatch(profile, [kw('Docker'), kw('React', 'nice')]).score).toBe(25); // 1 of 4
  });

  it('counts soft skills for less than hard skills', () => {
    expect(computeMatch(profile, [kw('React'), kw('Docker')]).score).toBe(50); // 3 of 6
    expect(computeMatch(profile, [kw('React'), kw('Cash Handling', 'must', true)]).score).toBe(67); // 3 of 4.5
  });

  it('has no score without keywords, and finds nothing in an empty profile', () => {
    expect(computeMatch(profile, []).score).toBeNull();
    expect(computeMatch(createEmptyProfile(), [kw('React')]).score).toBe(0);
  });
});
