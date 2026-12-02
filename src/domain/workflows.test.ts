import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialSeedState, DEMO_JOURNEY } from './seedData';
import { computeIntelligenceReport, isFollowUpOverdue, rate } from './intelligence';
import { computeRevenueDesk, summariseDesk } from './revenueDesk';
import { fillTemplate, MESSAGE_TEMPLATES } from './templates';
import {
  DIRECT_ATTRIBUTION,
  assignOpportunityOwner,
  attributionForCampaign,
  buildCampaignLink,
  createFollowUp,
  logCommunication,
  qualifyOpportunity,
  recordBuyerEvent,
  recordOpportunityOutcome,
  recordQuotation,
  resolveAttributionFromUrl,
  reviseQuotation,
  saveTechnicalAssessment,
  submitPublicEnquiry,
  toggleFollowUpComplete,
  updateCampaignCost,
  updateQuotationStatus,
  validateEnquiryInput,
} from './workflows';

const T = (h: string) => `2026-12-02T${h}:00.000Z`;

const ENQUIRY = {
  companyName: DEMO_JOURNEY.company,
  contactName: DEMO_JOURNEY.contact,
  role: 'Plant & Procurement Manager',
  email: 't.mupfure@demo-contractor.invalid',
  phone: '+263 77 000 0101',
  city: 'Harare (Msasa)',
  application: 'Msasa access road sub-base compaction',
  quantity: 2,
  supplyPreference: 'Purchase' as const,
  requirements: 'Two forward plate compactors with service kit details and paving pads.',
  equipmentId: 'EQ-PLATE-95',
  purchaseTimeline: 'Within 1 month' as const,
};

test('validateEnquiryInput rejects missing fields and accepts a valid enquiry', () => {
  const invalid = validateEnquiryInput({ ...ENQUIRY, companyName: '', contactName: '', email: 'x@', phone: '', city: '', application: '', quantity: 0, equipmentId: '' });
  for (const k of ['companyName', 'contactName', 'email', 'phone', 'city', 'application', 'quantity', 'equipmentId']) {
    assert.ok(invalid[k], `expected error for ${k}`);
  }
  assert.deepEqual(validateEnquiryInput(ENQUIRY), {});
});

test('attribution: UTM link resolves to campaign; direct visitors inherit no campaign', () => {
  const state = createInitialSeedState();
  assert.equal(state.activeAttribution.campaignId, null, 'seed visitor starts as Direct');

  const cmp = state.campaigns.find((c) => c.id === 'CMP-DEMO-01')!;
  const link = buildCampaignLink(cmp, 'https://equipment.example/', 'carousel');
  const fromLink = resolveAttributionFromUrl(new URL(link).search, '', state.campaigns);
  assert.equal(fromLink.campaignId, 'CMP-DEMO-01');
  assert.equal(fromLink.medium, 'social');
  assert.equal(fromLink.content, 'carousel');

  const direct = resolveAttributionFromUrl('', '', state.campaigns);
  assert.equal(direct.campaignId, null);
  assert.equal(direct.arrivalMode, 'Direct Visit');

  const unknownTag = resolveAttributionFromUrl('?utm_source=facebook&utm_medium=social&utm_campaign=unknown', '', state.campaigns);
  assert.equal(unknownTag.campaignId, null, 'unknown campaign tag must not be credited to a campaign');
  assert.equal(unknownTag.source, 'facebook');

  const website = resolveAttributionFromUrl('', 'https://nhaka.co.zw/service/construction/', state.campaigns);
  assert.equal(website.campaignId, 'CMP-DEMO-03');
});

