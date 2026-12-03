import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  FileText,
  MousePointerClick,
  Trophy,
  UserX,
  CalendarX,
  CircleDashed,
  TrendingDown,
} from 'lucide-react';
import { useStore } from '../../state/store';
import { BuyersTab, InternalSection, MarketingTab, Opportunity } from '../../domain/types';
import { usd, stripDemo } from '../../lib/format';
import { Button, DemoTag, Drawer, StageBadge, cx } from '../ui/primitives';

type Go = { section: InternalSection; buyersTab?: BuyersTab; marketingTab?: MarketingTab };

const ACTIVE_STAGES = new Set(['New Enquiry', 'Assigned', 'Qualified', 'Technical Assessment', 'Quotation Issued', 'Follow-up']);

/**
 * Management Overview — the first screen of the workspace.
 * Shows the whole commercial journey, from target buyers to confirmed sales,
 * using figures computed from the current (fictional) records.
 */
export const OverviewView: React.FC = () => {
  const { state, report, desk, goInternal, openOpportunity } = useStore();
  const [view, setView] = useState<'source' | 'equipment'>('source');
  const [inspect, setInspect] = useState<{ title: string; subtitle: string; opps: Opportunity[]; go?: Go; goLabel?: string } | null>(null);
  const quoteFor = (id: string) =>
    state.quotations.filter((q) => q.opportunityId === id && q.status !== 'Superseded').sort((a, b) => b.version - a.version)[0];
  const isActive = (o: Opportunity) => ACTIVE_STAGES.has(o.stage);
  const sets = {
    all: state.opportunities,
    qualified: state.opportunities.filter((o) => isActive(o) && o.qualificationStatus === 'Qualified'),
    quoted: state.opportunities.filter((o) => isActive(o) && ['Issued', 'Revision Requested'].includes(quoteFor(o.id)?.status ?? '')),
    closed: state.opportunities.filter((o) => o.stage === 'Won' || o.stage === 'Lost'),
    won: state.opportunities.filter((o) => o.stage === 'Won'),
    pipeline: state.opportunities.filter((o) => isActive(o) && (o.estimatedValueUsd ?? 0) > 0),
  };
  const go = (g: Go) => goInternal(g.section, { buyersTab: g.buyersTab, marketingTab: g.marketingTab });
  const tileClick = (j: { title: string; sub: string; go: Go; opps?: Opportunity[] }) =>
    j.opps ? setInspect({ title: j.title, subtitle: j.sub, opps: j.opps, go: j.go, goLabel: 'Open the full working view' }) : go(j.go);
  const f = report.financial;
  const today = new Date(state.referenceNowIso).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

  const m = useMemo(() => {
    const opps = state.opportunities;
    const active = opps.filter((o) => ACTIVE_STAGES.has(o.stage));
    const qualifiedActive = active.filter((o) => o.qualificationStatus === 'Qualified').length;
    const flagCount = (k: string) => desk.filter((d) => d.flags.some((fl) => fl.kind === k)).length;
    const awaiting = state.quotations.filter((q) => q.status === 'Issued');
    const demandGaps = report.equipmentDemand.filter((e) => e.engagedSessions >= 8 && e.enquiries <= 2);
    return {
      organisations: state.organisations.length,
      contacts: state.prospects.length,
      sessions: report.eventCounts.sessions,
      enquiries: opps.length,
      qualifiedActive,
      unassigned: flagCount('unassigned'),
      overdue: flagCount('overdue'),
      noNext: flagCount('no_next_action'),
      awaitingCount: awaiting.length,
      awaitingValue: awaiting.reduce((a, q) => a + q.totalValueUsd, 0),
      demandGaps,
      followUpsAttention: report.followUps.overdue + flagCount('quote_not_followed_up'),
    };
  }, [state, report, desk]);

  const journey: Array<{ n: number; title: string; metric: string; sub: string; icon: React.ReactNode; go: Go; cta: string; opps?: Opportunity[] }> = [
    { n: 1, title: 'Target organisations', metric: String(m.organisations), sub: `${m.contacts} buying contacts researched`, icon: <Building2 className="h-5 w-5" />, go: { section: 'marketing', marketingTab: 'targets' }, cta: 'Buyer Acquisition' },
    { n: 2, title: 'Buyer demand', metric: String(m.enquiries), sub: `enquiries from ${m.sessions} recorded visits`, icon: <MousePointerClick className="h-5 w-5" />, go: { section: 'marketing', marketingTab: 'demand' }, cta: 'See the enquiries', opps: sets.all },
    { n: 3, title: 'Qualified opportunities', metric: String(m.qualifiedActive), sub: 'active, with a confirmed requirement', icon: <ClipboardCheck className="h-5 w-5" />, go: { section: 'buyers', buyersTab: 'opportunities' }, cta: 'See which ones', opps: sets.qualified },
    { n: 4, title: 'Quotations & follow-ups', metric: usd(f.activeQuotationValueUsd), sub: `${f.outstandingQuotations} quotation${f.outstandingQuotations === 1 ? '' : 's'} awaiting a decision`, icon: <FileText className="h-5 w-5" />, go: { section: 'buyers', buyersTab: 'quotations' }, cta: 'See the quotations', opps: sets.quoted },
    { n: 5, title: 'Confirmed outcomes', metric: usd(f.confirmedSalesUsd), sub: `${f.wonCount} won · ${f.lostCount} lost, with reasons`, icon: <Trophy className="h-5 w-5" />, go: { section: 'intelligence' }, cta: 'Won, lost and why', opps: sets.closed },
  ];

  const attention: Array<{ key: string; count: number; label: string; detail: string; icon: React.ReactNode; tone: 'risk' | 'warn'; go: Go }> = [
    { key: 'unassigned', count: m.unassigned, label: 'Enquiries without an owner', detail: 'Nobody is responsible yet', icon: <UserX className="h-4 w-4" />, tone: 'risk', go: { section: 'desk' } },
    { key: 'overdue', count: m.overdue, label: 'Overdue follow-ups', detail: 'Promised contact date has passed', icon: <CalendarX className="h-4 w-4" />, tone: 'risk', go: { section: 'desk' } },
    { key: 'awaiting', count: f.outstandingQuotations, label: 'Quotations awaiting a decision', detail: `${usd(f.activeQuotationValueUsd)} quoted, not yet accepted or declined`, icon: <FileText className="h-4 w-4" />, tone: 'warn', go: { section: 'buyers', buyersTab: 'quotations' } },
    { key: 'nonext', count: m.noNext, label: 'Opportunities without a next action', detail: 'Owned, but nothing scheduled', icon: <CircleDashed className="h-4 w-4" />, tone: 'warn', go: { section: 'desk' } },
    {
      key: 'gaps',
      count: m.demandGaps.length,
      label: 'Equipment with interest but few enquiries',
      detail: m.demandGaps.length ? m.demandGaps.map((e) => stripDemo(e.name)).join(', ') : 'No gaps in current records',
      icon: <TrendingDown className="h-4 w-4" />,
      tone: 'warn',
      go: { section: 'marketing', marketingTab: 'demand' },
    },
  ];

  const rows =
    view === 'source'
      ? report.sources.map((s) => ({ match: (o: Opportunity) => (s.campaignId ? o.attribution.campaignId === s.campaignId : !o.attribution.campaignId && `src:${o.attribution.source}` === s.key), key: s.key, label: stripDemo(s.label), interest: s.engagedSessions, enquiries: s.enquiries, qualified: s.qualified, quoted: s.quoted, won: s.won, sales: s.confirmedSalesUsd }))
      : report.equipmentDemand.map((e) => ({ match: (o: Opportunity) => o.equipmentId === e.equipmentId, key: e.equipmentId, label: stripDemo(e.name), interest: e.engagedSessions, enquiries: e.enquiries, qualified: e.qualified, quoted: e.quoted, won: e.won, sales: e.confirmedSalesUsd }));
  const maxInterest = Math.max(1, ...rows.map((r) => r.interest));

  return (
    <>
    <div className="anim-rise space-y-8 pb-16">
      {/* Header */}
      <header>
        <div className="flex flex-wrap items-center gap-2">
          <span className="eyebrow text-accent-strong">Management Overview</span>
          <DemoTag>Fictional sample data</DemoTag>
        </div>
        <h1 className="mt-2 max-w-3xl text-[30px] leading-[1.1] sm:text-[40px]">Equipment Buyer Acquisition &amp; Sales Intelligence</h1>
        <p className="mt-3 max-w-2xl text-[15.5px] leading-relaxed text-fg-2">
          Understand where equipment buyers come from, what they need, how opportunities progress through sales, and which activities contribute to confirmed business.
        </p>
        <p className="mt-2 text-[12.5px] text-fg-3">Sample records dated to {today}. Stored in this browser only.</p>
      </header>

      {/* A + B. Connected commercial journey with live indicators */}
      <section aria-labelledby="journey-h">
        <h2 id="journey-h" className="mb-3 text-[18px]">The connected commercial journey</h2>
        <ol className="grid grid-cols-[minmax(0,1fr)] gap-2.5 md:grid-cols-5 md:gap-3">
          {journey.map((j, i) => (
            <li key={j.n} className="relative">
              {/* Mobile: compact row */}
              <button type="button" onClick={() => tileClick(j)} className="panel flex w-full items-center gap-3 p-3.5 text-left md:hidden">
                <span className={cx('flex h-10 w-10 shrink-0 items-center justify-center rounded-full', j.n === 5 ? 'bg-pos-soft text-pos' : 'bg-accent-soft text-accent-strong')}>{j.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-semibold text-fg">{j.title}</span>
                  <span className="block text-[12px] leading-snug text-fg-3">{j.sub}</span>
                </span>
                <span className={cx('num shrink-0 font-display text-[20px] font-bold', j.n === 5 ? 'text-pos' : 'text-fg')}>{j.metric}</span>
                <ChevronRight className="h-4 w-4 shrink-0 text-fg-3" />
              </button>
              <button
                type="button"
                onClick={() => tileClick(j)}
                className="panel group hidden h-full w-full flex-col p-4 text-left hover:-translate-y-0.5 hover:shadow-[var(--shadow-float)] md:flex md:min-h-[176px]"
              >
                <div className="flex items-center justify-between">
                  <span className={cx('flex h-9 w-9 items-center justify-center rounded-full', j.n === 5 ? 'bg-pos-soft text-pos' : 'bg-accent-soft text-accent-strong')}>{j.icon}</span>
                  <span className="num text-[12px] font-semibold text-fg-3">0{j.n}</span>
                </div>
                <div className="mt-3 text-[13.5px] font-semibold text-fg-2">{j.title}</div>
                <div className={cx('num mt-1 font-display text-[28px] font-bold leading-none', j.n === 5 ? 'text-pos' : 'text-fg')}>{j.metric}</div>
                <div className="mt-1.5 text-[12.5px] leading-snug text-fg-3">{j.sub}</div>
                <span className="mt-auto flex items-center gap-1 pt-3 text-[12.5px] font-semibold text-accent-strong">
                  {j.cta} <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
              {i < journey.length - 1 && (
                <span aria-hidden="true" className="absolute -right-[11px] top-1/2 z-[1] hidden h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-paper text-fg-3 md:flex">
                  <ArrowRight className="h-3 w-3" />
                </span>
              )}
            </li>
          ))}
        </ol>

        {/* Value by certainty: never mixed */}
        <div className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-panel border border-line bg-line lg:grid-cols-4">
          {[
            { label: 'Estimated pipeline', opps: sets.pipeline, value: usd(f.estimatedPipelineUsd), note: `Sales estimates on ${f.opportunitiesWithEstimate} open opportunities. Not revenue.` },
            { label: 'Outstanding quotations', opps: sets.quoted, value: usd(f.activeQuotationValueUsd), note: 'Quoted, awaiting a buyer decision. Not revenue.' },
            { label: 'Confirmed sales', opps: sets.won, value: usd(f.confirmedSalesUsd), note: 'Recorded won sales. The only revenue figure.', strong: true },
            { label: 'Campaign spend recorded', value: usd(f.recordedCampaignCostUsd), note: `${f.campaignsWithoutCost} campaign${f.campaignsWithoutCost === 1 ? '' : 's'} without cost entered. No profit or ROI is calculated.` },
          ].map((v: { label: string; value: string; note: string; strong?: boolean; opps?: Opportunity[] }) => (
            <button
              key={v.label}
              type="button"
              disabled={!v.opps}
              onClick={() => v.opps && setInspect({ title: v.label, subtitle: v.note, opps: v.opps })}
              className="bg-surface p-4 text-left transition-colors enabled:hover:bg-paper disabled:cursor-default"
            >
              <div className="text-[12.5px] font-semibold text-fg-2">{v.label}</div>
              <div className={cx('num mt-1 font-display text-[22px] font-bold', v.strong ? 'text-pos' : 'text-fg')}>{v.value}</div>
              <div className="mt-1 text-[12px] leading-snug text-fg-3">{v.note}</div>
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 2xl:grid-cols-[380px_minmax(0,1fr)]">
        {/* C. Management attention */}
        <section aria-labelledby="attention-h" className="panel p-5">
          <h2 id="attention-h" className="text-[18px]">Needs management attention</h2>
          <p className="mt-1 text-[13px] text-fg-3">{m.followUpsAttention} follow-up{m.followUpsAttention === 1 ? '' : 's'} need attention today.</p>
          <ul className="mt-4 divide-y divide-line">
            {attention.map((a) => (
              <li key={a.key}>
                <button type="button" onClick={() => go(a.go)} className="group flex w-full items-center gap-3 py-3 text-left">
                  <span
                    className={cx(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
                      a.count === 0 ? 'bg-pos-soft text-pos' : a.tone === 'risk' ? 'bg-risk-soft text-risk' : 'bg-warn-soft text-warn'
                    )}
                  >
                    {a.count === 0 ? <CheckCircle2 className="h-4 w-4" /> : a.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-semibold text-fg">{a.label}</span>
                    <span className="block truncate text-[12.5px] text-fg-3">{a.detail}</span>
                  </span>
                  <span className={cx('num font-display text-[22px] font-bold', a.count === 0 ? 'text-fg-3' : a.tone === 'risk' ? 'text-risk' : 'text-warn')}>{a.count}</span>
                  <ChevronRight className="h-4 w-4 text-fg-3 transition-transform group-hover:translate-x-0.5" />
                </button>
              </li>
            ))}
          </ul>
        </section>

        {/* D. Acquisition-to-sales visibility */}
        <section aria-labelledby="a2s-h" className="panel p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="a2s-h" className="text-[18px]">From buyer interest to confirmed sales</h2>
              <p className="mt-1 max-w-xl text-[13px] text-fg-3">Not just clicks or enquiries: each source and product is followed through qualification, quotation and outcome.</p>
            </div>
            <div role="tablist" aria-label="Group by" className="flex rounded-full bg-paper-2 p-1 text-[13px] font-semibold">
              {(['source', 'equipment'] as const).map((v) => (
                <button
                  key={v}
                  role="tab"
                  aria-selected={view === v}
                  type="button"
                  onClick={() => setView(v)}
                  className={cx('rounded-full px-3 py-1.5 transition-colors', view === v ? 'bg-surface text-fg shadow-sm' : 'text-fg-2 hover:text-fg')}
                >
                  {v === 'source' ? 'By source' : 'By equipment'}
                </button>
              ))}
            </div>
          </div>

          {/* Desktop table */}
          <div className="mt-4 hidden overflow-x-auto md:block">
            <table className="dtable">
              <thead>
                <tr>
                  <th>{view === 'source' ? 'Acquisition source' : 'Equipment'}</th>
                  <th>Buyer interest</th>
                  <th className="text-right">Enquiries</th>
                  <th className="text-right">Qualified</th>
                  <th className="text-right">Quoted</th>
                  <th className="text-right">Won</th>
                  <th className="text-right">Confirmed sales</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.key} className="row-link" onClick={() => setInspect({ title: r.label, subtitle: 'Every enquiry from this ' + (view === 'source' ? 'source' : 'product') + ', and how far it got.', opps: state.opportunities.filter(r.match) })}>
                    <td className="max-w-[240px] text-[13.5px] font-semibold">{r.label}</td>
                    <td className="min-w-[150px]">
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-paper-2">
                          <div className="h-full rounded-full bg-ink-600" style={{ width: `${(r.interest / maxInterest) * 100}%` }} />
                        </div>
                        <span className="num w-8 text-right text-[12.5px] text-fg-2">{r.interest}</span>
                      </div>
                    </td>
                    <td className="num text-right">{r.enquiries}</td>
                    <td className="num text-right">{r.qualified}</td>
                    <td className="num text-right">{r.quoted}</td>
                    <td className="num text-right font-semibold">{r.won}</td>
                    <td className={cx('num text-right font-semibold', r.sales > 0 ? 'text-pos' : 'text-fg-3')}>{r.sales > 0 ? usd(r.sales) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="mt-4 space-y-3 md:hidden">
            {rows.map((r) => (
              <li key={r.key} className="cursor-pointer rounded-control border border-line p-3" onClick={() => setInspect({ title: r.label, subtitle: 'Every enquiry from this ' + (view === 'source' ? 'source' : 'product') + ', and how far it got.', opps: state.opportunities.filter(r.match) })}>
                <div className="flex items-start justify-between gap-3">
                  <span className="text-[14px] font-semibold">{r.label}</span>
                  <span className={cx('num shrink-0 text-[14px] font-bold', r.sales > 0 ? 'text-pos' : 'text-fg-3')}>{r.sales > 0 ? usd(r.sales) : 'No sale yet'}</span>
                </div>
                <div className="mt-2 grid grid-cols-5 gap-1 text-center">
                  {[
                    ['Visits', r.interest],
                    ['Enquiries', r.enquiries],
                    ['Qualified', r.qualified],
                    ['Quoted', r.quoted],
                    ['Won', r.won],
                  ].map(([l, v]) => (
                    <div key={l as string} className="rounded-md bg-paper px-1 py-1.5">
                      <div className="num text-[16px] font-bold">{v}</div>
                      <div className="text-[10.5px] text-fg-3">{l}</div>
                    </div>
                  ))}
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[12px] text-fg-3">
            Buyer interest = recorded website sessions (simulated in this prototype). LinkedIn, Google Ads and WhatsApp are not connected; outreach is recorded manually.
          </p>
        </section>
      </div>

      {/* E. Why this is different */}
      <section aria-labelledby="diff-h" className="rounded-panel bg-ink-900 p-6 text-white sm:p-8">
        <h2 id="diff-h" className="text-[20px] text-white sm:text-[24px]">Lead generation stops at the enquiry. This continues to the outcome.</h2>
        <div className="mt-5 grid gap-6 md:grid-cols-2">
          <div>
            <div className="text-[13px] font-semibold uppercase tracking-wide text-ink-400">Typical lead generation</div>
            <ul className="mt-3 space-y-2 text-[14px] text-ink-200">
              {['Reports clicks, impressions and lead counts', 'Sends a name and phone number to the sales team', 'Stops when the enquiry is delivered', 'Cannot show which activity produced a sale'].map((t) => (
                <li key={t} className="flex gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="text-[13px] font-semibold uppercase tracking-wide text-[#f0a46b]">This system</div>
            <ul className="mt-3 space-y-2 text-[14px] text-white">
              {[
                'Targets relevant contractors, mines and plant-hire firms',
                'Captures the equipment, application, quantity, site and timing',
                'Gives every enquiry an owner and a next action',
                'Tracks quotations, follow-ups and won/lost reasons',
                'Links each confirmed sale back to its source and product',
              ].map((t) => (
                <li key={t} className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#6fd39b]" aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
      <Drawer
        open={Boolean(inspect)}
        onClose={() => setInspect(null)}
        title={inspect?.title ?? ''}
        subtitle={inspect ? `${inspect.opps.length} record${inspect.opps.length === 1 ? '' : 's'} · ${inspect.subtitle}` : ''}
        width={520}
        footer={
          inspect?.go ? (
            <Button variant="dark" onClick={() => { const g = inspect.go!; setInspect(null); go(g); }} icon={<ArrowRight className="h-4 w-4" />}>
              {inspect.goLabel}
            </Button>
          ) : undefined
        }
      >
        {inspect && inspect.opps.length === 0 && <p className="text-[14px] text-fg-3">No records in this group yet.</p>}
        <ul className="space-y-2.5">
          {inspect?.opps.map((o) => {
            const q = quoteFor(o.id);
            return (
              <li key={o.id}>
                <button type="button" onClick={() => { setInspect(null); openOpportunity(o.id); }} className="panel block w-full p-3.5 text-left hover:shadow-[var(--shadow-float)]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[14.5px] font-semibold">{stripDemo(o.companyName)}</div>
                      <div className="text-[12.5px] text-fg-2">{o.quantity} × {stripDemo(o.equipmentName)}</div>
                    </div>
                    <StageBadge stage={o.stage} />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-fg-3">
                    <span>Source: {o.attribution.campaignName ? stripDemo(o.attribution.campaignName) : o.attribution.source}</span>
                    <span>{o.city}</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-3 border-t border-line pt-2 text-[12.5px]">
                    <span className="min-w-0 text-fg-2">
                      {o.stage === 'Won' || o.stage === 'Lost' ? (
                        <><b className={o.stage === 'Won' ? 'text-pos' : 'text-risk'}>{o.stage}:</b> {o.outcomeReason ?? 'reason not recorded'}</>
                      ) : q ? (
                        <>Quotation {q.quoteRef}: {q.status === 'Issued' ? 'awaiting response' : q.status.toLowerCase()}</>
                      ) : o.qualificationStatus === 'Qualified' ? 'Qualified, no quotation yet' : 'Not yet qualified'}
                    </span>
                    <span className={cx('num shrink-0 font-semibold', o.stage === 'Won' ? 'text-pos' : '')}>
                      {o.stage === 'Won' ? usd(o.recordedSalesValueUsd) : o.stage === 'Lost' ? '—' : q ? `${usd(q.totalValueUsd)} quoted` : o.estimatedValueUsd ? `${usd(o.estimatedValueUsd)} est.` : '—'}
                    </span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </Drawer>
    </>
  );
};
