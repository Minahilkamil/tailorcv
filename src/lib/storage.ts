import type { Profile } from '../types/profile';

/**
 * Persistence is hidden behind this interface. Feature 5 adds a Supabase
 * implementation; nothing else in the app needs to change.
 */
export interface ProfileRepository {
  load(): Promise<Profile | null>;
  save(profile: Profile): Promise<void>;
  clear(): Promise<void>;
}

export const createLocalProfileRepo = (KEY: string): ProfileRepository => ({
  async load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as Profile) : null;
    } catch {
      return null;
    }
  },
  async save(profile) {
    try {
      localStorage.setItem(KEY, JSON.stringify(profile));
    } catch (err) {
      console.error('Could not save profile', err);
    }
  },
  async clear() {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  },
});