test('buyer events carry session and attribution, and link to the enquiry once the buyer identifies', () => {
  let state = createInitialSeedState();
  const cmp = state.campaigns.find((c) => c.id === 'CMP-DEMO-01')!;
  state = { ...state, activeAttribution: attributionForCampaign(cmp, { prospectId: 'PROS-001' }), activeSessionRef: 'S-TEST01' };
  const before = state.buyerEvents.length;
  state = recordBuyerEvent(state, { type: 'Product Viewed', equipmentId: 'EQ-PLATE-95', detail: 'viewed' }, T('08:00'));
  state = recordBuyerEvent(state, { type: 'Comparison Added', equipmentId: 'EQ-PLATE-95', detail: 'compared' }, T('08:02'));
  state = recordBuyerEvent(state, { type: 'Search Performed', value: 'plate compactor', detail: 'search' }, T('08:03'));
  assert.equal(state.buyerEvents.length, before + 3, 'events are not capped or dropped');
  assert.equal(state.buyerEvents[0].origin, 'Demo session');
  assert.equal(state.buyerEvents[0].campaignId, 'CMP-DEMO-01');
  assert.equal(state.buyerEvents[0].opportunityId, undefined, 'anonymous until enquiry');

  const { state: s2, opportunity } = submitPublicEnquiry(state, ENQUIRY, undefined, T('08:10'));
  const sessionEvents = s2.buyerEvents.filter((e) => e.sessionRef === 'S-TEST01');
  assert.equal(sessionEvents.length, 4);
  assert.ok(sessionEvents.every((e) => e.opportunityId === opportunity.id));
  assert.equal(opportunity.sessionRef, 'S-TEST01');
  // Other sessions are not linked.
  assert.ok(s2.buyerEvents.filter((e) => e.sessionRef !== 'S-TEST01' && e.opportunityId === opportunity.id).length === 0);
});

test('direct-visit enquiry is reported under Direct, not under a campaign', () => {
  let state = createInitialSeedState();
  state = { ...state, activeAttribution: { ...DIRECT_ATTRIBUTION } };
  const before = computeIntelligenceReport(state).campaigns.find((c) => c.campaignId === 'CMP-DEMO-01')!.enquiries;
  const { state: s2, opportunity } = submitPublicEnquiry(state, ENQUIRY, undefined, T('08:00'));
  assert.equal(opportunity.attribution.campaignId, null);
  const report = computeIntelligenceReport(s2);
  assert.equal(report.campaigns.find((c) => c.campaignId === 'CMP-DEMO-01')!.enquiries, before);
  assert.ok(report.sources.find((s) => s.label === 'Direct (no campaign)')!.enquiries >= 1);
});

test('revenue desk flags unassigned, overdue, revision-requested, expiring and stalled work', () => {
  const state = createInitialSeedState();
  const desk = computeRevenueDesk(state);
  const kinds = (id: string) => desk.find((d) => d.opportunity.id === id)!.flags.map((f) => f.kind);
  assert.ok(kinds('OPP-1005').includes('unassigned'));
  assert.ok(kinds('OPP-1005').includes('not_contacted'));
  assert.ok(kinds('OPP-1002').includes('overdue'));
  assert.ok(kinds('OPP-1006').includes('revision_requested'));
  assert.ok(kinds('OPP-1006').includes('buyer_responded'));
  assert.ok(kinds('OPP-1008').includes('quote_expiring'));
  assert.ok(kinds('OPP-1007').includes('no_next_action'));
  assert.ok(kinds('OPP-1007').includes('stalled'));
  assert.ok(!desk.some((d) => d.opportunity.stage === 'Won' || d.opportunity.stage === 'Lost'), 'closed deals excluded');
  assert.equal(desk[0].flags[0].severity, 'critical', 'critical items first');
  const summary = summariseDesk(desk);
  assert.equal(summary.needsOwner, 1);
  assert.equal(summary.activeQuotationValueUsd, 4860 + 7600 + 2950);
});

test('communication log creates follow-up, next action, quote follow-up mark and prospect progress', () => {
  let state = createInitialSeedState();
  const res = logCommunication(
    state,
    {
      opportunityId: 'OPP-1008',
      staffId: 'STF-01',
      channel: 'WhatsApp',
      direction: 'Outbound',
      contactName: 'G. Mlambo (Demo)',
      summary: 'Asked about purchase timing',
      customerResponse: 'Will decide by Friday',
      outcome: 'Awaiting buyer decision',
      nextAction: 'Confirm decision',
      followUpDate: '2026-12-04',
    },
    'R. Chidziva (Demo)',
    T('09:30')
  );
  state = res.state;
  const opp = state.opportunities.find((o) => o.id === 'OPP-1008')!;
  assert.equal(opp.nextAction?.description, 'Confirm decision');
  assert.equal(opp.nextAction?.dueDate, '2026-12-04');
  assert.ok(state.followUps.some((f) => f.title === 'Confirm decision' && f.type === 'WhatsApp'));
  assert.equal(state.quotations.find((q) => q.id === 'QUO-1005')!.lastFollowUpAt, T('09:30'));
  assert.equal(state.activities[0].category === 'Follow-up' || state.activities[1].category === 'Communication', true);

  const p = logCommunication(
    state,
    { prospectId: 'PROS-005', staffId: 'STF-03', channel: 'Phone', direction: 'Outbound', contactName: 'Brian', summary: 'call', customerResponse: 'interested', outcome: 'Positive — moving forward', nextAction: '' },
    'M. Sibanda (Demo)',
    T('09:40')
  ).state;
  assert.equal(p.prospects.find((x) => x.id === 'PROS-005')!.outreachStatus, 'Responded');
});

