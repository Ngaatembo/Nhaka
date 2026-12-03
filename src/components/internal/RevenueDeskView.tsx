import React, { useMemo, useState } from 'react';
import { ArrowRight, CalendarClock, Mail, MessageCircle, Phone, PhoneCall, ArrowDownLeft } from 'lucide-react';
import { useStore } from '../../state/store';
import { DeskItem, summariseDesk, AttentionSeverity } from '../../domain/revenueDesk';
import { Avatar, Button, Chip, Figure, FigureStrip, PageHeader, Section, Signal, StageBadge, Tone, cx, EmptyState } from '../ui/primitives';
import { useDialogs, StaffSelect } from './dialogs';
import { contextActionsFor } from './contextActions';
import { dueLabel, relDays, shortDate, stripDemo, usd } from '../../lib/format';

const SEV_TONE: Record<AttentionSeverity, Tone> = { critical: 'risk', warning: 'warn', info: 'info' };

type FilterKey = 'all' | 'unassigned' | 'overdue' | 'quotes' | 'responded' | 'no_next_action' | 'stalled';

const FILTER_MATCH: Record<FilterKey, (d: DeskItem) => boolean> = {
  all: () => true,
  unassigned: (d) => d.flags.some((f) => f.kind === 'unassigned'),
  overdue: (d) => d.flags.some((f) => f.kind === 'overdue'),
  quotes: (d) => d.flags.some((f) => ['revision_requested', 'quote_expiring', 'quote_expired', 'quote_not_followed_up'].includes(f.kind)),
  responded: (d) => d.flags.some((f) => f.kind === 'buyer_responded'),
  no_next_action: (d) => d.flags.some((f) => f.kind === 'no_next_action'),
  stalled: (d) => d.flags.some((f) => f.kind === 'stalled'),
};

