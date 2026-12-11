import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SavedCv } from '../../types/cv';
import { cvRepo as repo } from '../../lib/repositories';
import { newId } from '../../lib/id';

const nowISO = () => new Date().toISOString();

/** Fill in anything a stored CV is missing, so an old or first-run record always renders. */
function normalize(raw: Partial<SavedCv>): SavedCv {
  const now = nowISO();
  return {
    id: raw.id || newId(),
    name: (raw.name ?? '').trim() || 'My CV',
    createdAt: raw.createdAt || now,
    updatedAt: raw.updatedAt || now,
    jdText: raw.jdText ?? '',
    keywords: raw.keywords ?? null,
    reason: raw.reason ?? '',
    mode: raw.mode ?? 'tech',
    bulletIds: raw.bulletIds ?? null,
    skillOrder: raw.skillOrder ?? null,
    projectOrder: raw.projectOrder ?? null,
  };
}

/** A fresh CV. Its null selection fields mean "use the default tailoring for the mode". */
export const blankCv = (name: string): SavedCv => normalize({ name });

export interface CvStore {
  loaded: boolean;
  loadError: boolean;
  list: SavedCv[];
  active: SavedCv | null;
  select: (id: string) => void;
  create: (name: string) => void;
  rename: (id: string, name: string) => void;
  duplicate: (id: string) => void;
  remove: (id: string) => void;
  /** Edit the active CV's tailoring. Autosaved (debounced). */
  updateActive: (patch: Partial<SavedCv>) => void;
}

const AUTOSAVE_MS = 400;

/** Loads the user's saved CVs, then autosaves them as they are edited. */
export function useCvs(): CvStore {
  const [list, setList] = useState<SavedCv[] | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);

  // The active id read from inside callbacks, so they never close over a stale value.
  const activeIdRef = useRef<string | null>(null);
  activeIdRef.current = activeId;

  useEffect(() => {
    let alive = true;
    repo
      .load()
      .then((raw) => {
        if (!alive) return;
        const cvs = raw.map(normalize);
        const seeded = cvs.length ? cvs : [blankCv('My CV')];
        setList(seeded);
        setActiveId(seeded[0].id);
      })
      .catch(() => alive && setLoadError(true));
    return () => {
      alive = false;
    };
  }, []);

  // Debounced autosave, like the profile.
  useEffect(() => {
    if (!list) return;
    const t = setTimeout(() => {
      void repo.save(list);
    }, AUTOSAVE_MS);
    return () => clearTimeout(t);
  }, [list]);

  const active = useMemo(() => list?.find((c) => c.id === activeId) ?? list?.[0] ?? null, [list, activeId]);

  const updateActive = useCallback((patch: Partial<SavedCv>) => {
    setList((l) => {
      if (!l) return l;
      const id = activeIdRef.current;
      return l.map((c) => (c.id === id ? { ...c, ...patch, updatedAt: nowISO() } : c));
    });
  }, []);

  const select = useCallback((id: string) => setActiveId(id), []);

  const create = useCallback((name: string) => {
    const cv = blankCv(name);
    setList((l) => [...(l ?? []), cv]);
    setActiveId(cv.id);
  }, []);

  const rename = useCallback((id: string, name: string) => {
    const clean = name.trim() || 'My CV';
    setList((l) => l?.map((c) => (c.id === id ? { ...c, name: clean, updatedAt: nowISO() } : c)) ?? l);
  }, []);

  const duplicate = useCallback(
    (id: string) => {
      if (!list) return;
      const src = list.find((c) => c.id === id);
      if (!src) return;
      const now = nowISO();
      const copy: SavedCv = { ...src, id: newId(), name: `${src.name} (copy)`, createdAt: now, updatedAt: now };
      setList([...list, copy]);
      setActiveId(copy.id);
    },
    [list],
  );

  const remove = useCallback(
    (id: string) => {
      if (!list) return;
      const rest = list.filter((c) => c.id !== id);
      const next = rest.length ? rest : [blankCv('My CV')];
      setList(next);
      if (activeIdRef.current === id) setActiveId(next[0].id);
    },
    [list],
  );

  return { loaded: list !== null, loadError, list: list ?? [], active, select, create, rename, duplicate, remove, updateActive };
}
