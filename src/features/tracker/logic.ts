import type { AppStatus, Application } from '../../types/application';
import { STATUSES } from '../../types/application';
import { addDays } from '../../lib/dates';

export const FOLLOW_UP_DAYS = 7;

/** Fields that must change together when the status changes. */
export function statusPatch(app: Application, status: AppStatus, today: string): Partial<Application> {
  if (status === 'applied') {
    const appliedAt = app.appliedAt || today;
    return { status, appliedAt, followUpAt: addDays(appliedAt, FOLLOW_UP_DAYS) };
  }
  return { status, followUpAt: null };
}

export const isFollowUpDue = (a: Application, today: string): boolean => a.status === 'applied' && !!a.followUpAt && a.followUpAt <= today;

export function getStats(apps: Application[], today: string) {
  const sent = apps.filter((a) => a.status !== 'saved');
  const responded = apps.filter((a) => a.status === 'interview' || a.status === 'offer' || a.status === 'rejected');
  return {
    sent: sent.length,
    interviews: apps.filter((a) => a.status === 'interview').length,
    offers: apps.filter((a) => a.status === 'offer').length,
    rejected: apps.filter((a) => a.status === 'rejected').length,
    responseRate: sent.length > 0 ? Math.round((responded.length / sent.length) * 100) : null,
    due: apps.filter((a) => isFollowUpDue(a, today)).length,
  };
}

// Cells starting with = + - @ can run as formulas when opened in Excel, so they are neutralised.
const cell = (v: string) => {
  const safe = /^[=+\-@]/.test(v) ? `'${v}` : v;
  return `"${safe.replace(/"/g, '""')}"`;
};

export function toCsv(apps: Application[]): string {
  const label = (s: AppStatus) => STATUSES.find((x) => x.key === s)?.label ?? s;
  const rows = apps.map((a) => [a.company, a.role, label(a.status), a.appliedAt, a.followUpAt ?? '', a.matchScore === null ? '' : `${a.matchScore}%`, a.link, a.notes]);
  return [['Company', 'Role', 'Status', 'Applied', 'Follow up', 'Match', 'Link', 'Notes'], ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
}

/** Only allow web links, never javascript: or other schemes. */
export function safeUrl(v: string): string | null {
  const t = v.trim();
  if (!t) return null;
  if (/^https?:\/\//i.test(t)) return t;
  if (/^[a-z][a-z0-9+.-]*:/i.test(t)) return null;
  return `https://${t}`;
}
