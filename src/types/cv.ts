import type { CvMode } from './profile';
import type { JdKeyword } from './jd';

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

/**
 * A saved CV: a name plus its own tailoring. The profile (name, contact, experience)
 * stays shared; only the tailoring lives here. A null tailoring field means "use the
 * default for this mode / profile", so a fresh CV needs no stored selection.
 */
export interface SavedCv {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  jdText: string;
  keywords: JdKeyword[] | null;
  reason: string;
  mode: CvMode;
  bulletIds: string[] | null;
  skillOrder: string[] | null;
  projectOrder: string[] | null;
}
