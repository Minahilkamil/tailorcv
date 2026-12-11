import { apiFetch } from './api';
import { DEMO_KEYS } from './localKeys';
import { isDemo } from './mode';
import type { Profile } from '../types/profile';
import type { Application } from '../types/application';
import { createLocalProfileRepo } from './storage';
import type { ProfileRepository } from './storage';
import { createLocalApplicationRepo } from './applicationStorage';
import type { ApplicationRepository } from './applicationStorage';
import { createLocalAnswerRepo } from './answerStorage';
import type { AnswerRepository } from './answerStorage';
import type { AnswerEntry } from '../features/write/answers';
import { createLocalCvRepo } from './cvStorage';
import type { CvRepository } from './cvStorage';
import type { SavedCv } from '../types/cv';

type Kind = 'profile' | 'applications' | 'answers' | 'cvs';

// Loading THROWS when the server is unreachable. That is deliberate: "no data yet" and
// "could not load" must never look the same, or a network error could lead to overwriting real data.
async function read<T>(kind: Kind): Promise<T | null> {
  const res = await apiFetch<{ data: T | null }>(`/api/documents/${kind}`);
  return res.data;
}

// Saving reports failures to the UI (banner) instead of throwing into a debounce timer.
async function write(kind: Kind, data: unknown): Promise<void> {
  try {
    await apiFetch(`/api/documents/${kind}`, { method: 'PUT', body: JSON.stringify({ data }) });
    window.dispatchEvent(new Event('tailorcv:save-ok'));
  } catch (e) {
    window.dispatchEvent(new CustomEvent('tailorcv:save-error', { detail: e instanceof Error ? e.message : 'Save failed.' }));
  }
}

const api = {
  profile: {
    load: () => read<Profile>('profile'),
    save: (p: Profile) => write('profile', p),
    clear: async () => {
      await apiFetch('/api/documents/profile', { method: 'DELETE' });
    },
  } satisfies ProfileRepository,
  applications: {
    load: async () => (await read<Application[]>('applications')) ?? [],
    save: (a: Application[]) => write('applications', a),
  } satisfies ApplicationRepository,
  answers: {
    load: () => read<AnswerEntry[]>('answers'),
    save: (l: AnswerEntry[]) => write('answers', l),
  } satisfies AnswerRepository,
  cvs: {
    load: async () => (await read<SavedCv[]>('cvs')) ?? [],
    save: (c: SavedCv[]) => write('cvs', c),
  } satisfies CvRepository,
};

// Demo mode: same interfaces, but the data stays in this browser and never touches the server.
const demo = {
  profile: createLocalProfileRepo(DEMO_KEYS.profile),
  applications: createLocalApplicationRepo(DEMO_KEYS.applications),
  answers: createLocalAnswerRepo(DEMO_KEYS.answers),
  cvs: createLocalCvRepo(DEMO_KEYS.cvs),
};

const pick = () => (isDemo() ? demo : api);

export const profileRepo: ProfileRepository = {
  load: () => pick().profile.load(),
  save: (p) => pick().profile.save(p),
  clear: () => pick().profile.clear(),
};
export const applicationRepo: ApplicationRepository = {
  load: () => pick().applications.load(),
  save: (a) => pick().applications.save(a),
};
export const answerRepo: AnswerRepository = {
  load: () => pick().answers.load(),
  save: (l) => pick().answers.save(l),
};
export const cvRepo: CvRepository = {
  load: () => pick().cvs.load(),
  save: (c) => pick().cvs.save(c),
};
