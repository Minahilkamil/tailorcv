import { DICTIONARY } from './skillsDictionary';
import type { DictEntry } from './skillsDictionary';

const entryByName = new Map<string, DictEntry>(DICTIONARY.map((d) => [d.name, d]));
const regexCache = new Map<string, RegExp>();

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

function regexFor(name: string): RegExp {
  let re = regexCache.get(name);
  if (!re) {
    const aliases = entryByName.get(name)?.aliases ?? [name.toLowerCase()];
    // Not part of a longer word/token: "java" must not match "javascript", "c#" must not match "c#x".
    re = new RegExp(`(?<![a-z0-9+#.])(?:${aliases.map(esc).join('|')})(?![a-z0-9+#])`, 'g');
    regexCache.set(name, re);
  }
  return re;
}

/** How many times a skill (or a custom keyword) appears in the text. */
export function countIn(text: string, name: string): number {
  let t = text.toLowerCase();
  for (const m of entryByName.get(name)?.mask ?? []) t = t.split(m).join(' ');
  return (t.match(regexFor(name)) ?? []).length;
}

/** Turn what the user typed into the dictionary's canonical name when possible. */
export function canonicalName(input: string): string {
  const v = input.trim().toLowerCase();
  const hit = DICTIONARY.find((d) => d.name.toLowerCase() === v || d.aliases.includes(v));
  return hit ? hit.name : input.trim();
}
