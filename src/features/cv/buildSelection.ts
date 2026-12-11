import type { CvMode } from '../../types/profile';

export type SectionKey = 'skills' | 'projects' | 'education' | 'certificates';

/** How much of the profile each mode shows, so the CV stays on one page. */
export const LIMITS: Record<CvMode, { projects: number; bullets: number }> = {
  tech: { projects: 3, bullets: 3 },
  support: { projects: 2, bullets: 2 },
  general: { projects: 2, bullets: 1 },
};

export const MODE_LABEL: Record<CvMode, string> = {
  tech: 'Tech (developer / QA)',
  support: 'IT Support',
  general: 'General (retail, library, campus)',
};

/** Section order per mode. Name, contact and profile summary are always on top. */
export const SECTION_ORDER: Record<CvMode, SectionKey[]> = {
  tech: ['skills', 'projects', 'education', 'certificates'],
  support: ['skills', 'certificates', 'projects', 'education'],
  general: ['education', 'certificates', 'skills', 'projects'],
};
