import type { Application } from '../types/application';

/** Same idea as the profile repository: swap for Supabase in Feature 5. */
export interface ApplicationRepository {
  load(): Promise<Application[]>;
  save(apps: Application[]): Promise<void>;
}

export const createLocalApplicationRepo = (KEY: string): ApplicationRepository => ({
  async load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as Application[]) : [];
    } catch {
      return [];
    }
  },
  async save(apps) {
    try {
      localStorage.setItem(KEY, JSON.stringify(apps));
    } catch (err) {
      console.error('Could not save applications', err);
    }
  },
});
