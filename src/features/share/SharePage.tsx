import { useEffect, useState } from 'react';
import type { CvMode, Profile } from '../../types/profile';
import { ApiError } from '../../lib/api';
import { MODE_LABEL } from '../cv/buildSelection';
import { copyText } from '../write/clipboard';
import { getPublish, savePublish } from './publishApi';
import type { PublishSettings, SectionKey } from './publishApi';
import { slugError, slugify } from './slug';

const CONTACT: { key: 'show_location' | 'show_email' | 'show_phone' | 'show_linkedin' | 'show_github'; label: string }[] = [
  { key: 'show_location', label: 'Location' },
  { key: 'show_email', label: 'Email' },
  { key: 'show_phone', label: 'Phone' },
  { key: 'show_linkedin', label: 'LinkedIn' },
  { key: 'show_github', label: 'GitHub' },
];
const SECTIONS: { key: SectionKey; label: string }[] = [
  { key: 'skills', label: 'Skills' },
  { key: 'projects', label: 'Projects' },
  { key: 'education', label: 'Education' },
  { key: 'certificates', label: 'Certificates' },
];

export function SharePage({ profile }: { profile: Profile }) {
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [slug, setSlug] = useState('');
  const [published, setPublished] = useState(false);
  const [settings, setSettings] = useState<PublishSettings | null>(null);
  const [savedSlug, setSavedSlug] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    getPublish()
      .then((s) => {
        if (!alive) return;
        setSlug(s.slug ?? slugify(profile.personal.fullName));
        setSavedSlug(s.slug);
        setPublished(s.published);
        setSettings(s.settings);
        setLoaded(true);
      })
      .catch((e) => alive && setLoadError(e instanceof Error ? e.message : 'Could not load.'));
    return () => {
      alive = false;
    };
  }, [profile.personal.fullName]);

  if (loadError) return <main className="main"><p className="error" role="alert">{loadError}</p></main>;
  if (!loaded || !settings) return <p className="loading">Loading…</p>;

  const set = (patch: Partial<PublishSettings>) => setSettings({ ...settings, ...patch });
  const url = `${window.location.origin}/u/${slug}`;
  const problem = slugError(slug);
  const unfinished = JSON.stringify(profile).includes('[edit:');

  const save = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const s = await savePublish({ slug, published, settings });
      setSavedSlug(s.slug);
      setMessage(s.published ? 'Saved. Your page is live.' : 'Saved. Your page is not public.');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not save.');
    }
    setBusy(false);
  };

  return (
    <main className="main">
      <header className="topbar">
        <div>
          <h1>Public page</h1>
          <p className="hint">A clean page recruiters can open without an account. It shows only what you choose here and updates when you edit your profile.</p>
        </div>
      </header>

      <section className="card">
        <h2>Link</h2>
        <label className="field">
          <span className="field-label">Link name</span>
          <div className="slugrow">
            <span className="muted">{`${window.location.origin}/u/`}</span>
            <input value={slug} aria-label="Link name" onChange={(e) => setSlug(e.target.value.toLowerCase())} />
          </div>
        </label>
        {slug && problem && <p className="error">{problem}</p>}
        <label className="mode">
          <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
          Published: anyone with the link can see this page
        </label>
      </section>

      <section className="card" style={{ marginTop: 14 }}>
        <h2>What to show</h2>
        <p className="hint">Your name always shows. Email and phone are off until you turn them on.</p>
        <fieldset>
          <legend>Contact</legend>
          {CONTACT.map((c) => (
            <label className="mode" key={c.key}>
              <input type="checkbox" checked={settings[c.key]} onChange={(e) => set({ [c.key]: e.target.checked })} />
              {c.label}
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>Sections</legend>
          {SECTIONS.map((s) => (
            <label className="mode" key={s.key}>
              <input type="checkbox" checked={settings.sections[s.key]} onChange={(e) => set({ sections: { ...settings.sections, [s.key]: e.target.checked } })} />
              {s.label}
            </label>
          ))}
        </fieldset>
        <label className="field" style={{ marginTop: 12 }}>
          <span className="field-label">Which summary to show</span>
          <select value={settings.summary_mode} onChange={(e) => set({ summary_mode: e.target.value as CvMode })}>
            {(Object.keys(MODE_LABEL) as CvMode[]).map((m) => (
              <option key={m} value={m}>
                {MODE_LABEL[m]}
              </option>
            ))}
          </select>
        </label>
        <label className="mode">
          <input type="checkbox" checked={settings.indexable} onChange={(e) => set({ indexable: e.target.checked })} />
          Let search engines find this page (off by default)
        </label>
        {unfinished && <p className="warnbox">Text that still says [edit: …] is hidden from the public page automatically. Finish it in Profile to show it.</p>}
      </section>

      <div className="row" style={{ marginTop: 14 }}>
        <button className="btn" disabled={busy || !!problem} onClick={save}>
          {busy ? 'Saving…' : 'Save'}
        </button>
        {savedSlug && published && (
          <>
            <a className="btn ghost linkbtn" href={`/u/${savedSlug}`} target="_blank" rel="noopener noreferrer">
              Open my page
            </a>
            <button
              className="btn ghost"
              onClick={async () => {
                if (await copyText(`${window.location.origin}/u/${savedSlug}`)) {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }
              }}
            >
              {copied ? 'Copied ✓' : 'Copy link'}
            </button>
          </>
        )}
      </div>
      {message && <p role="status" className="hint" style={{ marginTop: 10 }}>{message} {savedSlug && published ? url : ''}</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </main>
  );
}
