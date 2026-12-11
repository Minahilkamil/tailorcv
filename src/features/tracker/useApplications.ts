import { useCallback, useEffect, useState } from 'react';
import type { AppStatus, Application, NewApplication } from '../../types/application';
import { applicationRepo as repo } from '../../lib/repositories';
import { newId } from '../../lib/id';
import { todayISO } from '../../lib/dates';
import { statusPatch } from './logic';

export function useApplications() {
  const [apps, setApps] = useState<Application[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let alive = true;
    repo.load().then((a) => {
      if (!alive) return;
      setApps(a);
      setLoaded(true);
    }).catch(() => alive && setLoadError(true));
    return () => {
      alive = false;
    };
  }, []);

  // Only save after loading, otherwise the empty initial list would overwrite stored data.
  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => void repo.save(apps), 300);
    return () => clearTimeout(t);
  }, [apps, loaded]);

  const add = useCallback((a: NewApplication) => {
    const now = new Date().toISOString();
    setApps((list) => [{ ...a, id: newId(), createdAt: now, updatedAt: now }, ...list]);
  }, []);

  const update = useCallback((id: string, patch: Partial<Application>) => {
    setApps((list) => list.map((a) => (a.id === id ? { ...a, ...patch, updatedAt: new Date().toISOString() } : a)));
  }, []);

  const setStatus = useCallback((id: string, status: AppStatus) => {
    const today = todayISO();
    setApps((list) => list.map((a) => (a.id === id ? { ...a, ...statusPatch(a, status, today), updatedAt: new Date().toISOString() } : a)));
  }, []);

  const remove = useCallback((id: string) => setApps((list) => list.filter((a) => a.id !== id)), []);

  return { apps, loaded, loadError, add, update, setStatus, remove };
}
