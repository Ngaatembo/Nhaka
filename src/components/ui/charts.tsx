import React, { useState } from 'react';
import { Table2, BarChart3 } from 'lucide-react';
import { cx } from './primitives';

/**
 * Small, dependency-free chart set.
 * - Single-series marks in ink; status colours only where a bar *is* a status.
 * - Every mark has a hover tooltip and a direct label.
 * - Each chart can switch to a table view (accessibility + print).
 */

type BarTone = 'ink' | 'accent' | 'pos' | 'warn' | 'risk' | 'muted';
const BAR: Record<BarTone, string> = {
  ink: 'bg-ink-700',
  accent: 'bg-accent',
  pos: 'bg-pos',
  warn: 'bg-[#c98a1f]',
  risk: 'bg-risk',
  muted: 'bg-ink-300',
};

export interface BarDatum {
  key: string;
  label: React.ReactNode;
  value: number;
  display?: React.ReactNode;
  sub?: React.ReactNode;
  tone?: BarTone;
  tooltip?: React.ReactNode;
}

function Tooltip({ children }: { children: React.ReactNode }) {
  return (
    <div className="pointer-events-none absolute -top-2 left-1/2 z-20 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-ink-950 px-2.5 py-1.5 text-[12px] text-white shadow-lg">
      {children}
    </div>
  );
}

export const ChartFrame: React.FC<{
  title: React.ReactNode;
  question?: React.ReactNode;
  children: React.ReactNode;
  table?: React.ReactNode;
  footnote?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}> = ({ title, question, children, table, footnote, actions, className }) => {
  const [asTable, setAsTable] = useState(false);
  return (
    <figure className={cx('panel flex flex-col p-5', className)}>
      <figcaption className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[15px] font-bold text-fg font-display" style={{ fontStretch: '88%' }}>
            {title}
          </div>
          {question && <div className="mt-0.5 text-[12.5px] text-fg-3">{question}</div>}
        </div>
        <div className="flex items-center gap-1 no-print">
          {actions}
          {table && (
            <button
              type="button"
              onClick={() => setAsTable((v) => !v)}
              className="rounded-md p-1.5 text-fg-3 hover:bg-paper-2 hover:text-fg"
              aria-label={asTable ? 'Show chart' : 'Show as table'}
              title={asTable ? 'Show chart' : 'Show as table'}
            >
              {asTable ? <BarChart3 className="h-4 w-4" /> : <Table2 className="h-4 w-4" />}
            </button>
          )}
        </div>
      </figcaption>
      <div className="flex-1">{asTable && table ? table : children}</div>
      {footnote && <div className="mt-4 border-t border-line pt-3 text-[12px] leading-snug text-fg-3">{footnote}</div>}
    </figure>
  );
};

