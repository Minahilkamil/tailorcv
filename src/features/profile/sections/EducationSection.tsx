import type { Education } from '../../../types/profile';
import { Field } from '../../../components/Field';
import { newId } from '../../../lib/id';
import { needs } from '../../../lib/placeholders';

interface Props {
  items: Education[];
  onChange: (items: Education[]) => void;
}

export function EducationSection({ items, onChange }: Props) {
  const patch = (id: string, p: Partial<Education>) => onChange(items.map((e) => (e.id === id ? { ...e, ...p } : e)));

  return (
    <section className="card">
      <h2>Education</h2>
      {items.map((e) => (
        <div className="subcard" key={e.id}>
          <div className="grid2">
            <Field label="Institution">
              <input className={needs(e.institution)} value={e.institution} onChange={(ev) => patch(e.id, { institution: ev.target.value })} />
            </Field>
            <Field label="Period">
              <input className={needs(e.period)} value={e.period} onChange={(ev) => patch(e.id, { period: ev.target.value })} />
            </Field>
          </div>
          <Field label="Degree">
            <input className={needs(e.degree)} value={e.degree} onChange={(ev) => patch(e.id, { degree: ev.target.value })} />
          </Field>
          <button type="button" className="btn ghost danger" onClick={() => onChange(items.filter((x) => x.id !== e.id))}>
            Remove
          </button>
        </div>
      ))}
      <button type="button" className="btn" onClick={() => onChange([...items, { id: newId(), institution: '', degree: '', period: '' }])}>
        Add education
      </button>
    </section>
  );
}
