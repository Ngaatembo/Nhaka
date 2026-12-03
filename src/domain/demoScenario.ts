/**
 * The single connected demonstration scenario (fictional):
 * Tendai Mupfure of Mupfure Civil Works, reached by the Harare roadworks LinkedIn campaign,
 * enquires about two forward plate compactors.
 *
 * Each step only calls the normal workflow functions, so every screen, metric and report
 * updates exactly as it would if a salesperson had entered the same information by hand.
 */
import { SystemState } from './types';
import { DEMO_ENQUIRY, DEMO_JOURNEY } from './seedData';
import * as wf from './workflows';

export const DEMO_OWNER_ID = 'STF-01';
export const DEMO_UNIT_PRICE_USD = 1850;

/** The opportunity created by the scenario buyer, if it exists yet. */
export function scenarioOpportunity(state: SystemState) {
  return state.opportunities.find(
    (o) =>
      o.attribution.prospectId === DEMO_JOURNEY.prospectId ||
      (o.companyName === DEMO_JOURNEY.company && o.attribution.campaignId === DEMO_JOURNEY.campaignId)
  );
}

/** Step: the buyer arrives through the campaign's tagged link (attribution is set for the session). */
export function scenarioArrive(state: SystemState): SystemState {
  const cmp = state.campaigns.find((c) => c.id === DEMO_JOURNEY.campaignId);
  if (!cmp) return state;
  return { ...state, activeAttribution: wf.attributionForCampaign(cmp, { prospectId: DEMO_JOURNEY.prospectId }) };
}

/** Step: the buyer submits the structured enquiry (uses the session's attribution). */
export function scenarioSubmitEnquiry(state: SystemState, nowIso: string) {
  const existing = scenarioOpportunity(state);
  if (existing) return { state, opportunity: existing };
  const arrived = state.activeAttribution.campaignId === DEMO_JOURNEY.campaignId ? state : scenarioArrive(state);
  return wf.submitPublicEnquiry(arrived, { ...DEMO_ENQUIRY }, undefined, nowIso);
}

/** Step: owner assigned, requirement qualified and technical assessment recorded. */
export function scenarioQualify(state: SystemState, oppId: string, nowIso: string): SystemState {
  const opp = state.opportunities.find((o) => o.id === oppId);
  if (!opp) return state;
  const owner = state.staff.find((s) => s.id === DEMO_OWNER_ID);
  const who = owner?.name ?? 'Sales';
  let s = opp.ownerId ? state : wf.assignOpportunityOwner(state, oppId, DEMO_OWNER_ID, who, nowIso);
  if (opp.qualificationStatus !== 'Qualified') {
    s = wf.qualifyOpportunity(
      s,
      oppId,
      {
        status: 'Qualified',
        notes: 'Confirmed by phone: two units for the Msasa access road; site starts mid-December.',
        purchaseTimeline: 'Within 1 month',
        decisionMaker: 'Tendai Mupfure (Plant & Procurement Manager)',
        estimatedValueUsd: DEMO_UNIT_PRICE_USD * 2,
        quantity: 2,
        missingInformation: [],
      },
      who,
      nowIso
    );
  }
  if (!s.opportunities.find((o) => o.id === oppId)?.stageTimestamps['Technical Assessment']) {
    s = wf.saveTechnicalAssessment(
      s,
      oppId,
      'Crusher-run sub-base in 200 mm lifts suits the 90–100 kg class. Paving pad needed for the block paving.',
      { siteTerrainReviewed: true, dutyCycleConfirmed: true, powertrainPreferenceConfirmed: true, sparesAndServiceChecked: true },
      who,
      nowIso
    );
  }
  return s;
}

/** Step: quotation issued, sent by WhatsApp, follow-up scheduled. */
export function scenarioQuote(state: SystemState, oppId: string, nowIso: string): SystemState {
  const opp = state.opportunities.find((o) => o.id === oppId);
  if (!opp) return state;
  const who = state.staff.find((s) => s.id === (opp.ownerId ?? DEMO_OWNER_ID))?.name ?? 'Sales';
  const today = nowIso.slice(0, 10);
  let s = state;
  if (!s.quotations.some((q) => q.opportunityId === oppId)) {
    s = wf.recordQuotation(
      s,
      {
        opportunityId: oppId,
        unitPriceUsd: DEMO_UNIT_PRICE_USD,
        quantity: 2,
        validUntil: wf.addDays(today, 14),
        status: 'Issued',
        notes: quoteNotes(opp.supplyPreference, 'Fictional price. Includes paving pads.'),
        reviewStatus: 'Reviewed',
      },
      who,
      nowIso
    ).state;
  }
  if (!s.communications.some((c) => c.opportunityId === oppId)) {
    s = wf.logCommunication(
      s,
      {
        opportunityId: oppId,
        staffId: opp.ownerId ?? DEMO_OWNER_ID,
        channel: 'WhatsApp',
        direction: 'Outbound',
        contactName: DEMO_JOURNEY.contact,
        summary: 'Sent the quotation and the paving-pad wear-parts list by WhatsApp.',
        customerResponse: 'Will confirm with the site manager this week.',
        outcome: 'Awaiting buyer decision',
        nextAction: 'Call Tendai to confirm the decision',
        followUpDate: wf.addDays(today, 2),
      },
      who,
      nowIso
    ).state;
  }
  return s;
}

/** Step: the buyer accepts the quotation and the sale is recorded as won. */
export function scenarioWin(state: SystemState, oppId: string, nowIso: string): SystemState {
  const opp = state.opportunities.find((o) => o.id === oppId);
  if (!opp || opp.stage === 'Won' || opp.stage === 'Lost') return state;
  const who = state.staff.find((s) => s.id === (opp.ownerId ?? DEMO_OWNER_ID))?.name ?? 'Sales';
  let s = state;
  const q = s.quotations.find((x) => x.opportunityId === oppId && (x.status === 'Issued' || x.status === 'Revision Requested'));
  if (q) s = wf.updateQuotationStatus(s, q.id, 'Accepted', who, nowIso, 'Accepted by WhatsApp; purchase order to follow.');
  const value = q?.totalValueUsd ?? DEMO_UNIT_PRICE_USD * 2;
  return wf.recordOpportunityOutcome(s, oppId, 'Won', 'Technical fit confirmed and a quick answer on paving pads.', value, who, nowIso, 'Technical fit confirmed');
}

/** Nhaka's published special-order terms apply only to special orders, never to stock supply. */
export const SPECIAL_ORDER_TERMS = 'Special order: 60% deposit, balance on arrival, collection or delivery. Lead time depends on country of origin (Nhaka published terms).';
export function quoteNotes(supplyPreference: string | undefined, base: string): string {
  return supplyPreference === 'Special Order' ? `${base} ${SPECIAL_ORDER_TERMS}` : `${base} Supplied from stock.`;
}
