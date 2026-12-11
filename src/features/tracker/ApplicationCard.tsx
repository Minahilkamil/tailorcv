import { useState } from 'react';
import type { AppStatus, Application } from '../../types/application';
import { STATUSES } from '../../types/application';
import { Field } from '../../components/Field';
import { addDays, prettyDate } from '../../lib/dates';
import { FOLLOW_UP_DAYS, isFollowUpDue, safeUrl } from './logic';

interface Props {
  app: Application;
  today: string;
  onUpdate: (id: string, patch: Partial<Application>) => void;
  onStatus: (id: string, status: AppStatus) => void;
  onDelete: (id: string) => void;
  onView: (app: Application) => void;
}

export function ApplicationCard({ app, today, onUpdate, onStatus, onDelete, onView }: Props) {
  const [open, setOpen] = useState(false);
  const due = isFollowUpDue(app, today);
  const href = safeUrl(app.link);
  const patch = (p: Partial<Application>) => onUpdate(app.id, p);

  return (
    <article className={due ? 'appcard due' : 'appcard'}>
      <div className="app-row">
        <button type="button" className="app-main" aria-expanded={open} onClick={() => setOpen(!open)}>
          <strong>{app.company || 'Untitled company'}</strong>
          <span className="muted">{app.role}</span>
        </button>
        {app.matchScore !== null && <span className="pill">{app.matchScore}% match</span>}
        <select className={`status st-${app.status}`} value={app.status} aria-label="Status" onChange={(e) => onStatus(app.id, e.target.value as AppStatus)}>
          {STATUSES.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      <div className="app-meta">
        <span>{app.appliedAt ? `Applied ${prettyDate(app.appliedAt)}` : 'Not applied yet'}</span>
        {app.status === 'applied' && app.followUpAt && (
          <span className={due ? 'chipdue' : 'chipinfo'}>{due ? `Follow up due since ${prettyDate(app.followUpAt)}` : `Follow up ${prettyDate(app.followUpAt)}`}</span>
        )}
      </div>

      {open && (
        <div className="app-body">
          <div className="grid2">
            <Field label="Company">
              <input value={app.company} onChange={(e) => patch({ company: e.target.value })} />
            </Field>
            <Field label="Role">
              <input value={app.role} onChange={(e) => patch({ role: e.target.value })} />
            </Field>
            <Field label="Job link">
              <input value={app.link} placeholder="https://…" onChange={(e) => patch({ link: e.target.value })} />
            </Field>
            <Field label="Date applied">
              <input type="date" value={app.appliedAt} onChange={(e) => patch({ appliedAt: e.target.value })} />
            </Field>
            {app.status === 'applied' && (
              <Field label="Follow-up date">
                <input type="date" value={app.followUpAt ?? ''} onChange={(e) => patch({ followUpAt: e.target.value || null })} />
              </Field>
            )}
          </div>

          <Field label="Notes">
            <textarea rows={3} value={app.notes} placeholder="Contact name, interview date, what they said…" onChange={(e) => patch({ notes: e.target.value })} />
          </Field>

          {app.gaps.length > 0 && (
            <p className="gapnote">
              Skills this job wanted that your profile did not have: <strong>{app.gaps.join(', ')}</strong>
            </p>
          )}

          <details>
            <summary>Job description</summary>
            <pre className="jdtext">{app.jdText || 'No job description saved.'}</pre>
          </details>

          <div className="row" style={{ marginTop: 12 }}>
            <button type="button" className="btn" onClick={() => onView(app)}>
              View the CV I sent
            </button>
            {href && (
              <a className="btn ghost linkbtn" href={href} target="_blank" rel="noopener noreferrer">
                Open job link
              </a>
            )}
            {due && (
              <button type="button" className="btn ghost" onClick={() => patch({ followUpAt: addDays(today, FOLLOW_UP_DAYS) })}>
                Followed up: remind me in {FOLLOW_UP_DAYS} days
              </button>
            )}
            <button
              type="button"
              className="btn ghost danger"
              onClick={() => {
                if (confirm(`Delete the application to ${app.company || 'this company'}?`)) onDelete(app.id);
              }}
            >
              Delete
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
