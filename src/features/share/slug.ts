export const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;

/** "Alex Morgan" -> "alex-morgan". Accents are removed, everything else becomes a hyphen. */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '');
}

export function slugError(slug: string): string | null {
  if (!slug) return 'Choose a link name.';
  if (!SLUG_RE.test(slug) || slug.includes('--')) return 'Use 3 to 40 lowercase letters, numbers or single hyphens.';
  return null;
}
