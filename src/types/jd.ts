export type Importance = 'must' | 'nice';

/** One skill / keyword found in (or added to) a job description. */
export interface JdKeyword {
  /** Canonical name, e.g. "React". Also used as the unique key. */
  name: string;
  importance: Importance;
  /** Soft skills (teamwork, communication) count for less than hard skills. */
  soft: boolean;
  /** Typed in by the user rather than found in the dictionary. */
  custom: boolean;
}
