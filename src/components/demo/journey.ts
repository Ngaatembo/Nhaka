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
  action?: { kind: 'arrive' | 'prefill' | 'createEnquiry' | 'advanceSales' | 'recordWin'; label: string };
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

  const salesDone = Boolean(quote) && hasComm;
  return [
    {
      n: 1, who: 'Marketing', title: 'Identify a target organisation',
      hint: 'Mupfure Civil Works: a Harare roadworks contractor researched as a likely compaction buyer, with its buying contact and role.',
      show: 'Target organisations list, priority and why each was chosen.',
      done: state.organisations.some((o) => o.id === DEMO_JOURNEY.organisationId),
      go: { kind: 'internal', section: 'marketing', tab: 'targets' },
    },
    {
      n: 2, who: 'Marketing', title: 'Attract and record buyer interest',
      hint: 'A LinkedIn campaign aimed at roadworks contractors. Tendai clicks the tagged link, so his visit is credited to that campaign.',
      show: 'Campaign record, then the buyer website showing the visit source.',
      done: arrived,
      go: { kind: 'internal', section: 'marketing', tab: 'campaigns' },
      action: arrived ? undefined : { kind: 'arrive', label: 'Tendai arrives from the LinkedIn link' },
    },
    {
      n: 3, who: 'Buyer', title: 'Equipment-specific enquiry',
      hint: 'Tendai reads the plate compactor specifications, then sends a structured enquiry: application, quantity, site and timing.',
      show: 'Product page → “Request a quote” form. Technical details are optional.',
      done: Boolean(opp) || browsed,
      go: { kind: 'public', page: opp ? 'product' : 'enquiry' },
      action: opp ? undefined : { kind: 'prefill', label: 'Prefill Tendai’s enquiry on the form' },
    },
    {
      n: 4, who: 'Sales', title: 'Sales qualifies, quotes and follows up',
      hint: 'One connected record: owner, qualification, technical check, quotation, WhatsApp log and next follow-up date.',
      show: 'The buyer record: source, equipment interest, timeline and every interaction in one place.',
      done: salesDone,
      go: opp ? { kind: 'record' } : { kind: 'internal', section: 'desk' },
      action: !opp
        ? { kind: 'createEnquiry', label: 'Create Tendai’s enquiry now' }
        : !salesDone
          ? { kind: 'advanceSales', label: 'Fill in the sales steps' }
          : undefined,
    },
    {
      n: 5, who: 'Management', title: 'Measure acquisition and sales outcomes',
      hint: 'Management sees which campaign and equipment produced qualified opportunities, quotations and confirmed sales — kept separate from pipeline.',
      show: 'Management Overview, then Commercial Intelligence.',
      done: closed,
      go: { kind: 'internal', section: 'overview' },
      action: opp && salesDone && !closed && !decided ? { kind: 'recordWin', label: 'Record the win' } : undefined,
    },
  ];
}
