import type { Profile } from '../types/profile';

export function exportProfile(profile: Profile): void {
  const blob = new Blob([JSON.stringify(profile, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'tailorcv-profile.json';
  a.click();
  URL.revokeObjectURL(url);
}

function isProfile(x: unknown): x is Profile {
  const p = x as Profile;
  return (
    !!p &&
    p.version === 1 &&
    typeof p.personal === 'object' &&
    typeof p.summary === 'object' &&
    Array.isArray(p.skills) &&
    Array.isArray(p.education) &&
    Array.isArray(p.projects) &&
    Array.isArray(p.certificates)
  );
}

export async function importProfile(file: File): Promise<Profile> {
  const data: unknown = JSON.parse(await file.text());
  if (!isProfile(data)) throw new Error('This file is not a TailorCV profile.');
  return data;
}
