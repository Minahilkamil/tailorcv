import type { CvMode } from '../../types/profile';
import { apiFetch } from '../../lib/api';

export type SectionKey = 'skills' | 'projects' | 'education' | 'certificates';

export interface PublishSettings {
  show_email: boolean;
  show_phone: boolean;
  show_location: boolean;
  show_linkedin: boolean;
  show_github: boolean;
  summary_mode: CvMode;
  sections: Record<SectionKey, boolean>;
  indexable: boolean;
}

export interface PublishState {
  slug: string | null;
  published: boolean;
  settings: PublishSettings;
}

export interface PublicView {
  name: string;
  summary: string;
  location: string;
  email: string;
  phone: string;
  linkedin: string;
  github: string;
  skills: string[];
  certificates: string[];
  education: { institution: string; degree: string; period: string }[];
  projects: { name: string; stack: string; bullets: string[] }[];
  indexable: boolean;
}

export const getPublish = (): Promise<PublishState> => apiFetch<PublishState>('/api/publish');

export const savePublish = (body: { slug: string; published: boolean; settings: PublishSettings }): Promise<PublishState> =>
  apiFetch<PublishState>('/api/publish', { method: 'PUT', body: JSON.stringify(body) });

export const fetchPublic = (slug: string): Promise<PublicView> => apiFetch<PublicView>(`/api/public/${encodeURIComponent(slug)}`);
