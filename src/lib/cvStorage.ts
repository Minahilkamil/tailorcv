import type { SavedCv } from '../types/cv';

/** Same idea as the profile repository: the demo keeps its CVs in this browser only. */
export interface CvRepository {
  load(): Promise<SavedCv[]>;
  save(cvs: SavedCv[]): Promise<void>;
}

export const createLocalCvRepo = (KEY: string): CvRepository => ({
  async load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as SavedCv[]) : [];
    } catch {
      return [];
    }
  },
  async save(cvs) {
    try {
      localStorage.setItem(KEY, JSON.stringify(cvs));
    } catch (err) {
      console.error('Could not save CVs', err);
    }
  },
});
