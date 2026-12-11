import { useMemo, useState } from 'react';
import type { Application, LetterKind } from '../../types/application';
import type { Profile } from '../../types/profile';
import { buildLetter, wordCount } from './letter';
import { fillTokens } from './answers';
import type { AnswerEntry } from './answers';
import { copyText } from './clipboard';

interface Props {
  apps: Application[];
  answers: AnswerEntry[];
  onUpdate: (id: string, patch: Partial<Application>) => void;
}

const MAILTO_LIMIT = 1800;

export function CoverLetter({ apps, answers, onUpdate }: Props) {
  const [appId, setAppId] = useState(apps[0]?.id ?? '');
  const [kind, setKind] = useState<LetterKind>('email');
  const [edited, setEdited] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);
  const [savedNote, setSavedNote] = useState(false);

  const app = apps.find((a) => a.id === appId) ?? apps[0];

  const generated = useMemo(() => {
    if (!app) return null;
    const profile: Profile = app.cv.profile;
    const availability = fillTokens(answers.find((a) => a.id === 'availability')?.answer ?? '', {
      company: app.company,
      role: app.role,
      name: profile.personal.fullName,
    });
    return buildLetter({ profile, selection: app.cv.selection, jdText: app.jdText, company: app.company, role: app.role, kind, availability });
  }, [app, answers, kind]);

  if (!app || !generated) {
    return <p className="card empty">No applications yet. In the CV tab, tailor a CV and press "Save to tracker". The letter is then built from that application.</p>;
  }

  const key = `${app.id}:${kind}`;
  const saved = app.letter && app.letter.kind === kind ? app.letter.text : null;
  const text = edited[key] ?? saved ?? generated.body;
  const isEdited = text !== generated.body;

  const regenerate = () => {
    if (isEdited && !confirm('Replace your edits with a fresh draft?')) return;
    setEdited((e) => ({ ...e, [key]: generated.body }));
  };

  const copy = async () => {
    if (await copyText(text)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  const save = () => {
    onUpdate(app.id, { letter: { kind, text } });
    setSavedNote(true);
    setTimeout(() => setSavedNote(false), 1500);
  };

  const mailto = `mailto:?subject=${encodeURIComponent(generated.subject)}&body=${encodeURIComponent(text.replace(/\n/g, '\r\n'))}`;
  const tooLong = mailto.length > MAILTO_LIMIT;

  return (
    <section className="card">
      <div className="grid2">
        <label className="field">
          <span className="field-label">Application</span>
          <select value={app.id} onChange={(e) => setAppId(e.target.value)}>
            {apps.map((a) => (
              <option key={a.id} value={a.id}>
                {a.company || 'Untitled'} {a.role ? `- ${a.role}` : ''}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="kindset">
          <legend>Type</legend>
          <label className="mode">
            <input type="radio" name="kind" checked={kind === 'email'} onChange={() => setKind('email')} />
            Short email
          </label>
          <label className="mode">
            <input type="radio" name="kind" checked={kind === 'letter'} onChange={() => setKind('letter')} />
            Cover letter
          </label>
        </fieldset>
      </div>

      {generated.warnings.length > 0 && (
        <div className="warnbox" role="status">
          {generated.warnings.map((w) => (
            <div key={w}>{w}</div>
          ))}
        </div>
      )}

      {kind === 'email' && (
        <p className="hint">
          Subject: <strong>{generated.subject}</strong>
        </p>
      )}

      <textarea className="letter" rows={20} aria-label="Draft" value={text} onChange={(e) => setEdited((x) => ({ ...x, [key]: e.target.value }))} />
      <p className="hint">
        {wordCount(text)} words. Built only from your profile and the CV you saved. Read it, add one real detail about the company, then send it yourself.
      </p>

      <div className="row">
        <button type="button" className="btn" onClick={copy}>
          {copied ? 'Copied ✓' : 'Copy'}
        </button>
        {kind === 'email' && (
          <a className="btn ghost linkbtn" href={mailto}>
            Open in email app
          </a>
        )}
        <button type="button" className="btn ghost" onClick={save}>
          {savedNote ? 'Saved ✓' : 'Save draft to application'}
        </button>
        <button type="button" className="btn ghost" onClick={regenerate}>
          Regenerate
        </button>
      </div>
      {kind === 'email' && tooLong && <p className="hint">This is long for some email apps. If it gets cut off, use Copy instead.</p>}
    </section>
  );
}