test('quotation lifecycle: issue → revision requested → revised v2 supersedes v1', () => {
  let state = createInitialSeedState();
  state = updateQuotationStatus(state, 'QUO-1002', 'Revision Requested', 'T. Ncube (Demo)', T('10:00'), 'Wants 2 units only');
  assert.equal(state.quotations.find((q) => q.id === 'QUO-1002')!.customerResponse, 'Wants 2 units only');
  assert.match(state.opportunities.find((o) => o.id === 'OPP-1002')!.nextAction!.description, /revised quotation/);
  const r = reviseQuotation(state, 'QUO-1002', { unitPriceUsd: 1620, quantity: 2, validUntil: '2026-12-20', notes: 'two units' }, 'T. Ncube (Demo)', T('10:30'));
  state = r.state;
  assert.equal(r.quotation!.version, 2);
  assert.equal(r.quotation!.totalValueUsd, 3240);
  assert.equal(state.quotations.find((q) => q.id === 'QUO-1002')!.status, 'Superseded');
  const report = computeIntelligenceReport(state);
  assert.ok(!report.quotationOutcomes.some((q) => q.status === 'Superseded'));
});

test('full connected journey reconciles from campaign to management reporting', () => {
  let state = createInitialSeedState();
  const base = computeIntelligenceReport(state);
  assert.equal(base.financial.confirmedSalesUsd, 3700 + 1850);
  assert.equal(base.financial.wonCount, 2);

  // Buyer arrives from tagged LinkedIn link and browses.
  const cmp = state.campaigns.find((c) => c.id === DEMO_JOURNEY.campaignId)!;
  const attr = resolveAttributionFromUrl(new URL(buildCampaignLink(cmp, 'https://x.example/')).search, '', state.campaigns);
  state = { ...state, activeAttribution: { ...attr, prospectId: DEMO_JOURNEY.prospectId }, activeSessionRef: 'S-JOURNY' };
  state = recordBuyerEvent(state, { type: 'Product Viewed', equipmentId: 'EQ-PLATE-95', detail: 'v' }, T('07:00'));
  state = recordBuyerEvent(state, { type: 'Comparison Added', equipmentId: 'EQ-PLATE-95', detail: 'c' }, T('07:02'));
  state = recordBuyerEvent(state, { type: 'Technical Info Viewed', equipmentId: 'EQ-PLATE-95', value: 'Specifications', detail: 't' }, T('07:03'));
  state = recordBuyerEvent(state, { type: 'Enquiry Started', equipmentId: 'EQ-PLATE-95', detail: 's' }, T('07:05'));

  const sub = submitPublicEnquiry(state, ENQUIRY, undefined, T('07:10'));
  state = sub.state;
  const id = sub.opportunity.id;
  assert.equal(sub.opportunity.attribution.campaignId, 'CMP-DEMO-01');
  assert.equal(state.prospects.find((p) => p.id === 'PROS-001')!.outreachStatus, 'Enquiry Submitted');
  assert.ok(computeRevenueDesk(state).find((d) => d.opportunity.id === id)!.flags.some((f) => f.kind === 'unassigned'));

  state = assignOpportunityOwner(state, id, 'STF-01', 'M. Sibanda (Demo)', T('07:30'));
  let opp = state.opportunities.find((o) => o.id === id)!;
  assert.equal(opp.stage, 'Assigned');
  assert.ok(opp.nextAction, 'assignment creates a default next action');

  state = logCommunication(state, { opportunityId: id, staffId: 'STF-01', channel: 'Phone', direction: 'Outbound', contactName: ENQUIRY.contactName, summary: 'Acknowledged enquiry', customerResponse: 'Needs units within a month', outcome: 'Positive — moving forward', nextAction: 'Complete technical assessment', followUpDate: '2026-12-03', templateId: 'TPL-ACK' }, 'R. Chidziva (Demo)', T('07:45')).state;
  state = qualifyOpportunity(state, id, { status: 'Qualified', notes: 'Contract awarded', purchaseTimeline: 'Within 1 month', decisionMaker: 'Tendai Mupfure', missingInformation: [], estimatedValueUsd: 3800 }, 'R. Chidziva (Demo)', T('08:00'));
  opp = state.opportunities.find((o) => o.id === id)!;
  assert.equal(opp.stage, 'Qualified');
  assert.equal(opp.estimatedValueUsd, 3800);

  state = saveTechnicalAssessment(state, id, '95 kg class suits 200 mm lifts', { siteTerrainReviewed: true, dutyCycleConfirmed: true, powertrainPreferenceConfirmed: true, sparesAndServiceChecked: true }, 'R. Chidziva (Demo)', T('08:20'));
  const q = recordQuotation(state, { opportunityId: id, unitPriceUsd: 1900, quantity: 2, validUntil: '2026-12-20', status: 'Issued', notes: 'Fictional' }, 'R. Chidziva (Demo)', T('08:40'));
  state = q.state;
  assert.equal(q.quotation.totalValueUsd, 3800);
  assert.equal(q.quotation.ownerId, 'STF-01');
  assert.equal(state.opportunities.find((o) => o.id === id)!.stage, 'Quotation Issued');
  const mid = computeIntelligenceReport(state);
  assert.equal(mid.financial.confirmedSalesUsd, base.financial.confirmedSalesUsd, 'quotation is not revenue');
  assert.equal(mid.financial.activeQuotationValueUsd, base.financial.activeQuotationValueUsd + 3800);

  const fu = createFollowUp(state, { opportunityId: id, title: 'Quote review call', type: 'Quote Review', dueDate: '2026-12-04', assigneeId: 'STF-01', notes: '' }, 'R. Chidziva (Demo)', T('08:45'));
  state = toggleFollowUpComplete(fu.state, fu.followUp.id, 'R. Chidziva (Demo)', T('08:50'));
  state = updateQuotationStatus(state, q.quotation.id, 'Accepted', 'R. Chidziva (Demo)', T('09:00'), 'Accepted by email');
  state = recordOpportunityOutcome(state, id, 'Won', 'Technical fit and spares support confirmed', 3800, 'R. Chidziva (Demo)', T('09:10'), 'Technical fit confirmed');

  opp = state.opportunities.find((o) => o.id === id)!;
  assert.equal(opp.stage, 'Won');
  assert.equal(opp.nextAction, null);
  assert.ok(!state.followUps.some((f) => f.opportunityId === id && !f.completed), 'no open follow-ups left on a closed deal');

  const fin = computeIntelligenceReport(state);
  assert.equal(fin.financial.confirmedSalesUsd, base.financial.confirmedSalesUsd + 3800);
  assert.equal(fin.financial.wonCount, 3);
  const c1 = fin.campaigns.find((c) => c.campaignId === 'CMP-DEMO-01')!;
  const c1base = base.campaigns.find((c) => c.campaignId === 'CMP-DEMO-01')!;
  assert.equal(c1.enquiries, c1base.enquiries + 1);
  assert.equal(c1.won, c1base.won + 1);
  assert.equal(c1.confirmedSalesUsd, c1base.confirmedSalesUsd + 3800);
  assert.equal(c1.salesPerCostDollar, null, 'no cost supplied → no return calculation');
  const plate = fin.equipmentDemand.find((e) => e.equipmentId === 'EQ-PLATE-95')!;
  const plateBase = base.equipmentDemand.find((e) => e.equipmentId === 'EQ-PLATE-95')!;
  assert.equal(plate.won, plateBase.won + 1);
  assert.equal(fin.salesByMonth.find((m) => m.month === '2026-12')!.confirmedSalesUsd, 3800);
  assert.ok(fin.outcomeReasons.some((r) => r.outcome === 'Won' && r.category === 'Technical fit confirmed'));
  assert.ok(state.activities.filter((a) => a.opportunityId === id).length >= 9, 'activity history captured');
});

