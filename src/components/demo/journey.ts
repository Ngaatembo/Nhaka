import { DEMO_JOURNEY } from '../../domain/seedData';
import { SystemState } from '../../domain/types';

export type JourneyGo =
  | { kind: 'internal'; section: 'marketing'; tab: 'targets' | 'campaigns' | 'demand' }
  | { kind: 'internal'; section: 'desk' | 'intelligence' | 'overview' }
  | { kind: 'record' }
  | { kind: 'arrive' }
  | { kind: 'public'; page: 'product' | 'enquiry' | 'discovery' };

export interface JourneyStep {
  n: number;
  title: string;
  who: 'Marketing' | 'Buyer' | 'Sales' | 'Management';
  hint: string;
  done: boolean;
  go: JourneyGo;
  /** What to point at on screen when presenting this step. */
  show?: string;
  /** Optional presenter shortcut so the step can be shown without manual data entry. */
  action?: { kind: 'arrive' | 'prefill' | 'createEnquiry' | 'qualify' | 'quote' | 'recordWin'; label: string };
}

/** Finds the opportunity created by the demo buyer in this run, if any. */
export function journeyOpportunity(state: SystemState) {
  // The demo buyer may arrive via the simulated arrival (prospect known) or via the real tagged
  // campaign link (anonymous until the enquiry is submitted), so match either way.
  return state.opportunities.find(
    (o) =>
      o.attribution.prospectId === DEMO_JOURNEY.prospectId ||
      (o.companyName === DEMO_JOURNEY.company && o.attribution.campaignId === DEMO_JOURNEY.campaignId)
  );
}

export function computeJourney(state: SystemState): JourneyStep[] {
  const opp = journeyOpportunity(state);
  const arrived = state.activeAttribution.campaignId === DEMO_JOURNEY.campaignId || Boolean(opp);
  const journeySessions = new Set(
    state.buyerEvents.filter((e) => e.origin === 'Demo session' && e.campaignId === DEMO_JOURNEY.campaignId).map((e) => e.sessionRef)
  );
  const browsed = state.buyerEvents.some(
    (e) => journeySessions.has(e.sessionRef) && e.equipmentId === DEMO_JOURNEY.equipmentId && (e.type === 'Comparison Added' || e.type === 'Technical Info Viewed')
  );
  const quote = opp ? state.quotations.find((q) => q.opportunityId === opp.id) : undefined;
  const hasComm = opp ? state.communications.some((c) => c.opportunityId === opp.id) : false;
  const hasFollow = opp ? state.followUps.some((f) => f.opportunityId === opp.id) : false;
  const decided = opp
    ? state.quotations.some((q) => q.opportunityId === opp.id && ['Accepted', 'Declined', 'Revision Requested'].includes(q.status))
    : false;
  const closed = opp ? opp.stage === 'Won' || opp.stage === 'Lost' : false;

  const qualified = opp?.qualificationStatus === 'Qualified' && Boolean(opp?.stageTimestamps['Technical Assessment']);
  const quoted = Boolean(quote) && hasComm && hasFollow;
  return [
    {
      n: 1, who: 'Marketing', title: 'Identify buyers',
      hint: 'Mupfure Civil Works is a researched target: Harare roadworks contractor, compaction focus, buying contact recorded.',
      show: 'Buyer Acquisition → Target organisations: Mupfure, its contact and its records.',
      done: state.organisations.some((o) => o.id === DEMO_JOURNEY.organisationId),
      go: { kind: 'internal', section: 'marketing', tab: 'targets' },
    },
    {
      n: 2, who: 'Buyer', title: 'Capture equipment demand',
      hint: 'Tendai clicks the LinkedIn campaign link, reads the plate compactor specifications and sends a structured enquiry.',
      show: 'Buyer website → plate compactor → Request a quote. Technical details are optional.',
      done: Boolean(opp),
      go: { kind: 'public', page: arrived ? 'product' : 'discovery' },
      action: opp
        ? undefined
        : !arrived
          ? { kind: 'arrive', label: 'Tendai arrives from the LinkedIn link' }
          : { kind: 'prefill', label: 'Prefill Tendai’s enquiry' },
    },
    {
      n: 3, who: 'Sales', title: 'Qualify requirements',
      hint: 'The enquiry lands with its source and equipment. A salesperson takes ownership, confirms the requirement and records the technical check.',
      show: 'Sales Priorities → Mupfure record: owner, qualification, technical assessment.',
      done: qualified,
      go: opp ? { kind: 'record' } : { kind: 'internal', section: 'desk' },
      action: !opp ? { kind: 'createEnquiry', label: 'Create Tendai’s enquiry now' } : !qualified ? { kind: 'qualify', label: 'Assign, qualify and assess' } : undefined,
    },
    {
      n: 4, who: 'Sales', title: 'Manage quotations and follow-ups',
      hint: 'The quotation is linked to the opportunity, sent by WhatsApp, and a follow-up date becomes the next action.',
      show: 'Same record → Quotations, communication history, follow-ups.',
      done: quoted,
      go: opp ? { kind: 'record' } : { kind: 'internal', section: 'desk' },
      action: opp && qualified && !quoted ? { kind: 'quote', label: 'Issue quotation and schedule follow-up' } : undefined,
    },
    {
      n: 5, who: 'Management', title: 'Review commercial outcomes',
      hint: 'When Tendai accepts, the sale appears in confirmed sales, traced back to the LinkedIn campaign and the plate compactor, and sales confirms a suggested training, spares and service plan on his record.',
      show: 'Management Overview → confirmed outcomes and “From buyer interest to confirmed sales”.',
      done: closed,
      go: { kind: 'internal', section: 'overview' },
      action: opp && quoted && !closed && !decided ? { kind: 'recordWin', label: 'Tendai accepts — record the win' } : undefined,
    },
  ];
}
