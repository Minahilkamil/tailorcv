import type { Personal } from '../../../types/profile';
import { Field } from '../../../components/Field';

interface Props {
  value: Personal;
  onChange: (v: Personal) => void;
}

const FIELDS: { key: keyof Personal; label: string; type?: string; hint?: string }[] = [
  { key: 'fullName', label: 'Full name', hint: 'First and last name' },
  { key: 'email', label: 'Email', type: 'email', hint: 'name@example.com' },
  { key: 'phone', label: 'Phone (optional)', type: 'tel' },
  { key: 'location', label: 'Location', hint: 'City, Country' },
  { key: 'linkedin', label: 'LinkedIn URL', hint: 'linkedin.com/in/your-name' },
  { key: 'github', label: 'GitHub URL', hint: 'github.com/your-username' },
];

export function PersonalSection({ value, onChange }: Props) {
  return (
    <section className="card">
      <h2>Personal details</h2>
      <p className="hint">UK CVs: no photo, no age, no date of birth. Phone is optional.</p>
      <div className="grid2">
        {FIELDS.map((f) => (
          <Field key={f.key} label={f.label}>
            <input type={f.type ?? 'text'} placeholder={f.hint} value={value[f.key]} onChange={(e) => onChange({ ...value, [f.key]: e.target.value })} />
          </Field>
        ))}
      </div>
    </section>
  );
}
