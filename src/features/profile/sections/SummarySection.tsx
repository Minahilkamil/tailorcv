import type { CvMode, Profile } from '../../../types/profile';
import { Field } from '../../../components/Field';

interface Props {
  value: Profile['summary'];
  onChange: (v: Profile['summary']) => void;
}

const MODES: { key: CvMode; label: string }[] = [
  { key: 'tech', label: 'Tech (developer / QA)' },
  { key: 'support', label: 'IT Support' },
  { key: 'general', label: 'General (retail, library, campus)' },
];

export function SummarySection({ value, onChange }: Props) {
  return (
    <section className="card">
      <h2>Summaries</h2>
      <p className="hint">One short summary per CV mode. The right one is picked automatically for each job.</p>
      {MODES.map((m) => (
        <Field key={m.key} label={m.label}>
          <textarea rows={3} placeholder="2–3 sentences: who you are, what you build, what you are looking for" value={value[m.key]} onChange={(e) => onChange({ ...value, [m.key]: e.target.value })} />
        </Field>
      ))}
    </section>
  );
}