test('cost-based campaign measures appear only when actual cost is supplied', () => {
  let state = createInitialSeedState();
  let r = computeIntelligenceReport(state);
  const c2 = r.campaigns.find((c) => c.campaignId === 'CMP-DEMO-02')!;
  assert.equal(c2.actualCostUsd, 450);
  assert.ok(c2.costPerQualifiedUsd !== null);
  assert.equal(r.campaigns.find((c) => c.campaignId === 'CMP-DEMO-01')!.costPerQualifiedUsd, null);
  state = updateCampaignCost(state, 'CMP-DEMO-02', null);
  r = computeIntelligenceReport(state);
  assert.equal(r.campaigns.find((c) => c.campaignId === 'CMP-DEMO-02')!.costPerQualifiedUsd, null);
});

test('rates below the minimum sample are flagged insufficient', () => {
  assert.equal(rate(1, 2).sufficient, false);
  assert.equal(rate(3, 6).pct, 50);
  assert.equal(rate(0, 0).pct, null);
  const r = computeIntelligenceReport(createInitialSeedState());
  assert.equal(r.conversion.quotationToWin.sufficient, false);
  assert.ok(r.insights.some((i) => i.tone === 'data_gap'));
});

test('demand analysis distinguishes views, engagement, enquiries and finds high-interest/low-enquiry products', () => {
  const r = computeIntelligenceReport(createInitialSeedState());
  const roller = r.equipmentDemand.find((e) => e.equipmentId === 'EQ-ROLL-650')!;
  assert.ok(roller.engagedSessions >= 10);
  assert.equal(roller.highEngagementLowEnquiry, true);
  assert.ok(r.journey[0].sessions > r.journey[4].sessions);
  assert.ok(r.eventCounts.fictional > 0 && r.eventCounts.demoSession === 0);
});

