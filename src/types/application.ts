import type { Profile } from './profile';
import type { CvSelection } from './cv';

export type AppStatus = 'saved' | 'applied' | 'interview' | 'offer' | 'rejected' | 'withdrawn';

export const STATUSES: { key: AppStatus; label: string }[] = [
  { key: 'saved', label: 'Saved for later' },
  { key: 'applied', label: 'Applied' },
  { key: 'interview', label: 'Interview' },
  { key: 'offer', label: 'Offer' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'withdrawn', label: 'Withdrawn' },
];

export type LetterKind = 'email' | 'letter';

export interface Application {
  id: string;
  company: string;
  role: string;
  link: string;
  status: AppStatus;
  /** YYYY-MM-DD, empty until you apply. */
  appliedAt: string;
  /** YYYY-MM-DD, only while status is "applied". */
  followUpAt: string | null;
  notes: string;
  jdText: string;
  matchScore: number | null;
  /** Skills the job wanted that your profile did not have at the time. */
  gaps: string[];
  /** The exact CV that was sent: a frozen copy of the profile plus what was selected from it. */
  cv: { profile: Profile; selection: CvSelection };
  /** Saved cover letter / email draft for this application. */
  letter?: { kind: LetterKind; text: string };
  createdAt: string;
  updatedAt: string;
}

export type NewApplication = Omit<Application, 'id' | 'createdAt' | 'updatedAt'>;