/** Horizontal bars with label column, value label and hover tooltip. */
export const HBarChart: React.FC<{ data: BarDatum[]; max?: number; labelWidth?: number; compact?: boolean }> = ({
  data,
  max,
  labelWidth = 150,
  compact,
}) => {
  const [hover, setHover] = useState<string | null>(null);
  const m = max ?? Math.max(1, ...data.map((d) => d.value));
  return (
    <div className={cx('flex flex-col', compact ? 'gap-2' : 'gap-3')}>
      {data.map((d) => {
        const w = Math.max(d.value > 0 ? 1.5 : 0, (d.value / m) * 100);
        return (
          <div key={d.key} className="grid items-center gap-3" style={{ gridTemplateColumns: `minmax(0,${labelWidth}px) 1fr` }}>
            <div className="min-w-0 text-[13px] leading-tight">
              <div className="truncate font-medium text-fg">{d.label}</div>
              {d.sub && <div className="truncate text-[11.5px] text-fg-3">{d.sub}</div>}
            </div>
            <div
              className="relative flex items-center gap-2"
              onMouseEnter={() => setHover(d.key)}
              onMouseLeave={() => setHover(null)}
            >
              <div className={cx('relative h-[14px] flex-1 rounded-r-[4px]', compact && 'h-[10px]')}>
                <div
                  className={cx('h-full rounded-r-[4px] transition-[width,opacity] duration-500', BAR[d.tone ?? 'ink'], hover && hover !== d.key && 'opacity-40')}
                  style={{ width: `${w}%` }}
                />
                {hover === d.key && d.tooltip && (
                  <div className="absolute top-0" style={{ left: `${Math.min(w, 90) / 2}%` }}>
                    <Tooltip>{d.tooltip}</Tooltip>
                  </div>
                )}
              </div>
              <div className="num w-[68px] shrink-0 text-right text-[13px] font-semibold text-fg">{d.display ?? d.value}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Step funnel: bars shrink with count; step conversion shown between rows. */
export const FunnelChart: React.FC<{
  steps: Array<{ key: string; label: string; count: number; note?: string }>;
  minSample?: number;
}> = ({ steps, minSample = 5 }) => {
  const [hover, setHover] = useState<string | null>(null);
  const max = Math.max(1, steps[0]?.count ?? 1);
  return (
    <ol className="flex flex-col">
      {steps.map((s, i) => {
        const prev = steps[i - 1];
        const conv = prev && prev.count > 0 ? Math.round((s.count / prev.count) * 100) : null;
        const w = Math.max(s.count > 0 ? 3 : 0, (s.count / max) * 100);
        return (
          <li key={s.key}>
            {prev && (
              <div className="flex items-center gap-2 py-1 pl-[2px] text-[11.5px] text-fg-3">
                <span className="h-3 w-px bg-line-strong ml-[5px]" />
                {conv === null ? (
                  'no prior volume'
                ) : prev.count < minSample ? (
                  <span>
                    {s.count} of {prev.count} — sample too small for a rate
                  </span>
                ) : (
                  <span>
                    <span className="num font-semibold text-fg-2">{conv}%</span> of previous step
                  </span>
                )}
              </div>
            )}
            <div
              className="relative grid items-center gap-3"
              style={{ gridTemplateColumns: 'minmax(0,170px) 1fr' }}
              onMouseEnter={() => setHover(s.key)}
              onMouseLeave={() => setHover(null)}
            >
              <div className="min-w-0">
                <div className="text-[13px] font-semibold text-fg">{s.label}</div>
                {s.note && <div className="truncate text-[11.5px] text-fg-3">{s.note}</div>}
              </div>
              <div className="relative flex items-center gap-2">
                <div className="relative h-7 flex-1">
                  <div
                    className={cx(
                      'h-full rounded-[4px] transition-all duration-500',
                      i === steps.length - 1 ? 'bg-pos' : 'bg-ink-700',
                      hover && hover !== s.key && 'opacity-40'
                    )}
                    style={{ width: `${w}%` }}
                  />
                  {hover === s.key && (
                    <div className="absolute top-0" style={{ left: `${Math.min(w, 80) / 2}%` }}>
                      <Tooltip>
                        {s.label}: <b className="num">{s.count}</b>
                      </Tooltip>
                    </div>
                  )}
                </div>
                <div className="num w-10 text-right font-display text-[20px] font-bold text-fg" style={{ fontStretch: '85%' }}>
                  {s.count}
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
};

/** Vertical columns over time. */
export const ColumnChart: React.FC<{
  data: Array<{ key: string; label: string; value: number; display: string; tooltip?: React.ReactNode }>;
  height?: number;
  tone?: BarTone;
}> = ({ data, height = 180, tone = 'pos' }) => {
  const [hover, setHover] = useState<string | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div>
      <div className="relative flex items-end gap-3 border-b border-line-strong" style={{ height }}>
        {[0.5, 1].map((g) => (
          <div key={g} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-line" style={{ bottom: `${g * 100}%` }} />
        ))}
        {data.map((d) => {
          const h = d.value > 0 ? Math.max(3, (d.value / max) * 100) : 0;
          return (
            <div
              key={d.key}
              className="relative flex h-full flex-1 flex-col items-center justify-end"
              onMouseEnter={() => setHover(d.key)}
              onMouseLeave={() => setHover(null)}
            >
              <div className="num mb-1 text-[12px] font-semibold text-fg">{d.value > 0 ? d.display : ''}</div>
              <div
                className={cx('w-full max-w-[56px] rounded-t-[4px] transition-all duration-500', BAR[tone], hover && hover !== d.key && 'opacity-40')}
                style={{ height: `${h}%` }}
              />
              {d.value === 0 && <div className="absolute bottom-1 text-[11px] text-fg-3">none</div>}
              {hover === d.key && d.tooltip && (
                <div className="absolute" style={{ bottom: `${h}%` }}>
                  <Tooltip>{d.tooltip}</Tooltip>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-3">
        {data.map((d) => (
          <div key={d.key} className="flex-1 text-center text-[11.5px] text-fg-3">
            {d.label}
          </div>
        ))}
      </div>
    </div>
  );
};

/** One stacked bar for a part-to-whole of statuses, with legend and labels. */
export const StatusStack: React.FC<{
  segments: Array<{ key: string; label: string; value: number; tone: BarTone; detail?: string }>;
}> = ({ segments }) => {
  const [hover, setHover] = useState<string | null>(null);
  const total = segments.reduce((a, s) => a + s.value, 0);
  const shown = segments.filter((s) => s.value > 0);
  return (
    <div>
      <div className="relative flex h-8 gap-[2px] overflow-visible">
        {shown.map((s) => (
          <div
            key={s.key}
            className={cx('relative h-full first:rounded-l-[4px] last:rounded-r-[4px] transition-opacity', BAR[s.tone], hover && hover !== s.key && 'opacity-40')}
            style={{ width: `${(s.value / Math.max(1, total)) * 100}%` }}
            onMouseEnter={() => setHover(s.key)}
            onMouseLeave={() => setHover(null)}
          >
            {hover === s.key && (
              <div className="absolute left-1/2 top-0">
                <Tooltip>
                  {s.label}: <b className="num">{s.value}</b>
                  {s.detail ? ` · ${s.detail}` : ''}
                </Tooltip>
              </div>
            )}
          </div>
        ))}
        {total === 0 && <div className="h-full w-full rounded-[4px] bg-paper-2" />}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
        {segments.map((s) => (
          <li key={s.key} className="flex items-start gap-2 text-[12.5px]">
            <span className={cx('mt-1 h-2.5 w-2.5 shrink-0 rounded-[2px]', BAR[s.tone])} />
            <span className="min-w-0">
              <span className="text-fg-2">{s.label}</span> <b className="num text-fg">{s.value}</b>
              {s.detail && <div className="num text-[11.5px] text-fg-3">{s.detail}</div>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export const MiniTable: React.FC<{ head: React.ReactNode[]; rows: React.ReactNode[][]; align?: Array<'l' | 'r'> }> = ({ head, rows, align }) => (
  <div className="overflow-x-auto">
    <table className="dtable">
      <thead>
        <tr>
          {head.map((h, i) => (
            <th key={i} className={align?.[i] === 'r' ? '!text-right' : ''}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            {r.map((c, j) => (
              <td key={j} className={cx('num', align?.[j] === 'r' && 'text-right')}>
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
