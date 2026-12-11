import { useState } from 'react';
import type { Bullet, Project } from '../../../types/profile';
import { Field } from '../../../components/Field';
import { newId } from '../../../lib/id';
import { hasPlaceholder, needs } from '../../../lib/placeholders';

interface Props {
  items: Project[];
  onChange: (items: Project[]) => void;
}

const parseTags = (s: string) =>
  s
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);

const LONG_BULLET = 160;

export function ProjectsSection({ items, onChange }: Props) {
  const [open, setOpen] = useState<string | null>(items[0]?.id ?? null);

  const patchProject = (id: string, p: Partial<Project>) => onChange(items.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const patchBullet = (project: Project, bulletId: string, p: Partial<Bullet>) =>
    patchProject(project.id, { bullets: project.bullets.map((b) => (b.id === bulletId ? { ...b, ...p } : b)) });
  const issues = (p: Project) => [p.name, p.stack, ...p.bullets.map((b) => b.text)].filter(hasPlaceholder).length;

  const move = (index: number, dir: -1 | 1) => {
    const j = index + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[index], next[j]] = [next[j], next[index]];
    onChange(next);
  };

  const addProject = () => {
    const id = newId();
    onChange([...items, { id, name: '', stack: '', bullets: [] }]);
    setOpen(id);
  };

  return (
    <section className="card">
      <h2>Projects</h2>
      <p className="hint">
        Short, true statements. Tags (comma separated) tell the tool when to pick a bullet, e.g. <code>react, sql, ai</code>. Order matters: the top projects
        are used first.
      </p>

      {items.map((p, i) => {
        const isOpen = open === p.id;
        const n = issues(p);
        return (
          <div className={isOpen ? 'acc open' : 'acc'} key={p.id}>
            <button type="button" className="acc-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : p.id)}>
              <span className="acc-title">{p.name || 'Untitled project'}</span>
              <span className="acc-meta">
                {p.bullets.length} {p.bullets.length === 1 ? 'bullet' : 'bullets'}
                {n > 0 && <span className="badge">{n} to fix</span>}
              </span>
              <span className="chev" aria-hidden="true">
                ▾
              </span>
            </button>

            {isOpen && (
              <div className="acc-body">
                <div className="grid2">
                  <Field label="Project name">
                    <input className={needs(p.name)} value={p.name} onChange={(e) => patchProject(p.id, { name: e.target.value })} />
                  </Field>
                  <Field label="Tech stack">
                    <input className={needs(p.stack)} value={p.stack} onChange={(e) => patchProject(p.id, { stack: e.target.value })} />
                  </Field>
                </div>

                {p.bullets.map((b) => (
                  <div className="bullet" key={b.id}>
                    <textarea
                      className={needs(b.text)}
                      rows={2}
                      value={b.text}
                      aria-label="Bullet text"
                      onChange={(e) => patchBullet(p, b.id, { text: e.target.value })}
                    />
                    <span className={b.text.length > LONG_BULLET ? 'count long' : 'count'}>
                      {b.text.length} characters{b.text.length > LONG_BULLET ? '. Long: aim for 1–2 lines on the CV.' : ''}
                    </span>
                    <input
                      aria-label="Tags"
                      placeholder="tags: react, sql"
                      defaultValue={b.tags.join(', ')}
                      onBlur={(e) => patchBullet(p, b.id, { tags: parseTags(e.target.value) })}
                    />
                    <button type="button" className="btn ghost danger" onClick={() => patchProject(p.id, { bullets: p.bullets.filter((x) => x.id !== b.id) })}>
                      Remove bullet
                    </button>
                  </div>
                ))}

                <div className="row">
                  <button type="button" className="btn" onClick={() => patchProject(p.id, { bullets: [...p.bullets, { id: newId(), text: '', tags: [] }] })}>
                    Add bullet
                  </button>
                  <button type="button" className="btn ghost" disabled={i === 0} onClick={() => move(i, -1)}>
                    Move up
                  </button>
                  <button type="button" className="btn ghost" disabled={i === items.length - 1} onClick={() => move(i, 1)}>
                    Move down
                  </button>
                  <button type="button" className="btn ghost danger" onClick={() => onChange(items.filter((x) => x.id !== p.id))}>
                    Remove project
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}

      <button type="button" className="btn" style={{ marginTop: 12 }} onClick={addProject}>
        Add project
      </button>
    </section>
  );
}
