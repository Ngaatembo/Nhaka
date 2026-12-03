import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, FileText, GitCompare, LifeBuoy, Wrench } from 'lucide-react';
import { useStore } from '../../state/store';
import { SupplyPreference } from '../../domain/types';
import { SafeImage } from '../shared/SafeImage';
import { Button, Chip, DemoTag, Notice, Signal, cx } from '../ui/primitives';
import { stripDemo } from '../../lib/format';

type Tab = 'overview' | 'specs' | 'fit' | 'support' | 'documents';

const SUIT_TONE = { Optimal: 'pos', Suitable: 'info', 'Consult Desk': 'warn' } as const;
const SUIT_LABEL = { Optimal: 'Best suited', Suitable: 'Suitable', 'Consult Desk': 'Ask a specialist' } as const;

export const ProductView: React.FC<{ equipmentId: string }> = ({ equipmentId }) => {
  const { state, actions, goPublic } = useStore();
  const item = state.equipment.find((e) => e.id === equipmentId) ?? state.equipment[0];
  const [tab, setTab] = useState<Tab>('overview');
  const [compareWith, setCompareWith] = useState<string | null>(null);
  const [docRequested, setDocRequested] = useState(false);

  useEffect(() => {
    actions.trackEvent({ type: 'Product Viewed', equipmentId: item.id, detail: `Viewed ${item.code}` });
    setTab('overview');
    setCompareWith(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id]);

  const openTab = (t: Tab) => {
    setTab(t);
    const topic = { specs: 'Specifications', fit: 'Application fit', support: 'Support & spares', documents: 'Documents' } as const;
    if (t !== 'overview' && t !== 'documents') {
      actions.trackEvent({ type: 'Technical Info Viewed', equipmentId: item.id, value: topic[t], detail: `Opened ${topic[t].toLowerCase()} for ${item.code}` });
    }
  };

  const enquire = (supplyPreference?: SupplyPreference) => goPublic({ page: 'enquiry', equipmentId: item.id, supplyPreference });

  const alternatives = state.equipment.filter((e) => e.id !== item.id);
  const other = alternatives.find((a) => a.id === compareWith);

  const startCompare = (id: string) => {
    setCompareWith(id);
    actions.trackEvent({ type: 'Comparison Added', equipmentId: item.id, detail: `Compared ${item.code} with ${state.equipment.find((e) => e.id === id)?.code}` });
  };

  const tabs: Array<{ id: Tab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'specs', label: 'Specifications' },
    { id: 'fit', label: 'Application fit' },
    { id: 'support', label: 'Support & spares' },
    { id: 'documents', label: 'Documents' },
  ];

  return (
    <div>
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        <button type="button" onClick={() => goPublic({ page: 'construction' })} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-fg-2 hover:text-fg">
          <ArrowLeft className="h-4 w-4" /> Construction equipment
        </button>
      </div>

      <section className="mx-auto grid max-w-7xl gap-8 px-4 pt-5 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
        <div className="relative overflow-hidden rounded-panel bg-paper-2">
          <SafeImage src={item.imageUrl} alt={stripDemo(item.name)} className="aspect-[4/3] h-full w-full object-cover" />
          <div className="absolute left-4 top-4 flex gap-2">
            <DemoTag dark>Demo unit · illustrative specs</DemoTag>
          </div>
        </div>

        <div className="flex flex-col">
          <div className="font-mono text-[12px] text-fg-3">
            {item.code} · {item.subCategory}
          </div>
          <h1 className="mt-2 text-[34px] font-bold leading-[1.02] sm:text-[44px]" style={{ fontStretch: '80%' }}>
            {stripDemo(item.name)}
          </h1>
          <p className="mt-3 text-[15.5px] leading-relaxed text-fg-2">{item.shortSummary}</p>

          <dl className="mt-6 grid grid-cols-2 border-y border-line">
            {item.keyHighlights.map((h, i) => (
              <div key={h.label} className={cx('py-3.5', i % 2 === 0 ? 'pr-4 border-r border-line' : 'pl-4', i < 2 && 'border-b border-line')}>
                <dt className="text-[12px] text-fg-3">{h.label.replace(' (Demo)', '')}</dt>
                <dd className="num mt-0.5 font-display text-[22px] font-bold" style={{ fontStretch: '85%' }}>
                  {h.value}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-6">
            <div className="text-[13px] font-semibold">How would you like to acquire it?</div>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {item.supplyModes.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => enquire(m)}
                  className="group rounded-control border border-line-strong bg-surface px-3 py-2.5 text-left transition-colors hover:border-ink-900"
                >
                  <div className="text-[14px] font-semibold">{m === 'Hire Enquiry' ? 'Hire' : m}</div>
                  <div className="flex items-center gap-1 text-[12px] text-fg-3 group-hover:text-accent-strong">
                    Request quote <ArrowRight className="h-3 w-3" />
                  </div>
                </button>
              ))}
            </div>
            <p className="mt-3 text-[12.5px] text-fg-3">{item.indicativeRangeLabel}. No prices are published — every quotation follows a technical review.</p>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <Button variant="primary" size="lg" onClick={() => enquire()}>
              Request a quotation
            </Button>
            <Button size="lg" onClick={() => goPublic({ page: 'contact' })} icon={<LifeBuoy className="h-4 w-4" />}>
              Ask technical help
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-12 max-w-7xl px-4 sm:px-6">
        <div role="tablist" className="sticky top-[108px] z-10 -mx-4 flex gap-1 overflow-x-auto border-b border-line bg-paper/95 px-4 backdrop-blur sm:mx-0 sm:px-0">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={tab === t.id}
              onClick={() => openTab(t.id)}
              className={cx('relative whitespace-nowrap px-3 py-3 text-[14px] font-semibold', tab === t.id ? 'text-fg' : 'text-fg-3 hover:text-fg')}
            >
              {t.label}
              {tab === t.id && <span className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-accent" />}
            </button>
          ))}
        </div>

        <div className="py-8">
          {tab === 'overview' && (
            <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr]">
              <div>
                <h2 className="text-[22px] font-bold">Where it is used</h2>
                <div className="mt-4 divide-y divide-line border-y border-line">
                  {item.applicationMatrix.map((a) => (
                    <div key={a.surface} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:gap-4">
                      <div className="w-full font-semibold sm:w-64 sm:shrink-0">{a.surface}</div>
                      <Signal tone={SUIT_TONE[a.suitability]} className="self-start">{SUIT_LABEL[a.suitability]}</Signal>
                    </div>
                  ))}
                </div>
                <button type="button" onClick={() => openTab('fit')} className="mt-3 text-[13px] font-semibold text-accent-strong hover:underline">
                  Read application guidance →
                </button>
              </div>
              <div className="rounded-panel border border-line bg-surface p-5">
                <div className="flex items-center gap-2 text-[15px] font-bold">
                  <GitCompare className="h-4 w-4 text-fg-3" /> Compare with another model
                </div>
                <p className="mt-1 text-[13px] text-fg-3">See how it differs before you enquire.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {alternatives.map((a) => (
                    <Button key={a.id} size="sm" variant={compareWith === a.id ? 'dark' : 'secondary'} onClick={() => startCompare(a.id)}>
                      {a.code}
                    </Button>
                  ))}
                </div>
                {other && (
                  <table className="dtable mt-4">
                    <thead>
                      <tr>
                        <th />
                        <th>{item.code}</th>
                        <th>{other.code}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[0, 1, 2].map((i) => (
                        <tr key={i}>
                          <td className="text-[12px] text-fg-3">{item.keyHighlights[i]?.label.replace(' (Demo)', '')} / {other.keyHighlights[i]?.label.replace(' (Demo)', '')}</td>
                          <td className="num font-semibold">{item.keyHighlights[i]?.value}</td>
                          <td className="num">{other.keyHighlights[i]?.value}</td>
                        </tr>
                      ))}
                      <tr>
                        <td className="text-[12px] text-fg-3">Best for</td>
                        <td>{item.applicationTags.slice(0, 2).join(', ')}</td>
                        <td>{other.applicationTags.slice(0, 2).join(', ')}</td>
                      </tr>
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {tab === 'specs' && (
            <div className="max-w-3xl">
              <h2 className="text-[22px] font-bold">Specifications</h2>
              <Notice tone="warn" className="mt-3">Illustrative values for demonstration. Confirmed specifications come from the manufacturer data sheet during technical assessment.</Notice>
              <table className="dtable mt-4">
                <tbody>
                  {item.specs.map((s) => (
                    <tr key={s.label}>
                      <td className="w-1/3 text-fg-3">{s.label}</td>
                      <td>
                        <div className="num font-semibold">{s.value.replace(/ \(Illustrative( Spec)?\)/, '')}</div>
                        {s.note && <div className="mt-0.5 text-[12.5px] text-fg-3">{s.note}</div>}
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <td className="text-fg-3">Power</td>
                    <td className="font-semibold">{item.driveType.replace(' (Illustrative)', '')}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {tab === 'fit' && (
            <div className="max-w-4xl">
              <h2 className="text-[22px] font-bold">Application fit</h2>
              <p className="mt-1 text-[14px] text-fg-2">Guidance by ground condition. A specialist confirms fit against your site before quoting.</p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {item.applicationMatrix.map((a) => (
                  <div key={a.surface} className="rounded-panel border border-line bg-surface p-4">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-[16px] font-bold">{a.surface}</h3>
                      <Signal tone={SUIT_TONE[a.suitability]}>{SUIT_LABEL[a.suitability]}</Signal>
                    </div>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-fg-2">{a.guidance}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'support' && (
            <div className="grid max-w-4xl gap-6 sm:grid-cols-2">
              <div>
                <div className="flex items-center gap-2 text-[16px] font-bold">
                  <Wrench className="h-4 w-4 text-fg-3" /> Technical assessment
                </div>
                <p className="mt-2 text-[14px] leading-relaxed text-fg-2">{item.technicalSupportNote}</p>
              </div>
              <div>
                <div className="flex items-center gap-2 text-[16px] font-bold">
                  <LifeBuoy className="h-4 w-4 text-fg-3" /> Spares & after-sales
                </div>
                <p className="mt-2 text-[14px] leading-relaxed text-fg-2">{item.sparesReadinessNote}</p>
              </div>
              <p className="text-[12.5px] text-fg-3 sm:col-span-2">Support descriptions are illustrative. Nhaka&apos;s actual warranty and service terms are confirmed in the formal quotation.</p>
            </div>
          )}

          {tab === 'documents' && (
            <div className="max-w-2xl">
              <h2 className="text-[22px] font-bold">Documents</h2>
              <div className="mt-4 divide-y divide-line rounded-panel border border-line bg-surface">
                {['Manufacturer specification sheet', 'Operator safety & handling guide'].map((d) => (
                  <div key={d} className="flex items-center gap-3 p-4">
                    <FileText className="h-5 w-5 shrink-0 text-fg-3" />
                    <div className="flex-1">
                      <div className="font-semibold">{d}</div>
                      <div className="text-[12.5px] text-fg-3">Placeholder — approved document not yet supplied by Nhaka</div>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => {
                        setDocRequested(true);
                        actions.trackEvent({ type: 'Resource Accessed', equipmentId: item.id, value: 'Spec sheet', detail: `Requested "${d}" for ${item.code}` });
                      }}
                    >
                      Open
                    </Button>
                  </div>
                ))}
              </div>
              {docRequested && (
                <Notice tone="info" className="mt-3">
                  The approved document will open here once Nhaka supplies it. Your interest has been noted anonymously — request a quotation to receive it directly.
                </Notice>
              )}
            </div>
          )}
        </div>
      </section>

      <div className="sticky bottom-0 z-20 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur md:hidden">
        <Button variant="primary" className="w-full" size="lg" onClick={() => enquire()}>
          Request a quotation
        </Button>
      </div>

      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap gap-1.5">
          {item.applicationTags.map((t) => (
            <Chip key={t}>{t}</Chip>
          ))}
        </div>
      </section>
    </div>
  );
};
