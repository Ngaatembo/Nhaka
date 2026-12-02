import React, { useEffect, useId, useRef } from 'react';
import { AlertTriangle, CheckCircle2, Circle, Info, X, XCircle } from 'lucide-react';
import { OpportunityStage, QuotationStatus } from '../../domain/types';
import { initials } from '../../lib/format';

export type Tone = 'pos' | 'warn' | 'risk' | 'info' | 'neutral' | 'accent' | 'ink';

const cx = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(' ');
export { cx };

/* ---------------------------------- Button --------------------------------- */

type ButtonVariant = 'primary' | 'dark' | 'secondary' | 'ghost' | 'onDark' | 'danger';

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: 'sm' | 'md' | 'lg'; icon?: React.ReactNode }
> = ({ variant = 'secondary', size = 'md', icon, className, children, ...rest }) => {
  const v: Record<ButtonVariant, string> = {
    primary: 'bg-accent text-white hover:bg-accent-strong shadow-[0_1px_0_rgba(0,0,0,.12),inset_0_1px_0_rgba(255,255,255,.15)]',
    dark: 'bg-ink-900 text-white hover:bg-ink-700',
    secondary: 'bg-white text-fg border border-line-strong hover:border-ink-400 hover:bg-paper',
    ghost: 'text-fg-2 hover:text-fg hover:bg-paper-2',
    onDark: 'bg-white/8 text-white border border-white/15 hover:bg-white/14',
    danger: 'bg-white text-risk border border-risk/40 hover:bg-risk-soft',
  };
  const s = { sm: 'h-8 px-3 text-[13px] gap-1.5', md: 'h-9 px-3.5 text-sm gap-2', lg: 'h-11 px-5 text-[15px] gap-2' }[size];
  return (
    <button
      type="button"
      className={cx(
        'inline-flex items-center justify-center rounded-control font-semibold whitespace-nowrap transition-colors disabled:opacity-45',
        v[variant],
        s,
        className
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
};

/* ---------------------------------- Signals -------------------------------- */

const TONE_CHIP: Record<Tone, string> = {
  pos: 'bg-pos-soft text-pos',
  warn: 'bg-warn-soft text-warn',
  risk: 'bg-risk-soft text-risk',
  info: 'bg-info-soft text-info',
  neutral: 'bg-paper-2 text-fg-2',
  accent: 'bg-accent-soft text-accent-strong',
  ink: 'bg-ink-800 text-white',
};

export const Chip: React.FC<{ tone?: Tone; children: React.ReactNode; className?: string; title?: string }> = ({
  tone = 'neutral',
  children,
  className,
  title,
}) => (
  <span
    title={title}
    className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-semibold whitespace-nowrap', TONE_CHIP[tone], className)}
  >
    {children}
  </span>
);

const SIGNAL_ICON: Partial<Record<Tone, React.ReactNode>> = {
  risk: <XCircle className="w-3.5 h-3.5" aria-hidden="true" />,
  warn: <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />,
  pos: <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />,
  info: <Info className="w-3.5 h-3.5" aria-hidden="true" />,
};

/** Status chip that always pairs colour with an icon + label. */
export const Signal: React.FC<{ tone: Tone; children: React.ReactNode; className?: string }> = ({ tone, children, className }) => (
  <Chip tone={tone} className={className}>
    {SIGNAL_ICON[tone] ?? <Circle className="w-2.5 h-2.5 fill-current" aria-hidden="true" />}
    {children}
  </Chip>
);

export const DemoTag: React.FC<{ children?: React.ReactNode; dark?: boolean }> = ({ children = 'Fictional', dark }) => (
  <span
    className={cx(
      'inline-flex items-center rounded px-1.5 py-px font-mono text-[10px] font-medium uppercase tracking-wider border border-dashed',
      dark ? 'border-white/30 text-white/70' : 'border-fg-3/50 text-fg-3'
    )}
  >
    {children}
  </span>
);

const STAGE_TONE: Record<OpportunityStage, Tone> = {
  'New Enquiry': 'accent',
  Assigned: 'neutral',
  Qualified: 'info',
  'Technical Assessment': 'info',
  'Quotation Issued': 'warn',
  'Follow-up': 'warn',
  Won: 'pos',
  Lost: 'risk',
};

export const StageBadge: React.FC<{ stage: OpportunityStage }> = ({ stage }) => (
  <Chip tone={STAGE_TONE[stage]}>{stage}</Chip>
);

const QUOTE_TONE: Record<QuotationStatus, Tone> = {
  Draft: 'neutral',
  Issued: 'warn',
  'Revision Requested': 'warn',
  Superseded: 'neutral',
  Accepted: 'pos',
  Declined: 'risk',
  Expired: 'risk',
};
export const QuoteBadge: React.FC<{ status: QuotationStatus }> = ({ status }) => (
  <Signal tone={QUOTE_TONE[status]}>{status === 'Issued' ? 'Awaiting response' : status}</Signal>
);

export const Avatar: React.FC<{ name?: string | null; size?: number; className?: string }> = ({ name, size = 24, className }) =>
  name ? (
    <span
      title={name}
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      className={cx('inline-flex shrink-0 items-center justify-center rounded-full bg-ink-700 font-semibold text-white', className)}
    >
      {initials(name)}
    </span>
  ) : (
    <span
      title="Unassigned"
      style={{ width: size, height: size }}
      className={cx('inline-flex shrink-0 items-center justify-center rounded-full border border-dashed border-risk/60 text-risk', className)}
    >
      <span style={{ fontSize: size * 0.45 }}>?</span>
    </span>
  );

/* ---------------------------------- Layout --------------------------------- */

export const PageHeader: React.FC<{
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}> = ({ eyebrow, title, description, actions, children }) => (
  <header className="flex flex-col gap-4 pb-6 md:flex-row md:items-end md:justify-between">
    <div className="min-w-0">
      {eyebrow && <div className="eyebrow text-fg-3 mb-2">{eyebrow}</div>}
      <h1 className="text-[28px] sm:text-[34px] leading-[1.05] font-bold text-fg">{title}</h1>
      {description && <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-fg-2">{description}</p>}
      {children}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
  </header>
);

export const Section: React.FC<{
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  id?: string;
}> = ({ title, description, actions, children, className, id }) => (
  <section id={id} className={cx('min-w-0', className)}>
    {(title || actions) && (
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          {title && <h2 className="text-[17px] font-bold text-fg">{title}</h2>}
          {description && <p className="mt-0.5 text-[13px] text-fg-3">{description}</p>}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    )}
    {children}
  </section>
);

export const Panel: React.FC<{ children: React.ReactNode; className?: string; padded?: boolean }> = ({ children, className, padded = true }) => (
  <div className={cx('panel', padded && 'p-5', className)}>{children}</div>
);

/** A ruled row of key figures. Deliberately not a grid of cards. */
export const FigureStrip: React.FC<{ children: React.ReactNode; className?: string; dark?: boolean }> = ({ children, className, dark }) => (
  <div
    className={cx(
      'grid grid-cols-2 md:grid-cols-[repeat(auto-fit,minmax(150px,1fr))] rounded-panel overflow-hidden border',
      dark ? 'border-white/10 bg-white/[0.03] divide-white/10' : 'border-line bg-surface',
      '[&>*]:border-b [&>*]:border-r',
      dark ? '[&>*]:border-white/10' : '[&>*]:border-line',
      className
    )}
  >
    {children}
  </div>
);

export const Figure: React.FC<{
  label: React.ReactNode;
  value: React.ReactNode;
  sub?: React.ReactNode;
  tone?: 'pos' | 'warn' | 'risk' | 'default';
  emphasis?: boolean;
  dark?: boolean;
  onClick?: () => void;
}> = ({ label, value, sub, tone = 'default', emphasis, dark, onClick }) => {
  const toneCls = {
    pos: 'text-pos',
    warn: 'text-warn',
    risk: 'text-risk',
    default: dark ? 'text-white' : 'text-fg',
  }[tone];
  const Comp: React.ElementType = onClick ? 'button' : 'div';
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cx(
        'px-4 py-4 text-left -mb-px -mr-px',
        onClick && (dark ? 'hover:bg-white/5' : 'hover:bg-paper'),
        'transition-colors'
      )}
    >
      <div className={cx('text-[12px] font-medium', dark ? 'text-ink-300' : 'text-fg-3')}>{label}</div>
      <div className={cx('num mt-1 font-display font-bold leading-none', emphasis ? 'text-[30px]' : 'text-[24px]', toneCls)} style={{ fontStretch: '85%' }}>
        {value}
      </div>
      {sub && <div className={cx('mt-1.5 text-[12px] leading-snug', dark ? 'text-ink-300' : 'text-fg-3')}>{sub}</div>}
    </Comp>
  );
};

export const Tabs = <T extends string>({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: Array<{ id: T; label: string; count?: number; alert?: boolean }>;
  value: T;
  onChange: (id: T) => void;
  className?: string;
}) => (
  <div role="tablist" className={cx('flex gap-1 overflow-x-auto border-b border-line -mx-1 px-1', className)}>
    {tabs.map((t) => {
      const active = t.id === value;
      return (
        <button
          key={t.id}
          role="tab"
          aria-selected={active}
          type="button"
          onClick={() => onChange(t.id)}
          className={cx(
            'relative -mb-px flex items-center gap-2 whitespace-nowrap px-3 py-2.5 text-[14px] font-semibold transition-colors',
            active ? 'text-fg' : 'text-fg-3 hover:text-fg'
          )}
        >
          {t.label}
          {t.count !== undefined && (
            <span className={cx('num rounded-full px-1.5 text-[11px]', t.alert ? 'bg-risk text-white' : 'bg-paper-2 text-fg-2')}>{t.count}</span>
          )}
          {active && <span className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-accent" />}
        </button>
      );
    })}
  </div>
);

export const EmptyState: React.FC<{ title: string; children?: React.ReactNode; icon?: React.ReactNode }> = ({ title, children, icon }) => (
  <div className="rounded-panel border border-dashed border-line-strong px-6 py-10 text-center">
    {icon && <div className="mx-auto mb-3 flex justify-center text-fg-3">{icon}</div>}
    <div className="font-semibold text-fg">{title}</div>
    {children && <div className="mx-auto mt-1 max-w-md text-[13px] text-fg-3">{children}</div>}
  </div>
);

export const Notice: React.FC<{ tone?: Tone; children: React.ReactNode; className?: string; icon?: React.ReactNode }> = ({
  tone = 'info',
  children,
  className,
  icon,
}) => (
  <div className={cx('flex gap-2.5 rounded-control px-3 py-2.5 text-[13px] leading-snug', TONE_CHIP[tone], className)}>
    <span className="mt-0.5 shrink-0">{icon ?? SIGNAL_ICON[tone] ?? <Info className="w-3.5 h-3.5" />}</span>
    <div className="min-w-0">{children}</div>
  </div>
);

/* ---------------------------------- Forms ---------------------------------- */

export const Field: React.FC<{
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  children: (id: string) => React.ReactNode;
  className?: string;
}> = ({ label, hint, error, optional, children, className }) => {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 flex items-baseline justify-between gap-2 text-[13px] font-semibold text-fg">
        <span>{label}</span>
        {optional && <span className="text-[11.5px] font-normal text-fg-3">Optional</span>}
      </label>
      {children(id)}
      {error ? (
        <p role="alert" className="mt-1 text-[12px] font-medium text-risk">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1 text-[12px] text-fg-3">{hint}</p>
      )}
    </div>
  );
};

/* ---------------------------------- Overlays ------------------------------- */

function useEscape(onClose: () => void, open: boolean) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose, open]);
}

