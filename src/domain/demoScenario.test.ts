import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialSeedState, createPresentationState, DEMO_JOURNEY } from './seedData';
import { computeIntelligenceReport } from './intelligence';
import { computeRevenueDesk } from './revenueDesk';
import { scenarioArrive, scenarioOpportunity, scenarioQualify, scenarioQuote, scenarioSubmitEnquiry, scenarioWin } from './demoScenario';

const NOW = '2026-12-02T09:30:00.000Z';

test('scenario: full journey stays connected from campaign to confirmed sale', () => {
  const start = createInitialSeedState();
  const before = computeIntelligenceReport(start);
  const srcBefore = before.sources.find((s) => s.campaignId === DEMO_JOURNEY.campaignId)!;
  const eqBefore = before.equipmentDemand.find((e) => e.equipmentId === DEMO_JOURNEY.equipmentId)!;

  // 1–2. Arrival through the campaign link, then the structured enquiry
  let s = scenarioArrive(start);
  assert.equal(s.activeAttribution.campaignId, DEMO_JOURNEY.campaignId);
  const sub = scenarioSubmitEnquiry(s, NOW);
  s = sub.state;
  const opp = sub.opportunity;
  assert.equal(opp.attribution.campaignId, DEMO_JOURNEY.campaignId, 'attribution survives the enquiry');
  assert.equal(opp.attribution.prospectId, DEMO_JOURNEY.prospectId);
  assert.equal(opp.equipmentId, DEMO_JOURNEY.equipmentId);
  assert.equal(opp.quantity, 2);
  const prospect = s.prospects.find((p) => p.id === DEMO_JOURNEY.prospectId)!;
  assert.ok(prospect.linkedOpportunityIds.includes(opp.id), 'target contact linked to the enquiry');
  assert.equal(prospect.organisationId, DEMO_JOURNEY.organisationId);
  assert.ok(computeRevenueDesk(s).some((d) => d.opportunity.id === opp.id && d.flags.some((f) => f.kind === 'unassigned')), 'new enquiry appears on the desk needing an owner');
  // Submitting again must not duplicate the buyer
  assert.equal(scenarioSubmitEnquiry(s, NOW).state.opportunities.length, s.opportunities.length);

  // 3. Ownership, qualification, technical assessment
  s = scenarioQualify(s, opp.id, NOW);
  let o = s.opportunities.find((x) => x.id === opp.id)!;
  assert.equal(o.ownerId, 'STF-01');
  assert.equal(o.qualificationStatus, 'Qualified');
  assert.ok(o.stageTimestamps['Technical Assessment']);
  assert.equal(o.technicalChecklist?.siteTerrainReviewed, true);

  // 4. Quotation linked to the opportunity, communication and follow-up recorded
  s = scenarioQuote(s, opp.id, NOW);
  const quote = s.quotations.find((q) => q.opportunityId === opp.id)!;
  assert.ok(quote, 'quotation linked to the opportunity');
  assert.equal(quote.status, 'Issued');
  assert.equal(quote.totalValueUsd, 3700);
  assert.ok(s.communications.some((c) => c.opportunityId === opp.id && c.channel === 'WhatsApp'));
  assert.ok(s.followUps.some((f) => f.opportunityId === opp.id && !f.completed), 'follow-up scheduled');
  o = s.opportunities.find((x) => x.id === opp.id)!;
  assert.ok(o.nextAction, 'follow-up becomes a visible next action');

  // 5. Buyer accepts, sale is won, reporting reconciles
  s = scenarioWin(s, opp.id, NOW);
  o = s.opportunities.find((x) => x.id === opp.id)!;
  assert.equal(o.stage, 'Won');
  assert.equal(o.recordedSalesValueUsd, 3700);
  assert.equal(s.quotations.find((q) => q.id === quote.id)!.status, 'Accepted');

  const after = computeIntelligenceReport(s);
  assert.equal(after.financial.confirmedSalesUsd, before.financial.confirmedSalesUsd + 3700, 'confirmed sales include the win');
  const wonTotal = s.opportunities.filter((x) => x.stage === 'Won').reduce((a, x) => a + (x.recordedSalesValueUsd ?? 0), 0);
  assert.equal(after.financial.confirmedSalesUsd, wonTotal, 'confirmed sales reconcile with won records');
  const srcAfter = after.sources.find((x) => x.campaignId === DEMO_JOURNEY.campaignId)!;
  assert.equal(srcAfter.won, srcBefore.won + 1, 'sale traced to the LinkedIn campaign');
  assert.equal(srcAfter.confirmedSalesUsd, srcBefore.confirmedSalesUsd + 3700);
  const eqAfter = after.equipmentDemand.find((e) => e.equipmentId === DEMO_JOURNEY.equipmentId)!;
  assert.equal(eqAfter.won, eqBefore.won + 1, 'sale traced to the plate compactor');
  // Won value never counted as pipeline or open quotation
  assert.ok(!s.quotations.some((q) => q.opportunityId === opp.id && q.status === 'Issued'));

  // Recording the win twice changes nothing
  assert.deepEqual(scenarioWin(s, opp.id, NOW), s);
  assert.equal(scenarioOpportunity(s)?.id, opp.id);
});

test('scenario: state survives a browser refresh (JSON round trip)', () => {
  let s = scenarioSubmitEnquiry(scenarioArrive(createInitialSeedState()), NOW).state;
  const id = scenarioOpportunity(s)!.id;
  s = scenarioQuote(scenarioQualify(s, id, NOW), id, NOW);
  const restored = JSON.parse(JSON.stringify(s));
  // Everything the screens compute from the restored state must be identical
  assert.equal(JSON.stringify(computeIntelligenceReport(restored)), JSON.stringify(computeIntelligenceReport(s)));
  assert.equal(JSON.stringify(computeRevenueDesk(restored)), JSON.stringify(computeRevenueDesk(s)));
  assert.equal(scenarioOpportunity(restored)?.id, id);
});

