import { useState } from 'react';
import { Field } from '../../components/Field';

export interface SaveForm {
  company: string;
  role: string;
  link: string;
  status: 'applied' | 'saved';
}

interface Props {
  suggestedRole: string;
  onSave: (f: SaveForm) => void;
  onOpenTracker: () => void;
}

export function SaveToTracker({ suggestedRole, onSave, onOpenTracker }: Props) {
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [link, setLink] = useState('');
  const [status, setStatus] = useState<SaveForm['status']>('applied');
  const [done, setDone] = useState(false);

  const submit = () => {
    if (!company.trim()) return;
    onSave({ company: company.trim(), role: role.trim() || suggestedRole, link: link.trim(), status });
    setCompany('');
    setRole('');
    setLink('');
    setDone(true);
  };

  return (
    <div className="track">
      <h3>Track this application</h3>
      <p className="hint">Saves this exact CV, the job ad and the match score.</p>
      <Field label="Company">
        <input
          value={company}
          onChange={(e) => {
            setCompany(e.target.value);
            setDone(false);
          }}
        />
      </Field>
      <Field label="Role">
        <input value={role} placeholder={suggestedRole || 'Job title'} onChange={(e) => setRole(e.target.value)} />
      </Field>
      <Field label="Job link (optional)">
        <input value={link} placeholder="https://…" onChange={(e) => setLink(e.target.value)} />
      </Field>
      <label className="mode">
        <input type="radio" name="trackstatus" checked={status === 'applied'} onChange={() => setStatus('applied')} />
        I have applied (remind me to follow up in 7 days)
      </label>
      <label className="mode">
        <input type="radio" name="trackstatus" checked={status === 'saved'} onChange={() => setStatus('saved')} />
        Save for later
      </label>
      <div className="row" style={{ marginTop: 8 }}>
        <button type="button" className="btn" disabled={!company.trim()} onClick={submit}>
          Save to tracker
        </button>
        {done && (
          <button type="button" className="btn ghost" onClick={onOpenTracker}>
            Saved. Open tracker
          </button>
        )}
      </div>
    </div>
  );
}