export const Drawer: React.FC<{
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: number;
}> = ({ open, onClose, title, subtitle, children, footer, width = 520 }) => {
  useEscape(onClose, open);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) ref.current?.focus();
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <button aria-label="Close panel" className="absolute inset-0 bg-ink-950/45 backdrop-blur-[1px]" onClick={onClose} />
      <div
        ref={ref}
        tabIndex={-1}
        style={{ maxWidth: width }}
        className="anim-slide relative flex h-full w-full flex-col bg-paper shadow-[var(--shadow-float)] outline-none"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line bg-surface px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-[19px] font-bold leading-tight text-fg">{title}</h2>
            {subtitle && <div className="mt-1 text-[13px] text-fg-3">{subtitle}</div>}
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-control p-1.5 text-fg-3 hover:bg-paper-2 hover:text-fg">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line bg-surface px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: number;
}> = ({ open, onClose, title, children, footer, width = 560 }) => {
  useEscape(onClose, open);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 sm:p-8" role="dialog" aria-modal="true">
      <button aria-label="Close dialog" className="fixed inset-0 bg-ink-950/50" onClick={onClose} />
      <div style={{ maxWidth: width }} className="anim-rise relative mt-8 w-full rounded-panel bg-surface shadow-[var(--shadow-float)]">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-[18px] font-bold text-fg">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-control p-1.5 text-fg-3 hover:bg-paper-2">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="px-5 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
};

export const KeyValue: React.FC<{ items: Array<[React.ReactNode, React.ReactNode]>; cols?: 1 | 2 }> = ({ items, cols = 1 }) => (
  <dl className={cx('grid gap-x-6 gap-y-3 text-[13px]', cols === 2 ? 'sm:grid-cols-2' : '')}>
    {items.map(([k, v], i) => (
      <div key={i} className="min-w-0">
        <dt className="text-[11.5px] font-medium text-fg-3">{k}</dt>
        <dd className="mt-0.5 break-words font-medium text-fg">{v}</dd>
      </div>
    ))}
  </dl>
);
