import React, { useMemo, useState } from 'react';
import { Check, Copy, Link2, Pencil } from 'lucide-react';
import { useStore } from '../../state/store';
import { MarketingTab, IntegrationType, OutreachStatus } from '../../domain/types';
import { buildCampaignLink } from '../../domain/workflows';
import { MIN_SAMPLE } from '../../domain/intelligence';
import { Button, Chip, DemoTag, Drawer, EmptyState, Field, Notice, PageHeader, Section, Signal, StageBadge, Tabs, cx } from '../ui/primitives';
import { ChartFrame, FunnelChart, HBarChart, MiniTable } from '../ui/charts';
import { StaffSelect, useDialogs } from './dialogs';
import { InsightList } from './InsightList';
import { dateTime, shortDate, stripDemo, usd } from '../../lib/format';

const PUBLIC_BASE = 'https://www.nhaka.co.zw/equipment';

/* --------------------------------- Demand ---------------------------------- */

const Demand: React.FC = () => {
  const { report } = useStore();
  const demand = report.equipmentDemand;
  const marketingInsights = report.insights.filter((i) => i.action?.section === 'marketing' || i.tone === 'data_gap' || /engag|search|compar|campaign|source/i.test(i.title));
  return (
    <div className="space-y-6">
      <Notice tone="neutral">
        Buyer interest is measured from anonymous interactions on the equipment pages (views, searches, comparisons, technical reads, enquiry starts). A session is one
        browser visit, not an identified person. Seeded history is <b>fictional</b>; your own clicks in this prototype are labelled “Demo session”.
        {' '}
        <span className="num">
          {report.eventCounts.total} events · {report.eventCounts.sessions} sessions · {report.eventCounts.fictional} fictional · {report.eventCounts.demoSession} from this demo
        </span>
      </Notice>

      <div className="grid gap-6 xl:grid-cols-2">
        <ChartFrame
          title="Where buyers drop out"
          question="Of the sessions that reached the equipment pages, how many went on to each next step?"
          footnote="Sessions, not people. A visitor who returns on another day counts again."
          table={<MiniTable head={['Step', 'Sessions']} align={['l', 'r']} rows={report.journey.map((j) => [j.label, j.sessions])} />}
        >
          <FunnelChart minSample={MIN_SAMPLE} steps={report.journey.map((j) => ({ key: j.label, label: j.label, count: j.sessions }))} />
        </ChartFrame>
        <ChartFrame
          title="What buyers search for"
          question="Which words do buyers type into the equipment search?"
          table={<MiniTable head={['Search term', 'Searches']} align={['l', 'r']} rows={report.searchTerms.map((s) => [`“${s.term}”`, s.count])} />}
        >
          {report.searchTerms.length === 0 ? (
            <p className="text-[13px] text-fg-3">No searches recorded.</p>
          ) : (
            <HBarChart compact labelWidth={190} data={report.searchTerms.slice(0, 8).map((s) => ({ key: s.term, label: `“${s.term}”`, value: s.count, display: String(s.count) }))} />
          )}
        </ChartFrame>
      </div>

      <Section title="Interest versus enquiries, by model" description="A model with many engaged sessions but few enquiries suggests a pricing, information or confidence gap worth investigating.">
        <div className="panel overflow-x-auto">
          <table className="dtable">
            <thead>
              <tr>
                <th>Equipment</th>
                <th className="!text-right">Engaged sessions</th>
                <th className="!text-right">Product views</th>
                <th className="!text-right">Technical reads</th>
                <th className="!text-right">Compared</th>
                <th className="!text-right">Enquiry started</th>
                <th className="!text-right">Abandoned</th>
                <th className="!text-right">Enquiries</th>
                <th className="!text-right">Quoted</th>
                <th className="!text-right">Won</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {demand.map((d) => (
                <tr key={d.equipmentId}>
                  <td className="min-w-[210px]">
                    <div className="font-semibold">{stripDemo(d.name)}</div>
                    <div className="font-mono text-[11px] text-fg-3">{d.code}</div>
                  </td>
                  <td className="num text-right font-semibold">{d.engagedSessions}</td>
                  <td className="num text-right">{d.productViews}</td>
                  <td className="num text-right">{d.technicalViews}</td>
                  <td className="num text-right">{d.comparisons}</td>
                  <td className="num text-right">{d.enquiryStarts}</td>
                  <td className={cx('num text-right', d.abandonedStarts > 0 && 'text-warn')}>{d.abandonedStarts}</td>
                  <td className="num text-right font-semibold">{d.enquiries}</td>
                  <td className="num text-right">{d.quoted}</td>
                  <td className="num text-right">{d.won}</td>
                  <td className="min-w-[200px]">{d.highEngagementLowEnquiry && <Signal tone="warn">High interest, few enquiries</Signal>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <div className="grid gap-6 xl:grid-cols-[1fr_1.3fr]">
        <ChartFrame
          title="Technical information buyers open"
          question="Which technical sections do buyers read before deciding?"
          table={<MiniTable head={['Topic', 'Views']} align={['l', 'r']} rows={report.technicalTopics.map((t) => [t.topic, t.count])} />}
        >
          <HBarChart compact labelWidth={170} data={report.technicalTopics.map((t) => ({ key: t.topic, label: t.topic, value: t.count, display: String(t.count) }))} />
        </ChartFrame>
        <div className="panel p-5">
          <div className="mb-1 text-[15px] font-bold font-display">
            What this means
          </div>
          <p className="mb-2 text-[12.5px] text-fg-3">Findings derived from the records above. Where data is too thin to conclude anything, it says so.</p>
          <InsightList insights={marketingInsights} />
        </div>
      </div>
    </div>
  );
};

/* -------------------------------- Campaigns -------------------------------- */

const CostEditor: React.FC<{ campaignId: string; value: number | null }> = ({ campaignId, value }) => {
  const { actions } = useStore();
  const [editing, setEditing] = useState(false);
  const [v, setV] = useState(value === null ? '' : String(value));
  if (!editing) {
    return (
      <button type="button" onClick={() => setEditing(true)} className="group inline-flex items-center gap-1 text-right" aria-label="Edit recorded cost">
        {value === null ? <span className="text-[12px] font-semibold text-warn">Not supplied</span> : <span className="num">{usd(value)}</span>}
        <Pencil className="h-3 w-3 text-fg-3 opacity-0 group-hover:opacity-100" />
      </button>
    );
  }
  const save = () => {
    const n = v.trim() === '' ? null : Number(v);
    actions.updateCampaignCost(campaignId, n === null || Number.isNaN(n) || n < 0 ? null : n);
    setEditing(false);
  };
  return (
    <span className="inline-flex items-center gap-1">
      <input
        autoFocus
        inputMode="decimal"
        value={v}
        onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') save();
          if (e.key === 'Escape') setEditing(false);
        }}
        aria-label="Actual cost in USD"
        placeholder="USD"
        className="field-input !h-7 !w-20 !px-2 !py-0 text-right text-[12.5px]"
      />
      <Button size="sm" variant="ghost" onClick={save}>
        Save
      </Button>
    </span>
  );
};

const LinkBuilder: React.FC = () => {
  const { state } = useStore();
  const [cid, setCid] = useState(state.campaigns[0]?.id ?? '');
  const [content, setContent] = useState('');
  const [copied, setCopied] = useState(false);
  const c = state.campaigns.find((x) => x.id === cid);
  const link = c ? buildCampaignLink(c, PUBLIC_BASE, content) : '';
  return (
    <div className="panel p-5">
      <div className="mb-1 flex items-center gap-2 text-[15px] font-bold">
        <Link2 className="h-4 w-4 text-fg-3" /> Campaign link builder
      </div>
      <p className="mb-4 text-[12.5px] text-fg-3">
        Use this link in the ad, post or message. When a buyer arrives through it, the campaign is recorded on their session and carried onto any enquiry they submit.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Campaign">
          {(id) => (
            <select id={id} value={cid} onChange={(e) => setCid(e.target.value)} className="field-input">
              {state.campaigns.map((x) => (
                <option key={x.id} value={x.id}>
                  {stripDemo(x.name)}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Ad / post variant" optional hint="Becomes utm_content, e.g. video-a">
          {(id) => <input id={id} value={content} onChange={(e) => setContent(e.target.value)} className="field-input" />}
        </Field>
      </div>
      <div className="mt-3 flex items-center gap-2 rounded-control border border-line bg-paper px-3 py-2">
        <code className="min-w-0 flex-1 break-all font-mono text-[12px] text-fg-2">{link}</code>
        <Button
          size="sm"
          variant="ghost"
          icon={copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1500);
            } catch {
              /* clipboard unavailable */
            }
          }}
        >
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
      <p className="mt-2 text-[11.5px] text-fg-3">The base address is illustrative. Confirm the live equipment page address with Nhaka before use.</p>
    </div>
  );
};

const AddCampaignDrawer: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { actions, state, currentStaffId } = useStore();
  const [f, setF] = useState({
    name: '',
    targetAudience: '',
    purpose: '',
    channel: 'LinkedIn',
    source: 'LinkedIn',
    utmSource: 'linkedin',
    utmMedium: 'social',
    integrationType: 'Manual Record' as IntegrationType,
    startDate: state.referenceNowIso.slice(0, 10),
    endDate: '',
    ownerId: currentStaffId,
    cost: '',
    notes: '',
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const ok = f.name.trim() && f.utmSource.trim() && f.utmMedium.trim();
  return (
    <Drawer
      open
      onClose={onClose}
      title="New campaign"
      subtitle="Recorded for attribution. No advertising platform is connected."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!ok}
            onClick={() => {
              const cost = f.cost.trim() === '' ? null : Number(f.cost);
              actions.addCampaign({
                name: f.name,
                targetAudience: f.targetAudience,
                purpose: f.purpose,
                channel: f.channel,
                source: f.source,
                utmSource: f.utmSource,
                utmMedium: f.utmMedium,
                integrationType: f.integrationType,
                startDate: f.startDate,
                endDate: f.endDate || undefined,
                ownerId: f.ownerId,
                actualCostUsd: cost === null || Number.isNaN(cost) ? null : cost,
                notes: f.notes,
              });
              onClose();
            }}
          >
            Create campaign
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Campaign name" className="sm:col-span-2">
          {(id) => <input id={id} value={f.name} onChange={(e) => set('name', e.target.value)} className="field-input" />}
        </Field>
        <Field label="Target audience" className="sm:col-span-2">
          {(id) => <input id={id} value={f.targetAudience} onChange={(e) => set('targetAudience', e.target.value)} className="field-input" />}
        </Field>
        <Field label="Purpose" className="sm:col-span-2">
          {(id) => <input id={id} value={f.purpose} onChange={(e) => set('purpose', e.target.value)} className="field-input" />}
        </Field>
        <Field label="Source label" hint="As shown in reports, e.g. LinkedIn">
          {(id) => <input id={id} value={f.source} onChange={(e) => set('source', e.target.value)} className="field-input" />}
        </Field>
        <Field label="Channel">
          {(id) => <input id={id} value={f.channel} onChange={(e) => set('channel', e.target.value)} className="field-input" />}
        </Field>
        <Field label="utm_source">
          {(id) => <input id={id} value={f.utmSource} onChange={(e) => set('utmSource', e.target.value)} className="field-input font-mono" />}
        </Field>
        <Field label="utm_medium">
          {(id) => <input id={id} value={f.utmMedium} onChange={(e) => set('utmMedium', e.target.value)} className="field-input font-mono" />}
        </Field>
        <Field label="Start date">
          {(id) => <input id={id} type="date" value={f.startDate} onChange={(e) => set('startDate', e.target.value)} className="field-input" />}
        </Field>
        <Field label="End date" optional>
          {(id) => <input id={id} type="date" value={f.endDate} onChange={(e) => set('endDate', e.target.value)} className="field-input" />}
        </Field>
        <Field label="Owner">{(id) => <StaffSelect id={id} value={f.ownerId} onChange={(v) => set('ownerId', v)} />}</Field>
        <Field label="Actual cost (USD)" optional hint="Leave blank until Nhaka supplies real spend. No ROI is shown without it.">
          {(id) => <input id={id} inputMode="decimal" value={f.cost} onChange={(e) => set('cost', e.target.value)} className="field-input" />}
        </Field>
        <Field label="Notes" optional className="sm:col-span-2">
          {(id) => <textarea id={id} rows={2} value={f.notes} onChange={(e) => set('notes', e.target.value)} className="field-input" />}
        </Field>
      </div>
    </Drawer>
  );
};

const Campaigns: React.FC = () => {
  const { state, report } = useStore();
  const [adding, setAdding] = useState(false);
  const rows = report.sources;
  return (
    <div className="space-y-6">
      <Notice tone="neutral">
        Each row follows buyers from first arrival through to confirmed sales. Visitors who arrived directly are never credited to a campaign. Cost-based figures appear only
        where Nhaka has recorded actual spend <b>and</b> there are confirmed outcomes.
      </Notice>
      <Section
        title="Campaign and source progression"
        description="Engaged sessions → enquiries → qualified → quoted → won → confirmed sales."
        actions={
          <Button variant="dark" size="sm" onClick={() => setAdding(true)}>
            New campaign
          </Button>
        }
      >
        <div className="panel overflow-x-auto">
          <table className="dtable">
            <thead>
              <tr>
                <th>Campaign / source</th>
                <th className="!text-right">Reach</th>
                <th className="!text-right">Engaged sessions</th>
                <th className="!text-right">Enquiries</th>
                <th className="!text-right">Qualified</th>
                <th className="!text-right">Quoted</th>
                <th className="!text-right">Won</th>
                <th className="!text-right">Confirmed sales</th>
                <th className="!text-right">Actual cost</th>
                <th className="!text-right">Cost / qualified</th>
                <th className="!text-right">Sales per $1</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const camp = r.campaignId ? state.campaigns.find((c) => c.id === r.campaignId) : undefined;
                return (
                  <tr key={r.key}>
                    <td className="min-w-[240px]">
                      <div className="font-semibold">{stripDemo(r.label)}</div>
                      <div className="font-mono text-[11px] text-fg-3">
                        {camp ? `${camp.utmSource} / ${camp.utmMedium} · ${camp.utmCampaign}` : r.medium}
                      </div>
                      {camp && (
                        <div className="text-[11px] text-fg-3">
                          {shortDate(camp.startDate)}
                          {camp.endDate ? ` → ${shortDate(camp.endDate)}` : ' → ongoing'} · {stripDemo(state.staff.find((s) => s.id === camp.ownerId)?.name ?? 'No owner')}
                        </div>
                      )}
                    </td>
                    <td className="num text-right text-fg-3">{r.reach === null ? <span title="No platform data supplied">n/a</span> : r.reach}</td>
                    <td className="num text-right">{r.engagedSessions}</td>
                    <td className="num text-right font-semibold">{r.enquiries}</td>
                    <td className="num text-right">{r.qualified}</td>
                    <td className="num text-right">{r.quoted}</td>
                    <td className="num text-right">{r.won}</td>
                    <td className={cx('num text-right font-semibold', r.confirmedSalesUsd > 0 && 'text-pos')}>{r.confirmedSalesUsd > 0 ? usd(r.confirmedSalesUsd) : '—'}</td>
                    <td className="text-right">{camp ? <CostEditor campaignId={camp.id} value={camp.actualCostUsd} /> : <span className="text-fg-3">—</span>}</td>
                    <td className="num text-right">{r.costPerQualifiedUsd === null ? <span className="text-fg-3">—</span> : usd(r.costPerQualifiedUsd)}</td>
                    <td className="num text-right">{r.salesPerCostDollar === null ? <span className="text-fg-3">—</span> : `$${r.salesPerCostDollar.toFixed(2)}`}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[12px] text-fg-3">
          “—” in cost columns means actual spend has not been supplied or there are no qualified/confirmed outcomes yet. Reach shows “n/a” because no advertising platform data is
          connected. Click a cost to record it.
        </p>
      </Section>
      <LinkBuilder />
      {adding && <AddCampaignDrawer onClose={() => setAdding(false)} />}
    </div>
  );
};

/* --------------------------------- Targets --------------------------------- */

const STATUS_TONE: Record<OutreachStatus, 'neutral' | 'info' | 'warn' | 'pos'> = {
  Identified: 'neutral',
  'Outreach Logged': 'info',
  Responded: 'warn',
  'Enquiry Submitted': 'pos',
};

const AddProspectDrawer: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { state, actions } = useStore();
  const [f, setF] = useState({ organisationName: '', contactName: '', role: '', email: '', phone: '', city: '', campaignId: state.campaigns[0]?.id ?? '', notes: '' });
  const set = <K extends keyof typeof f>(k: K, v: string) => setF((x) => ({ ...x, [k]: v }));
  const ok = f.organisationName.trim() && f.contactName.trim();
  return (
    <Drawer
      open
      onClose={onClose}
      title="Add target contact"
      subtitle="A business contact Nhaka intends to approach. Record only what is needed for outreach."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!ok}
            onClick={() => {
              actions.addProspect(f);
              onClose();
            }}
          >
            Add contact
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Organisation" className="sm:col-span-2">
          {(id) => <input id={id} value={f.organisationName} onChange={(e) => set('organisationName', e.target.value)} className="field-input" />}
        </Field>
        <Field label="Contact name">{(id) => <input id={id} value={f.contactName} onChange={(e) => set('contactName', e.target.value)} className="field-input" />}</Field>
        <Field label="Role">{(id) => <input id={id} value={f.role} onChange={(e) => set('role', e.target.value)} className="field-input" />}</Field>
        <Field label="Email" optional>
          {(id) => <input id={id} type="email" value={f.email} onChange={(e) => set('email', e.target.value)} className="field-input" />}
        </Field>
        <Field label="Phone" optional>
          {(id) => <input id={id} value={f.phone} onChange={(e) => set('phone', e.target.value)} className="field-input" />}
        </Field>
        <Field label="City">{(id) => <input id={id} value={f.city} onChange={(e) => set('city', e.target.value)} className="field-input" />}</Field>
        <Field label="Campaign">
          {(id) => (
            <select id={id} value={f.campaignId} onChange={(e) => set('campaignId', e.target.value)} className="field-input">
              {state.campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {stripDemo(c.name)}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Notes" optional className="sm:col-span-2">
          {(id) => <textarea id={id} rows={2} value={f.notes} onChange={(e) => set('notes', e.target.value)} className="field-input" />}
        </Field>
      </div>
    </Drawer>
  );
};

const Targets: React.FC = () => {
  const { state, openOpportunity } = useStore();
  const open = useDialogs();
  const [adding, setAdding] = useState(false);
  const byOrg = useMemo(
    () =>
      state.organisations.map((o) => {
        const prospects = state.prospects.filter((p) => p.organisationId === o.id);
        const oppIds = new Set(prospects.flatMap((p) => p.linkedOpportunityIds));
        const opps = state.opportunities.filter((x) => oppIds.has(x.id) || stripDemo(x.companyName) === stripDemo(o.name));
        return { org: o, prospects, opps };
      }),
    [state.organisations, state.prospects, state.opportunities]
  );
  return (
    <div>
      <Section
        title="Target organisations and contacts"
        description="Businesses Nhaka is approaching, and where each contact stands. Log outreach after each call or message."
        actions={
          <Button variant="dark" size="sm" onClick={() => setAdding(true)}>
            Add target contact
          </Button>
        }
      >
        {byOrg.length === 0 ? (
          <EmptyState title="No target organisations yet" />
        ) : (
          <div className="panel divide-y divide-line">
            {byOrg.map(({ org, prospects, opps }) => (
              <div key={org.id} className="grid gap-3 px-5 py-4 md:grid-cols-[260px_1fr]">
                <div>
                  <div className="font-semibold">{stripDemo(org.name)}</div>
                  <div className="text-[12px] text-fg-3">
                    {org.sector} · {org.city}
                  </div>
                  <Chip tone={org.priority === 'Primary Target' ? 'accent' : 'neutral'} className="mt-1.5">
                    {org.priority}
                  </Chip>
                  <div className="mt-2 text-[12px] leading-snug text-fg-2">
                    <span className="font-semibold">Likely equipment need:</span> {org.fleetFocus}
                  </div>
                </div>
                <div className="min-w-0 space-y-3">
                <ul className="space-y-2">
                  {prospects.length === 0 && <li className="text-[13px] text-fg-3">No contacts recorded.</li>}
                  {prospects.map((p) => (
                    <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-control bg-paper px-3 py-2">
                      <div className="min-w-0 flex-1 basis-full sm:basis-auto">
                        <div className="text-[13.5px] font-semibold">
                          {stripDemo(p.contactName)} <span className="font-normal text-fg-3">· {p.role}</span>
                        </div>
                        <div className="text-[12px] text-fg-3">
                          {stripDemo(state.campaigns.find((c) => c.id === p.campaignId)?.name ?? '')} · last outreach {p.lastOutreachDate ? shortDate(p.lastOutreachDate) : '—'}
                        </div>
                      </div>
                      <Chip tone={STATUS_TONE[p.outreachStatus]}>{p.outreachStatus}</Chip>
                      {p.linkedOpportunityIds[0] ? (
                        <Button size="sm" variant="ghost" onClick={() => openOpportunity(p.linkedOpportunityIds[0])}>
                          Open enquiry
                        </Button>
                      ) : (
                        <Button size="sm" onClick={() => open({ kind: 'log', prospectId: p.id })}>
                          Log outreach
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
                {opps.length > 0 && (
                  <div>
                    <div className="mb-1.5 text-[11.5px] font-semibold uppercase tracking-wide text-fg-3">Enquiries and outcomes</div>
                    <ul className="space-y-1.5">
                      {opps.map((x) => (
                        <li key={x.id}>
                          <button type="button" onClick={() => openOpportunity(x.id)} className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-control border border-line px-3 py-2 text-left hover:bg-paper">
                            <span className="min-w-0 flex-1 text-[13px]">
                              <span className="font-semibold">{x.refCode}</span> · {x.quantity} × {stripDemo(x.equipmentName)}
                              <span className="block text-[11.5px] text-fg-3">Source: {x.attribution.campaignName ? stripDemo(x.attribution.campaignName) : x.attribution.source}</span>
                            </span>
                            <StageBadge stage={x.stage} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>
      {adding && <AddProspectDrawer onClose={() => setAdding(false)} />}
    </div>
  );
};

/* --------------------------------- Activity -------------------------------- */

const Activity: React.FC = () => {
  const { state, openOpportunity } = useStore();
  const [origin, setOrigin] = useState<'all' | 'Demo session' | 'Fictional seed'>('all');
  const [type, setType] = useState('all');
  const events = state.buyerEvents
    .filter((e) => origin === 'all' || e.origin === origin)
    .filter((e) => type === 'all' || e.type === type)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 150);
  const types = Array.from(new Set(state.buyerEvents.map((e) => e.type)));
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <select aria-label="Origin" value={origin} onChange={(e) => setOrigin(e.target.value as typeof origin)} className="field-input !h-9 !w-auto !py-0 text-[13px]">
          <option value="all">All origins</option>
          <option value="Demo session">This demo only</option>
          <option value="Fictional seed">Fictional seed</option>
        </select>
        <select aria-label="Event type" value={type} onChange={(e) => setType(e.target.value)} className="field-input !h-9 !w-auto !py-0 text-[13px]">
          <option value="all">All event types</option>
          {types.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <span className="ml-auto text-[12px] text-fg-3">Most recent 150 shown</span>
      </div>
      <div className="panel overflow-x-auto">
        <table className="dtable">
          <thead>
            <tr>
              <th>Time</th>
              <th>Session</th>
              <th>Event</th>
              <th>Detail</th>
              <th>Source / medium</th>
              <th>Linked enquiry</th>
              <th>Origin</th>
            </tr>
          </thead>
          <tbody>
            {events.map((e) => {
              const opp = e.opportunityId ? state.opportunities.find((o) => o.id === e.opportunityId) : undefined;
              return (
                <tr key={e.id} className={e.sessionRef === state.activeSessionRef ? 'row-active' : ''}>
                  <td className="whitespace-nowrap text-[12px]">{dateTime(e.timestamp)}</td>
                  <td className="font-mono text-[11.5px] text-fg-3">{e.sessionRef}</td>
                  <td className="text-[12.5px] font-semibold">{e.type}</td>
                  <td className="max-w-[280px] truncate text-[12.5px] text-fg-2">{e.detail}</td>
                  <td className="font-mono text-[11.5px]">
                    {e.source} / {e.medium}
                  </td>
                  <td className="text-[12.5px]">
                    {opp ? (
                      <button type="button" className="font-semibold hover:underline" onClick={() => openOpportunity(opp.id)}>
                        {opp.refCode}
                      </button>
                    ) : (
                      <span className="text-fg-3">—</span>
                    )}
                  </td>
                  <td>{e.origin === 'Fictional seed' ? <DemoTag>Fictional</DemoTag> : <Chip tone="info">Demo session</Chip>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[12px] text-fg-3">
        Your current visit is session <span className="font-mono">{state.activeSessionRef}</span> (highlighted). No names, devices or IP addresses are recorded — a session is
        linked to a buyer only if they submit an enquiry.
      </p>
    </div>
  );
};

/* ---------------------------------- View ----------------------------------- */

export const MarketingView: React.FC = () => {
  const { nav, goInternal, state, report } = useStore();
  const tab = nav.marketingTab;
  const responded = state.prospects.filter((p) => p.outreachStatus === 'Responded').length;
  return (
    <div className="anim-rise">
      <PageHeader
        eyebrow={
          <span className="flex items-center gap-2">
            Buyer Acquisition <DemoTag>Fictional data</DemoTag>
          </span>
        }
        title="Which effort brings buyers who actually buy"
        description="Buyer interest on the equipment pages, campaign progression to confirmed sales, and outreach to target businesses."
      />
      <Tabs<MarketingTab>
        className="mb-5"
        value={tab}
        onChange={(t) => goInternal('marketing', { marketingTab: t })}
        tabs={[
          { id: 'demand', label: 'Buyer demand' },
          { id: 'campaigns', label: 'Campaigns & sources', count: state.campaigns.length },
          { id: 'targets', label: 'Target contacts', count: responded || state.prospects.length, alert: responded > 0 },
          { id: 'activity', label: 'Event log', count: report.eventCounts.total },
        ]}
      />
      {tab === 'demand' && <Demand />}
      {tab === 'campaigns' && <Campaigns />}
      {tab === 'targets' && <Targets />}
      {tab === 'activity' && <Activity />}
    </div>
  );
};
