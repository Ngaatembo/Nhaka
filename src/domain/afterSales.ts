/**
 * Value beyond the first order, and Nhaka's own service promise.
 *
 * - After-sale plan: every won equipment sale gets operator training, a spares check and a
 *   first-service reminder, recorded as ordinary follow-ups on the same buyer record.
 *   (Nhaka's site says it stocks only what it can back with spares and offers operator training.)
 * - 24-hour reply promise: nhaka.co.zw says questions are answered within 24 hours.
 *   This measures it from the records: enquiry time → first outbound contact.
 */
import { FollowUpType, SystemState } from './types';
import { addDays, createFollowUp } from './workflows';

export const AFTER_SALE_PREFIX = 'After-sale:';

export const AFTER_SALE_PLAN: Array<{ title: string; type: FollowUpType; days: number; notes: string }> = [
  { title: `${AFTER_SALE_PREFIX} operator training and handover`, type: 'Site Visit', days: 7, notes: 'Hand over the machine, train the operator, record serial numbers.' },
  { title: `${AFTER_SALE_PREFIX} wear-parts and spares check`, type: 'WhatsApp', days: 30, notes: 'Confirm hours run; offer the wear-parts kit for the first service interval.' },
  { title: `${AFTER_SALE_PREFIX} first service reminder`, type: 'Call', days: 60, notes: 'Book the first service; check for any further equipment needs on site.' },
];

export function isAfterSale(title: string) {
  return title.startsWith(AFTER_SALE_PREFIX);
}

/** Adds the after-sale plan to a won opportunity (once). */
export function scheduleAfterSale(state: SystemState, opportunityId: string, actorName: string, nowIso: string): SystemState {
  const opp = state.opportunities.find((o) => o.id === opportunityId);
  if (!opp || opp.stage !== 'Won') return state;
  if (state.followUps.some((f) => f.opportunityId === opportunityId && isAfterSale(f.title))) return state;
  const assignee = opp.ownerId ?? state.staff[0]?.id ?? '';
  const today = nowIso.slice(0, 10);
  let s = state;
  for (const step of AFTER_SALE_PLAN) {
    s = createFollowUp(s, { opportunityId, title: step.title, type: step.type, dueDate: addDays(today, step.days), assigneeId: assignee, notes: step.notes }, actorName, nowIso).state;
  }
  return s;
}

export interface ResponsePromise {
  /** Enquiries with a first reply recorded. */
  replied: number;
  repliedWithin24h: number;
  /** Open enquiries older than 24 hours with no outbound contact yet. */
  waitingPastPromise: string[];
  /** Open enquiries still inside the 24-hour window with no reply yet. */
  waitingInWindow: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function responsePromise(state: SystemState): ResponsePromise {
  const now = Date.parse(state.referenceNowIso);
  const out: ResponsePromise = { replied: 0, repliedWithin24h: 0, waitingPastPromise: [], waitingInWindow: 0 };
  for (const o of state.opportunities) {
    const created = Date.parse(o.createdAt);
    const first = state.communications
      .filter((c) => c.opportunityId === o.id && c.direction === 'Outbound')
      .map((c) => Date.parse(c.timestamp))
      .sort((a, b) => a - b)[0];
    if (first !== undefined) {
      out.replied += 1;
      if (first - created <= DAY_MS) out.repliedWithin24h += 1;
    } else if (o.stage !== 'Won' && o.stage !== 'Lost') {
      if (now - created > DAY_MS) out.waitingPastPromise.push(o.id);
      else out.waitingInWindow += 1;
    }
  }
  return out;
}
