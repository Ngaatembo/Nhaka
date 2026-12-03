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
  Clock3,
  Wrench,
} from 'lucide-react';
import { useStore } from '../../state/store';
import { BuyersTab, InternalSection, MarketingTab, Opportunity } from '../../domain/types';
import { usd, stripDemo, shortDate } from '../../lib/format';
import { isAfterSale, pendingAfterSaleSteps, responsePromise } from '../../domain/afterSales';
import { dateTime } from '../../lib/format';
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
    { n: 1, title: 'Target buyers', metric: String(m.organisations), sub: `researched, with ${m.contacts} buying contacts`, icon: <Building2 className="h-5 w-5" />, go: { section: 'marketing', marketingTab: 'targets' }, cta: 'Buyer Acquisition' },
    { n: 2, title: 'Equipment enquiries', metric: String(m.enquiries), sub: `from ${m.sessions} recorded product visits`, icon: <MousePointerClick className="h-5 w-5" />, go: { section: 'marketing', marketingTab: 'demand' }, cta: 'See the enquiries', opps: sets.all },
    { n: 3, title: 'Qualified', metric: String(m.qualifiedActive), sub: 'open, with a confirmed requirement', icon: <ClipboardCheck className="h-5 w-5" />, go: { section: 'buyers', buyersTab: 'opportunities' }, cta: 'See which ones', opps: sets.qualified },
    { n: 4, title: 'Quoted', metric: usd(f.activeQuotationValueUsd), sub: `in ${f.outstandingQuotations} quotation${f.outstandingQuotations === 1 ? '' : 's'} awaiting a decision`, icon: <FileText className="h-5 w-5" />, go: { section: 'buyers', buyersTab: 'quotations' }, cta: 'See the quotations', opps: sets.quoted },
    { n: 5, title: 'Confirmed sales', metric: usd(f.confirmedSalesUsd), sub: `${f.wonCount} won and ${f.lostCount} lost, each with a reason`, icon: <Trophy className="h-5 w-5" />, go: { section: 'intelligence' }, cta: 'Won, lost and why', opps: sets.closed },
  ];

  const conv = report.conversion;
  const enquiredTargets = state.prospects.filter((p) => p.linkedOpportunityIds.length > 0).length;
  const joints = [
    { value: `${enquiredTargets} of ${m.contacts}`, label: 'target contacts enquired' },
    { value: `${conv.enquiryToQualified.numerator} of ${conv.enquiryToQualified.denominator}`, label: 'reviewed enquiries qualified' },
    { value: `${conv.qualifiedToQuotation.numerator} of ${conv.qualifiedToQuotation.denominator}`, label: 'qualified were quoted' },
    { value: `${conv.quotationToWin.numerator} of ${conv.quotationToWin.denominator}`, label: 'decided quotes won' },
  ];

  const promise = responsePromise(state);
  const afterSale = state.followUps.filter((f) => isAfterSale(f.title) && !f.completed).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const plansToReview = state.opportunities.filter((o) => o.stage === 'Won' && pendingAfterSaleSteps(state, o.id).length > 0);
  const recent = [...state.activities].sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 6);
  const promiseOpps = state.opportunities.filter((o) => promise.waitingPastPromise.includes(o.id));
  const attention: Array<{ key: string; count: number; label: string; detail: string; icon: React.ReactNode; tone: 'risk' | 'warn'; go: Go; opps?: Opportunity[] }> = [
    {
      key: 'promise',
      count: promise.waitingPastPromise.length,
      label: 'Past the 24-hour reply promise',
      detail: `Online enquiries not yet contacted after 24 hours (the promise on nhaka.co.zw). Of ${promise.measured} logged first replies, ${promise.within24h} were within 24 hours${promise.contactNotRecorded ? `; ${promise.contactNotRecorded} progressed with no first contact logged` : ''}.`,
      icon: <Clock3 className="h-4 w-4" />,
      tone: 'risk',
      go: { section: 'desk' },
      opps: promiseOpps,
    },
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
        <h1 className="max-w-3xl text-[32px] sm:text-[44px]" style={{ fontStretch: '92%' }}>
          Equipment Buyer Acquisition &amp; Sales Intelligence
        </h1>
        <p className="mt-3 max-w-[62ch] text-[16px] leading-relaxed text-fg-2">
          Where equipment buyers come from, what they need, how each enquiry moves through sales, and which activity ends in a confirmed order.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px] text-fg-3">
          <DemoTag>Fictional sample data</DemoTag>
          <span>Dated {today}. Stored in this browser only.</span>
        </div>
      </header>

      {/* A + B. Connected commercial journey with live indicators */}
      <section aria-labelledby="journey-h">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="journey-h" className="text-[20px]">How buyers become orders</h2>
          <span className="text-[13px] text-fg-3">Select any stage to see the records behind it</span>
        </div>

        {/* Brick course: each stage is a brick; the staggered course below shows what carried through */}
        <div className="hidden overflow-hidden rounded-[10px] bg-line p-[3px] md:block">
          <ol className="grid grid-cols-5 gap-[3px]">
            {journey.map((j) => (
              <li key={j.n}>
                <button
                  type="button"
                  onClick={() => tileClick(j)}
                  className={cx(
                    'group flex h-full min-h-[142px] w-full flex-col rounded-[7px] p-4 text-left text-white transition-[filter] hover:brightness-[1.06]',
                    j.n === 5 ? 'bg-brick' : 'bg-accent'
                  )}
                >
                  <span className="flex items-center gap-2 text-[13.5px] font-medium text-white/85">
                    <span className="opacity-80">{j.icon}</span>
                    {j.title}
                  </span>
                  <span className="num mt-5 text-[34px] font-semibold leading-none tracking-tight" style={{ fontStretch: '88%' }}>
                    {j.metric}
                  </span>
                  <span className="mt-1.5 text-[13px] leading-snug text-white/85">{j.sub}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="mt-[3px] grid grid-cols-10 gap-[3px]" aria-label="What carried through between stages">
            <span className="rounded-[7px] bg-paper-2" aria-hidden="true" />
            {joints.map((t) => (
              <div key={t.label} className="col-span-2 rounded-[7px] bg-surface px-3 py-2.5 text-center">
                <span className="num text-[15px] font-semibold text-fg">{t.value}</span>
                <span className="ml-1.5 text-[13px] text-fg-2">{t.label}</span>
              </div>
            ))}
            <span className="rounded-[7px] bg-paper-2" aria-hidden="true" />
          </div>
        </div>

        {/* Mobile: the same course, stacked */}
        <ol className="space-y-[3px] overflow-hidden rounded-[10px] bg-line p-[3px] md:hidden">
          {journey.map((j, i) => (
            <li key={j.n}>
              <button
                type="button"
                onClick={() => tileClick(j)}
                className={cx('flex w-full items-center gap-3 rounded-[7px] px-4 py-3.5 text-left text-white', j.n === 5 ? 'bg-brick' : 'bg-accent')}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[14.5px] font-medium">{j.title}</span>
                  <span className="block text-[12.5px] leading-snug text-white/85">{j.sub}</span>
                </span>
                <span className="num shrink-0 text-[24px] font-semibold" style={{ fontStretch: '88%' }}>{j.metric}</span>
              </button>
              {joints[i] && (
                <div className="mt-[3px] rounded-[7px] bg-surface px-4 py-2 text-[13px] text-fg-2">
                  <span className="num font-semibold text-fg">{joints[i].value}</span> {joints[i].label}
                </div>
              )}
            </li>
          ))}
        </ol>

        {/* Values that are not revenue, kept apart from confirmed sales */}
        <div className="mt-4 grid gap-x-8 gap-y-4 rounded-panel border border-line bg-surface px-5 py-4 sm:grid-cols-[auto_auto_1fr] sm:items-center">
          <button type="button" onClick={() => setInspect({ title: 'Estimated pipeline', subtitle: 'Sales estimates on open opportunities. Not revenue.', opps: sets.pipeline })} className="text-left">
            <div className="text-[13px] text-fg-3">Estimated pipeline</div>
            <div className="num text-[22px] font-semibold">{usd(f.estimatedPipelineUsd)}</div>
          </button>
          <div>
            <div className="text-[13px] text-fg-3">Campaign spend recorded</div>
            <div className="num text-[22px] font-semibold">{usd(f.recordedCampaignCostUsd)}</div>
          </div>
          <p className="max-w-[52ch] text-[13px] leading-relaxed text-fg-2 sm:border-l sm:border-line sm:pl-6">
            Only confirmed sales count as revenue. Pipeline estimates and open quotations are shown separately, and no profit or ROI is calculated because product costs are not recorded. {f.campaignsWithoutCost} campaign{f.campaignsWithoutCost === 1 ? ' has' : 's have'} no spend entered yet.
          </p>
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
                <button type="button" onClick={() => (a.opps ? setInspect({ title: a.label, subtitle: a.detail, opps: a.opps, go: a.go, goLabel: 'Open Sales Priorities' }) : go(a.go))} className="group flex w-full items-center gap-3 py-3 text-left">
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

      {/* After the sale + is it worth it */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
        <section aria-labelledby="after-h" className="panel p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-pos-soft text-pos"><Wrench className="h-4 w-4" /></span>
            <div>
              <h2 id="after-h" className="text-[18px]">After the sale</h2>
              <p className="mt-1 max-w-[56ch] text-[13.5px] text-fg-2">
                Each machine sold can become a spares, service and training customer. Won sales get a suggested follow-up plan that sales reviews and confirms on the buyer record.
              </p>
            </div>
          </div>
          {plansToReview.length > 0 && (
            <ul className="mt-4 space-y-1.5">
              {plansToReview.slice(0, 3).map((o) => (
                <li key={o.id}>
                  <button type="button" onClick={() => openOpportunity(o.id)} className="flex w-full items-center gap-3 rounded-control border border-dashed border-line-strong px-3 py-2.5 text-left hover:bg-paper">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] font-medium">Review after-sale plan</span>
                      <span className="block text-[12.5px] text-fg-3">{stripDemo(o.companyName)} · {stripDemo(o.equipmentName)}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 text-fg-3" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {afterSale.length === 0 && plansToReview.length === 0 ? (
            <p className="mt-4 rounded-control bg-paper px-3 py-3 text-[13.5px] text-fg-2">No after-sale follow-ups yet. When a sale is won, its suggested plan appears here for review.</p>
          ) : afterSale.length > 0 ? (
            <ul className="mt-3 divide-y divide-line">
              {afterSale.slice(0, 4).map((f) => {
                const o = state.opportunities.find((x) => x.id === f.opportunityId);
                return (
                  <li key={f.id}>
                    <button type="button" onClick={() => o && openOpportunity(o.id)} className="flex w-full items-center gap-3 py-2.5 text-left">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] font-medium">{f.title.replace('After-sale: ', '').replace(/^./, (c) => c.toUpperCase())}</span>
                        <span className="block text-[12.5px] text-fg-3">{o ? stripDemo(o.companyName) : ''}</span>
                      </span>
                      <span className="num shrink-0 text-[13px] text-fg-2">{shortDate(f.dueDate)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </section>

        <Payback />
      </div>

      {/* Recent activity */}
      <section aria-labelledby="recent-h" className="panel p-5">
        <h2 id="recent-h" className="text-[18px]">Recent activity</h2>
        <ul className="mt-3 divide-y divide-line">
          {recent.map((a) => {
            const o = state.opportunities.find((x) => x.id === a.opportunityId);
            return (
              <li key={a.id}>
                <button type="button" onClick={() => o && openOpportunity(o.id)} className="flex w-full flex-wrap items-baseline gap-x-3 gap-y-0.5 py-2.5 text-left">
                  <span className="min-w-0 flex-1 text-[14px]">
                    <span className="font-medium">{o ? stripDemo(o.companyName) : 'Record'}</span>
                    <span className="text-fg-2"> · {stripDemo(a.summary)}</span>
                  </span>
                  <span className="num shrink-0 text-[12.5px] text-fg-3">{stripDemo(a.actor)} · {dateTime(a.timestamp)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* E. Why this is different */}
      <section aria-labelledby="diff-h" className="rounded-panel bg-ink-900 p-6 text-white sm:p-8">
        <h2 id="diff-h" className="text-[20px] text-white sm:text-[24px]">Lead generation stops at the enquiry. This continues to the outcome.</h2>
        <div className="mt-5 grid gap-6 md:grid-cols-2">
          <div>
            <div className="text-[13px] font-semibold text-ink-400">Typical lead generation</div>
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
            <div className="text-[13px] font-semibold text-[#f0a46b]">This system</div>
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

/** Illustrative break-even check using management's own assumptions. Nothing is stored. */
const Payback: React.FC = () => {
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
