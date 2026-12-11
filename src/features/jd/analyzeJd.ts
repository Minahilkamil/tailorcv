import type { CvMode } from '../../types/profile';
import type { JdKeyword } from '../../types/jd';
import { DICTIONARY } from './skillsDictionary';
import { countIn } from './matching';

export interface JdAnalysis {
  keywords: JdKeyword[];
  mode: CvMode;
  /** Short human-readable reason for the suggested mode. */
  reason: string;
}

// Whole-line section headings (so "Ideally 2 years of React" is not mistaken for one).
const NICE_HEAD = /^(desirable|desired|preferred|nice[- ]to[- ]have|bonus( points)?|good to have|advantageous)( (skills|criteria|experience|qualifications|requirements))?$/;
const MUST_HEAD =
  /^(essential|required|requirements|must[- ]have|minimum|key|what you.?ll need|what we.?re looking for|skills and experience|about you|you will have|person specification)( (skills|criteria|experience|qualifications|requirements))?$/;
const RESET_HEAD = /^(responsibilities|key responsibilities|the role|about the role|what you.?ll do|duties|about us|benefits|what we offer)$/;
// Cues inside a single line.
const NICE_CUE = /(desirable|preferred|nice to have|nice-to-have|bonus|advantageous|an advantage|a plus|good to have|ideally|would be beneficial)/;

const ROLE_PATTERNS: Record<CvMode, RegExp> = {
  support: /(it support|help ?desk|service desk|desktop support|technical support|1st line|first line|2nd line|second line|ticket)/g,
  general:
    /(retail|barista|waiter|waitress|cashier|library|sales assistant|customer assistant|hospitality|bar staff|steward|campus|warehouse|delivery driver|receptionist|team member)/g,
  tech: /(developer|software engineer|engineer|programmer|full[- ]?stack|front[- ]?end|back[- ]?end|\bqa\b|tester|data analyst|web developer)/g,
};

function detectMode(text: string, hardSkillCount: number): { mode: CvMode; reason: string } {
  const low = text.toLowerCase();
  const scored = (Object.keys(ROLE_PATTERNS) as CvMode[]).map((mode) => {
    const hits = [...new Set(low.match(ROLE_PATTERNS[mode]) ?? [])];
    return { mode, hits, count: (low.match(ROLE_PATTERNS[mode]) ?? []).length };
  });
  scored.sort((a, b) => b.count - a.count);
  const best = scored[0];
  if (best.count === 0) {
    return hardSkillCount >= 2
      ? { mode: 'tech', reason: 'No clear job title, but the ad lists technical skills.' }
      : { mode: 'general', reason: 'No clear job title or technical skills found.' };
  }
  return { mode: best.mode, reason: `Found: ${best.hits.slice(0, 3).join(', ')}.` };
}

/** Rule-based JD analysis: finds known skills and decides must-have vs nice-to-have. */
export function analyzeJd(raw: string): JdAnalysis {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let section: 'must' | 'nice' = 'must';
  const found = new Map<string, { must: number; nice: number; total: number }>();

  for (const line of lines) {
    const low = line.toLowerCase();
    const head = low.replace(/^[^a-z0-9]+/, '').replace(/[:\s]+$/, '');
    if (NICE_HEAD.test(head)) section = 'nice';
    else if (MUST_HEAD.test(head) || RESET_HEAD.test(head)) section = 'must';

    // Cues like "is a plus" apply to their own sentence, not the whole line.
    for (const sentence of low.split(/(?<=[.;!?])\s+/)) {
      const isNice = section === 'nice' || NICE_CUE.test(sentence);
      for (const d of DICTIONARY) {
        const n = countIn(sentence, d.name);
        if (n === 0) continue;
        const f = found.get(d.name) ?? { must: 0, nice: 0, total: 0 };
        if (isNice) f.nice += n;
        else f.must += n;
        f.total += n;
        found.set(d.name, f);
      }
    }
  }

  const order = new Map(DICTIONARY.map((d, i) => [d.name, i]));
  const keywords: JdKeyword[] = [...found.entries()]
    .map(([name, f]) => ({
      kw: { name, importance: f.must > 0 ? ('must' as const) : ('nice' as const), soft: !!DICTIONARY[order.get(name)!].soft, custom: false },
      total: f.total,
    }))
    .sort((a, b) => Number(b.kw.importance === 'must') - Number(a.kw.importance === 'must') || b.total - a.total || order.get(a.kw.name)! - order.get(b.kw.name)!)
    .slice(0, 25)
    .map((x) => x.kw);

  const { mode, reason } = detectMode(raw, keywords.filter((k) => !k.soft).length);
  return { keywords, mode, reason };
}
