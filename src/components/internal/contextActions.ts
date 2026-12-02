import { DeskItem } from '../../domain/revenueDesk';
import { DialogState } from './dialogs';

export interface ContextAction {
  id: string;
  label: string;
  primary?: boolean;
  dialog?: DialogState;
  /** Special inline action handled by the caller. */
  inline?: 'assign';
}

/**
 * The next sensible commercial actions for an opportunity, derived from its state.
 * Order = recommended order. The first is the suggested primary action.
 */
export function contextActionsFor(item: DeskItem): ContextAction[] {
  const o = item.opportunity;
  const has = (k: string) => item.flags.some((f) => f.kind === k);
  const list: ContextAction[] = [];
  const quote = item.openQuote;

  if (!o.ownerId) list.push({ id: 'assign', label: 'Assign owner', inline: 'assign', primary: true });
  if (has('not_contacted')) list.push({ id: 'ack', label: 'Contact buyer (acknowledge)', dialog: { kind: 'log', opportunityId: o.id, templateId: 'TPL-ACK' } });
  if (has('buyer_responded')) list.push({ id: 'reply', label: 'Respond to buyer', dialog: { kind: 'log', opportunityId: o.id } });
  if (quote?.status === 'Revision Requested') list.push({ id: 'revise', label: 'Prepare revised quotation', dialog: { kind: 'revise', quotationId: quote.id } });
  if (has('overdue') || has('quote_not_followed_up') || has('quote_expiring')) {
    list.push({ id: 'fu', label: quote ? 'Follow up quotation' : 'Complete overdue follow-up', dialog: { kind: 'log', opportunityId: o.id, templateId: quote ? 'TPL-QFU' : undefined } });
  }
  if (quote && (quote.status === 'Issued' || quote.status === 'Revision Requested')) {
    list.push({ id: 'resp', label: 'Record buyer decision', dialog: { kind: 'quoteResponse', quotationId: quote.id } });
  }
  if (quote?.status === 'Draft') list.push({ id: 'issue', label: 'Issue draft quotation', dialog: { kind: 'quoteResponse', quotationId: quote.id } });
  if (o.qualificationStatus === 'Pending Review' && o.ownerId) list.push({ id: 'qualify', label: 'Qualify enquiry', dialog: { kind: 'qualify', opportunityId: o.id } });
  if ((o.missingInformation?.length ?? 0) > 0 && o.stage !== 'Won' && o.stage !== 'Lost') {
    list.push({ id: 'missing', label: 'Request missing information', dialog: { kind: 'log', opportunityId: o.id, templateId: 'TPL-INFO' } });
  }
  if (o.qualificationStatus === 'Qualified' && !o.stageTimestamps['Technical Assessment']) {
    list.push({ id: 'tech', label: 'Complete technical assessment', dialog: { kind: 'technical', opportunityId: o.id } });
  }
  if (o.stageTimestamps['Technical Assessment'] && !quote && o.stage === 'Technical Assessment') {
    list.push({ id: 'quote', label: 'Record quotation', dialog: { kind: 'quote', opportunityId: o.id } });
  }
  if (has('stalled')) list.push({ id: 're', label: 'Re-engage buyer', dialog: { kind: 'log', opportunityId: o.id, templateId: 'TPL-REENGAGE' } });
  if (has('no_next_action')) list.push({ id: 'next', label: 'Set next action', dialog: { kind: 'nextAction', opportunityId: o.id } });
  if (o.qualificationStatus === 'Unqualified') list.push({ id: 'close', label: 'Close as not qualified', dialog: { kind: 'outcome', opportunityId: o.id, outcome: 'Lost' } });

  // De-duplicate by dialog target and mark the first as primary.
  const seen = new Set<string>();
  const unique = list.filter((a) => {
    const k = a.inline ?? JSON.stringify(a.dialog);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  if (unique[0]) unique[0].primary = true;
  return unique;
}
