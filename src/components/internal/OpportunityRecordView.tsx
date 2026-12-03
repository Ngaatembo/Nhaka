import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  Circle,
  Eye,
  FileSearch,
  GitCompare,
  Mail,
  MessageCircle,
  MousePointerClick,
  Pencil,
  Phone,
  Search,
  Send,
  Users,
} from 'lucide-react';
import { useStore } from '../../state/store';
import { ALL_STAGES } from '../../domain/intelligence';
import { computeDeskItem } from '../../domain/revenueDesk';
import { BuyerEventType, CommunicationChannel, OpportunityStage } from '../../domain/types';
import { Avatar, Button, Chip, DemoTag, EmptyState, KeyValue, Notice, QuoteBadge, Signal, Tone, cx } from '../ui/primitives';
import { StaffSelect, useDialogs } from './dialogs';
import { enquirySource, originalSource } from '../../domain/stages';
import { AFTER_SALE_SUGGESTIONS, AfterSaleChoice, pendingAfterSaleSteps } from '../../domain/afterSales';
import { contextActionsFor } from './contextActions';
import { dateTime, dueLabel, shortDate, stripDemo, usd } from '../../lib/format';

const PATH: OpportunityStage[] = ALL_STAGES.filter((s) => s !== 'Lost');

const CH_ICON: Record<CommunicationChannel, React.ReactNode> = {
  Phone: <Phone className="h-3.5 w-3.5" />,
  WhatsApp: <MessageCircle className="h-3.5 w-3.5" />,
  Email: <Mail className="h-3.5 w-3.5" />,
  Meeting: <Users className="h-3.5 w-3.5" />,
  'Site Visit': <Users className="h-3.5 w-3.5" />,
  Other: <Circle className="h-3.5 w-3.5" />,
};

const EV_ICON: Partial<Record<BuyerEventType, React.ReactNode>> = {
  'Product Viewed': <Eye className="h-3.5 w-3.5" />,
  'Technical Info Viewed': <FileSearch className="h-3.5 w-3.5" />,
  'Resource Accessed': <FileSearch className="h-3.5 w-3.5" />,
  'Comparison Added': <GitCompare className="h-3.5 w-3.5" />,
  'Search Performed': <Search className="h-3.5 w-3.5" />,
  'Enquiry Submitted': <Send className="h-3.5 w-3.5" />,
};

const Block: React.FC<{ title: string; action?: React.ReactNode; children: React.ReactNode; status?: React.ReactNode }> = ({ title, action, children, status }) => (
  <section className="panel p-5">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <h2 className="text-[16px] font-bold">{title}</h2>
        {status}
      </div>
      {action}
    </div>
    {children}
  </section>
);

