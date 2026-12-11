import { useCallback, useEffect, useState } from 'react';
import type { Profile } from '../../types/profile';
import { profileRepo as repo } from '../../lib/repositories';

export type SaveStatus = 'saving' | 'saved';

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [status, setStatus] = useState<SaveStatus>('saved');

  useEffect(() => {
    let alive = true;
    repo.load().then((p) => {
      if (!alive) return;
      setProfile(p);
      setLoaded(true);
    }).catch(() => alive && setLoadError(true));
    return () => {
      alive = false;
    };
  }, []);

  // Debounced autosave
  useEffect(() => {
    if (!profile) return;
    setStatus('saving');
    const t = setTimeout(() => {
      repo.save(profile).then(() => setStatus('saved'));
    }, 400);
    return () => clearTimeout(t);
  }, [profile]);

  const update = useCallback((patch: Partial<Profile>) => {
    setProfile((p) => (p ? { ...p, ...patch } : p));
  }, []);

  const replace = useCallback((p: Profile) => setProfile(p), []);

  /** Delete the stored profile and go back to the welcome screen. */
  const reset = useCallback(async () => {
    await repo.clear();
    setProfile(null);
  }, []);

  return { profile, loaded, loadError, status, update, replace, reset };
}
