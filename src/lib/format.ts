export function usd(n: number | null | undefined, opts: { compact?: boolean } = {}): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—';
  if (opts.compact && Math.abs(n) >= 10000) {
    return `$${(n / 1000).toFixed(n >= 100000 ? 0 : 1)}k`;
  }
  return `$${Math.round(n).toLocaleString('en-US')}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function shortDate(iso: string | undefined | null): string {
  if (!iso) return '—';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return iso;
  return `${d} ${MONTHS[m - 1]}`;
}

export function dateTime(iso: string | undefined | null): string {
  if (!iso) return '—';
  return `${shortDate(iso)}, ${iso.slice(11, 16)}`;
}

export function relDays(fromIso: string, nowIso: string): string {
  const a = Date.parse(fromIso.length === 10 ? `${fromIso}T00:00:00Z` : fromIso);
  const b = Date.parse(nowIso);
  const d = Math.floor((b - a) / 86400000);
  if (d <= 0) return 'today';
  if (d === 1) return 'yesterday';
  return `${d}d ago`;
}

export function dueLabel(due: string, todayIso: string): { text: string; tone: 'risk' | 'warn' | 'neutral' } {
  const today = todayIso.slice(0, 10);
  const a = Date.parse(`${today}T00:00:00Z`);
  const b = Date.parse(`${due}T00:00:00Z`);
  const d = Math.round((b - a) / 86400000);
  if (d < 0) return { text: `${-d}d overdue`, tone: 'risk' };
  if (d === 0) return { text: 'Due today', tone: 'warn' };
  if (d === 1) return { text: 'Due tomorrow', tone: 'neutral' };
  return { text: `Due ${shortDate(due)}`, tone: 'neutral' };
}

export function initials(name: string): string {
  return name
    .replace(/\(Demo\)/g, '')
    .trim()
    .split(/[\s.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

export const stripDemo = (s: string) => s.replace(/\s*\((Demo|Demo Unit)\)/g, '');

export function plural(n: number, one: string, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}
