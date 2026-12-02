import React from 'react';
import { ExternalLink } from 'lucide-react';
import { useStore } from '../../state/store';
import { Button, Chip, DemoTag, Notice, PageHeader, Signal } from '../ui/primitives';
import { SafeImage } from '../shared/SafeImage';
import { stripDemo, usd } from '../../lib/format';

const CATEGORIES = [
  { id: 'construction', label: 'Construction equipment', status: 'Live in prototype' },
  { id: 'mining', label: 'Mining equipment', status: 'Planned — structure ready' },
  { id: 'industrial', label: 'Industrial equipment', status: 'Planned — structure ready' },
] as const;

export const EquipmentAdminView: React.FC = () => {
  const { state, report, goPublic } = useStore();
  return (
    <div className="anim-rise">
      <PageHeader
        eyebrow={
          <span className="flex items-center gap-2">
            Equipment <DemoTag>Demonstration units</DemoTag>
          </span>
        }
        title="Catalogue and demand by model"
        description="What is listed for buyers, and how each model performs from interest through to confirmed sales."
      />
      <Notice tone="warn" className="mb-6">
        These four models are demonstration listings. Specifications are indicative and no prices, stock levels or lead times are shown. Nhaka must supply its real range,
        verified specifications and approved images before any public use.
      </Notice>

      <div className="mb-8 grid gap-3 sm:grid-cols-3">
        {CATEGORIES.map((c) => {
          const n = state.equipment.filter((e) => e.category === c.id).length;
          return (
            <div key={c.id} className="panel p-4">
              <div className="text-[14px] font-semibold">{c.label}</div>
              <div className="mt-1 flex items-center gap-2 text-[12.5px] text-fg-3">
                <span className="num font-semibold text-fg">{n}</span> models · {c.status}
              </div>
            </div>
          );
        })}
      </div>

      <div className="space-y-4">
        {state.equipment.map((e) => {
          const d = report.equipmentDemand.find((x) => x.equipmentId === e.id);
          return (
            <article key={e.id} className="panel grid overflow-hidden md:grid-cols-[220px_1fr]">
              <SafeImage src={e.imageUrl} alt={stripDemo(e.name)} aspectClass="aspect-[4/3] md:aspect-auto md:h-full" className="h-full w-full object-cover" />
              <div className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="font-mono text-[11.5px] text-fg-3">
                      {e.code} · {e.subCategory}
                    </div>
                    <h2 className="text-[19px] font-bold">{stripDemo(e.name)}</h2>
                    <p className="mt-1 max-w-2xl text-[13px] text-fg-2">{e.shortSummary}</p>
                  </div>
                  <Button size="sm" variant="ghost" icon={<ExternalLink className="h-3.5 w-3.5" />} onClick={() => goPublic({ page: 'product', equipmentId: e.id })}>
                    View buyer page
                  </Button>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {e.supplyModes.map((m) => (
                    <Chip key={m}>{m}</Chip>
                  ))}
                  <Chip tone="neutral">{e.driveType}</Chip>
                </div>
                {d && (
                  <dl className="mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-control border border-line bg-line sm:grid-cols-6">
                    {(
                      [
                        ['Engaged sessions', d.engagedSessions],
                        ['Technical reads', d.technicalViews],
                        ['Compared', d.comparisons],
                        ['Enquiries', d.enquiries],
                        ['Won', d.won],
                        ['Confirmed sales', d.confirmedSalesUsd ? usd(d.confirmedSalesUsd) : '—'],
                      ] as const
                    ).map(([l, v]) => (
                      <div key={l} className="bg-surface px-3 py-2">
                        <dt className="text-[11px] text-fg-3">{l}</dt>
                        <dd className="num text-[16px] font-bold">{v}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {d?.highEngagementLowEnquiry && (
                  <div className="mt-3">
                    <Signal tone="warn">Buyers look at this model but rarely enquire — check price signalling, information and availability messaging.</Signal>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
