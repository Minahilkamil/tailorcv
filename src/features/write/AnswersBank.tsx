import { useState } from 'react';
import type { Application } from '../../types/application';
import { Field } from '../../components/Field';
import { newId } from '../../lib/id';
import { fillTokens, hasTokens, hintFor } from './answers';
import type { AnswerEntry } from './answers';
import { copyText } from './clipboard';

interface Props {
  answers: AnswerEntry[];
  onChange: (list: AnswerEntry[]) => void;
  apps: Application[];
  name: string;
}

export function AnswersBank({ answers, onChange, apps, name }: Props) {
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [copied, setCopied] = useState<string | null>(null);

  const patch = (id: string, p: Partial<AnswerEntry>) => onChange(answers.map((a) => (a.id === id ? { ...a, ...p } : a)));
  const values = { company, role, name };

  const copy = async (a: AnswerEntry) => {
    if (await copyText(fillTokens(a.answer, values))) {
      setCopied(a.id);
      setTimeout(() => setCopied((c) => (c === a.id ? null : c)), 1500);
    }
  };

  const pickApp = (id: string) => {
    const app = apps.find((a) => a.id === id);
    if (app) {
      setCompany(app.company);
      setRole(app.role);
    }
  };

  return (
    <section>
      <div className="card">
        <h2>Fill for a job</h2>
        <p className="hint">
          Write answers once. Use <code>{'{company}'}</code>, <code>{'{role}'}</code> and <code>{'{name}'}</code> where they change. Copy fills them in for you.
        </p>
        <div className="grid2">
          <Field label="Company">
            <input value={company} onChange={(e) => setCompany(e.target.value)} />
          </Field>
          <Field label="Role">
            <input value={role} onChange={(e) => setRole(e.target.value)} />
          </Field>
        </div>
        {apps.length > 0 && (
          <Field label="Or use a tracked application">
            <select defaultValue="" onChange={(e) => pickApp(e.target.value)}>
              <option value="">Choose…</option>
              {apps.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.company || 'Untitled'} {a.role ? `- ${a.role}` : ''}
                </option>
              ))}
            </select>
          </Field>
        )}
      </div>

      {answers.map((a) => {
        const hint = hintFor(a.id);
        return (
          <div className="card answer" key={a.id}>
            <Field label="Question">
              <input value={a.question} onChange={(e) => patch(a.id, { question: e.target.value })} />
            </Field>
            {hint && <p className="hint">{hint}</p>}
            <textarea rows={4} aria-label={`Answer: ${a.question}`} value={a.answer} placeholder="Write your answer…" onChange={(e) => patch(a.id, { answer: e.target.value })} />
            {hasTokens(a.answer) && (company || role) && <p className="preview">{fillTokens(a.answer, values)}</p>}
            <div className="row" style={{ marginTop: 8 }}>
              <button type="button" className="btn" disabled={!a.answer.trim()} onClick={() => copy(a)}>
                {copied === a.id ? 'Copied ✓' : 'Copy'}
              </button>
              <button
                type="button"
                className="btn ghost danger"
                onClick={() => {
                  if (confirm('Delete this question?')) onChange(answers.filter((x) => x.id !== a.id));
                }}
              >
                Delete
              </button>
            </div>
          </div>
        );
      })}

      <button type="button" className="btn" onClick={() => onChange([...answers, { id: newId(), question: '', answer: '' }])}>
        Add a question
      </button>
    </section>
  );
}