test('message templates fill from the opportunity record', () => {
  const s = createInitialSeedState();
  const opp = s.opportunities.find((o) => o.id === 'OPP-1002')!;
  const q = s.quotations.find((x) => x.id === 'QUO-1002')!;
  const out = fillTemplate(MESSAGE_TEMPLATES.find((t) => t.id === 'TPL-QFU')!, { opportunity: opp, quotation: q, staff: s.staff[1] });
  assert.match(out.body, /QT-DEMO-2026-044/);
  assert.match(out.body, /Farai Dube/);
  assert.doesNotMatch(out.body, /\{\w+\}/);
});

test('isFollowUpOverdue checks date boundaries', () => {
  assert.equal(isFollowUpOverdue('2026-12-01', false, '2026-12-02'), true);
  assert.equal(isFollowUpOverdue('2026-12-02', false, '2026-12-02'), false);
  assert.equal(isFollowUpOverdue('2026-12-01', true, '2026-12-02'), false);
});

test('enquiry from a known contact email links the target contact without changing attribution', () => {
  let state = createInitialSeedState();
  // Anonymous direct visitor: no prospect on attribution.
  state = { ...state, activeAttribution: { ...DIRECT_ATTRIBUTION }, activeSessionRef: 'S-TEST09' };
  const { state: s2, opportunity } = submitPublicEnquiry(state, { ...ENQUIRY, email: ' T.Mupfure@demo-contractor.invalid ' }, undefined, T('09:00'));
  const pros = s2.prospects.find((p) => p.id === DEMO_JOURNEY.prospectId)!;
  assert.equal(pros.outreachStatus, 'Enquiry Submitted');
  assert.ok(pros.linkedOpportunityIds.includes(opportunity.id));
  // Linking the contact never credits a campaign the visitor did not arrive through.
  assert.equal(opportunity.attribution.campaignId, null);

  const { state: s3 } = submitPublicEnquiry(state, { ...ENQUIRY, email: 'someone.else@demo.invalid' }, undefined, T('09:05'));
  assert.equal(s3.prospects.find((p) => p.id === DEMO_JOURNEY.prospectId)!.outreachStatus, 'Responded');
});
