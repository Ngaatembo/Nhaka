import React, { useState } from 'react';
import { usd } from '../../lib/format';

/** Illustrative break-even check using management's own assumptions. Nothing is stored. */
export const BreakEven: React.FC = () => {
  const [value, setValue] = useState('3700');
  const [margin, setMargin] = useState('20');
  const [cost, setCost] = useState('300');
  const v = Number(value);
  const mg = Number(margin);
  const c = Number(cost);
  const error =
    !(v > 0) ? 'Enter a typical order value above zero.' : !(mg > 0 && mg <= 100) ? 'Gross margin must be between 1 and 100%.' : !(c >= 0) ? 'Setup cost cannot be negative.' : '';
  const profitPerOrder = error ? 0 : v * (mg / 100);
  const ordersToCover = error ? null : profitPerOrder > 0 ? Math.max(1, Math.ceil(c / profitPerOrder)) : null;
  const field = (id: string, label: string, val: string, set: (n: string) => void, opts: { prefix?: string; suffix?: string; max?: number }) => (
    <label htmlFor={id} className="block">
      <span className="text-[13px] text-fg-2">{label}</span>
      <span className="mt-1 flex items-center rounded-control border border-line-strong bg-white px-3 focus-within:border-accent">
        {opts.prefix && <span className="text-fg-3">{opts.prefix}</span>}
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={0}
          max={opts.max}
          value={val}
          onChange={(e) => set(e.target.value)}
          className="num w-full bg-transparent px-1 py-2 text-[15px] font-medium outline-none"
        />
        {opts.suffix && <span className="text-fg-3">{opts.suffix}</span>}
      </span>
    </label>
  );
  return (
    <section aria-labelledby="payback-h" className="panel p-5">
      <h2 id="payback-h" className="text-[18px]">Break-even check with your own figures</h2>
      <p className="mt-1 max-w-[56ch] text-[13.5px] text-fg-2">Your assumptions, not Nhaka data. The starting values are illustrative and nothing you type is saved.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {field('pb-value', 'Typical order value', value, setValue, { prefix: 'US$' })}
        {field('pb-margin', 'Gross margin', margin, setMargin, { suffix: '%', max: 100 })}
        {field('pb-cost', 'Setup cost', cost, setCost, { prefix: 'US$' })}
      </div>
      <div className="mt-4 rounded-control bg-paper px-4 py-3" aria-live="polite">
        {error ? (
          <p className="text-[14px] font-medium text-risk">{error}</p>
        ) : (
          <p className="text-[15px] leading-relaxed text-fg">
            At these figures, one order earns about <b className="num">{usd(Math.round(profitPerOrder))}</b> gross profit, so{' '}
            <b className="num">{ordersToCover}</b> additional order{ordersToCover === 1 ? '' : 's'} would cover the setup cost.
          </p>
        )}
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-fg-3">
          Excludes advertising, hosting, ongoing support and staff time. It does not predict how many additional orders the system will produce.
        </p>
      </div>
    </section>
  );
};
