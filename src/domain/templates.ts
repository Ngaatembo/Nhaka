import { Opportunity, QuotationRecord, StaffMember } from './types';

export interface MessageTemplate {
  id: string;
  title: string;
  useWhen: string;
  channels: Array<'Email' | 'WhatsApp' | 'Phone'>;
  subject?: string;
  body: string;
}

/**
 * Working templates for staff to adapt. Not approved Nhaka wording.
 * Placeholders: {contact} {company} {equipment} {quantity} {quoteRef} {validUntil} {staff} {staffRole}
 */
export const MESSAGE_TEMPLATES: MessageTemplate[] = [
  {
    id: 'TPL-ACK',
    title: 'Enquiry acknowledgement',
    useWhen: 'Within one working day of a new enquiry.',
    channels: ['Email', 'WhatsApp'],
    subject: 'Your equipment enquiry — {equipment}',
    body:
      'Good day {contact},\n\nThank you for your enquiry about the {equipment} for {company}. I will be looking after your request.\n\nTo make sure we recommend the right machine, I would like to confirm a few details about your site and how the equipment will be used. Is there a convenient time for a short call this week?\n\nKind regards,\n{staff}\n{staffRole}, Nhaka Construction Supplies',
  },
  {
    id: 'TPL-INFO',
    title: 'Request missing technical information',
    useWhen: 'Qualification shows information is missing before a quotation can be prepared.',
    channels: ['Email', 'WhatsApp'],
    subject: 'A few details for your {equipment} quotation',
    body:
      'Good day {contact},\n\nTo prepare an accurate quotation for {company}, could you please confirm:\n\n• {missing}\n\nIf it is easier, I am happy to discuss this by phone.\n\nKind regards,\n{staff}',
  },
  {
    id: 'TPL-QFU',
    title: 'Quotation follow-up',
    useWhen: 'Two to three working days after a quotation is issued.',
    channels: ['Email', 'WhatsApp', 'Phone'],
    subject: 'Quotation {quoteRef} — any questions?',
    body:
      'Good day {contact},\n\nI wanted to check that you received quotation {quoteRef} for {quantity} × {equipment}, and whether you have any questions about the specification, delivery or support.\n\nThe quotation is valid until {validUntil}. If anything needs to change, let me know and I will update it.\n\nKind regards,\n{staff}',
  },
  {
    id: 'TPL-TIMING',
    title: 'Check purchasing timeline',
    useWhen: 'Buyer is interested but the decision date is unclear.',
    channels: ['Phone', 'WhatsApp', 'Email'],
    subject: 'Planning for your {equipment} requirement',
    body:
      'Good day {contact},\n\nSo that we can plan availability for {company}, could you share roughly when you expect to make a decision on the {equipment}, and who else will be involved in the decision?\n\nThank you,\n{staff}',
  },
  {
    id: 'TPL-INTEREST',
    title: 'Respond to buyer interest',
    useWhen: 'A known contact has responded to outreach or shown interest but has not yet enquired.',
    channels: ['WhatsApp', 'Email'],
    subject: 'Equipment for your upcoming project',
    body:
      'Good day {contact},\n\nThank you for your interest. Based on what you described, the {equipment} may suit your work. I can send the specification summary and talk through site conditions whenever suits you.\n\nKind regards,\n{staff}',
  },
  {
    id: 'TPL-REENGAGE',
    title: 'Re-engage an inactive opportunity',
    useWhen: 'No contact for seven days or more on an open opportunity.',
    channels: ['Email', 'WhatsApp', 'Phone'],
    subject: 'Checking in on your {equipment} requirement',
    body:
      'Good day {contact},\n\nIt has been a little while since we spoke about the {equipment} for {company}. Is this requirement still active? If plans have changed, a quick reply helps us keep our records accurate — and if timing has moved, I am happy to follow up later.\n\nKind regards,\n{staff}',
  },
];

export function fillTemplate(
  template: MessageTemplate,
  ctx: { opportunity?: Opportunity; quotation?: QuotationRecord | null; staff?: StaffMember | null; contactName?: string; company?: string }
): { subject: string; body: string } {
  const o = ctx.opportunity;
  const q = ctx.quotation;
  const map: Record<string, string> = {
    contact: (ctx.contactName ?? o?.contactName ?? '[contact name]').replace(' (Demo)', ''),
    company: (ctx.company ?? o?.companyName ?? '[company]').replace(' (Demo)', ''),
    equipment: (o?.equipmentName ?? '[equipment]').replace(' (Demo Unit)', ''),
    quantity: String(q?.quantity ?? o?.quantity ?? '[quantity]'),
    quoteRef: q?.quoteRef ?? '[quotation reference]',
    validUntil: q?.validUntil ?? '[validity date]',
    staff: (ctx.staff?.name ?? '[your name]').replace(' (Demo)', ''),
    staffRole: ctx.staff?.role ?? '[your role]',
    missing: o?.missingInformation?.length ? o.missingInformation.join('\n• ') : '[information needed]',
  };
  const fill = (s: string) => s.replace(/\{(\w+)\}/g, (_, k: string) => map[k] ?? `{${k}}`);
  return { subject: fill(template.subject ?? ''), body: fill(template.body) };
}
