import {
  CommunicationRecord,
  FollowUpTask,
  Opportunity,
  QuotationRecord,
  StaffMember,
  SystemState,
} from './types';
import { isClosedStage } from './workflows';

export type AttentionSeverity = 'critical' | 'warning' | 'info';

export type AttentionKind =
  | 'unassigned'
  | 'overdue'
  | 'quote_expired'
  | 'revision_requested'
  | 'buyer_responded'
  | 'quote_expiring'
  | 'quote_not_followed_up'
  | 'not_contacted'
  | 'no_next_action'
  | 'stalled'
  | 'due_today'
  | 'awaiting_buyer';

export interface AttentionFlag {
  kind: AttentionKind;
  label: string;
  severity: AttentionSeverity;
}

export interface DeskItem {
  opportunity: Opportunity;
  owner: StaffMember | null;
  flags: AttentionFlag[];
  primary: AttentionFlag | null;
  score: number;
  lastInteractionAt: string;
  daysSinceInteraction: number;
  daysInStage: number;
  openQuote: QuotationRecord | null;
  value: { amountUsd: number; basis: 'Quotation' | 'Estimate' } | null;
  lastCommunication: CommunicationRecord | null;
  openFollowUps: FollowUpTask[];
}

const DAY = 86400000;

export function daysBetween(fromIso: string, toIso: string): number {
  const a = Date.parse(fromIso.length === 10 ? `${fromIso}T00:00:00.000Z` : fromIso);
  const b = Date.parse(toIso.length === 10 ? `${toIso}T00:00:00.000Z` : toIso);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.floor((b - a) / DAY);
}

/** Latest quotation version that is still awaiting a customer decision. */
export function openQuotationFor(state: SystemState, opportunityId: string): QuotationRecord | null {
  return (
    state.quotations
      .filter((q) => q.opportunityId === opportunityId && (q.status === 'Issued' || q.status === 'Revision Requested' || q.status === 'Draft'))
      .sort((a, b) => b.version - a.version || b.issuedDate.localeCompare(a.issuedDate))[0] ?? null
  );
}

export function lastInteractionFor(state: SystemState, opp: Opportunity): string {
  const stamps = [
    opp.createdAt,
    ...state.activities.filter((a) => a.opportunityId === opp.id).map((a) => a.timestamp),
    ...state.communications.filter((c) => c.opportunityId === opp.id).map((c) => c.timestamp),
  ];
  return stamps.sort().at(-1) ?? opp.createdAt;
}

const SEVERITY_WEIGHT: Record<AttentionSeverity, number> = { critical: 100, warning: 30, info: 5 };