export const OpportunityRecordView: React.FC = () => {
  const { state, nav, goInternal, actions } = useStore();
  const open = useDialogs();
  const [timelineFilter, setTimelineFilter] = useState<'all' | 'comms'>('all');
  const opp = state.opportunities.find((o) => o.id === nav.opportunityId);
  if (!opp) {
    return (
      <EmptyState title="Opportunity not found">
        <Button className="mt-3" onClick={() => goInternal('desk')}>
          Back to Sales Priorities
        </Button>
      </EmptyState>
    );
  }
  const item = computeDeskItem(state, opp);
  const ctx = contextActionsFor(item);
  const closed = opp.stage === 'Won' || opp.stage === 'Lost' || opp.stage === 'Future';
  const future = opp.stage === 'Future';
  const firstTouch = originalSource(state, opp);
  const enquiryVia = enquirySource(state, opp);
  const quotes = state.quotations.filter((q) => q.opportunityId === opp.id).sort((a, b) => b.version - a.version || b.issuedDate.localeCompare(a.issuedDate));
  const followUps = state.followUps.filter((f) => f.opportunityId === opp.id).sort((a, b) => Number(a.completed) - Number(b.completed) || a.dueDate.localeCompare(b.dueDate));
  const comms = state.communications.filter((c) => c.opportunityId === opp.id);
  const activities = state.activities.filter((a) => a.opportunityId === opp.id && a.category !== 'Communication');
  const timeline = [
    ...comms.map((c) => ({ kind: 'comm' as const, ts: c.timestamp, c })),
    ...(timelineFilter === 'all' ? activities.map((a) => ({ kind: 'act' as const, ts: a.timestamp, a })) : []),
  ].sort((a, b) => b.ts.localeCompare(a.ts));
  const journey = state.buyerEvents.filter((e) => e.opportunityId === opp.id).sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  const campaign = state.campaigns.find((c) => c.id === opp.attribution.campaignId);
  const prospect = state.prospects.find((p) => p.id === opp.attribution.prospectId);
  const checks = Object.values(opp.technicalChecklist).filter(Boolean).length;
  const due = opp.nextAction ? dueLabel(opp.nextAction.dueDate, state.referenceNowIso) : null;
  const currentIdx = PATH.indexOf(opp.stage);

  return (
    <div className="anim-rise">
      <button type="button" onClick={() => goInternal('desk')} className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-fg-2 hover:text-fg">
        <ArrowLeft className="h-4 w-4" /> Sales Priorities
      </button>

      {/* Header */}
      <div className="panel overflow-hidden">
        <div className="grain bg-ink-900 px-6 py-5 text-white">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 font-mono text-[12px] text-ink-300">
                {opp.refCode} <DemoTag dark>Fictional</DemoTag>
              </div>
              <h1 className="mt-1.5 text-[30px] font-bold leading-tight text-white">
                {stripDemo(opp.companyName)}
              </h1>
              <div className="mt-1 text-[14px] text-ink-300">
                {stripDemo(opp.contactName)}, {opp.role} · {opp.city} · {opp.quantity} × {stripDemo(opp.equipmentName)} ·{' '}
                {opp.supplyPreference === 'Hire Enquiry' ? 'Hire' : opp.supplyPreference}
              </div>
            </div>
            <div className="flex gap-6 text-right">
              <div>
                <div className="text-[11.5px] text-ink-400">Estimate</div>
                <div className="num font-display text-[20px] font-bold">
                  {usd(opp.estimatedValueUsd)}
                </div>
              </div>
              <div>
                <div className="text-[11.5px] text-ink-400">Quoted</div>
                <div className="num font-display text-[20px] font-bold">
                  {usd(quotes.find((q) => q.status !== 'Superseded' && q.status !== 'Draft')?.totalValueUsd)}
                </div>
              </div>
              <div>
                <div className="text-[11.5px] text-ink-400">Confirmed sale</div>
                <div className={cx('num font-display text-[20px] font-bold', opp.stage === 'Won' ? 'text-[#6fd39b]' : 'text-ink-400')}>
                  {opp.stage === 'Won' ? usd(opp.recordedSalesValueUsd) : '—'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stage path */}
        <ol className="flex overflow-x-auto border-b border-line bg-paper" aria-label="Stage progress">
          {PATH.map((s, i) => {
            const reached = Boolean(opp.stageTimestamps[s]);
            const isCurrent = s === opp.stage;
            return (
              <li
                key={s}
                className={cx(
                  'relative flex min-w-[120px] flex-1 flex-col px-3 py-2.5 text-[12px]',
                  isCurrent ? (s === 'Won' ? 'bg-pos text-white' : 'bg-ink-800 text-white') : reached || (opp.stage === 'Lost' && i <= currentIdx) ? 'text-fg' : 'text-fg-3'
                )}
                aria-current={isCurrent ? 'step' : undefined}
              >
                <span className="flex items-center gap-1.5 font-semibold">
                  {reached && !isCurrent ? <Check className="h-3.5 w-3.5 text-pos" /> : null}
                  {s}
                </span>
                <span className={cx('num text-[11px]', isCurrent ? 'text-white/70' : 'text-fg-3')}>{opp.stageTimestamps[s] ? shortDate(opp.stageTimestamps[s]) : '—'}</span>
              </li>
            );
          })}
          {opp.stage === 'Lost' && (
            <li className="flex min-w-[110px] flex-col bg-risk px-3 py-2.5 text-[12px] text-white">
              <span className="font-semibold">Lost</span>
              <span className="num text-[11px] text-white/75">{shortDate(opp.stageTimestamps.Lost)}</span>
            </li>
          )}
        </ol>

        {/* Owner + next action */}
        <div className="grid gap-4 px-6 py-4 md:grid-cols-[260px_1fr_auto] md:items-center">
          <div className="flex items-center gap-3">
            <Avatar name={item.owner?.name} size={32} />
            <div className="min-w-0 flex-1">
              <label htmlFor="owner-select" className="text-[11.5px] text-fg-3">
                Responsible owner
              </label>
              {closed ? (
                <div className="text-[14px] font-semibold">{stripDemo(item.owner?.name ?? '—')}</div>
              ) : (
                <StaffSelect id="owner-select" value={opp.ownerId} onChange={(id) => actions.assignOwner(opp.id, id)} className="!py-1 text-[13px]" />
              )}
            </div>
          </div>
          <div className={cx('flex items-center gap-3 rounded-control px-3 py-2', !closed && !opp.nextAction ? 'bg-warn-soft' : due?.tone === 'risk' ? 'bg-risk-soft' : 'bg-paper')}>
            <CalendarClock className={cx('h-5 w-5 shrink-0', due?.tone === 'risk' ? 'text-risk' : 'text-fg-3')} />
            <div className="min-w-0 flex-1">
              <div className="text-[11.5px] text-fg-3">Next action</div>
              {future ? (
                <div className="text-[13.5px] font-semibold">
                  Future business · revisit {opp.revisitDate ? shortDate(opp.revisitDate) : 'date not set'}
                  <span className="ml-1 text-[12px] font-normal text-fg-3">{opp.outcomeReason}</span>
                </div>
              ) : closed ? (
                <div className="text-[13.5px] text-fg-2">Closed — no further action</div>
              ) : opp.nextAction ? (
                <div className="text-[13.5px] font-semibold">
                  {opp.nextAction.description}{' '}
                  <span className={cx('ml-1 text-[12px]', due?.tone === 'risk' ? 'text-risk' : due?.tone === 'warn' ? 'text-warn' : 'text-fg-3')}>{due?.text}</span>
                </div>
              ) : (
                <div className="text-[13.5px] font-semibold text-warn">None set — this opportunity can be forgotten</div>
              )}
            </div>
            {!closed && (
              <Button size="sm" variant="ghost" onClick={() => open({ kind: 'nextAction', opportunityId: opp.id })} icon={<Pencil className="h-3.5 w-3.5" />}>
                {opp.nextAction ? 'Change' : 'Set'}
              </Button>
            )}
            {future && (
              <Button size="sm" variant="secondary" onClick={() => actions.reopen(opp.id)}>
                Reopen
              </Button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {item.flags.slice(0, 3).map((f) => (
              <Signal key={f.kind} tone={(f.severity === 'critical' ? 'risk' : f.severity === 'warning' ? 'warn' : 'info') as Tone}>
                {f.label}
              </Signal>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          {/* Qualification */}
          <Block
            title="Qualification"
            status={<Signal tone={opp.qualificationStatus === 'Qualified' ? 'pos' : opp.qualificationStatus === 'Unqualified' ? 'risk' : 'warn'}>{opp.qualificationStatus === 'Pending Review' ? 'Not yet qualified' : opp.qualificationStatus}</Signal>}
            action={!closed && <Button size="sm" onClick={() => open({ kind: 'qualify', opportunityId: opp.id })}>{opp.qualificationStatus === 'Pending Review' ? 'Qualify' : 'Update'}</Button>}
          >
            <KeyValue
              cols={2}
              items={[
                ['Organisation', stripDemo(opp.companyName)],
                ['Contact', `${stripDemo(opp.contactName)} · ${opp.role}`],
                ['Equipment requested', `${opp.quantity} × ${stripDemo(opp.equipmentName)}`],
                ['Intended application', opp.application],
                ['Location', opp.city],
                ['Purchasing timeline', opp.purchaseTimeline ?? 'Not yet known'],
                ['Decision-maker', opp.decisionMaker ?? <span className="text-warn">Not known</span>],
                ['Budget expectation', opp.budgetExpectation ?? <span className="text-fg-3">Not provided</span>],
              ]}
            />
            <div className="mt-4 border-t border-line pt-3 text-[13px]">
              <div className="text-[11.5px] font-medium text-fg-3">Technical requirements (from buyer)</div>
              <p className="mt-0.5">{opp.requirements}</p>
            </div>
            {(opp.missingInformation?.length ?? 0) > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="text-[12px] font-semibold text-warn">Missing:</span>
                {opp.missingInformation!.map((m) => (
                  <Chip key={m} tone="warn">
                    {m}
                  </Chip>
                ))}
                {!closed && (
                  <Button size="sm" variant="ghost" onClick={() => open({ kind: 'log', opportunityId: opp.id, templateId: 'TPL-INFO' })}>
                    Request it
                  </Button>
                )}
              </div>
            )}
            {opp.qualificationNotes && <p className="mt-3 rounded-control bg-paper px-3 py-2 text-[13px] text-fg-2">{opp.qualificationNotes}</p>}
          </Block>

          {/* Technical */}
          <Block
            title="Technical assessment"
            status={<span className="num text-[12px] font-semibold text-fg-3">{checks}/4 checks</span>}
            action={!closed && <Button size="sm" onClick={() => open({ kind: 'technical', opportunityId: opp.id })}>{checks ? 'Update' : 'Start'}</Button>}
          >
            <div className="grid gap-2 sm:grid-cols-4">
              {(
                [
                  ['siteTerrainReviewed', 'Site & ground'],
                  ['dutyCycleConfirmed', 'Duty cycle'],
                  ['powertrainPreferenceConfirmed', 'Power / fuel'],
                  ['sparesAndServiceChecked', 'Spares & service'],
                ] as const
              ).map(([k, l]) => (
                <div key={k} className={cx('flex items-center gap-2 rounded-control border px-3 py-2 text-[13px]', opp.technicalChecklist[k] ? 'border-pos/30 bg-pos-soft/60 font-semibold text-pos' : 'border-line text-fg-3')}>
                  {opp.technicalChecklist[k] ? <Check className="h-4 w-4" /> : <Circle className="h-3.5 w-3.5" />}
                  {l}
                </div>
              ))}
            </div>
            {opp.technicalAssessmentNotes && <p className="mt-3 text-[13px] text-fg-2">{opp.technicalAssessmentNotes}</p>}
          </Block>

          {/* Quotations */}
          <Block
            title="Quotations"
            action={!closed && <Button size="sm" onClick={() => open({ kind: 'quote', opportunityId: opp.id })}>Record quotation</Button>}
          >
            {quotes.length === 0 ? (
              <p className="text-[13px] text-fg-3">No quotation recorded yet.</p>
            ) : (
              <div className="-mx-5 overflow-x-auto">
                <table className="dtable">
                  <thead>
                    <tr>
                      <th>Reference</th>
                      <th>Status</th>
                      <th className="!text-right">Value</th>
                      <th>Issued / valid</th>
                      <th>Buyer response</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {quotes.map((q) => (
                      <tr key={q.id} className={q.status === 'Superseded' ? 'opacity-55' : ''}>
                        <td>
                          <div className="font-mono text-[12.5px] font-semibold">{q.quoteRef}</div>
                          <div className="text-[11.5px] text-fg-3">
                            v{q.version} · {q.quantity} × {usd(q.unitPriceUsd)} · review: {q.reviewStatus}
                          </div>
                        </td>
                        <td>
                          <QuoteBadge status={q.status} />
                        </td>
                        <td className="num text-right font-semibold">
                          {usd(q.totalValueUsd)} <span className="text-[11px] font-normal text-fg-3">{q.currency}</span>
                        </td>
                        <td className="whitespace-nowrap text-[12.5px]">
                          {shortDate(q.issuedDate)} → {shortDate(q.validUntil)}
                          <div className="text-[11.5px] text-fg-3">{q.lastFollowUpAt ? `Followed up ${shortDate(q.lastFollowUpAt)}` : q.status === 'Issued' ? 'Not followed up' : ''}</div>
                        </td>
                        <td className="max-w-[220px] text-[12.5px] text-fg-2">{q.customerResponse ?? '—'}</td>
                        <td className="whitespace-nowrap text-right">
                          {!closed && (q.status === 'Issued' || q.status === 'Draft' || q.status === 'Revision Requested') && (
                            <div className="flex justify-end gap-1">
                              {q.status === 'Revision Requested' && (
                                <Button size="sm" variant="primary" onClick={() => open({ kind: 'revise', quotationId: q.id })}>
                                  Revise
                                </Button>
                              )}
                              {q.status === 'Draft' && q.reviewStatus !== 'Reviewed' && (
                                <Button size="sm" variant="ghost" onClick={() => actions.updateQuotationReview(q.id, 'Reviewed')}>
                                  Mark reviewed
                                </Button>
                              )}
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
          </Block>

          {/* Timeline */}
          <Block
            title="Communication & activity history"
            action={
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex rounded-control border border-line-strong p-0.5 text-[12px] font-semibold">
                  {(['all', 'comms'] as const).map((f) => (
                    <button key={f} type="button" onClick={() => setTimelineFilter(f)} className={cx('rounded-[6px] px-2 py-1', timelineFilter === f ? 'bg-ink-900 text-white' : 'text-fg-2')}>
                      {f === 'all' ? 'Everything' : 'Conversations'}
                    </button>
                  ))}
                </div>
                <Button size="sm" variant="primary" onClick={() => open({ kind: 'log', opportunityId: opp.id })}>
                  Log communication
                </Button>
              </div>
            }
          >
            <ol className="relative space-y-4 before:absolute before:bottom-1 before:left-[11px] before:top-1 before:w-px before:bg-line">
              {timeline.map((t) =>
                t.kind === 'comm' ? (
                  <li key={t.c.id} className="relative pl-9">
                    <span className={cx('absolute left-0 top-0 flex h-6 w-6 items-center justify-center rounded-full', t.c.direction === 'Inbound' ? 'bg-accent text-white' : 'bg-ink-800 text-white')}>{CH_ICON[t.c.channel]}</span>
                    <div className="rounded-control border border-line bg-surface p-3">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-fg-3">
                        <b className="text-fg">
                          {t.c.direction === 'Inbound' ? `${stripDemo(t.c.contactName)} → Nhaka` : `${stripDemo(state.staff.find((s) => s.id === t.c.staffId)?.name ?? '')} → ${stripDemo(t.c.contactName)}`}
                        </b>
                        <span>{t.c.channel}</span>
                        <span>·</span>
                        <span>{dateTime(t.c.timestamp)}</span>
                        <Chip tone={t.c.outcome.startsWith('Positive') ? 'pos' : t.c.outcome.startsWith('Negative') ? 'risk' : t.c.outcome === 'No response' ? 'neutral' : 'warn'} className="ml-auto">
                          {t.c.outcome}
                        </Chip>
                      </div>
                      <p className="mt-1.5 text-[13.5px]">{t.c.summary}</p>
                      {t.c.customerResponse && (
                        <p className="mt-1 border-l-2 border-accent/50 pl-2 text-[13px] text-fg-2">
                          <span className="font-semibold">Buyer:</span> {t.c.customerResponse}
                        </p>
                      )}
                      {t.c.nextAction && (
                        <p className="mt-1.5 text-[12px] text-fg-3">
                          Next: {t.c.nextAction}
                          {t.c.followUpDate ? ` · ${shortDate(t.c.followUpDate)}` : ''}
                        </p>
                      )}
                    </div>
                  </li>
                ) : (
                  <li key={t.a.id} className="relative pl-9">
                    <span className="absolute left-[7px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-paper bg-ink-400" />
                    <div className="text-[13px]">
                      <span className="font-medium">{t.a.summary}</span>
                      <span className="ml-2 text-[11.5px] text-fg-3">
                        {t.a.category} · {stripDemo(t.a.actor)} · {dateTime(t.a.timestamp)}
                      </span>
                    </div>
                    {t.a.detail && <div className="mt-0.5 text-[12.5px] text-fg-3">{t.a.detail}</div>}
                  </li>
                )
              )}
              {timeline.length === 0 && <li className="pl-9 text-[13px] text-fg-3">No conversations recorded yet.</li>}
            </ol>
          </Block>

          {/* Outcome */}
          <Block title="Outcome">
            {closed ? (
              <div className={cx('rounded-control p-4', opp.stage === 'Won' ? 'bg-pos-soft' : future ? 'bg-info-soft' : 'bg-risk-soft')}>
                <div className={cx('text-[18px] font-bold', opp.stage === 'Won' ? 'text-pos' : future ? 'text-info' : 'text-risk')}>
                  {future ? `Future business · revisit ${opp.revisitDate ? shortDate(opp.revisitDate) : ''}` : opp.stage}
                  {opp.stage === 'Won' && <span className="num ml-2">{usd(opp.recordedSalesValueUsd)} confirmed</span>}
                </div>
                {!future && <div className="mt-1 text-[13px] font-semibold">{opp.outcomeCategory ?? 'Reason category not recorded'}</div>}
                <p className="mt-0.5 text-[13px] text-fg-2">{opp.outcomeReason}</p>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[13px] text-fg-3">Record the buyer&apos;s decision with a reason, so management can see why deals are won, lost or put off.</p>
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={() => open({ kind: 'outcome', opportunityId: opp.id, outcome: 'Future' })}>
                    Decide later
                  </Button>
                  <Button variant="danger" onClick={() => open({ kind: 'outcome', opportunityId: opp.id, outcome: 'Lost' })}>
                    Record lost
                  </Button>
                  <Button variant="primary" onClick={() => open({ kind: 'outcome', opportunityId: opp.id, outcome: 'Won' })}>
                    Record won
                  </Button>
                </div>
              </div>
            )}
          </Block>
        </div>

        {/* Right rail */}
        <aside className="space-y-6">
          {opp.stage === 'Won' && <AfterSalePlan opportunityId={opp.id} defaultOwner={opp.ownerId} />}
          {!closed && ctx.length > 0 && (
            <div className="panel p-5">
              <div className="eyebrow mb-3 text-fg-3">Recommended next steps</div>
              <div className="flex flex-col gap-2">
                {ctx
                  .filter((a) => !a.inline)
                  .map((a) => (
                    <Button key={a.id} variant={a.primary ? 'primary' : 'secondary'} className="w-full !justify-between" onClick={() => a.dialog && open(a.dialog)}>
                      {a.label} <ArrowRight className="h-4 w-4 opacity-60" />
                    </Button>
                  ))}
              </div>
            </div>
          )}

          <div className="panel p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[15px] font-bold">Follow-ups</h2>
              {!closed && (
                <Button size="sm" variant="ghost" onClick={() => open({ kind: 'followUp', opportunityId: opp.id })}>
                  + Add
                </Button>
              )}
            </div>
            {followUps.length === 0 ? (
              <p className="text-[13px] text-fg-3">None scheduled.</p>
            ) : (
              <ul className="space-y-2">
                {followUps.map((f) => {
                  const d = dueLabel(f.dueDate, state.referenceNowIso);
                  return (
                    <li key={f.id} className="flex items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={f.completed}
                        onChange={() => actions.toggleFollowUp(f.id)}
                        className="mt-1 h-4 w-4 accent-[var(--color-pos)]"
                        aria-label={`Mark ${f.title} ${f.completed ? 'not done' : 'done'}`}
                      />
                      <div className="min-w-0">
                        <div className={cx('text-[13px]', f.completed ? 'text-fg-3 line-through' : 'font-medium')}>{f.title}</div>
                        <div className={cx('text-[11.5px]', !f.completed && d.tone === 'risk' ? 'font-semibold text-risk' : 'text-fg-3')}>
                          {f.type} · {f.completed ? `done ${shortDate(f.completedAt)}` : d.text} · {stripDemo(state.staff.find((s) => s.id === f.assigneeId)?.name ?? '')}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="panel p-5">
            <h2 className="mb-3 text-[15px] font-bold">Where this buyer came from</h2>
            <div className="mb-3 grid gap-2 text-[13px]">
              <div className="rounded-control bg-paper px-3 py-2">
                <div className="text-[12px] text-fg-3">First known touch</div>
                <div className="font-semibold">{stripDemo(firstTouch.label)}</div>
                <div className="text-[12px] text-fg-3">{firstTouch.detail}</div>
              </div>
              <div className="rounded-control bg-paper px-3 py-2">
                <div className="text-[12px] text-fg-3">Enquiry came through</div>
                <div className="font-semibold">{stripDemo(enquiryVia.label)}</div>
                <div className="text-[12px] text-fg-3">{enquiryVia.detail}</div>
              </div>
              <p className="text-[11.5px] text-fg-3">Both are recorded; neither is treated as the cause of the sale.</p>
            </div>
            <KeyValue
              items={[
                ['Campaign', campaign ? <span key="c">{stripDemo(campaign.name)} <span className="font-mono text-[11px] text-fg-3">{campaign.code}</span></span> : <span className="text-fg-2">None — {opp.attribution.source}</span>],
                ['Source / medium', <span key="s" className="font-mono text-[12px]">{opp.attribution.source} / {opp.attribution.medium}</span>],
                ['Arrival', opp.attribution.arrivalMode],
                ...(opp.attribution.content ? [['Ad content', opp.attribution.content] as [string, string]] : []),
                ...(opp.attribution.term ? [['Search term', `“${opp.attribution.term}”`] as [string, string]] : []),
                ...(opp.attribution.referrer ? [['Referrer', opp.attribution.referrer] as [string, string]] : []),
                ...(prospect ? [['Target contact', `${stripDemo(prospect.contactName)} (${prospect.outreachStatus})`] as [string, string]] : []),
              ]}
            />
          </div>

          <div className="panel p-5">
            <div className="mb-1 flex items-center justify-between">
              <h2 className="text-[15px] font-bold">Buyer journey before enquiry</h2>
              <MousePointerClick className="h-4 w-4 text-fg-3" />
            </div>
            <p className="mb-3 text-[12px] text-fg-3">Anonymous interactions from the same browser session, linked when the buyer submitted the enquiry.</p>
            {journey.length === 0 ? (
              <Notice tone="neutral">No online journey — this enquiry was entered manually (phone, email or visit).</Notice>
            ) : (
              <ol className="space-y-2">
                {journey.map((e) => (
                  <li key={e.id} className="flex gap-2.5 text-[12.5px]">
                    <span className={cx('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full', e.type === 'Enquiry Submitted' ? 'bg-pos text-white' : 'bg-paper-2 text-fg-2')}>
                      {EV_ICON[e.type] ?? <Circle className="h-2.5 w-2.5" />}
                    </span>
                    <div className="min-w-0">
                      <div className="font-medium">{e.detail}</div>
                      <div className="text-[11px] text-fg-3">
                        {dateTime(e.timestamp)} · {e.origin}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};

/** Suggested after-sale plan: reviewed and confirmed by a person before any follow-up is created. */
const AfterSalePlan: React.FC<{ opportunityId: string; defaultOwner: string | null }> = ({ opportunityId, defaultOwner }) => {
  const { state, actions } = useStore();
  const pending = pendingAfterSaleSteps(state, opportunityId);
  const [days, setDays] = React.useState<Record<string, string>>(() => Object.fromEntries(AFTER_SALE_SUGGESTIONS.map((s) => [s.key, String(s.suggestedDays)])));
  const [owner, setOwner] = React.useState<string>(defaultOwner ?? state.staff[0]?.id ?? '');
  const [picked, setPicked] = React.useState<Record<string, boolean>>(() => Object.fromEntries(AFTER_SALE_SUGGESTIONS.map((s) => [s.key, true])));
  const scheduledCount = AFTER_SALE_SUGGESTIONS.length - pending.length;
  if (pending.length === 0) {
    return (
      <div className="panel p-5">
        <h2 className="text-[15px] font-bold">After-sale plan</h2>
        <p className="mt-1 text-[13px] text-fg-2">All {scheduledCount} suggested steps are in Follow-ups below.</p>
      </div>
    );
  }
  const choices: AfterSaleChoice[] = pending
    .filter((p) => picked[p.key])
    .map((p) => ({ key: p.key, days: Number(days[p.key]), assigneeId: owner }));
  const invalid = choices.some((c) => !(c.days >= 0)) || !owner;
  return (
    <div className="panel border-pos/30 p-5">
      <h2 className="text-[15px] font-bold">Suggested after-sale plan</h2>
      <p className="mt-1 text-[13px] leading-snug text-fg-2">
        Suggested timings only. Adjust them to Nhaka&apos;s own practice; nothing is added until you confirm.
        {scheduledCount > 0 && ` ${scheduledCount} step${scheduledCount === 1 ? ' is' : 's are'} already scheduled.`}
      </p>
      <ul className="mt-3 space-y-2">
        {pending.map((p) => (
          <li key={p.key} className="flex items-center gap-2.5 rounded-control bg-paper px-3 py-2">
            <input
              type="checkbox"
              id={`as-${p.key}`}
              checked={picked[p.key]}
              onChange={(e) => setPicked((x) => ({ ...x, [p.key]: e.target.checked }))}
              className="h-4 w-4 accent-[var(--color-accent)]"
            />
            <label htmlFor={`as-${p.key}`} className="min-w-0 flex-1 text-[13.5px]">
              {p.title.replace('After-sale: ', '').replace(/^./, (c) => c.toUpperCase())}
            </label>
            <label className="flex items-center gap-1 text-[12.5px] text-fg-3">
              in
              <input
                type="number"
                min={0}
                aria-label={`Days until ${p.title}`}
                value={days[p.key]}
                onChange={(e) => setDays((x) => ({ ...x, [p.key]: e.target.value }))}
                className="num w-14 rounded-md border border-line-strong bg-white px-1.5 py-1 text-right text-[13px] text-fg"
              />
              days
            </label>
          </li>
        ))}
      </ul>
      <label className="mt-3 block text-[12.5px] text-fg-3" htmlFor="as-owner">
        Responsible
      </label>
      <StaffSelect id="as-owner" value={owner} onChange={setOwner} className="mt-1 !py-1 text-[13px]" />
      <Button
        variant="primary"
        className="mt-3 w-full"
        disabled={choices.length === 0 || invalid}
        onClick={() => actions.scheduleAfterSale(opportunityId, choices)}
      >
        Add {choices.length} follow-up{choices.length === 1 ? '' : 's'}
      </Button>
    </div>
  );
};
