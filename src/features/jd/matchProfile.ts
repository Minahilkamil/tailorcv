import type { Profile } from '../../types/profile';
import type { JdKeyword } from '../../types/jd';
import { countIn } from './matching';
import { weightOf } from './selectContent';

/** Where a required skill is backed up in the profile. */
export type Evidence = 'both' | 'project' | 'skills' | 'none';

export interface MatchItem {
  keyword: JdKeyword;
  evidence: Evidence;
}

export interface MatchResult {
  /** 0-100, or null when there are no keywords yet. */
  score: number | null;
  items: MatchItem[];
}

const CREDIT: Record<Evidence, number> = { both: 1, project: 1, skills: 0.6, none: 0 };

export function computeMatch(profile: Profile, keywords: JdKeyword[]): MatchResult {
  // Skills, certificates and the summaries you wrote count as "listed" evidence.
  const skillsText = [...profile.skills, ...profile.certificates, ...Object.values(profile.summary)].join(' \n ');
  const projectText = profile.projects.flatMap((p) => [p.name, p.stack, ...p.bullets.flatMap((b) => [b.text, ...b.tags])]).join(' \n ');

  const items = keywords.map<MatchItem>((keyword) => {
    const inSkills = countIn(skillsText, keyword.name) > 0;
    const inProjects = countIn(projectText, keyword.name) > 0;
    const evidence: Evidence = inSkills && inProjects ? 'both' : inProjects ? 'project' : inSkills ? 'skills' : 'none';
    return { keyword, evidence };
  });

  const total = items.reduce((n, i) => n + weightOf(i.keyword), 0);
  const got = items.reduce((n, i) => n + weightOf(i.keyword) * CREDIT[i.evidence], 0);
  return { score: total === 0 ? null : Math.round((got / total) * 100), items };
}
