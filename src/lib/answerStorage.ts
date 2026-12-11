import type { AnswerEntry } from '../features/write/answers';

export interface AnswerRepository {
  load(): Promise<AnswerEntry[] | null>;
  save(list: AnswerEntry[]): Promise<void>;
}

export const createLocalAnswerRepo = (KEY: string): AnswerRepository => ({
  async load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as AnswerEntry[]) : null;
    } catch {
      return null;
    }
  },
  async save(list) {
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch (err) {
      console.error('Could not save answers', err);
    }
  },
});
