/**
 * Value beyond the first order, and Nhaka's own published reply promise.
 *
 * After-sale plan
 *   A SUGGESTED plan for won equipment sales: operator handover/training, a wear-parts check and a
 *   check-in on machine hours. It does not assume Nhaka offers servicing (not published). Timings are suggestions only — Nhaka has not published a service
 *   schedule — so nothing is created until a person reviews the plan and confirms it.
 *   (nhaka.co.zw says it stocks only what it can back with spares and offers operator training.)
 *
 * 24-hour reply promise
 *   nhaka.co.zw says questions are answered within 24 hours. This measures ONLINE enquiries only
 *   (website / campaign link / referral), from enquiry time to the first OUTBOUND contact that reached
 *   the buyer, recorded on or after that time. Unanswered attempts are counted separately. Contacts are recorded manually by staff — no channel is integrated.
 */
import { FollowUpType, SystemState } from './types';
import { addDays, createFollowUp } from './workflows';

export const AFTER_SALE_PREFIX = 'After-sale:';

export interface AfterSaleStep {
  key: 'handover' | 'spares' | 'service';
  title: string;
  type: FollowUpType;
  suggestedDays: number;
  notes: string;
}

export const AFTER_SALE_SUGGESTIONS: AfterSaleStep[] = [
  { key: 'handover', title: `${AFTER_SALE_PREFIX} operator training and handover`, type: 'Site Visit', suggestedDays: 7, notes: 'Hand over the machine, train the operator, record serial numbers.' },
  { key: 'spares', title: `${AFTER_SALE_PREFIX} wear-parts and spares check`, type: 'WhatsApp', suggestedDays: 30, notes: 'Confirm hours run; offer wear parts for the first service interval.' },
  { key: 'service', title: `${AFTER_SALE_PREFIX} machine hours and wear-parts check-in`, type: 'Call', suggestedDays: 60, notes: 'Ask how the machine is running and its hours; offer wear parts or operator support if needed; note any further equipment needs on site.' },
];

export function isAfterSale(title: string) {
  return title.startsWith(AFTER_SALE_PREFIX);
}

/** Suggested steps not yet on the opportunity (handles partially scheduled plans). */
export function pendingAfterSaleSteps(state: SystemState, opportunityId: string): AfterSaleStep[] {
  const opp = state.opportunities.find((o) => o.id === opportunityId);
  if (!opp || opp.stage !== 'Won') return [];
  const existing = new Set(state.followUps.filter((f) => f.opportunityId === opportunityId).map((f) => f.title));
  return AFTER_SALE_SUGGESTIONS.filter((s) => !existing.has(s.title));
}

export interface AfterSaleChoice {
  key: AfterSaleStep['key'];
  days: number;
  assigneeId: string;
}

/**
 * Creates the after-sale follow-ups a person has reviewed and confirmed.
 * Only won opportunities; only steps not already present; never touches existing follow-ups.
 */
export function scheduleAfterSale(
  state: SystemState,
  opportunityId: string,
  choices: AfterSaleChoice[],
  actorName: string,
  nowIso: string
): SystemState {
  const pending = new Map(pendingAfterSaleSteps(state, opportunityId).map((s) => [s.key, s]));
  const today = nowIso.slice(0, 10);
  let s = state;
  for (const c of choices) {
    const step = pending.get(c.key);
    if (!step || !c.assigneeId || !Number.isFinite(c.days) || c.days < 0) continue;
    s = createFollowUp(
      s,
      { opportunityId, title: step.title, type: step.type, dueDate: addDays(today, Math.round(c.days)), assigneeId: c.assigneeId, notes: step.notes },
      actorName,
      nowIso
    ).state;
    pending.delete(c.key);
  }
  return s;
}

/* ------------------------------ Reply promise ------------------------------ */

export interface ResponsePromise {
  /** Online enquiries (the website promise applies to these). */
  online: number;
  /** Online enquiries with a first outbound contact recorded on or after the enquiry. */
  measured: number;
  within24h: number;
  late: number;
  /** Not yet contacted, open, and older than 24 hours. */
  waitingPastPromise: string[];
  /** Not yet contacted, open, still inside the 24-hour window. */
  waitingInWindow: number;
  /** Progressed beyond first contact, but the first contact was never logged. */
  contactNotRecorded: number;
  /** Outbound attempts that did not reach the buyer (outcome "No response"). Not counted as contact. */
  unsuccessfulAttempts: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const NOT_YET_CONTACTED = new Set(['New Enquiry', 'Assigned']);

export function responsePromise(state: SystemState): ResponsePromise {
  const now = Date.parse(state.referenceNowIso);
  const r: ResponsePromise = { online: 0, measured: 0, within24h: 0, late: 0, waitingPastPromise: [], waitingInWindow: 0, contactNotRecorded: 0, unsuccessfulAttempts: 0 };
  for (const o of state.opportunities) {
    if (o.attribution.arrivalMode === 'Manual Internal Entry') continue; // phone/walk-in: not covered by the web promise
    r.online += 1;
    const created = Date.parse(o.createdAt);
    const outbound = state.communications.filter(
      (c) => c.opportunityId === o.id && c.direction === 'Outbound' && Number.isFinite(Date.parse(c.timestamp)) && Date.parse(c.timestamp) >= created // ignore contact dated before the enquiry
    );
    // A failed attempt (no answer) is not contact: it is counted separately and does not stop the clock.
    r.unsuccessfulAttempts += outbound.filter((c) => c.outcome === 'No response').length;
    // Duplicate records of the same contact cannot change the result: only the earliest successful one counts.
    const first = outbound
      .filter((c) => c.outcome !== 'No response')
      .map((c) => Date.parse(c.timestamp))
      .sort((a, b) => a - b)[0];
    if (first !== undefined) {
      r.measured += 1;
      if (first - created <= DAY_MS) r.within24h += 1;
      else r.late += 1;
    } else if (o.stage !== 'Won' && o.stage !== 'Lost' && NOT_YET_CONTACTED.has(o.stage)) {
      if (now - created > DAY_MS) r.waitingPastPromise.push(o.id);
      else r.waitingInWindow += 1;
    } else {
      r.contactNotRecorded += 1;
    }
  }
  return r;
}
