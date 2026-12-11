import { useRef, useState } from 'react';
import type { Profile } from '../../types/profile';
import type { SaveStatus } from './useProfile';
import { PersonalSection } from './sections/PersonalSection';
import { SummarySection } from './sections/SummarySection';
import { EducationSection } from './sections/EducationSection';
import { ProjectsSection } from './sections/ProjectsSection';
import { StringListEditor } from '../../components/StringListEditor';
import { exportProfile, importProfile } from '../../lib/profileIO';
import { SECTIONS, getChecks } from './completeness';
import type { SectionName } from './completeness';

interface Props {
  profile: Profile;
  status: SaveStatus;
  update: (patch: Partial<Profile>) => void;
  replace: (p: Profile) => void;
  reset: () => Promise<void>;
}

export function ProfilePage({ profile, status, update, replace, reset }: Props) {
  const [tab, setTab] = useState<SectionName>('Personal');
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const checks = getChecks(profile);
  const done = checks.filter((c) => c.done).length;
  const todo = checks.filter((c) => !c.done);
  const pct = Math.round((done / checks.length) * 100);
  const pending = (s: SectionName) => todo.filter((c) => c.section === s).length;

  const onImport = async (file?: File) => {
    if (!file) return;
    try {
      replace(await importProfile(file));
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Import failed.');
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div className="shell">
      <aside className="side">
        <p className="side-title">Profile sections</p>
        <nav aria-label="Profile sections">
          {SECTIONS.map((n) => (
            <button key={n} className={n === tab ? 'nav active' : 'nav'} onClick={() => setTab(n)} aria-current={n === tab}>
              <span>{n}</span>
              {pending(n) > 0 ? (
                <span className="badge" aria-label={`${pending(n)} to do`}>
                  {pending(n)}
                </span>
              ) : (
                <span className="tick" aria-label="Complete">
                  ✓
                </span>
              )}
            </button>
          ))}
        </nav>
        <p className="status" role="status">
          {status === 'saving' ? 'Saving…' : 'All changes saved'}
        </p>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <h1>Master profile</h1>
            <p className="hint">Your single source of truth. Every CV is built only from what is written here.</p>
          </div>
          <div className="row">
            <button className="btn ghost" onClick={() => exportProfile(profile)}>
              Export JSON
            </button>
            <button className="btn ghost" onClick={() => fileRef.current?.click()}>
              Import JSON
            </button>
            <button
              className="btn ghost danger"
              onClick={() => {
                if (confirm('Delete this profile from the browser and start again? Use Export JSON first if you want a backup.')) reset();
              }}
            >
              Reset
            </button>
            <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => onImport(e.target.files?.[0])} />
          </div>
        </header>

        <section className="progress" aria-label="Profile completeness">
          <div className="bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <div style={{ width: `${pct}%` }} />
          </div>
          {todo.length === 0 ? (
            <p>Your profile is complete. Every CV will be built from checked facts.</p>
          ) : (
            <>
              <p>
                {done} of {checks.length} steps done. Next up:
              </p>
              <div className="todos">
                {todo.slice(0, 3).map((c) => (
                  <button key={c.label} className="todo" onClick={() => setTab(c.section)}>
                    {c.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </section>

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        {tab === 'Personal' && <PersonalSection value={profile.personal} onChange={(personal) => update({ personal })} />}
        {tab === 'Summaries' && <SummarySection value={profile.summary} onChange={(summary) => update({ summary })} />}
        {tab === 'Skills' && (
          <section className="card">
            <h2>Skills</h2>
            <p className="hint">Only list skills you can talk about in an interview.</p>
            <StringListEditor items={profile.skills} onChange={(skills) => update({ skills })} placeholder="e.g. Docker" />
          </section>
        )}
        {tab === 'Education' && <EducationSection items={profile.education} onChange={(education) => update({ education })} />}
        {tab === 'Projects' && <ProjectsSection items={profile.projects} onChange={(projects) => update({ projects })} />}
        {tab === 'Certificates' && (
          <section className="card">
            <h2>Training &amp; certifications</h2>
            <StringListEditor items={profile.certificates} onChange={(certificates) => update({ certificates })} placeholder="e.g. Microsoft Office" />
          </section>
        )}
      </main>
    </div>
  );
}
