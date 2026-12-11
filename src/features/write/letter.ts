import type { Profile } from '../../types/profile';
import type { CvSelection } from '../../types/cv';
import type { LetterKind } from '../../types/application';
import { analyzeJd } from '../jd/analyzeJd';
import { computeMatch } from '../jd/matchProfile';
import { hasPlaceholder } from '../../lib/placeholders';

export interface LetterInput {
  profile: Profile;
  selection: CvSelection;
  jdText: string;
  company: string;
  role: string;
  kind: LetterKind;
  /** Your own availability answer from the answers bank (already filled in), or empty. */
  availability: string;
}

export interface Letter {
  subject: string;
  body: string;
  warnings: string[];
}

const joinList = (items: string[]): string => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);
const firstSentence = (t: string): string => t.trim().split(/(?<=[.!?])\s+/)[0] ?? '';

/**
 * Builds a draft from facts already in your profile and the CV you selected.
 * It only re-uses your own wording; it adds no new claims. You edit it before sending.
 */
export function buildLetter({ profile, selection, jdText, company, role, kind, availability }: LetterInput): Letter {
  const { personal } = profile;
  const warnings: string[] = [];
  const used: string[] = [];

  if (!company.trim()) warnings.push('Add the company name.');
  if (!role.trim()) warnings.push('Add the role title.');
  if (!personal.fullName.trim()) warnings.push('Add your name in Profile.');

  // 1. Opening
  const target = role.trim() && company.trim() ? `the ${role.trim()} role at ${company.trim()}` : role.trim() ? `the ${role.trim()} role` : company.trim() ? `a position at ${company.trim()}` : 'this position';
  const paragraphs: string[] = [`Dear Hiring Manager,`, `I am writing to apply for ${target}.`];

  // 2. Who you are (your own summary text for the chosen mode)
  const summary = profile.summary[selection.mode].trim();
  if (summary) {
    const intro = kind === 'email' ? firstSentence(summary) : summary;
    used.push(intro);
    paragraphs.push(intro);
  }

  // 3. Evidence: bullets you already selected for the CV
  const chosen = new Set(selection.bulletIds);
  const order = selection.projectOrder ?? profile.projects.map((p) => p.id);
  const examples = order
    .map((id) => profile.projects.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => !!p)
    .map((p) => ({ name: p.name, bullets: p.bullets.filter((b) => chosen.has(b.id)) }))
    .filter((p) => p.bullets.length > 0)
    .slice(0, kind === 'email' ? 2 : 3);
  if (examples.length > 0) {
    const lines = examples.map((p) => `- ${p.name}: ${p.bullets[0].text}`);
    used.push(...examples.map((p) => p.bullets[0].text));
    paragraphs.push(`Examples from my projects that relate to this role:\n${lines.join('\n')}`);
  }

  // 4. Skills the ad asks for AND your profile can back up
  if (jdText.trim()) {
    const kws = analyzeJd(jdText).keywords;
    const backed = computeMatch(profile, kws)
      .items.filter((i) => i.evidence === 'both' || i.evidence === 'project')
      .map((i) => i.keyword.name)
      .slice(0, 5);
    if (backed.length > 0) paragraphs.push(`The skills in your advert that I can back up with project work include ${joinList(backed)}.`);
  } else {
    warnings.push('No job description saved, so the skills sentence was left out.');
  }

  // 5. Availability (from your answers bank)
  if (availability.trim()) {
    used.push(availability);
    paragraphs.push(`Availability: ${availability.trim()}`);
  }

  // 6. Close
  paragraphs.push(
    kind === 'email'
      ? `I have attached my CV and would be glad to discuss the role further. Thank you for your time.`
      : `I would welcome the opportunity to discuss how I could contribute${company.trim() ? ` to ${company.trim()}` : ''}. Thank you for considering my application.`,
  );
  const contact = [personal.email, personal.phone].filter(Boolean).join(' | ');
  paragraphs.push(`Kind regards,\n${personal.fullName.trim()}${contact ? `\n${contact}` : ''}`);

  if (used.some(hasPlaceholder)) warnings.push('Some text still says [edit: …]. Fix it in your Profile, then regenerate.');
  if (/\{(company|role|name)\}/i.test(availability)) warnings.push('Your availability answer still has an unfilled {token}.');

  return {
    subject: `Application for ${role.trim() || 'the advertised role'}${personal.fullName.trim() ? ` - ${personal.fullName.trim()}` : ''}`,
    body: paragraphs.join('\n\n'),
    warnings,
  };
}

export const wordCount = (t: string): number => (t.trim() ? t.trim().split(/\s+/).length : 0);
