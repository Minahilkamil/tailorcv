export interface AnswerEntry {
  id: string;
  question: string;
  answer: string;
}

/** Questions that come up on almost every application form. Answers start empty: you write the facts. */
export const BUILT_IN: { id: string; question: string; hint: string }[] = [
  { id: 'availability', question: 'Availability (hours per week and start date)', hint: 'Be exact and honest. Check your visa work limits and term dates with your university.' },
  { id: 'right-to-work', question: 'Right to work in the UK', hint: 'State your situation accurately. Do not guess; check gov.uk or your university international office.' },
  { id: 'notice', question: 'Notice period / earliest start date', hint: 'For student roles this is usually "I can start from …".' },
  { id: 'why-company', question: 'Why do you want to work here?', hint: 'Write it once with {company} and {role}, then reuse it. Add one real detail about the company.' },
  { id: 'why-role', question: 'Why this role?', hint: 'Link it to your degree and projects.' },
  { id: 'about-me', question: 'Tell us about yourself', hint: '3-4 sentences: study, what you build, what you want next.' },
  { id: 'strengths', question: 'What are your strengths?', hint: 'Pick two and back each with a real example.' },
  { id: 'salary', question: 'Salary expectation', hint: 'For part-time roles, "In line with the advertised rate" is common.' },
];

export const createStarterAnswers = (): AnswerEntry[] => BUILT_IN.map(({ id, question }) => ({ id, question, answer: '' }));
export const hintFor = (id: string): string | undefined => BUILT_IN.find((b) => b.id === id)?.hint;

export interface TokenValues {
  company: string;
  role: string;
  name: string;
}

/** Replaces {company}, {role}, {name}. Empty values are left as the visible token so you notice them. */
export function fillTokens(text: string, v: TokenValues): string {
  return text
    .replace(/\{company\}/gi, v.company.trim() || '{company}')
    .replace(/\{role\}/gi, v.role.trim() || '{role}')
    .replace(/\{name\}/gi, v.name.trim() || '{name}');
}

export const hasTokens = (text: string): boolean => /\{(company|role|name)\}/i.test(text);
