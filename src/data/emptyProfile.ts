import type { Profile } from '../types/profile';

export const createEmptyProfile = (): Profile => ({
  version: 1,
  personal: { fullName: '', email: '', phone: '', location: '', linkedin: '', github: '' },
  summary: { tech: '', support: '', general: '' },
  skills: [],
  education: [],
  projects: [],
  certificates: [],
});
