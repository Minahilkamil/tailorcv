import type { Profile } from '../../types/profile';
import { hasPlaceholder } from '../../lib/placeholders';

export const SECTIONS = ['Personal', 'Summaries', 'Skills', 'Education', 'Projects', 'Certificates'] as const;
export type SectionName = (typeof SECTIONS)[number];

export interface Check {
  section: SectionName;
  label: string;
  done: boolean;
}

const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

/** What still needs doing before the profile is safe to send out. */
export function getChecks(p: Profile): Check[] {
  const projectText = p.projects.flatMap((x) => [x.name, x.stack, ...x.bullets.map((b) => b.text)]);
  const eduText = p.education.flatMap((e) => [e.institution, e.degree, e.period]);
  return [
    { section: 'Personal', label: 'Add a valid email address', done: emailOk(p.personal.email) },
    { section: 'Personal', label: 'Add your LinkedIn link', done: p.personal.linkedin.trim() !== '' },
    { section: 'Personal', label: 'Add your GitHub link', done: p.personal.github.trim() !== '' },
    { section: 'Summaries', label: 'Write all three summaries', done: Object.values(p.summary).every((s) => s.trim().length >= 60) },
    { section: 'Skills', label: 'List at least 5 skills', done: p.skills.length >= 5 },
    {
      section: 'Education',
      label: 'Fill in your education details',
      done: p.education.length > 0 && !eduText.some((v) => v.trim() === '' || hasPlaceholder(v)),
    },
    { section: 'Projects', label: 'Replace the [edit: …] text in your projects', done: !projectText.some(hasPlaceholder) },
    { section: 'Projects', label: 'Keep at least 3 projects with a bullet each', done: p.projects.filter((x) => x.bullets.length > 0).length >= 3 },
    { section: 'Certificates', label: 'Add at least one certificate', done: p.certificates.length > 0 },
  ];
}