export function computeDeskItem(state: SystemState, opp: Opportunity): DeskItem {
  const nowIso = state.referenceNowIso;
  const today = nowIso.slice(0, 10);
  const owner = state.staff.find((s) => s.id === opp.ownerId) ?? null;
  const lastInteractionAt = lastInteractionFor(state, opp);
  const daysSinceInteraction = Math.max(0, daysBetween(lastInteractionAt, nowIso));
  const stageSince = opp.stageTimestamps[opp.stage] ?? opp.createdAt;
  const daysInStage = Math.max(0, daysBetween(stageSince, nowIso));
  const openQuote = openQuotationFor(state, opp.id);
  const comms = state.communications
    .filter((c) => c.opportunityId === opp.id)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  const lastCommunication = comms[0] ?? null;
  const openFollowUps = state.followUps
    .filter((f) => f.opportunityId === opp.id && !f.completed)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const flags: AttentionFlag[] = [];
  if (!isClosedStage(opp.stage)) {
    if (!opp.ownerId) flags.push({ kind: 'unassigned', label: 'Needs an owner', severity: 'critical' });

    const overdueDue = [opp.nextAction?.dueDate, ...openFollowUps.map((f) => f.dueDate)].filter(
      (d): d is string => Boolean(d) && (d as string) < today
    );
    if (overdueDue.length) {
      const oldest = overdueDue.sort()[0];
      const d = daysBetween(oldest, today);
      flags.push({ kind: 'overdue', label: `Overdue ${d} day${d === 1 ? '' : 's'}`, severity: 'critical' });
    }

    if (openQuote?.status === 'Issued' && openQuote.validUntil < today) {
      flags.push({ kind: 'quote_expired', label: 'Quotation expired — unresolved', severity: 'critical' });
    }
    if (openQuote?.status === 'Revision Requested') {
      flags.push({ kind: 'revision_requested', label: 'Revision requested', severity: 'warning' });
    }
    if (lastCommunication?.direction === 'Inbound' && daysBetween(lastCommunication.timestamp, nowIso) <= 3) {
      flags.push({ kind: 'buyer_responded', label: 'Buyer responded', severity: 'warning' });
    }
    if (openQuote?.status === 'Issued' && openQuote.validUntil >= today) {
      const left = daysBetween(today, openQuote.validUntil);
      if (left <= 5) flags.push({ kind: 'quote_expiring', label: `Quote expires in ${left} day${left === 1 ? '' : 's'}`, severity: 'warning' });
      if (!openQuote.lastFollowUpAt && daysBetween(openQuote.issuedDate, today) >= 3) {
        flags.push({ kind: 'quote_not_followed_up', label: 'Quote not followed up', severity: 'warning' });
      }
    }
    if (opp.stage === 'New Enquiry' || (opp.stage === 'Assigned' && comms.length === 0)) {
      if (comms.length === 0) flags.push({ kind: 'not_contacted', label: 'Buyer not yet contacted', severity: 'warning' });
    }
    if (opp.ownerId && !opp.nextAction) flags.push({ kind: 'no_next_action', label: 'No next action', severity: 'warning' });
    if (daysSinceInteraction >= 7) {
      flags.push({ kind: 'stalled', label: `No activity for ${daysSinceInteraction} days`, severity: 'warning' });
    }
    if (opp.nextAction?.dueDate === today) flags.push({ kind: 'due_today', label: 'Due today', severity: 'info' });
    if (openQuote?.status === 'Issued' && !flags.some((f) => f.kind === 'quote_expired')) {
      flags.push({ kind: 'awaiting_buyer', label: 'Awaiting buyer decision', severity: 'info' });
    }
  }

  const value = openQuote && openQuote.status !== 'Draft'
    ? { amountUsd: openQuote.totalValueUsd, basis: 'Quotation' as const }
    : opp.estimatedValueUsd
      ? { amountUsd: opp.estimatedValueUsd, basis: 'Estimate' as const }
      : null;

  const score =
    flags.reduce((acc, f) => acc + SEVERITY_WEIGHT[f.severity], 0) + Math.min(20, (value?.amountUsd ?? 0) / 500);

  return {
    opportunity: opp,
    owner,
    flags,
    primary: flags[0] ?? null,
    score,
    lastInteractionAt,
    daysSinceInteraction,
    daysInStage,
    openQuote,
    value,
    lastCommunication,
    openFollowUps,
  };
}

export function computeRevenueDesk(state: SystemState): DeskItem[] {
  return state.opportunities
    .filter((o) => !isClosedStage(o.stage))
    .map((o) => computeDeskItem(state, o))
    .sort((a, b) => b.score - a.score);
}

export interface DeskSummary {
  needsOwner: number;
  overdue: number;
  quotesNeedingAction: number;
  noNextAction: number;
  stalled: number;
  buyerResponses: number;
  dueToday: number;
  activeQuotationValueUsd: number;
}

export function summariseDesk(items: DeskItem[]): DeskSummary {
  const has = (i: DeskItem, k: string) => i.flags.some((f) => f.kind === k);
  return {
    needsOwner: items.filter((i) => has(i, 'unassigned')).length,
    overdue: items.filter((i) => has(i, 'overdue')).length,
    quotesNeedingAction: items.filter(
      (i) => has(i, 'revision_requested') || has(i, 'quote_expiring') || has(i, 'quote_expired') || has(i, 'quote_not_followed_up')
    ).length,
    noNextAction: items.filter((i) => has(i, 'no_next_action')).length,
    stalled: items.filter((i) => has(i, 'stalled')).length,
    buyerResponses: items.filter((i) => has(i, 'buyer_responded')).length,
    dueToday: items.filter((i) => has(i, 'due_today')).length,
    activeQuotationValueUsd: items.reduce(
      (acc, i) => acc + (i.openQuote && i.openQuote.status !== 'Draft' ? i.openQuote.totalValueUsd : 0),
      0
    ),
  };
}
