import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialSeedState } from './seedData';
import { computeIntelligenceReport, isFollowUpOverdue } from './intelligence';
import {
  assignOpportunityOwner,
  createFollowUp,
  recordEquipmentEngagement,
  recordOpportunityOutcome,
  recordQuotation,
  saveTechnicalAssessment,
  submitPublicEnquiry,
  toggleFollowUpComplete,
  updateOpportunityQualification,
  validateEnquiryInput,
} from './workflows';

test('validateEnquiryInput rejects missing required fields and accepts valid input', () => {
  const invalid = validateEnquiryInput({
    companyName: '',
    contactName: '',
    role: '',
    email: 'not-an-email',
    phone: '',
    city: '',
    application: '',
    quantity: 0,
    supplyPreference: 'Purchase',
    requirements: '',
    equipmentId: '',
  });
  assert.ok(invalid.companyName);
  assert.ok(invalid.contactName);
  assert.ok(invalid.email);
  assert.ok(invalid.phone);
  assert.ok(invalid.city);
  assert.ok(invalid.application);
  assert.ok(invalid.quantity);

  const valid = validateEnquiryInput({
    companyName: 'Mupfure Civil Works (Pvt) Ltd',
    contactName: 'Tendai Mupfure',
    role: 'Plant Manager',
    email: 't.mupfure@demo.invalid',
    phone: '+263 77 000 0101',
    city: 'Harare',
    application: 'Road sub-base compaction',
    quantity: 2,
    supplyPreference: 'Purchase',
    requirements: '95 kg forward plate compactor',
    equipmentId: 'EQ-PLATE-95',
  });
  assert.deepEqual(valid, {});
});

test('equipment engagement tracking reconciles buyer interest metrics and live feed', () => {
  let state = createInitialSeedState();
  const initialReport = computeIntelligenceReport(state);
  const initialCompactor = initialReport.equipmentDemand.find(
    (e) => e.equipmentId === 'EQ-PLATE-95'
  );
  assert.equal(initialCompactor?.views, 42);
  assert.equal(initialCompactor?.comparisons, 19);

  state = recordEquipmentEngagement(
    state,
    'EQ-PLATE-95',
    'Product View',
    'Visitor opened Plate Compactor technical sheet',
    'Hire Enquiry',
    '2026-12-02T11:10:00.000Z'
  );
  state = recordEquipmentEngagement(
    state,
    'EQ-PLATE-95',
    'Comparison Added',
    'Added Plate Compactor to comparison matrix',
    undefined,
    '2026-12-02T11:11:00.000Z'
  );

  const updatedReport = computeIntelligenceReport(state);
  const updatedCompactor = updatedReport.equipmentDemand.find(
    (e) => e.equipmentId === 'EQ-PLATE-95'
  );
  assert.equal(updatedCompactor?.views, 43);
  assert.equal(updatedCompactor?.comparisons, 20);
  assert.equal(updatedCompactor?.hireInterest, 9);
  assert.equal(state.engagementEvents[0].eventType, 'Comparison Added');
});

