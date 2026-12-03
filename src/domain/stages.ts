/**
 * Plain-language stage definitions (what moves an opportunity into each stage) and
 * the two source views kept side by side: the first known touch and the enquiry source.
 */
import { Opportunity, OpportunityStage, SystemState } from './types';

export const STAGE_DEFINITIONS: Array<{ stage: OpportunityStage; label: string; entry: string }> = [
  { stage: 'New Enquiry', label: 'New enquiry', entry: 'An enquiry has been received and recorded, online or by phone, email or visit.' },
  { stage: 'Assigned', label: 'Assigned', entry: 'A named salesperson owns it.' },
  { stage: 'Qualified', label: 'Qualified', entry: 'The salesperson has confirmed a genuine requirement Nhaka can serve: equipment, application, timing and decision-maker.' },
  { stage: 'Technical Assessment', label: 'Technical assessment', entry: 'Site, duty and spares checks are recorded, or the clarification needed is noted.' },
  { stage: 'Quotation Issued', label: 'Quotation issued', entry: 'A quotation with value and validity has been sent to the buyer.' },
  { stage: 'Follow-up', label: 'Follow-up', entry: 'A dated follow-up on the quotation is scheduled.' },
  { stage: 'Won', label: 'Won', entry: 'The buyer accepted; the confirmed order value is recorded. Only this counts as sales.' },
  { stage: 'Lost', label: 'Lost', entry: 'The buyer will not proceed; the reason is recorded.' },
  { stage: 'Future', label: 'Future business', entry: 'The buyer expects to decide later; a revisit date and reason are recorded. Not pipeline, not a loss.' },
];

export interface SourceView {
  label: string;
  detail: string;
}

/** How the enquiry itself arrived (campaign link, referral, direct, or entered by staff). */
export function enquirySource(state: SystemState, opp: Opportunity): SourceView {
  const a = opp.attribution;
  const cmp = a.campaignId ? state.campaigns.find((c) => c.id === a.campaignId) : undefined;
  return {
    label: cmp ? cmp.name : a.source,
    detail: `${a.arrivalMode} · ${a.source} / ${a.medium}`,
  };
}

/**
 * The earliest touch we know of: outreach to a researched target contact, when the buyer was one;
 * otherwise the enquiry source. No causal credit is implied by either.
 */
export function originalSource(state: SystemState, opp: Opportunity): SourceView & { sameAsEnquiry: boolean } {
  const enq = enquirySource(state, opp);
  const prospect =
    (opp.attribution.prospectId && state.prospects.find((p) => p.id === opp.attribution.prospectId)) ||
    state.prospects.find((p) => p.linkedOpportunityIds.includes(opp.id));
  if (!prospect) return { ...enq, sameAsEnquiry: true };
  const cmp = prospect.campaignId ? state.campaigns.find((c) => c.id === prospect.campaignId) : undefined;
  const label = cmp ? cmp.name : prospect.acquisitionSource;
  return {
    label,
    detail: `Target contact reached via ${prospect.channel}`,
    sameAsEnquiry: Boolean(cmp && cmp.id === opp.attribution.campaignId),
  };
}