export const RevenueDeskView: React.FC = () => {
  const { desk, state, currentStaffId, actor, openOpportunity } = useStore();
  const open = useDialogs();
  const [scope, setScope] = useState<'mine' | 'all'>('all');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const scoped = useMemo(() => (scope === 'mine' ? desk.filter((d) => d.opportunity.ownerId === currentStaffId || !d.opportunity.ownerId) : desk), [desk, scope, currentStaffId]);
  const summary = summariseDesk(scoped);
  const rows = scoped.filter(FILTER_MATCH[filter]);
  const selected = rows.find((r) => r.opportunity.id === selectedId) ?? rows[0] ?? null;
  const todayIso = state.referenceNowIso;
  const respondedProspects = state.prospects.filter((p) => p.outreachStatus === 'Responded' && p.linkedOpportunityIds.length === 0);

  const dateLabel = new Date(todayIso).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

  const filterFigure = (key: FilterKey, label: string, value: number, tone: 'risk' | 'warn', sub: string) => (
    <Figure
      label={
        <span className="flex items-center justify-between gap-2">
          {label}
          {filter === key && <span className="h-1.5 w-1.5 rounded-full bg-accent" />}
        </span>
      }
      value={value}
      tone={value > 0 ? tone : 'default'}
      sub={sub}
      onClick={() => setFilter(filter === key ? 'all' : key)}
    />
  );

  return (
    <div className="anim-rise">
      <PageHeader
        eyebrow={`${dateLabel} · fictional sample data`}
        title="What needs attention today"
        description="Every open opportunity, ranked by what will cost a sale if left: no owner, overdue promises, quotations waiting on us, and buyers who have gone quiet."
        actions={
          <div role="group" aria-label="Scope" className="flex rounded-control border border-line-strong bg-surface p-0.5 text-[13px] font-semibold">
            {(['all', 'mine'] as const).map((s) => (
              <button key={s} type="button" onClick={() => setScope(s)} className={cx('rounded-[6px] px-3 py-1.5', scope === s ? 'bg-ink-900 text-white' : 'text-fg-2')}>
                {s === 'all' ? 'Everyone' : `My work (${stripDemo(actor)})`}
              </button>
            ))}
          </div>
        }
      />

      <FigureStrip className="mb-6">
        {filterFigure('unassigned', 'Needs an owner', summary.needsOwner, 'risk', 'New enquiries unassigned')}
        {filterFigure('overdue', 'Overdue', summary.overdue, 'risk', 'Next action or follow-up late')}
        {filterFigure('quotes', 'Quotations need action', summary.quotesNeedingAction, 'warn', 'Revision, expiry or no follow-up')}
        {filterFigure('responded', 'Buyer responses', summary.buyerResponses, 'warn', 'Replied in last 3 days')}
        {filterFigure('no_next_action', 'No next action', summary.noNextAction, 'warn', 'Owned but nothing planned')}
        {filterFigure('stalled', 'Stalled', summary.stalled, 'warn', '7+ days without activity')}
        <Figure label="Open quotation value" value={usd(summary.activeQuotationValueUsd)} sub="Awaiting buyer decision — not revenue" />
      </FigureStrip>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <Section
          title={filter === 'all' ? `Priority queue · ${rows.length}` : `Filtered · ${rows.length}`}
          description="Sorted by urgency, then value. Select a row to act on it."
          actions={
            filter !== 'all' && (
              <Button size="sm" variant="ghost" onClick={() => setFilter('all')}>
                Clear filter
              </Button>
            )
          }
        >
          {rows.length === 0 ? (
            <EmptyState title="Nothing in this view">Every open opportunity in this filter has an owner, a next action and recent activity.</EmptyState>
          ) : (
            <>
            {/* Mobile: one card per opportunity, no sideways scrolling */}
            <ul className="space-y-3 md:hidden">
              {rows.map((d) => {
                const o = d.opportunity;
                const due = o.nextAction ? dueLabel(o.nextAction.dueDate, todayIso) : null;
                return (
                  <li key={o.id}>
                    <button type="button" onClick={() => openOpportunity(o.id)} className="panel block w-full p-4 text-left">
                      <div className="flex items-start justify-between gap-3">
                        {d.primary ? <Signal tone={SEV_TONE[d.primary.severity]}>{d.primary.label}</Signal> : <Chip tone="pos">On track</Chip>}
                        <StageBadge stage={o.stage} />
                      </div>
                      <div className="mt-2.5 text-[15px] font-semibold text-fg">{stripDemo(o.companyName)}</div>
                      <div className="text-[13px] text-fg-2">
                        {o.quantity} × {stripDemo(o.equipmentName)}
                      </div>
                      <div className="mt-3 flex items-end justify-between gap-3 border-t border-line pt-3">
                        <div className="min-w-0 text-[12.5px]">
                          {o.nextAction ? (
                            <>
                              <div className="line-clamp-2 text-fg">{o.nextAction.description}</div>
                              <div className={cx('mt-0.5 font-semibold', due?.tone === 'risk' ? 'text-risk' : due?.tone === 'warn' ? 'text-warn' : 'text-fg-3')}>{due?.text}</div>
                            </>
                          ) : (
                            <span className="font-semibold text-warn">No next action set</span>
                          )}
                        </div>
                        <div className="shrink-0 text-right">
                          {d.value ? (
                            <>
                              <div className="num font-semibold">{usd(d.value.amountUsd)}</div>
                              <div className="text-[11px] text-fg-3">{d.value.basis === 'Quotation' ? 'quoted' : 'estimate'}</div>
                            </>
                          ) : (
                            <span className="text-[12px] text-fg-3">Value unknown</span>
                          )}
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="panel hidden overflow-hidden md:block">
              <div className="overflow-x-auto">
                <table className="dtable">
                  <thead>
                    <tr>
                      <th>Attention</th>
                      <th>Buyer & requirement</th>
                      <th className="!text-right">Value</th>
                      <th>Stage</th>
                      <th>Owner</th>
                      <th>Next action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((d) => {
                      const o = d.opportunity;
                      const due = o.nextAction ? dueLabel(o.nextAction.dueDate, todayIso) : null;
                      const isSel = selected?.opportunity.id === o.id;
                      return (
                        <tr key={o.id} className={cx('row-link', isSel && 'row-active')} onClick={() => setSelectedId(o.id)} aria-selected={isSel}>
                          <td className="w-[180px]">
                            {d.primary ? <Signal tone={SEV_TONE[d.primary.severity]}>{d.primary.label}</Signal> : <Chip tone="pos">On track</Chip>}
                            {d.flags.length > 1 && <div className="mt-1 text-[11.5px] text-fg-3">+{d.flags.length - 1} more</div>}
                          </td>
                          <td className="min-w-[220px]">
                            <div className="font-semibold text-fg">{stripDemo(o.companyName)}</div>
                            <div className="text-[12.5px] text-fg-2">
                              {o.quantity} × {stripDemo(o.equipmentName).replace(/^(Forward |Heavy-Duty |Walk-Behind |Towable Site )/, '')}
                            </div>
                            <div className="mt-0.5 text-[11.5px] text-fg-3">
                              {stripDemo(o.contactName)} · last contact {relDays(d.lastInteractionAt, todayIso)}
                            </div>
                          </td>
                          <td className="whitespace-nowrap text-right">
                            {d.value ? (
                              <>
                                <div className="num font-semibold">{usd(d.value.amountUsd)}</div>
                                <div className="text-[11px] text-fg-3">{d.value.basis === 'Quotation' ? 'quoted' : 'estimate'}</div>
                              </>
                            ) : (
                              <span className="text-[12px] text-fg-3">Unknown</span>
                            )}
                          </td>
                          <td>
                            <StageBadge stage={o.stage} />
                            <div className="mt-1 text-[11px] text-fg-3">{d.daysInStage}d in stage</div>
                          </td>
                          <td>
                            <div className="flex items-center gap-2">
                              <Avatar name={d.owner?.name} />
                              <span className="hidden text-[12.5px] 2xl:inline">{d.owner ? stripDemo(d.owner.name) : 'None'}</span>
                            </div>
                          </td>
                          <td className="min-w-[180px]">
                            {o.nextAction ? (
                              <>
                                <div className="line-clamp-2 text-[12.5px] text-fg">{o.nextAction.description}</div>
                                <div className={cx('mt-0.5 text-[11.5px] font-semibold', due?.tone === 'risk' ? 'text-risk' : due?.tone === 'warn' ? 'text-warn' : 'text-fg-3')}>{due?.text}</div>
                              </>
                            ) : (
                              <span className="text-[12.5px] font-semibold text-warn">None set</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
            </>
          )}

          {respondedProspects.length > 0 && (
            <div className="mt-8">
              <h3 className="mb-1 text-[15px] font-bold">Target contacts showing interest</h3>
              <p className="mb-3 text-[13px] text-fg-3">Contacts who responded to outreach but have not enquired yet. A timely, helpful reply can turn interest into an enquiry.</p>
              <div className="panel divide-y divide-line">
                {respondedProspects.map((p) => {
                  const lastComm = state.communications.filter((c) => c.prospectId === p.id).sort((a, b) => b.timestamp.localeCompare(a.timestamp))[0];
                  return (
                    <div key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                      <ArrowDownLeft className="hidden h-4 w-4 text-warn sm:block" />
                      <div className="min-w-[200px] flex-1">
                        <div className="font-semibold">
                          {stripDemo(p.contactName)} <span className="font-normal text-fg-3">· {stripDemo(p.organisationName)}</span>
                        </div>
                        <div className="truncate text-[12.5px] text-fg-2">{lastComm?.customerResponse ?? p.notes}</div>
                      </div>
                      <Chip>{state.campaigns.find((c) => c.id === p.campaignId)?.code}</Chip>
                      <Button size="sm" onClick={() => open({ kind: 'log', prospectId: p.id, templateId: 'TPL-INTEREST' })}>
                        Respond to interest
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Section>

        {selected && <DeskPanel item={selected} />}
      </div>
    </div>
  );
};

const DeskPanel: React.FC<{ item: DeskItem }> = ({ item }) => {
  const { actions, openOpportunity, state } = useStore();
  const open = useDialogs();
  const o = item.opportunity;
  const ctx = contextActionsFor(item);
  const due = o.nextAction ? dueLabel(o.nextAction.dueDate, state.referenceNowIso) : null;
  return (
    <aside className="xl:sticky xl:top-[124px] xl:self-start">
      <div className="panel overflow-hidden">
        <div className="grain bg-ink-900 px-5 py-4 text-white">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11.5px] text-ink-300">{o.refCode}</span>
            <StageBadge stage={o.stage} />
          </div>
          <div className="mt-2 font-display text-[21px] font-bold leading-tight">
            {stripDemo(o.companyName)}
          </div>
          <div className="mt-0.5 text-[13px] text-ink-300">
            {stripDemo(o.contactName)} · {o.role} · {o.city}
          </div>
          <div className="mt-3 flex gap-1.5">
            <a href={`tel:${o.phone}`} onClick={(e) => e.preventDefault()} title={o.phone} className="rounded-md bg-white/10 p-1.5 hover:bg-white/20" aria-label="Phone number">
              <Phone className="h-4 w-4" />
            </a>
            <span title={o.phone} className="rounded-md bg-white/10 p-1.5" aria-label="WhatsApp">
              <MessageCircle className="h-4 w-4" />
            </span>
            <span title={o.email} className="rounded-md bg-white/10 p-1.5" aria-label="Email">
              <Mail className="h-4 w-4" />
            </span>
            <span className="ml-auto self-center text-[11.5px] text-ink-400">{o.phone}</span>
          </div>
        </div>

        <div className="space-y-5 p-5">
          {item.flags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {item.flags.map((f) => (
                <Signal key={f.kind} tone={SEV_TONE[f.severity]}>
                  {f.label}
                </Signal>
              ))}
            </div>
          )}

          <div>
            <div className="text-[12px] font-medium text-fg-3">Requirement</div>
            <div className="mt-0.5 text-[14px] font-semibold">
              {o.quantity} × {stripDemo(o.equipmentName)}
            </div>
            <div className="text-[13px] text-fg-2">
              {o.application} · {o.supplyPreference === 'Hire Enquiry' ? 'Hire' : o.supplyPreference}
            </div>
          </div>

          <div className="rounded-control border border-line bg-paper p-3">
            <div className="flex items-center gap-2 text-[12px] font-medium text-fg-3">
              <CalendarClock className="h-3.5 w-3.5" /> Next action
            </div>
            {o.nextAction ? (
              <>
                <div className="mt-1 text-[13.5px] font-semibold">{o.nextAction.description}</div>
                <div className={cx('mt-0.5 text-[12px] font-semibold', due?.tone === 'risk' ? 'text-risk' : due?.tone === 'warn' ? 'text-warn' : 'text-fg-3')}>
                  {due?.text} · {stripDemo(state.staff.find((s) => s.id === o.nextAction?.ownerId)?.name ?? 'Unassigned')}
                </div>
              </>
            ) : (
              <div className="mt-1 text-[13px] font-semibold text-warn">No next action — this deal can be forgotten.</div>
            )}
          </div>

          {item.lastCommunication && (
            <div>
              <div className="flex items-center gap-2 text-[12px] font-medium text-fg-3">
                <PhoneCall className="h-3.5 w-3.5" /> Last communication · {shortDate(item.lastCommunication.timestamp)} · {item.lastCommunication.channel}
              </div>
              <p className="mt-1 text-[13px] text-fg-2">
                {item.lastCommunication.direction === 'Inbound' ? <b className="text-fg">Buyer: </b> : null}
                {item.lastCommunication.customerResponse || item.lastCommunication.summary}
              </p>
            </div>
          )}

          {item.openQuote && (
            <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
              <div>
                <div className="font-mono text-[12px] text-fg-3">
                  {item.openQuote.quoteRef} v{item.openQuote.version}
                </div>
                <div className="text-[12px] text-fg-3">Valid until {shortDate(item.openQuote.validUntil)}</div>
              </div>
              <div className="num font-display text-[22px] font-bold">
                {usd(item.openQuote.totalValueUsd)}
              </div>
            </div>
          )}

          <div className="border-t border-line pt-4">
            <div className="mb-2 eyebrow text-fg-3">Recommended actions</div>
            <div className="flex flex-col gap-2">
              {ctx.map((a) =>
                a.inline === 'assign' ? (
                  <div key={a.id} className="rounded-control border border-risk/30 bg-risk-soft/40 p-2.5">
                    <label className="mb-1 block text-[12px] font-semibold text-risk" htmlFor={`assign-${o.id}`}>
                      Assign owner
                    </label>
                    <StaffSelect id={`assign-${o.id}`} value={null} onChange={(id) => actions.assignOwner(o.id, id)} />
                  </div>
                ) : (
                  <Button key={a.id} variant={a.primary ? 'primary' : 'secondary'} className="w-full !justify-between" onClick={() => a.dialog && open(a.dialog)}>
                    {a.label} <ArrowRight className="h-4 w-4 opacity-60" />
                  </Button>
                )
              )}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button size="sm" variant="ghost" onClick={() => open({ kind: 'log', opportunityId: o.id })}>
                Log communication
              </Button>
              <Button size="sm" variant="ghost" onClick={() => open({ kind: 'followUp', opportunityId: o.id })}>
                Schedule follow-up
              </Button>
              <Button size="sm" variant="ghost" onClick={() => open({ kind: 'outcome', opportunityId: o.id })}>
                Record decision
              </Button>
              <Button size="sm" variant="ghost" onClick={() => openOpportunity(o.id)}>
                Open full record
              </Button>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};