test('end-to-end journey reconciles acquisition attribution, sales ops, and intelligence reports', () => {
  let state = createInitialSeedState();
  const baseReport = computeIntelligenceReport(state);
  assert.equal(baseReport.totalEnquiries, 5);
  assert.equal(baseReport.wonCount, 1);
  assert.equal(baseReport.recordedSalesValueUsd, 3700);
  assert.equal(baseReport.overdueFollowUps, 2);
  assert.ok(baseReport.whatsWorking.length > 0);
  assert.ok(baseReport.needsWork.length > 0);

  // Step C-F: Buyer arrives from CMP-DEMO-01 and submits plate compactor enquiry
  const submission = submitPublicEnquiry(
    state,
    {
      companyName: 'Mupfure Civil Works (Pvt) Ltd (Demo)',
      contactName: 'Tendai Mupfure (Demo)',
      role: 'Plant & Procurement Manager',
      email: 't.mupfure@demo-contractor.invalid',
      phone: '+263 77 000 0101',
      city: 'Harare',
      application: 'Msasa access road sub-base compaction',
      quantity: 2,
      supplyPreference: 'Purchase',
      requirements: 'Need 2 forward plate compactors with service kit details.',
      equipmentId: 'EQ-PLATE-95',
    },
    state.activeAttribution,
    '2026-12-02T09:00:00.000Z'
  );
  state = submission.state;
  const oppId = submission.opportunity.id;
  assert.equal(submission.opportunity.attribution.campaignId, 'CMP-DEMO-01');
  assert.equal(submission.opportunity.attribution.source, 'Simulated Campaign Arrival');

  const linkedProspect = state.prospects.find((p) => p.id === 'PROS-001');
  assert.ok(linkedProspect?.linkedOpportunityIds.includes(oppId));
  assert.equal(linkedProspect?.outreachStatus, 'Enquiry Submitted');

  // Step G: Staff assignment
  state = assignOpportunityOwner(state, oppId, 'STF-01', 'M. Sibanda (Demo)', '2026-12-02T09:30:00.000Z');
  assert.equal(state.opportunities.find((o) => o.id === oppId)?.stage, 'Assigned');

  // Step H: Qualification & technical assessment
  state = updateOpportunityQualification(
    state,
    oppId,
    'Qualified',
    'Confirmed active roadworks contract in Msasa.',
    'R. Chidziva (Demo)',
    '2026-12-02T10:00:00.000Z'
  );
  state = saveTechnicalAssessment(
    state,
    oppId,
    'Recommended 95 kg forward plate compactor for 200 mm crusher-run lifts.',
    {
      siteTerrainReviewed: true,
      dutyCycleConfirmed: true,
      powertrainPreferenceConfirmed: true,
      sparesAndServiceChecked: true,
    },
    'R. Chidziva (Demo)',
    '2026-12-02T10:20:00.000Z'
  );
  assert.equal(state.opportunities.find((o) => o.id === oppId)?.stage, 'Technical Assessment');

  // Step I: Record quotation
  const quoteResult = recordQuotation(
    state,
    {
      opportunityId: oppId,
      unitPriceUsd: 1900,
      quantity: 2,
      validUntil: '2026-12-20',
      status: 'Issued',
      notes: 'Illustrative demo quote for 2 plate compactors.',
    },
    'R. Chidziva (Demo)',
    '2026-12-02T10:40:00.000Z'
  );
  state = quoteResult.state;
  assert.equal(quoteResult.quotation.totalValueUsd, 3800);
  assert.equal(state.opportunities.find((o) => o.id === oppId)?.stage, 'Quotation Issued');

  // Step J: Create and complete follow-up
  const followUpRes = createFollowUp(
    state,
    {
      opportunityId: oppId,
      title: 'Confirm Msasa delivery schedule',
      type: 'Quote Review',
      dueDate: '2026-12-03',
      assigneeId: 'STF-01',
      notes: 'Call Tendai before noon.',
    },
    'R. Chidziva (Demo)',
    '2026-12-02T10:45:00.000Z'
  );
  state = followUpRes.state;
  assert.equal(state.opportunities.find((o) => o.id === oppId)?.stage, 'Follow-up');
  state = toggleFollowUpComplete(state, followUpRes.followUp.id, 'R. Chidziva (Demo)', '2026-12-02T10:50:00.000Z');
  assert.equal(state.followUps.find((f) => f.id === followUpRes.followUp.id)?.completed, true);

  // Step K: Record Won outcome
  state = recordOpportunityOutcome(
    state,
    oppId,
    'Won',
    'Won — Technical suitability and spare parts support confirmed',
    3800,
    'R. Chidziva (Demo)',
    '2026-12-02T11:00:00.000Z'
  );

  // Step L: Verify full reconciliation in Management Intelligence report
  const finalReport = computeIntelligenceReport(state);
  assert.equal(finalReport.totalEnquiries, 6);
  assert.equal(finalReport.qualifiedCount, 5);
  assert.equal(finalReport.wonCount, 2);
  assert.equal(finalReport.recordedSalesValueUsd, 7500);
  assert.equal(finalReport.quotationsIssuedCount, 4);
  assert.equal(finalReport.totalQuotedValueUsd, 3700 + 4860 + 6400 + 3800);
  assert.equal(finalReport.completedFollowUps, 2);

  const cmp1 = finalReport.enquiriesByCampaign.find((c) => c.campaignId === 'CMP-DEMO-01');
  assert.equal(cmp1?.enquiriesCount, 3);
  assert.equal(cmp1?.wonCount, 2);
  assert.equal(cmp1?.recordedSalesUsd, 7500);
  assert.equal(cmp1?.progressionRatePct, 100);
});

test('isFollowUpOverdue accurately checks date boundaries', () => {
  assert.equal(isFollowUpOverdue('2026-12-01', false, '2026-12-02'), true);
  assert.equal(isFollowUpOverdue('2026-12-02', false, '2026-12-02'), false);
  assert.equal(isFollowUpOverdue('2026-12-01', true, '2026-12-02'), false);
});
