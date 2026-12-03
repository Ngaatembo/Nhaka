import { DEMO_JOURNEY } from '../../domain/seedData';
import { SystemState } from '../../domain/types';

export type JourneyGo =
  | { kind: 'internal'; section: 'marketing'; tab: 'targets' | 'campaigns' | 'demand' }
  | { kind: 'internal'; section: 'desk' | 'intelligence' }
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

  return [
    { n: 1, who: 'Marketing', title: 'Target buyer identified', hint: 'Mupfure Civil Works is on the target accounts list.', done: state.organisations.some((o) => o.id === DEMO_JOURNEY.organisationId), go: { kind: 'internal', section: 'marketing', tab: 'targets' } },
    { n: 2, who: 'Marketing', title: 'Acquisition campaign recorded', hint: 'CMP-DEMO-01 with UTM link, owner and dates.', done: state.campaigns.some((c) => c.id === DEMO_JOURNEY.campaignId), go: { kind: 'internal', section: 'marketing', tab: 'campaigns' } },
    { n: 3, who: 'Buyer', title: 'Buyer arrives from the campaign link', hint: 'Simulates Tendai clicking the tagged LinkedIn link.', done: arrived, go: { kind: 'arrive' } },
    { n: 4, who: 'Buyer', title: 'Views and compares the plate compactor', hint: 'Open specifications and add it to a comparison.', done: browsed, go: { kind: 'public', page: 'product' } },
    { n: 5, who: 'Buyer', title: 'Submits a structured enquiry', hint: 'Use “Fill demo buyer” on the form.', done: Boolean(opp), go: { kind: 'public', page: 'enquiry' } },
    { n: 6, who: 'Sales', title: 'Enquiry appears on the Revenue Desk', hint: 'Flagged: needs an owner, not yet contacted.', done: Boolean(opp), go: { kind: 'internal', section: 'desk' } },
    { n: 7, who: 'Sales', title: 'Salesperson assigned', hint: 'Assign an owner from the desk or record.', done: Boolean(opp?.ownerId), go: { kind: 'record' } },
    { n: 8, who: 'Sales', title: 'Qualification completed', hint: 'Timeline, decision-maker, missing information.', done: opp?.qualificationStatus === 'Qualified', go: { kind: 'record' } },
    { n: 9, who: 'Sales', title: 'Technical assessment recorded', hint: 'Site, duty cycle, power, spares checks.', done: Boolean(opp?.stageTimestamps['Technical Assessment']), go: { kind: 'record' } },
    { n: 10, who: 'Sales', title: 'Quotation tracked', hint: 'Reference, version, value, validity, owner.', done: Boolean(quote), go: { kind: 'record' } },
    { n: 11, who: 'Sales', title: 'Communication and follow-up logged', hint: 'Log a call or WhatsApp with a follow-up date.', done: hasComm && hasFollow, go: { kind: 'record' } },
    { n: 12, who: 'Sales', title: 'Buyer decision recorded', hint: 'Accepted, declined or revision requested.', done: decided, go: { kind: 'record' } },
    { n: 13, who: 'Sales', title: 'Won / lost outcome recorded', hint: 'With reason category and confirmed value.', done: closed, go: { kind: 'record' } },
    { n: 14, who: 'Management', title: 'Revenue Intelligence reflects the outcome', hint: 'Confirmed sales, funnel and source progression update.', done: closed, go: { kind: 'internal', section: 'intelligence' } },
    { n: 15, who: 'Marketing', title: 'Campaign and demand reports show the journey', hint: 'CMP-DEMO-01 progression and plate compactor demand.', done: closed, go: { kind: 'internal', section: 'marketing', tab: 'demand' } },
  ];
}
