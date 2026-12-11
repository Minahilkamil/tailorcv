import type { CvMode, Profile } from '../../types/profile';
import type { JdKeyword } from '../../types/jd';
import { LIMITS } from '../cv/buildSelection';
import { countIn } from './matching';

export interface Selection {
  bulletIds: string[];
  skillOrder: string[];
  projectOrder: string[];
  /** bullet id -> keywords that made it relevant (shown in the UI so you can check the pick). */
  why: Record<string, string[]>;
}

export const weightOf = (k: JdKeyword): number => (k.importance === 'must' ? 3 : 1) * (k.soft ? 0.5 : 1);

/**
 * Picks the most relevant projects and bullets for a job. It only ever CHOOSES from
 * the master profile; it never writes or rewrites text.
 * With no keywords it falls back to profile order, so the CV is never empty.
 */
export function selectForJob(profile: Profile, mode: CvMode, keywords: JdKeyword[]): Selection {
  const { projects: maxProjects, bullets: maxBullets } = LIMITS[mode];
  const why: Record<string, string[]> = {};

  const scored = profile.projects
    .filter((p) => p.bullets.length > 0)
    .map((p, index) => {
      const stackHits = keywords.filter((k) => countIn(`${p.name} ${p.stack}`, k.name) > 0);
      const stackScore = stackHits.reduce((n, k) => n + weightOf(k), 0);
      const bullets = p.bullets.map((b, bi) => {
        const hits = keywords.filter((k) => countIn(`${b.text} ${b.tags.join(' ')}`, k.name) > 0);
        const score = hits.reduce((n, k) => n + weightOf(k) * 2, 0) + stackScore;
        const names = [...new Set([...hits, ...stackHits].map((k) => k.name))];
        return { id: b.id, bi, score, names };
      });
      return { id: p.id, index, bullets, score: bullets.reduce((n, x) => n + x.score, 0) };
    });

  const ranked = [...scored].sort((a, b) => b.score - a.score || a.index - b.index).slice(0, maxProjects);

  const bulletIds: string[] = [];
  for (const p of ranked) {
    const top = [...p.bullets].sort((a, b) => b.score - a.score || a.bi - b.bi).slice(0, maxBullets);
    top.sort((a, b) => a.bi - b.bi);
    for (const b of top) {
      bulletIds.push(b.id);
      if (b.names.length) why[b.id] = b.names;
    }
  }

  const skillOrder = profile.skills
    .map((s, i) => ({ s, i, w: Math.max(0, ...keywords.filter((k) => countIn(s, k.name) > 0).map(weightOf)) }))
    .sort((a, b) => b.w - a.w || a.i - b.i)
    .map((x) => x.s);

  return { bulletIds, skillOrder, projectOrder: ranked.map((p) => p.id), why };
}
