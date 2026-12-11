import type { CvMode } from './profile';

/**
 * What goes into a CV. The template renders ONLY this selection from the master
 * profile. The selection engine (and later the AI) just produce one of these.
 */
export interface CvSelection {
  mode: CvMode;
  bulletIds: string[];
  /** Skills in the order they should appear. Missing skills are appended. */
  skillOrder?: string[];
  /** Project ids, most relevant first. */
  projectOrder?: string[];
}
