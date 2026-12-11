import { describe, expect, it } from 'vitest';
import type { JdKeyword } from '../../types/jd';
import { mergeKeywords } from './keywordMerge';

const k = (name: string, importance: 'must' | 'nice'): JdKeyword => ({ name, importance, soft: false, custom: false });

describe('mergeKeywords', () => {
  it('keeps the AI list, adds only what rules found extra, drops duplicates (any case), must-haves first', () => {
    const out = mergeKeywords([k('React', 'must'), k('Docker', 'nice')], [k('react', 'must'), k('SQL', 'must'), k('Git', 'nice')]);
    expect(out.map((x) => `${x.importance}:${x.name}`)).toEqual(['must:React', 'must:SQL', 'nice:Docker', 'nice:Git']);
  });
  it('caps the list at 30', () => {
    const many = Array.from({ length: 40 }, (_, i) => k(`S${i}`, 'nice'));
    expect(mergeKeywords(many, [])).toHaveLength(30);
  });
});
