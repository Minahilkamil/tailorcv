import { useMemo, useState } from 'react';
import type { AppStatus, Application } from '../../types/application';
import { STATUSES } from '../../types/application';
import { CvDocument } from '../cv/CvDocument';
import { ApplicationCard } from './ApplicationCard';
import { getStats, isFollowUpDue, toCsv } from './logic';
import { prettyDate, todayISO } from '../../lib/dates';
import { printAsPdf } from '../../lib/printPdf';

interface Props {
  apps: Application[];
  update: (id: string, patch: Partial<Application>) => void;
  setStatus: (id: string, status: AppStatus) => void;
  remove: (id: string) => void;
}

function downloadCsv(apps: Application[]) {
  const url = URL.createObjectURL(new Blob([toCsv(apps)], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'tailorcv-applications.csv';
  a.click();
  URL.revokeObjectURL(url);
}

export function TrackerPage({ apps, update, setStatus, remove }: Props) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<AppStatus | 'all'>('all');
  const [viewing, setViewing] = useState<Application | null>(null);
  const today = todayISO();
  const stats = getStats(apps, today);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return apps.filter((a) => (filter === 'all' || a.status === filter) && (!q || `${a.company} ${a.role} ${a.notes}`.toLowerCase().includes(q)));
  }, [apps, query, filter]);

  const dueApps = apps.filter((a) => isFollowUpDue(a, today));

  if (viewing) {
    return (
      <div className="cv-layout">
        <aside className="card cv-controls no-print">
          <button className="btn ghost" onClick={() => setViewing(null)}>
            Back to tracker
          </button>
          <h2 style={{ marginTop: 16 }}>{viewing.company}</h2>
          <p className="hint">{viewing.role}</p>
          <p className="hint">This is the exact CV saved with this application. Later edits to your profile do not change it.</p>
          <button className="btn" onClick={() => printAsPdf(viewing.cv.profile.personal.fullName)}>
            Download PDF
          </button>
        </aside>
        <div className="cv-stage">
          <CvDocument profile={viewing.cv.profile} selection={viewing.cv.selection} />
        </div>
      </div>
    );
  }

  return (
    <main className="main tracker">
      <header className="topbar">
        <div>
          <h1>Applications</h1>
          <p className="hint">Every job you tailor a CV for. Save from the CV tab.</p>
        </div>
        <button className="btn ghost" disabled={apps.length === 0} onClick={() => downloadCsv(apps)}>
          Export CSV
        </button>
      </header>

      <section className="stats" aria-label="Summary">
        <div>
          <strong>{stats.sent}</strong>
          <span>Applied</span>
        </div>
        <div>
          <strong>{stats.interviews}</strong>
          <span>Interviews</span>
        </div>
        <div>
          <strong>{stats.offers}</strong>
          <span>Offers</span>
        </div>
        <div>
          <strong>{stats.rejected}</strong>
          <span>Rejected</span>
        </div>
        <div>
          <strong>{stats.responseRate === null ? '—' : `${stats.responseRate}%`}</strong>
          <span>Got a reply</span>
        </div>
      </section>

      {dueApps.length > 0 && (
        <section className="warnbox" role="status">
          <strong>{dueApps.length === 1 ? '1 follow-up is due' : `${dueApps.length} follow-ups are due`}:</strong>{' '}
          {dueApps.map((a) => `${a.company || 'Untitled'} (${prettyDate(a.followUpAt ?? '')})`).join(', ')}. A short, polite email a week after applying is normal in the UK.
        </section>
      )}

      {apps.length === 0 ? (
        <p className="card empty">No applications yet. Tailor a CV in the CV tab, then press "Save to tracker".</p>
      ) : (
        <>
          <div className="row toolbar">
            <input type="search" placeholder="Search company, role or notes" aria-label="Search" value={query} onChange={(e) => setQuery(e.target.value)} />
            <select value={filter} aria-label="Filter by status" onChange={(e) => setFilter(e.target.value as AppStatus | 'all')}>
              <option value="all">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          {shown.length === 0 && <p className="hint">Nothing matches.</p>}
          {shown.map((a) => (
            <ApplicationCard key={a.id} app={a} today={today} onUpdate={update} onStatus={setStatus} onDelete={remove} onView={setViewing} />
          ))}
        </>
      )}
    </main>
  );
}