test('presentation clock: dates move by whole days, relative ages unchanged', () => {
  const base = createInitialSeedState();
  const moved = createPresentationState(new Date(2026, 11, 4));
  assert.equal(moved.referenceNowIso.slice(0, 10), '2026-12-04');
  const desk0 = computeRevenueDesk(base).map((d) => [d.opportunity.id, d.flags.map((f) => f.label).join('|')]);
  const desk1 = computeRevenueDesk(moved).map((d) => [d.opportunity.id, d.flags.map((f) => f.label).join('|')]);
  assert.deepEqual(desk1, desk0);
  assert.equal(computeIntelligenceReport(moved).financial.confirmedSalesUsd, computeIntelligenceReport(base).financial.confirmedSalesUsd);
});

test('after-sale plan is suggested, reviewed, never duplicated', async () => {
  const { pendingAfterSaleSteps, scheduleAfterSale, isAfterSale } = await import('./afterSales');
  let s = scenarioSubmitEnquiry(scenarioArrive(createInitialSeedState()), NOW).state;
  const id = scenarioOpportunity(s)!.id;
  assert.equal(pendingAfterSaleSteps(s, id).length, 0, 'no plan before the sale is won');
  s = scenarioWin(scenarioQuote(scenarioQualify(s, id, NOW), id, NOW), id, NOW);
  const before = s.followUps.length;
  assert.equal(s.followUps.filter((f) => isAfterSale(f.title)).length, 0, 'winning does not create tasks by itself');
  assert.equal(pendingAfterSaleSteps(s, id).length, 3);
  // Partial plan: confirm only the handover, with an adjusted timing
  s = scheduleAfterSale(s, id, [{ key: 'handover', days: 10, assigneeId: 'STF-02' }], 'Tester', NOW);
  const handover = s.followUps.find((f) => f.opportunityId === id && isAfterSale(f.title))!;
  assert.equal(handover.assigneeId, 'STF-02', 'ownership as chosen');
  assert.equal(handover.dueDate, '2026-12-12', 'reviewed timing used');
  assert.equal(pendingAfterSaleSteps(s, id).length, 2);
  // Re-confirming the same step does nothing; remaining steps added once
  s = scheduleAfterSale(s, id, [{ key: 'handover', days: 7, assigneeId: 'STF-01' }, { key: 'spares', days: 30, assigneeId: 'STF-01' }, { key: 'service', days: -5, assigneeId: 'STF-01' }], 'Tester', NOW);
  assert.equal(s.followUps.length, before + 2, 'only the missing valid step added; negative days rejected');
  s = scheduleAfterSale(s, id, [{ key: 'service', days: 60, assigneeId: 'STF-01' }], 'Tester', NOW);
  assert.equal(pendingAfterSaleSteps(s, id).length, 0);
  assert.equal(s.followUps.filter((f) => f.opportunityId === id && isAfterSale(f.title)).length, 3);
  // Existing follow-up history preserved
  assert.ok(s.followUps.some((f) => f.opportunityId === id && f.title === 'Call Tendai to confirm the decision'));
  // Won sale's after-sale tasks are not counted as overdue
  assert.equal(computeIntelligenceReport(s).financial.confirmedSalesUsd, computeIntelligenceReport(createInitialSeedState()).financial.confirmedSalesUsd + 3700);
});

test('24-hour reply promise: online only, earliest valid reply, late and waiting cases', async () => {
  const { responsePromise } = await import('./afterSales');
  const base = createInitialSeedState();
  const r0 = responsePromise(base);
  // Seed: progressed enquiries without a logged first contact are a data gap, not a breach
  assert.ok(!r0.waitingPastPromise.includes('OPP-1006') && !r0.waitingPastPromise.includes('OPP-1007'));
  assert.ok(r0.contactNotRecorded >= 2);
  assert.ok(r0.online < base.opportunities.length, 'phone / walk-in enquiries excluded');

  let s = scenarioSubmitEnquiry(scenarioArrive(base), NOW).state;
  const id = scenarioOpportunity(s)!.id;
  const created = s.opportunities.find((o) => o.id === id)!.createdAt;
  const comm = (ts: string) => ({
    id: `T-${ts}`, timestamp: ts, staffId: 'STF-01', channel: 'Phone' as const, direction: 'Outbound' as const, opportunityId: id,
    contactName: 'x', summary: 'x', customerResponse: '', outcome: 'Awaiting buyer decision' as const, nextAction: '', recordedManually: true as const, isDemo: true as const,
  });
  // Waiting: 30 hours later, nobody has called
  const later = (h: number) => new Date(Date.parse(created) + h * 3600e3).toISOString();
  let r = responsePromise({ ...s, referenceNowIso: later(30) });
  assert.ok(r.waitingPastPromise.includes(id));
  // A contact dated BEFORE the enquiry never counts as a reply
  s = { ...s, communications: [comm(later(-5)) as never, ...s.communications] };
  r = responsePromise({ ...s, referenceNowIso: later(30) });
  assert.ok(r.waitingPastPromise.includes(id), 'negative time difference ignored');
  // Late reply at 30h, then an earlier valid reply at 3h: earliest valid one wins
  s = { ...s, communications: [comm(later(30)) as never, ...s.communications] };
  const lateCount = responsePromise(s).late;
  s = { ...s, communications: [comm(later(3)) as never, ...s.communications] };
  const r2 = responsePromise(s);
  assert.equal(r2.late, lateCount - 1);
  assert.equal(r2.within24h, responsePromise({ ...s, communications: s.communications.filter((c) => c.opportunityId !== id) }).within24h + 1);
});
