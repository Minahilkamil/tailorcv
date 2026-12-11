import { useState } from 'react';
import type { SavedCv } from '../../types/cv';
import { Field } from '../../components/Field';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useToast } from '../../components/Toast';

interface Props {
  list: SavedCv[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onCreate: (name: string) => void;
  onRename: (id: string, name: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

/** The list of saved CVs: switch between them, or create / rename / duplicate / delete one. */
export function CvList({ list, activeId, onSelect, onCreate, onRename, onDuplicate, onDelete }: Props) {
  const toast = useToast();
  const active = list.find((c) => c.id === activeId) ?? list[0] ?? null;

  const [editing, setEditing] = useState<'new' | 'rename' | null>(null);
  const [name, setName] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const startNew = () => {
    setName('');
    setEditing('new');
  };
  const startRename = () => {
    if (!active) return;
    setName(active.name);
    setEditing('rename');
  };

  const submitName = () => {
    const clean = name.trim();
    if (!clean) return;
    if (editing === 'new') {
      onCreate(clean);
      toast.success(`Created “${clean}”.`);
    } else if (editing === 'rename' && active) {
      onRename(active.id, clean);
      toast.success(`Renamed to “${clean}”.`);
    }
    setEditing(null);
    setName('');
  };

  const duplicate = () => {
    if (!active) return;
    onDuplicate(active.id);
    toast.success(`Duplicated “${active.name}”.`);
  };

  const confirmDelete = () => {
    if (!active) return;
    onDelete(active.id);
    setConfirmOpen(false);
    toast.info(`Deleted “${active.name}”.`);
  };

  return (
    <div className="cv-list">
      <h2>My CVs</h2>
      <p className="hint">Tailor one CV per job. Your profile stays shared across all of them.</p>

      <Field label="Saved CVs">
        <select value={active?.id ?? ''} onChange={(e) => onSelect(e.target.value)}>
          {list.map((cv) => (
            <option key={cv.id} value={cv.id}>
              {cv.name}
            </option>
          ))}
        </select>
      </Field>

      <div className="row cv-list-actions">
        <button type="button" className="btn ghost" onClick={startNew}>
          New CV
        </button>
        <button type="button" className="btn ghost" onClick={startRename} disabled={!active}>
          Rename
        </button>
        <button type="button" className="btn ghost" onClick={duplicate} disabled={!active}>
          Duplicate
        </button>
        <button type="button" className="btn ghost danger" onClick={() => setConfirmOpen(true)} disabled={!active}>
          Delete
        </button>
      </div>

      {editing && (
        <form
          className="cv-list-form"
          onSubmit={(e) => {
            e.preventDefault();
            submitName();
          }}
        >
          <Field label={editing === 'new' ? 'New CV name' : 'New name'}>
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <div className="row">
            <button type="submit" className="btn" disabled={!name.trim()}>
              {editing === 'new' ? 'Create CV' : 'Save name'}
            </button>
            <button type="button" className="btn ghost" onClick={() => setEditing(null)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this CV?"
        confirmLabel="Delete CV"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={confirmDelete}
      >
        “{active?.name}” and its tailoring will be removed. Your profile is not affected.
      </ConfirmDialog>
    </div>
  );
}
