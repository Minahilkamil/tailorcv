import { forwardRef } from 'react';
import type { ReactNode } from 'react';
import type { Profile } from '../../types/profile';
import type { CvSelection } from '../../types/cv';
import { SECTION_ORDER } from './buildSelection';
import type { SectionKey } from './buildSelection';
import './cv.css';

interface Props {
  profile: Profile;
  selection: CvSelection;
  /** Screen-only: highlights a bullet (e.g. while hovering its checkbox). */
  highlightId?: string | null;
  /** Screen-only: lets the person click a bullet to drop it from the CV. */
  onBulletClick?: (id: string) => void;
}

const toHref = (v: string) => (/^(https?:|mailto:)/.test(v) ? v : v.includes('@') ? `mailto:${v}` : `https://${v}`);
const isLink = (v: string) => /linkedin|github|\.com|\.dev|\.io|@/.test(v);

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="cv-sec">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

/** UK-style CV: single column, no photo, no date of birth, ATS-friendly plain structure. */
export const CvDocument = forwardRef<HTMLElement, Props>(function CvDocument({ profile, selection, highlightId, onBulletClick }, ref) {
  const { personal } = profile;
  const chosen = new Set(selection.bulletIds);

  const rank = (id: string) => {
    const i = selection.projectOrder?.indexOf(id) ?? -1;
    return i === -1 ? Number.MAX_SAFE_INTEGER : i;
  };
  const projects = profile.projects
    .map((p) => ({ ...p, bullets: p.bullets.filter((b) => chosen.has(b.id)) }))
    .filter((p) => p.bullets.length > 0)
    .sort((a, b) => rank(a.id) - rank(b.id));

  const preferred = (selection.skillOrder ?? []).filter((s) => profile.skills.includes(s));
  const skills = [...preferred, ...profile.skills.filter((s) => !preferred.includes(s))];

  const contact = [personal.email, personal.phone, personal.location, personal.linkedin, personal.github].filter(Boolean);

  const sections: Record<SectionKey, ReactNode> = {
    skills: profile.skills.length > 0 && (
      <Section title="Technical skills" key="skills">
        <p>{skills.join(', ')}</p>
      </Section>
    ),
    projects: projects.length > 0 && (
      <Section title="Projects" key="projects">
        {projects.map((p) => (
          <div className="cv-item" key={p.id}>
            <div className="cv-head">
              <strong>{p.name}</strong>
              <span>{p.stack}</span>
            </div>
            <ul>
              {p.bullets.map((b) => (
                <li
                  key={b.id}
                  className={[onBulletClick ? 'clickable' : '', highlightId === b.id ? 'hl' : ''].join(' ').trim() || undefined}
                  title={onBulletClick ? 'Click to remove from this CV' : undefined}
                  onClick={onBulletClick ? () => onBulletClick(b.id) : undefined}
                >
                  {b.text}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Section>
    ),
    education: profile.education.length > 0 && (
      <Section title="Education" key="education">
        {profile.education.map((e) => (
          <div className="cv-item" key={e.id}>
            <div className="cv-head">
              <strong>{e.institution}</strong>
              <span>{e.period}</span>
            </div>
            <div>{e.degree}</div>
          </div>
        ))}
      </Section>
    ),
    certificates: profile.certificates.length > 0 && (
      <Section title="Training and certifications" key="certificates">
        <p>{profile.certificates.join(' • ')}</p>
      </Section>
    ),
  };

  return (
    <article className="cv-paper" ref={ref}>
      <header className="cv-top">
        <h1>{personal.fullName || 'Your name'}</h1>
        <p className="cv-contact">
          {contact.map((c, i) => (
            <span key={c}>
              {i > 0 && ' | '}
              {isLink(c) ? <a href={toHref(c)}>{c}</a> : c}
            </span>
          ))}
        </p>
      </header>

      {profile.summary[selection.mode].trim() && (
        <Section title="Personal profile">
          <p>{profile.summary[selection.mode]}</p>
        </Section>
      )}

      {SECTION_ORDER[selection.mode].map((key) => sections[key])}
    </article>
  );
});
