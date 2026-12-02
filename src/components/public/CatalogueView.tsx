import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, GitCompare, Lock, Plus, Search, X } from 'lucide-react';
import { useStore } from '../../state/store';
import { EquipmentItem, SupplyPreference } from '../../domain/types';
import { SafeImage } from '../shared/SafeImage';
import { Button, Chip, DemoTag, Modal, cx } from '../ui/primitives';
import { stripDemo } from '../../lib/format';

const JOBS: Array<{ id: string; label: string; detail: string; match: string[] }> = [
  { id: 'subbase', label: 'Road sub-base & layers', detail: 'Crusher-run, gravel lifts', match: ['sub-base', 'road', 'driveway'] },
  { id: 'trench', label: 'Trenches & backfill', detail: 'Water, sewer, utilities', match: ['trench', 'clay', 'footing'] },
  { id: 'paving', label: 'Block paving', detail: 'Interlocking pavers, aprons', match: ['paving', 'block'] },
  { id: 'asphalt', label: 'Asphalt patching', detail: 'Repairs, parking areas', match: ['asphalt', 'patching'] },
  { id: 'concrete', label: 'Concrete on site', detail: 'Slabs, culverts, kerbs', match: ['concrete', 'culvert', 'pour', 'building'] },
];

const CATEGORIES = [
  { id: 'construction', label: 'Construction equipment', status: 'live' as const, detail: 'Compaction and concrete — 4 demonstration models' },
  { id: 'mining', label: 'Mining equipment', status: 'planned' as const, detail: 'Planned category — same enquiry and tracking model' },
  { id: 'industrial', label: 'Industrial equipment', status: 'planned' as const, detail: 'Planned category — same enquiry and tracking model' },
];

function matchesJob(item: EquipmentItem, jobId: string) {
  const job = JOBS.find((j) => j.id === jobId);
  if (!job) return true;
  const hay = [...item.applicationTags, item.subCategory, ...item.applicationMatrix.map((a) => a.surface)].join(' ').toLowerCase();
  return job.match.some((m) => hay.includes(m));
}

