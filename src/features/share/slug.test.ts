import { describe, expect, it } from 'vitest';
import { slugError, slugify } from './slug';
import { matchPublicPath } from './publicPath';

describe('slugify', () => {
  it('makes a clean link name from a person name', () => {
    expect(slugify('Alex Morgan')).toBe('alex-morgan');
    expect(slugify('  Zoë  O’Neil-Smith ')).toBe('zoe-o-neil-smith');
    expect(slugify('---')).toBe('');
  });
  it('never exceeds 40 characters or ends with a hyphen', () => {
    const s = slugify('a'.repeat(39) + ' b');
    expect(s.length).toBeLessThanOrEqual(40);
    expect(s.endsWith('-')).toBe(false);
  });
});

describe('slugError', () => {
  it('accepts valid names', () => {
    expect(slugError('alex-morgan')).toBeNull();
    expect(slugError('abc')).toBeNull();
  });
  it('rejects bad names (same rules as the server)', () => {
    for (const bad of ['', 'ab', 'Has Space', '-start', 'end-', 'a--b', 'x'.repeat(41), 'under_score']) {
      expect(slugError(bad)).not.toBeNull();
    }
  });
});

describe('matchPublicPath', () => {
  it('finds the link name in /u/<name>', () => {
    expect(matchPublicPath('/u/alex-morgan')).toBe('alex-morgan');
    expect(matchPublicPath('/u/Alex-Morgan/')).toBe('alex-morgan');
  });
  it('ignores every other path', () => {
    for (const p of ['/', '/u', '/u/', '/u/ab', '/u/a/b', '/x/alex-morgan', '/u/alex_morgan']) expect(matchPublicPath(p)).toBeNull();
  });
});
