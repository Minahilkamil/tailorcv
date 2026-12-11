import { describe, expect, it } from 'vitest';
import { analyzeJd } from './analyzeJd';

const find = (jd: string, name: string) => analyzeJd(jd).keywords.find((k) => k.name === name);

describe('analyzeJd', () => {
  it('splits Essential and Desirable sections', () => {
    const jd = 'Developer\nEssential:\n- React and TypeScript\nDesirable:\n- Docker\n- AWS';
    expect(find(jd, 'React')?.importance).toBe('must');
    expect(find(jd, 'TypeScript')?.importance).toBe('must');
    expect(find(jd, 'Docker')?.importance).toBe('nice');
    expect(find(jd, 'AWS')?.importance).toBe('nice');
  });

  it('applies "is a plus" only to its own sentence', () => {
    const jd = 'Essential skills: customer service, Microsoft Office. Active Directory is a plus.';
    expect(find(jd, 'Microsoft Office')?.importance).toBe('must');
    expect(find(jd, 'Customer Service')?.importance).toBe('must');
    expect(find(jd, 'Active Directory')?.importance).toBe('nice');
  });

  it('does not mistake "Ideally ..." lines for a section heading', () => {
    const jd = 'Ideally 2 years of React\nNode.js required';
    expect(find(jd, 'React')?.importance).toBe('nice');
    expect(find(jd, 'Node.js')?.importance).toBe('must');
  });

  it('does not count React for React Native, or Java for JavaScript', () => {
    const native = analyzeJd('We build apps with React Native.').keywords.map((k) => k.name);
    expect(native).toContain('React Native');
    expect(native).not.toContain('React');
    const js = analyzeJd('Strong JavaScript skills.').keywords.map((k) => k.name);
    expect(js).toContain('JavaScript');
    expect(js).not.toContain('Java');
  });

  it('matches special names like C# and CI/CD', () => {
    const names = analyzeJd('Experience with C# and CI/CD pipelines.').keywords.map((k) => k.name);
    expect(names).toEqual(expect.arrayContaining(['C#', 'CI/CD']));
  });

  it('marks soft skills as soft', () => {
    expect(find('Good communication skills.', 'Communication')?.soft).toBe(true);
    expect(find('Strong SQL.', 'SQL')?.soft).toBe(false);
  });

  it('suggests the right CV mode', () => {
    expect(analyzeJd('Junior Full Stack Developer. React and Node.js.').mode).toBe('tech');
    expect(analyzeJd('IT Support Technician (1st line). Service desk tickets.').mode).toBe('support');
    expect(analyzeJd('Part-time Sales Assistant in our retail team.').mode).toBe('general');
  });

  it('returns nothing for an empty or unrelated ad', () => {
    expect(analyzeJd('').keywords).toEqual([]);
    expect(analyzeJd('We value kindness.').keywords).toEqual([]);
  });
});