export const CatalogueView: React.FC<{ mode: 'discovery' | 'construction' }> = ({ mode }) => {
  const { state, actions, goPublic } = useStore();
  const equipment = state.equipment;
  const [term, setTerm] = useState('');
  const [job, setJob] = useState<string>('all');
  const [supply, setSupply] = useState<'all' | SupplyPreference>('all');
  const [compare, setCompare] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const lastTracked = useRef('');
  const catalogueRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    actions.trackEvent({ type: 'Category Viewed', detail: mode === 'discovery' ? 'Opened equipment overview' : 'Opened construction equipment catalogue' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  // Record a search once the visitor pauses typing.
  useEffect(() => {
    const t = term.trim().toLowerCase();
    if (t.length < 3 || t === lastTracked.current) return;
    const h = window.setTimeout(() => {
      lastTracked.current = t;
      actions.trackEvent({ type: 'Search Performed', value: t, detail: `Searched "${t}"` });
    }, 900);
    return () => window.clearTimeout(h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term]);

  const filtered = useMemo(() => {
    const t = term.trim().toLowerCase();
    return equipment.filter((e) => {
      const text = [e.name, e.code, e.subCategory, ...e.applicationTags].join(' ').toLowerCase();
      return (!t || text.includes(t)) && (job === 'all' || matchesJob(e, job)) && (supply === 'all' || e.supplyModes.includes(supply));
    });
  }, [equipment, term, job, supply]);

  const chooseJob = (id: string) => {
    setJob(id);
    if (id !== 'all') actions.trackEvent({ type: 'Filter Applied', value: JOBS.find((j) => j.id === id)?.label, detail: `Filtered by job: ${JOBS.find((j) => j.id === id)?.label}` });
    catalogueRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const toggleCompare = (item: EquipmentItem) => {
    setCompare((prev) => {
      if (prev.includes(item.id)) return prev.filter((x) => x !== item.id);
      actions.trackEvent({ type: 'Comparison Added', equipmentId: item.id, detail: `Added ${item.code} to comparison` });
      return prev.length >= 3 ? [...prev.slice(1), item.id] : [...prev, item.id];
    });
  };

  const openProduct = (item: EquipmentItem) => {
    goPublic({ page: 'product', equipmentId: item.id });
  };

  const compared = equipment.filter((e) => compare.includes(e.id));

  return (
    <div>
      {mode === 'discovery' ? (
        <section className="grain relative overflow-hidden bg-ink-950 text-white">
          <div className="absolute inset-0">
            <SafeImage
              src="/src/assets/images/hero_construction_compaction_1796237892677.jpg"
              alt=""
              className="h-full w-full object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-[linear-gradient(90deg,#0a111d_0%,rgba(10,17,29,.92)_38%,rgba(10,17,29,.35)_75%,rgba(10,17,29,.15)_100%)]" />
          </div>
          <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 lg:pb-24 lg:pt-24">
            <div className="max-w-2xl">
              <div className="eyebrow text-[#f0a46b]">Construction equipment · Zimbabwe</div>
              <h1 className="mt-4 text-[40px] font-extrabold leading-[0.98] sm:text-[58px] lg:text-[68px]" style={{ fontStretch: '78%' }}>
                The right machine for the job, specified before you buy.
              </h1>
              <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-ink-200 sm:text-[17px]">
                Compare compaction and concrete equipment by application, check technical fit, and send a structured enquiry. A Nhaka specialist reviews your site requirements before quoting.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button variant="primary" size="lg" onClick={() => catalogueRef.current?.scrollIntoView({ behavior: 'smooth' })}>
                  Browse equipment <ArrowRight className="h-4 w-4" />
                </Button>
                <Button variant="onDark" size="lg" onClick={() => goPublic({ page: 'contact' })}>
                  Talk to technical help
                </Button>
              </div>
            </div>
            <div className="mt-14 grid max-w-3xl grid-cols-3 gap-6 border-t border-white/15 pt-6 text-[13px] text-ink-300">
              <div>
                <div className="font-display text-[22px] font-bold text-white" style={{ fontStretch: '80%' }}>Purchase · Hire · Order</div>
                Supply options per model
              </div>
              <div>
                <div className="font-display text-[22px] font-bold text-white" style={{ fontStretch: '80%' }}>Technical review</div>
                Site and duty-cycle check before quotation
              </div>
              <div>
                <div className="font-display text-[22px] font-bold text-white" style={{ fontStretch: '80%' }}>Spares support</div>
                Wear parts discussed up front
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="border-b border-line bg-paper-2/60">
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
            <div className="eyebrow text-fg-3">Equipment / Construction</div>
            <h1 className="mt-2 text-[34px] font-bold leading-tight sm:text-[42px]">Construction equipment</h1>
            <p className="mt-2 max-w-2xl text-[15px] text-fg-2">
              Choose by the job you are doing, compare up to three models, and request a quotation. Specifications shown are illustrative demonstration records.
            </p>
          </div>
        </section>
      )}

      {mode === 'discovery' && (
        <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
            <div>
              <div className="eyebrow text-accent-strong">Start with the job</div>
              <h2 className="mt-2 text-[30px] font-bold leading-tight">What are you compacting or pouring?</h2>
              <p className="mt-2 text-[15px] text-fg-2">Pick an application and we will show the machines suited to it, with guidance on where each one works best.</p>
              <div className="mt-6 space-y-2">
                {CATEGORIES.map((c) => (
                  <div key={c.id} className={cx('flex items-center gap-3 rounded-control border px-3 py-2.5', c.status === 'live' ? 'border-ink-900 bg-surface' : 'border-dashed border-line-strong')}>
                    {c.status === 'live' ? <span className="h-2 w-2 rounded-full bg-pos" /> : <Lock className="h-3.5 w-3.5 text-fg-3" />}
                    <div className="min-w-0 flex-1">
                      <div className={cx('text-[14px] font-semibold', c.status === 'live' ? 'text-fg' : 'text-fg-3')}>{c.label}</div>
                      <div className="text-[12px] text-fg-3">{c.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {JOBS.map((j, i) => (
                <button
                  key={j.id}
                  type="button"
                  onClick={() => chooseJob(j.id)}
                  className={cx(
                    'group flex min-h-[132px] flex-col justify-between rounded-panel border p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-panel)]',
                    i === 0 ? 'border-ink-900 bg-ink-900 text-white' : 'border-line bg-surface hover:border-ink-400'
                  )}
                >
                  <span className={cx('num font-mono text-[11px]', i === 0 ? 'text-ink-300' : 'text-fg-3')}>0{i + 1}</span>
                  <span>
                    <span className="block font-display text-[18px] font-bold leading-tight" style={{ fontStretch: '85%' }}>
                      {j.label}
                    </span>
                    <span className={cx('mt-1 block text-[12.5px]', i === 0 ? 'text-ink-300' : 'text-fg-3')}>{j.detail}</span>
                  </span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => goPublic({ page: 'contact' })}
                className="flex min-h-[132px] flex-col justify-between rounded-panel border border-dashed border-line-strong p-4 text-left hover:border-ink-400"
              >
                <span className="font-mono text-[11px] text-fg-3">?</span>
                <span>
                  <span className="block font-display text-[18px] font-bold leading-tight text-fg" style={{ fontStretch: '85%' }}>
                    Not sure?
                  </span>
                  <span className="mt-1 block text-[12.5px] text-fg-3">Ask technical help</span>
                </span>
              </button>
            </div>
          </div>
        </section>
      )}

      <section ref={catalogueRef} className="mx-auto max-w-7xl scroll-mt-32 px-4 pt-14 sm:px-6">
        <div className="flex flex-col gap-4 border-b border-line pb-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-[26px] font-bold leading-tight">Equipment range</h2>
            <p className="mt-1 text-[13px] text-fg-3">
              {filtered.length} of {equipment.length} models{job !== 'all' && ` for ${JOBS.find((j) => j.id === job)?.label.toLowerCase()}`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-3" aria-hidden="true" />
              <label htmlFor="eq-search" className="sr-only">
                Search equipment
              </label>
              <input id="eq-search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search model or application" className="field-input !pl-9" />
            </div>
            <label htmlFor="job-filter" className="sr-only">
              Application
            </label>
            <select id="job-filter" value={job} onChange={(e) => chooseJob(e.target.value)} className="field-input !w-auto">
              <option value="all">All applications</option>
              {JOBS.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.label}
                </option>
              ))}
            </select>
            <label htmlFor="supply-filter" className="sr-only">
              Supply option
            </label>
            <select
              id="supply-filter"
              value={supply}
              onChange={(e) => {
                const v = e.target.value as 'all' | SupplyPreference;
                setSupply(v);
                if (v !== 'all') actions.trackEvent({ type: 'Filter Applied', value: v, detail: `Filtered by ${v}` });
              }}
              className="field-input !w-auto"
            >
              <option value="all">Any supply option</option>
              <option value="Purchase">Purchase</option>
              <option value="Hire Enquiry">Hire</option>
              <option value="Special Order">Special order</option>
            </select>
          </div>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4">
          {filtered.map((item) => {
            const inCompare = compare.includes(item.id);
            return (
              <article key={item.id} className="group flex flex-col overflow-hidden rounded-panel border border-line bg-surface transition-shadow hover:shadow-[var(--shadow-panel)]">
                <button type="button" onClick={() => openProduct(item)} className="relative block aspect-[4/3] overflow-hidden bg-paper-2" aria-label={`View ${stripDemo(item.name)}`}>
                  <SafeImage src={item.imageUrl} alt={stripDemo(item.name)} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                  <span className="absolute left-3 top-3">
                    <DemoTag dark>Demo unit</DemoTag>
                  </span>
                </button>
                <div className="flex flex-1 flex-col p-4">
                  <div className="font-mono text-[11px] text-fg-3">{item.code} · {item.subCategory}</div>
                  <h3 className="mt-1.5 text-[19px] font-bold leading-snug">
                    <button type="button" onClick={() => openProduct(item)} className="text-left hover:text-accent-strong">
                      {stripDemo(item.name)}
                    </button>
                  </h3>
                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-line pt-3">
                    {item.keyHighlights.slice(0, 2).map((h) => (
                      <div key={h.label}>
                        <dt className="text-[11px] text-fg-3">{h.label.replace(' (Demo)', '')}</dt>
                        <dd className="num text-[14px] font-semibold">{h.value}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {item.applicationTags.map((t) => (
                      <Chip key={t}>{t}</Chip>
                    ))}
                  </div>
                  <div className="mt-auto flex items-center gap-2 pt-4">
                    <Button variant="dark" size="sm" className="flex-1" onClick={() => openProduct(item)}>
                      View details
                    </Button>
                    <Button
                      size="sm"
                      variant={inCompare ? 'dark' : 'secondary'}
                      onClick={() => toggleCompare(item)}
                      aria-pressed={inCompare}
                      icon={inCompare ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                    >
                      Compare
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        {filtered.length === 0 && (
          <div className="mt-8 rounded-panel border border-dashed border-line-strong p-10 text-center">
            <div className="font-semibold">No models match those filters.</div>
            <p className="mt-1 text-[13px] text-fg-3">Try a different application, or ask technical help to recommend equipment.</p>
            <Button className="mt-4" onClick={() => { setTerm(''); setJob('all'); setSupply('all'); }}>
              Clear filters
            </Button>
          </div>
        )}
      </section>

      {compare.length > 0 && (
        <div className="anim-rise fixed inset-x-0 bottom-4 z-30 mx-auto flex w-[min(680px,calc(100%-2rem))] items-center gap-3 rounded-panel bg-ink-950 p-2.5 pl-4 text-white shadow-[var(--shadow-float)]">
          <GitCompare className="h-4 w-4 shrink-0 text-[#f0a46b]" />
          <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto">
            {compared.map((c) => (
              <span key={c.id} className="flex shrink-0 items-center gap-1 rounded-md bg-white/10 px-2 py-1 font-mono text-[11.5px]">
                {c.code}
                <button type="button" aria-label={`Remove ${c.code}`} onClick={() => toggleCompare(c)} className="text-white/60 hover:text-white">
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <Button variant="primary" size="sm" disabled={compare.length < 2} onClick={() => setCompareOpen(true)}>
            Compare {compare.length}
          </Button>
        </div>
      )}

      <Modal open={compareOpen} onClose={() => setCompareOpen(false)} title="Side-by-side comparison" width={900}>
        <p className="mb-4 text-[13px] text-fg-3">Illustrative specifications. Final selection is confirmed during Nhaka&apos;s technical assessment.</p>
        <div className="overflow-x-auto">
          <table className="dtable">
            <thead>
              <tr>
                <th>Parameter</th>
                {compared.map((c) => (
                  <th key={c.id}>{c.code}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="text-fg-3">Model</td>
                {compared.map((c) => (
                  <td key={c.id} className="font-semibold">{stripDemo(c.name)}</td>
                ))}
              </tr>
              {[0, 1, 2, 3].map((i) => (
                <tr key={i}>
                  <td className="text-fg-3">{compared[0]?.keyHighlights[i]?.label.replace(' (Demo)', '')}</td>
                  {compared.map((c) => (
                    <td key={c.id} className="num">
                      <span className="text-[11px] text-fg-3 block">{c.keyHighlights[i]?.label.replace(' (Demo)', '')}</span>
                      {c.keyHighlights[i]?.value ?? '—'}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <td className="text-fg-3">Power</td>
                {compared.map((c) => (
                  <td key={c.id}>{c.driveType.replace(' (Illustrative)', '')}</td>
                ))}
              </tr>
              <tr>
                <td className="text-fg-3">Best for</td>
                {compared.map((c) => (
                  <td key={c.id}>{c.applicationMatrix.filter((a) => a.suitability === 'Optimal').map((a) => a.surface).join('; ')}</td>
                ))}
              </tr>
              <tr>
                <td className="text-fg-3">Supply</td>
                {compared.map((c) => (
                  <td key={c.id}>{c.supplyModes.join(', ').replace('Hire Enquiry', 'Hire')}</td>
                ))}
              </tr>
              <tr>
                <td />
                {compared.map((c) => (
                  <td key={c.id}>
                    <Button size="sm" variant="primary" onClick={() => { setCompareOpen(false); goPublic({ page: 'enquiry', equipmentId: c.id }); }}>
                      Enquire
                    </Button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Modal>
    </div>
  );
};
