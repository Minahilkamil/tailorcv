const pad = (n: number) => String(n).padStart(2, '0');

/** Local-time YYYY-MM-DD (not UTC, so "today" is correct late in the evening in Pakistan or the UK). */
export const toISODate = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = (): string => toISODate(new Date());

const parse = (iso: string): Date => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (iso: string, days: number): string => {
  const d = parse(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
};

export const prettyDate = (iso: string): string =>
  iso ? parse(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
