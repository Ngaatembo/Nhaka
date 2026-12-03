import React, { useMemo, useState } from 'react';
import { useStore } from '../../state/store';
import { BuyersTab, OpportunityStage, QuotationRecord } from '../../domain/types';
import { ACTIVE_STAGES } from '../../domain/intelligence';
import { computeDeskItem, daysBetween } from '../../domain/revenueDesk';
import { Avatar, Button, Chip, DemoTag, EmptyState, Notice, PageHeader, QuoteBadge, StageBadge, Tabs, cx } from '../ui/primitives';
import { useDialogs } from './dialogs';
import { dateTime, dueLabel, shortDate, stripDemo, usd } from '../../lib/format';
import { STAGE_DEFINITIONS } from '../../domain/stages';

/* ------------------------------ Opportunities ------------------------------ */

const Opportunities: React.FC<{ enquiriesOnly?: boolean }> = ({ enquiriesOnly }) => {
  const { state, openOpportunity } = useStore();
  const [stage, setStage] = useState<'active' | 'closed' | 'all' | OpportunityStage>(enquiriesOnly ? 'all' : 'active');
  const [owner, setOwner] = useState<string>('all');
  const [q, setQ] = useState('');
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return state.opportunities
      .filter((o) => (enquiriesOnly ? o.stage === 'New Enquiry' || o.qualificationStatus === 'Pending Review' : true))
      .filter((o) =>
        stage === 'all' ? true : stage === 'active' ? (ACTIVE_STAGES as readonly string[]).includes(o.stage) : stage === 'closed' ? o.stage === 'Won' || o.stage === 'Lost' : o.stage === stage
      )
      .filter((o) => (owner === 'all' ? true : owner === 'none' ? !o.ownerId : o.ownerId === owner))
      .filter((o) => !t || [o.companyName, o.contactName, o.refCode, o.equipmentName, o.city].join(' ').toLowerCase().includes(t))
      .map((o) => computeDeskItem(state, o))
      .sort((a, b) => b.opportunity.createdAt.localeCompare(a.opportunity.createdAt));
  }, [state, stage, owner, q, enquiriesOnly]);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by buyer, ref, equipment, city" aria-label="Filter opportunities" className="field-input !h-9 max-w-[280px] !py-0 text-[13px]" />
        {!enquiriesOnly && (
          <select aria-label="Stage" value={stage} onChange={(e) => setStage(e.target.value as typeof stage)} className="field-input !h-9 !w-auto !py-0 text-[13px]">
            <option value="active">All active</option>
            <option value="closed">Closed (won / lost)</option>
            <option value="all">All</option>
            {[...ACTIVE_STAGES, 'Won', 'Lost', 'Future'].map((s) => (
              <option key={s} value={s}>
                {s === 'Future' ? 'Future business' : s}
              </option>
            ))}
          </select>
        )}
        <select aria-label="Owner" value={owner} onChange={(e) => setOwner(e.target.value)} className="field-input !h-9 !w-auto !py-0 text-[13px]">
          <option value="all">Any owner</option>
          <option value="none">Unassigned</option>
          {state.staff.map((s) => (
            <option key={s.id} value={s.id}>
              {stripDemo(s.name)}
            </option>
          ))}
        </select>
        <span className="ml-auto text-[12.5px] text-fg-3">
          <b className="num text-fg">{rows.length}</b> records
        </span>
      </div>
      <details className="mb-3 rounded-control border border-line bg-surface px-4 py-2.5 text-[13px]">
        <summary className="cursor-pointer font-semibold text-fg-2">What each stage means</summary>
        <dl className="mt-2 grid gap-x-6 gap-y-1.5 sm:grid-cols-[180px_1fr]">
          {STAGE_DEFINITIONS.map((d) => (
            <React.Fragment key={d.stage}>
              <dt className="font-medium text-fg">{d.label}</dt>
              <dd className="text-fg-2">{d.entry}</dd>
            </React.Fragment>
          ))}
        </dl>
      </details>
      {rows.length === 0 ? (
        <EmptyState title="No records match these filters" />
      ) : (
        <>
        <ul className="space-y-3 md:hidden">
          {rows.map((d) => {
            const o = d.opportunity;
            const closed = o.stage === 'Won' || o.stage === 'Lost' || o.stage === 'Future';
            const due = o.nextAction ? dueLabel(o.nextAction.dueDate, state.referenceNowIso) : null;
            return (
              <li key={o.id}>
                <button type="button" onClick={() => openOpportunity(o.id)} className="panel block w-full p-4 text-left">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[15px] font-semibold">{stripDemo(o.companyName)}</div>
                      <div className="text-[12px] text-fg-3">{o.refCode} · {o.city}</div>
                    </div>
                    <StageBadge stage={o.stage} />
                  </div>
                  <div className="mt-2 text-[13px] text-fg-2">{o.quantity} × {stripDemo(o.equipmentName)}</div>
                  <div className="mt-1 text-[12px] text-fg-3">Source: {o.attribution.campaignName ? stripDemo(o.attribution.campaignName) : o.attribution.source}</div>
                  <div className="mt-3 flex items-end justify-between gap-3 border-t border-line pt-3 text-[12.5px]">
                    <div className="min-w-0">
                      {o.stage === 'Future' ? <span className="text-info">Revisit {o.revisitDate ? shortDate(o.revisitDate) : ''}</span> : closed ? <span className="text-fg-3">Closed</span> : o.nextAction ? (
                        <>
                          <div className="line-clamp-1">{o.nextAction.description}</div>
                          <div className={cx(due?.tone === 'risk' ? 'font-semibold text-risk' : due?.tone === 'warn' ? 'text-warn' : 'text-fg-3')}>{due?.text}</div>
                        </>
                      ) : !d.owner ? <span className="font-semibold text-risk">Needs an owner</span> : <span className="font-semibold text-warn">No next action</span>}
                    </div>
                    <div className="num shrink-0 font-semibold">
                      {o.stage === 'Won' ? <span className="text-pos">{usd(o.recordedSalesValueUsd)}</span> : d.value ? usd(d.value.amountUsd) : '—'}
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="panel hidden overflow-x-auto md:block">
          <table className="dtable">
            <thead>
              <tr>
                <th>Buyer</th>
                <th>Requirement</th>
                <th>Stage</th>
                <th>Source</th>
                <th>Owner</th>
                <th>Next action</th>
                <th className="!text-right">Value</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((d) => {
                const o = d.opportunity;
                const due = o.nextAction ? dueLabel(o.nextAction.dueDate, state.referenceNowIso) : null;
                const closed = o.stage === 'Won' || o.stage === 'Lost' || o.stage === 'Future';
                return (
                  <tr key={o.id} className="row-link" onClick={() => openOpportunity(o.id)}>
                    <td>
                      <div className="font-semibold">{stripDemo(o.companyName)}</div>
                      <div className="text-[11.5px] text-fg-3">
                        <span className="font-mono">{o.refCode}</span> · {stripDemo(o.contactName)} · received {shortDate(o.createdAt)}
                      </div>
                    </td>
                    <td className="text-[13px]">
                      {o.quantity} × {stripDemo(o.equipmentName)}
                      <div className="text-[11.5px] text-fg-3">{o.city}</div>
                    </td>
                    <td>
                      <StageBadge stage={o.stage} />
                      {!closed && <div className="num mt-0.5 text-[11px] text-fg-3">{d.daysInStage}d in stage</div>}
                    </td>
                    <td className="text-[12.5px]">
                      {o.attribution.campaignName ? stripDemo(o.attribution.campaignName) : <span className="text-fg-3">{o.attribution.source}</span>}
                    </td>
                    <td>
                      {d.owner ? (
                        <span className="flex items-center gap-1.5 text-[12.5px]">
                          <Avatar name={d.owner.name} size={20} />
                          {stripDemo(d.owner.name).split(' ').slice(-1)[0]}
                        </span>
                      ) : (
                        <Chip tone="risk">Unassigned</Chip>
                      )}
                    </td>
                    <td className="max-w-[240px] text-[12.5px]">
                      {o.stage === 'Future' ? (
                        <span className="text-info">Revisit {o.revisitDate ? shortDate(o.revisitDate) : ''}</span>
                      ) : closed ? (
                        <span className="text-fg-3">—</span>
                      ) : o.nextAction ? (
                        <>
                          <div className="truncate">{o.nextAction.description}</div>
                          <div className={cx('text-[11.5px]', due?.tone === 'risk' ? 'font-semibold text-risk' : due?.tone === 'warn' ? 'text-warn' : 'text-fg-3')}>{due?.text}</div>
                        </>
                      ) : (
                        <span className="font-semibold text-warn">None set</span>
                      )}
                    </td>
                    <td className="num text-right">
                      {o.stage === 'Won' ? (
                        <span className="font-semibold text-pos">{usd(o.recordedSalesValueUsd)}</span>
                      ) : d.value ? (
                        <>
                          {usd(d.value.amountUsd)}
                          <div className="text-[11px] text-fg-3">{d.value.basis === 'Quotation' ? 'quoted' : 'estimate'}</div>
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        </>
      )}
    </div>
  );
};

/* -------------------------------- Quotations ------------------------------- */

type QuoteFilter = 'unresolved' | 'awaiting' | 'not_followed' | 'expiring' | 'revision' | 'all';

function quoteFlags(q: QuotationRecord, now: string) {
  const open = q.status === 'Issued' || q.status === 'Revision Requested' || q.status === 'Draft';
  const daysToExpiry = daysBetween(now, q.validUntil);
  const sinceIssue = daysBetween(q.issuedDate, now);
  return {
    open,
    awaiting: q.status === 'Issued',
    notFollowed: q.status === 'Issued' && !q.lastFollowUpAt && sinceIssue >= 3,
    expiring: q.status === 'Issued' && daysToExpiry >= 0 && daysToExpiry <= 7,
    expired: q.status === 'Issued' && daysToExpiry < 0,
    revision: q.status === 'Revision Requested',
    daysToExpiry,
    sinceIssue,
  };
}

const Quotations: React.FC = () => {
  const { state, openOpportunity } = useStore();
  const open = useDialogs();
  const [filter, setFilter] = useState<QuoteFilter>('unresolved');
  const now = state.referenceNowIso;
  const all = state.quotations.map((q) => ({ q, f: quoteFlags(q, now), opp: state.opportunities.find((o) => o.id === q.opportunityId) }));
  const counts = {
    unresolved: all.filter((x) => x.f.open).length,
    awaiting: all.filter((x) => x.f.awaiting).length,
    not_followed: all.filter((x) => x.f.notFollowed).length,
    expiring: all.filter((x) => x.f.expiring || x.f.expired).length,
    revision: all.filter((x) => x.f.revision).length,
    all: all.length,
  };
  const rows = all
    .filter((x) =>
      filter === 'all'
        ? true
        : filter === 'unresolved'
          ? x.f.open
          : filter === 'awaiting'
            ? x.f.awaiting
            : filter === 'not_followed'
              ? x.f.notFollowed
              : filter === 'expiring'
                ? x.f.expiring || x.f.expired
                : x.f.revision
    )
    .sort((a, b) => a.q.validUntil.localeCompare(b.q.validUntil));
  const openValue = all.filter((x) => x.f.awaiting || x.f.revision).reduce((a, x) => a + x.q.totalValueUsd, 0);

  const FILTERS: Array<[QuoteFilter, string]> = [
    ['unresolved', 'Unresolved'],
    ['awaiting', 'Awaiting response'],
    ['not_followed', 'Not followed up'],
    ['expiring', 'Expiring / expired'],
    ['revision', 'Revision requested'],
    ['all', 'All versions'],
  ];

  return (
    <div>
      <Notice tone="neutral" className="mb-4">
        This register tracks quotations Nhaka prepared in its own process. It does not generate quotations, prices, tax or terms. Open quotation value{' '}
        <b className="num">{usd(openValue)}</b> is <b>not revenue</b> until the buyer accepts and the sale is confirmed.
      </Notice>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {FILTERS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={cx(
              'flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12.5px] font-semibold',
              filter === id ? 'border-ink-900 bg-ink-900 text-white' : 'border-line-strong text-fg-2 hover:bg-surface'
            )}
          >
            {label} <span className="num opacity-70">{counts[id]}</span>
          </button>
        ))}
      </div>
      {rows.length === 0 ? (
        <EmptyState title="Nothing in this view">No quotations match this filter.</EmptyState>
      ) : (
        <div className="panel overflow-x-auto">
          <table className="dtable">
            <thead>
              <tr>
                <th>Quotation</th>
                <th>Buyer</th>
                <th>Status</th>
                <th className="!text-right">Value</th>
                <th>Validity</th>
                <th>Follow-up</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map(({ q, f, opp }) => (
                <tr key={q.id} className={cx(q.status === 'Superseded' && 'opacity-55')}>
                  <td>
                    <div className="font-mono text-[12.5px] font-semibold">{q.quoteRef}</div>
                    <div className="text-[11.5px] text-fg-3">
                      v{q.version} · {q.quantity} × {stripDemo(q.equipmentName)}
                    </div>
                  </td>
                  <td>
                    <button type="button" className="text-left font-semibold hover:underline" onClick={() => opp && openOpportunity(opp.id)}>
                      {stripDemo(opp?.companyName ?? '—')}
                    </button>
                    <div className="text-[11.5px] text-fg-3">{stripDemo(state.staff.find((s) => s.id === q.ownerId)?.name ?? 'No owner')}</div>
                  </td>
                  <td>
                    <QuoteBadge status={q.status} />
                    <div className="mt-0.5 text-[11px] text-fg-3">Review: {q.reviewStatus}</div>
                  </td>
                  <td className="num text-right font-semibold">{usd(q.totalValueUsd)}</td>
                  <td className="whitespace-nowrap text-[12.5px]">
                    {shortDate(q.issuedDate)} → {shortDate(q.validUntil)}
                    {f.expired ? (
                      <div className="text-[11.5px] font-semibold text-risk">Expired {Math.abs(f.daysToExpiry)}d ago</div>
                    ) : f.expiring ? (
                      <div className="text-[11.5px] font-semibold text-warn">Expires in {f.daysToExpiry}d</div>
                    ) : null}
                  </td>
                  <td className="text-[12.5px]">
                    {q.lastFollowUpAt ? (
                      <span>Last {shortDate(q.lastFollowUpAt)}</span>
                    ) : f.notFollowed ? (
                      <span className="font-semibold text-risk">None in {f.sinceIssue} days</span>
                    ) : (
                      <span className="text-fg-3">—</span>
                    )}
                    {q.customerResponse && <div className="max-w-[220px] truncate text-[11.5px] text-fg-3">“{q.customerResponse}”</div>}
                  </td>
                  <td className="whitespace-nowrap text-right">
                    {f.open && opp && (
                      <div className="flex justify-end gap-1">
                        {f.revision ? (
                          <Button size="sm" variant="primary" onClick={() => open({ kind: 'revise', quotationId: q.id })}>
                            Revise
                          </Button>
                        ) : q.status === 'Issued' ? (
                          <Button size="sm" variant="ghost" onClick={() => open({ kind: 'log', opportunityId: opp.id, templateId: 'TPL-QFU' })}>
                            Follow up
                          </Button>
                        ) : null}
                        <Button size="sm" onClick={() => open({ kind: 'quoteResponse', quotationId: q.id })}>
                          {q.status === 'Draft' ? 'Issue' : 'Response'}
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

/* -------------------------------- Follow-ups ------------------------------- */

const FollowUps: React.FC = () => {
  const { state, actions, openOpportunity, currentStaffId } = useStore();
  const [scope, setScope] = useState<'open' | 'mine' | 'done'>('open');
  const now = state.referenceNowIso;
  const list = state.followUps
    .filter((f) => (scope === 'done' ? f.completed : !f.completed))
    .filter((f) => (scope === 'mine' ? f.assigneeId === currentStaffId : true))
    .sort((a, b) => (scope === 'done' ? (b.completedAt ?? '').localeCompare(a.completedAt ?? '') : a.dueDate.localeCompare(b.dueDate)));
  const overdue = state.followUps.filter((f) => !f.completed && f.dueDate.slice(0, 10) < now.slice(0, 10)).length;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex rounded-control border border-line-strong p-0.5 text-[12.5px] font-semibold">
          {(
            [
              ['open', 'All open'],
              ['mine', 'Mine'],
              ['done', 'Completed'],
            ] as const
          ).map(([id, l]) => (
            <button key={id} type="button" onClick={() => setScope(id)} className={cx('rounded-[6px] px-2.5 py-1', scope === id ? 'bg-ink-900 text-white' : 'text-fg-2')}>
              {l}
            </button>
          ))}
        </div>
        {overdue > 0 && <Chip tone="risk">{overdue} overdue</Chip>}
      </div>
      {list.length === 0 ? (
        <EmptyState title="No follow-ups here" />
      ) : (
        <ul className="panel divide-y divide-line">
          {list.map((f) => {
            const opp = state.opportunities.find((o) => o.id === f.opportunityId);
            const d = dueLabel(f.dueDate, now);
            return (
              <li key={f.id} className="flex items-start gap-3 px-4 py-3">
                <input
                  type="checkbox"
                  checked={f.completed}
                  onChange={() => actions.toggleFollowUp(f.id)}
                  className="mt-1 h-4 w-4 accent-[var(--color-pos)]"
                  aria-label={`Mark ${f.title} ${f.completed ? 'not done' : 'done'}`}
                />
                <div className="min-w-0 flex-1">
                  <div className={cx('text-[14px]', f.completed ? 'text-fg-3 line-through' : 'font-semibold')}>{f.title}</div>
                  <div className="text-[12px] text-fg-3">
                    {f.type} ·{' '}
                    <button type="button" className="hover:underline" onClick={() => opp && openOpportunity(opp.id)}>
                      {stripDemo(opp?.companyName ?? '')}
                    </button>{' '}
                    · {stripDemo(state.staff.find((s) => s.id === f.assigneeId)?.name ?? '')}
                  </div>
                  {f.notes && <div className="mt-0.5 text-[12.5px] text-fg-2">{f.notes}</div>}
                </div>
                <div className={cx('whitespace-nowrap text-right text-[12.5px]', !f.completed && d.tone === 'risk' ? 'font-semibold text-risk' : !f.completed && d.tone === 'warn' ? 'text-warn' : 'text-fg-3')}>
                  {f.completed ? `Done ${shortDate(f.completedAt)}` : d.text}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

/* ------------------------------ Communications ----------------------------- */

const Communications: React.FC = () => {
  const { state, openOpportunity } = useStore();
  const open = useDialogs();
  const [channel, setChannel] = useState('all');
  const list = state.communications.filter((c) => channel === 'all' || c.channel === channel).sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  return (
    <div>
      <Notice tone="neutral" className="mb-4">
        Conversations are recorded manually by staff after a call, WhatsApp chat, email or meeting. No phone, WhatsApp or email system is connected.
      </Notice>
      <div className="mb-3 flex items-center gap-2">
        <select aria-label="Channel" value={channel} onChange={(e) => setChannel(e.target.value)} className="field-input !h-9 !w-auto !py-0 text-[13px]">
          <option value="all">All channels</option>
          {['Phone', 'WhatsApp', 'Email', 'Meeting', 'Site Visit', 'Other'].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <Button size="sm" variant="primary" className="ml-auto" onClick={() => open({ kind: 'log' })}>
          Log communication
        </Button>
      </div>
      <div className="panel overflow-x-auto">
        <table className="dtable">
          <thead>
            <tr>
              <th>When</th>
              <th>Who</th>
              <th>Channel</th>
              <th>Summary</th>
              <th>Outcome</th>
              <th>Next</th>
            </tr>
          </thead>
          <tbody>
            {list.map((c) => {
              const opp = c.opportunityId ? state.opportunities.find((o) => o.id === c.opportunityId) : undefined;
              const pros = c.prospectId ? state.prospects.find((p) => p.id === c.prospectId) : undefined;
              return (
                <tr key={c.id} className={opp ? 'row-link' : ''} onClick={() => opp && openOpportunity(opp.id)}>
                  <td className="whitespace-nowrap text-[12.5px]">{dateTime(c.timestamp)}</td>
                  <td className="text-[12.5px]">
                    <div className="font-semibold">{stripDemo(opp?.companyName ?? pros?.organisationName ?? c.contactName)}</div>
                    <div className="text-fg-3">
                      {c.direction === 'Inbound' ? 'From' : 'To'} {stripDemo(c.contactName)} · {stripDemo(state.staff.find((s) => s.id === c.staffId)?.name ?? '')}
                    </div>
                  </td>
                  <td className="text-[12.5px]">{c.channel}</td>
                  <td className="max-w-[340px] text-[12.5px]">
                    {c.summary}
                    {c.customerResponse && <div className="text-fg-3">Buyer: {c.customerResponse}</div>}
                  </td>
                  <td>
                    <Chip tone={c.outcome.startsWith('Positive') ? 'pos' : c.outcome.startsWith('Negative') ? 'risk' : c.outcome === 'No response' ? 'neutral' : 'warn'}>{c.outcome}</Chip>
                  </td>
                  <td className="text-[12px] text-fg-2">
                    {c.nextAction || '—'}
                    {c.followUpDate && <div className="text-fg-3">{shortDate(c.followUpDate)}</div>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ---------------------------------- View ----------------------------------- */

export const BuyersView: React.FC = () => {
  const { state, nav, goInternal, desk } = useStore();
  const open = useDialogs();
  const tab = nav.buyersTab;
  const now = state.referenceNowIso;
  const enquiries = state.opportunities.filter((o) => o.stage === 'New Enquiry' || o.qualificationStatus === 'Pending Review').length;
  const unresolvedQuotes = state.quotations.filter((q) => q.status === 'Issued' || q.status === 'Revision Requested' || q.status === 'Draft').length;
  const overdueFU = state.followUps.filter((f) => !f.completed && f.dueDate.slice(0, 10) < now.slice(0, 10)).length;
  const openFU = state.followUps.filter((f) => !f.completed).length;
  const setTab = (t: BuyersTab) => goInternal('buyers', { buyersTab: t });

  return (
    <div className="anim-rise">
      <PageHeader
        eyebrow={
          <span className="flex items-center gap-2">
            Buyers & Opportunities <DemoTag>Fictional records</DemoTag>
          </span>
        }
        title="Every buyer, from enquiry to decision"
        description="One record per buyer requirement: who owns it, where it came from, what was quoted, what was said, and what happens next."
        actions={
          <Button variant="dark" onClick={() => open({ kind: 'newEnquiry' })}>
            Add enquiry received by phone or email
          </Button>
        }
      />
      <Tabs<BuyersTab>
        className="mb-5"
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'opportunities', label: 'Opportunities', count: desk.length },
          { id: 'enquiries', label: 'New enquiries', count: enquiries, alert: enquiries > 0 },
          { id: 'quotations', label: 'Quotations', count: unresolvedQuotes },
          { id: 'followups', label: 'Follow-ups', count: overdueFU || openFU, alert: overdueFU > 0 },
          { id: 'communications', label: 'Communications', count: state.communications.length },
        ]}
      />
      {tab === 'opportunities' && <Opportunities />}
      {tab === 'enquiries' && <Opportunities enquiriesOnly />}
      {tab === 'quotations' && <Quotations />}
      {tab === 'followups' && <FollowUps />}
      {tab === 'communications' && <Communications />}
    </div>
  );
};
