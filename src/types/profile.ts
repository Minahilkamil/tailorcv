export interface Bullet {
  id: string;
  text: string;
  /** Skill/topic tags, e.g. "react", "sql". Used later by the selection engine. */
  tags: string[];
}

export interface Project {
  id: string;
  name: string;
  stack: string;
  bullets: Bullet[];
}

export interface Education {
  id: string;
  institution: string;
  degree: string;
  period: string;
}

export interface Personal {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
}

export type CvMode = 'tech' | 'support' | 'general';

export interface Profile {
  version: 1;
  personal: Personal;
  summary: Record<CvMode, string>;
  skills: string[];
  education: Education[];
  projects: Project[];
  certificates: string[];
}
