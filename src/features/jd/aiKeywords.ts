import type { CvMode } from '../../types/profile';
import type { JdKeyword } from '../../types/jd';
import { apiFetch } from '../../lib/api';
import { canonicalName } from './matching';
import { isDemo } from '../../lib/mode';

export type AiState = { status: 'idle' } | { status: 'loading' } | { status: 'done' } | { status: 'error'; message: string };

export interface AiInfo {
  enabled: boolean;
  daily_limit: number;
  used_today: number;
}

interface AiResponse {
  keywords: { name: string; importance: 'must' | 'nice'; soft: boolean }[];
  role_type: CvMode;
  cached: boolean;
}

export const fetchAiInfo = (): Promise<AiInfo> =>
  isDemo() ? Promise.resolve({ enabled: false, daily_limit: 0, used_today: 0 }) : apiFetch<AiInfo>('/api/ai/status');

/** Sends ONLY the job advert text to the backend. Never the profile. */
export async function fetchAiKeywords(jdText: string): Promise<{ keywords: JdKeyword[]; mode: CvMode; cached: boolean }> {
  const res = await apiFetch<AiResponse>('/api/ai/keywords', { method: 'POST', body: JSON.stringify({ jd_text: jdText }) });
  const seen = new Set<string>();
  const keywords: JdKeyword[] = [];
  for (const k of res.keywords) {
    const name = canonicalName(k.name); // "react" -> "React", so it matches the profile like built-in keywords do
    if (seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    keywords.push({ name, importance: k.importance, soft: k.soft, custom: false });
  }
  return { keywords, mode: res.role_type, cached: res.cached };
}

export { mergeKeywords } from './keywordMerge';
