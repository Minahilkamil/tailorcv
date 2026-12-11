import type { JdKeyword } from '../../types/jd';

/** AI list first (it understands context), then anything only the built-in analyzer found. Must-haves first. */
export function mergeKeywords(ai: JdKeyword[], rules: JdKeyword[]): JdKeyword[] {
  const seen = new Set(ai.map((k) => k.name.toLowerCase()));
  const all = [...ai, ...rules.filter((k) => !seen.has(k.name.toLowerCase()))];
  return [...all.filter((k) => k.importance === 'must'), ...all.filter((k) => k.importance === 'nice')].slice(0, 30);
}
