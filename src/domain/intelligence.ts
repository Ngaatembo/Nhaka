import { InternalSection, OpportunityStage, SystemState } from './types';

export interface SourceAttributionMetric {
  source: string;
  enquiries: number;
  qualified: number;
  won: number;
  lost: number;
  recordedSalesUsd: number;
}

export interface CampaignAttributionMetric {
  campaignId: string;
  campaignCode: string;
  campaignName: string;
  channel: string;
  integrationType: string;
  prospectsCount: number;
  enquiriesCount: number;
  progressionRatePct: number | null;
  qualifiedCount: number;
  wonCount: number;
  quotedValueUsd: number;
  recordedSalesUsd: number;
}

export interface StageCountMetric {
  stage: OpportunityStage;
  count: number;
}

export interface StageTransitionMetric {
  label: string;
  sampleCount: number;
  avgDays: number | null;
}

export interface EquipmentDemandMetric {
  equipmentId: string;
  code: string;
  name: string;
  views: number;
  specInspections: number;
  comparisons: number;
  enquiriesCount: number;
  wonCount: number;
  recordedSalesUsd: number;
  purchaseInterest: number;
  hireInterest: number;
  specialOrderInterest: number;
  dominantIntent: 'Purchase' | 'Hire Enquiry' | 'Special Order';
  viewToEnquiryRatePct: number;
}

export interface CommercialInsight {
  id: string;
  kind: 'working' | 'needs_work';
  title: string;
  detail: string;
  actionLabel: string;
  targetSection: InternalSection;
  targetOpportunityId?: string;
}

export interface IntelligenceReport {
  totalEnquiries: number;
  qualifiedCount: number;
  qualificationRatePct: number;
  enquiriesBySource: SourceAttributionMetric[];
  enquiriesByCampaign: CampaignAttributionMetric[];
  opportunitiesByStage: StageCountMetric[];
  quotationsIssuedCount: number;
  totalQuotedValueUsd: number;
  activeQuotedValueUsd: number;
  totalFollowUps: number;
  completedFollowUps: number;
  openFollowUps: number;
  overdueFollowUps: number;
  followUpCompletionRatePct: number;
  wonCount: number;
  lostCount: number;
  activePipelineCount: number;
  recordedSalesValueUsd: number;
  stageTransitions: StageTransitionMetric[];
  totalOutreachTouches: number;
  totalEquipmentViews: number;
  totalComparisons: number;
  viewToEnquiryRatePct: number;
  equipmentDemand: EquipmentDemandMetric[];
  whatsWorking: CommercialInsight[];
  needsWork: CommercialInsight[];
}

export const ALL_STAGES: OpportunityStage[] = [
  'New Enquiry',
  'Assigned',
  'Qualified',
  'Technical Assessment',
  'Quotation Issued',
  'Follow-up',
  'Won',
  'Lost',
];

export function isFollowUpOverdue(
  dueDate: string,
  completed: boolean,
  referenceDateStr: string
): boolean {
  if (completed) return false;
  return dueDate < referenceDateStr;
}

function diffDaysBetween(isoA?: string, isoB?: string): number | null {
  if (!isoA || !isoB) return null;
  const a = Date.parse(isoA);
  const b = Date.parse(isoB);
  if (Number.isNaN(a) || Number.isNaN(b) || b < a) return null;
  return (b - a) / (1000 * 60 * 60 * 24);
}

function computeAvgTransition(
  state: SystemState,
  fromStage: OpportunityStage,
  toStage: OpportunityStage,
  label: string
): StageTransitionMetric {
  const durations: number[] = [];
  for (const opp of state.opportunities) {
    const days = diffDaysBetween(
      opp.stageTimestamps[fromStage],
      opp.stageTimestamps[toStage]
    );
    if (days !== null) durations.push(days);
  }
  if (durations.length === 0) {
    return { label, sampleCount: 0, avgDays: null };
  }
  const sum = durations.reduce((acc, d) => acc + d, 0);
  return {
    label,
    sampleCount: durations.length,
    avgDays: Math.round((sum / durations.length) * 10) / 10,
  };
}

export function computeIntelligenceReport(state: SystemState): IntelligenceReport {
  const referenceDateStr = state.referenceNowIso.slice(0, 10);
  const totalEnquiries = state.opportunities.length;
  const qualifiedCount = state.opportunities.filter(
    (o) => o.qualificationStatus === 'Qualified'
  ).length;
  const qualificationRatePct =
    totalEnquiries > 0 ? Math.round((qualifiedCount / totalEnquiries) * 100) : 0;

  // Enquiries by source
  const sourceMap = new Map<string, SourceAttributionMetric>();
  for (const opp of state.opportunities) {
    const src = opp.attribution.source;
    const existing = sourceMap.get(src) ?? {
      source: src,
      enquiries: 0,
      qualified: 0,
      won: 0,
      lost: 0,
      recordedSalesUsd: 0,
    };
    existing.enquiries += 1;
    if (opp.qualificationStatus === 'Qualified') existing.qualified += 1;
    if (opp.stage === 'Won') {
      existing.won += 1;
      existing.recordedSalesUsd += opp.recordedSalesValueUsd ?? 0;
    }
    if (opp.stage === 'Lost') existing.lost += 1;
    sourceMap.set(src, existing);
  }
  const enquiriesBySource = Array.from(sourceMap.values()).sort(
    (a, b) => b.enquiries - a.enquiries
  );

  // Enquiries by campaign
  const enquiriesByCampaign: CampaignAttributionMetric[] = state.campaigns.map((cmp) => {
    const cmpProspects = state.prospects.filter((p) => p.campaignId === cmp.id);
    const cmpOpps = state.opportunities.filter(
      (o) => o.attribution.campaignId === cmp.id
    );
    const cmpOppIds = new Set(cmpOpps.map((o) => o.id));
    const cmpQuotes = state.quotations.filter(
      (q) => cmpOppIds.has(q.opportunityId) && q.status !== 'Draft'
    );
    const quotedValueUsd = cmpQuotes.reduce((acc, q) => acc + q.totalValueUsd, 0);
    const wonOpps = cmpOpps.filter((o) => o.stage === 'Won');
    const recordedSalesUsd = wonOpps.reduce(
      (acc, o) => acc + (o.recordedSalesValueUsd ?? 0),
      0
    );

    const prospectsWithEnquiry = cmpProspects.filter(
      (p) => p.linkedOpportunityIds.length > 0 || p.outreachStatus === 'Enquiry Submitted'
    ).length;

    return {
      campaignId: cmp.id,
      campaignCode: cmp.code,
      campaignName: cmp.name,
      channel: cmp.channel,
      integrationType: cmp.integrationType,
      prospectsCount: cmpProspects.length,
      enquiriesCount: cmpOpps.length,
      progressionRatePct:
        cmpProspects.length > 0
          ? Math.round((prospectsWithEnquiry / cmpProspects.length) * 100)
          : null,
      qualifiedCount: cmpOpps.filter((o) => o.qualificationStatus === 'Qualified').length,
      wonCount: wonOpps.length,
      quotedValueUsd,
      recordedSalesUsd,
    };
  });

  // Opportunities by stage
  const opportunitiesByStage: StageCountMetric[] = ALL_STAGES.map((stage) => ({
    stage,
    count: state.opportunities.filter((o) => o.stage === stage).length,
  }));

  // Quotations reconciled
  const issuedQuotes = state.quotations.filter((q) => q.status !== 'Draft');
  const quotationsIssuedCount = issuedQuotes.length;
  const totalQuotedValueUsd = issuedQuotes.reduce((acc, q) => acc + q.totalValueUsd, 0);
  const activeQuotedValueUsd = issuedQuotes
    .filter((q) => q.status === 'Issued' || q.status === 'Revised')
    .reduce((acc, q) => acc + q.totalValueUsd, 0);

  // Follow-ups reconciled
  const totalFollowUps = state.followUps.length;
  const completedFollowUps = state.followUps.filter((f) => f.completed).length;
  const openFollowUps = totalFollowUps - completedFollowUps;
  const overdueTasks = state.followUps.filter((f) =>
    isFollowUpOverdue(f.dueDate, f.completed, referenceDateStr)
  );
  const overdueFollowUps = overdueTasks.length;
  const followUpCompletionRatePct =
    totalFollowUps > 0 ? Math.round((completedFollowUps / totalFollowUps) * 100) : 0;

  // Outcomes reconciled
  const wonOpps = state.opportunities.filter((o) => o.stage === 'Won');
  const lostOpps = state.opportunities.filter((o) => o.stage === 'Lost');
  const wonCount = wonOpps.length;
  const lostCount = lostOpps.length;
  const activePipelineCount = totalEnquiries - wonCount - lostCount;
  const recordedSalesValueUsd = wonOpps.reduce(
    (acc, o) => acc + (o.recordedSalesValueUsd ?? 0),
    0
  );

  const stageTransitions: StageTransitionMetric[] = [
    computeAvgTransition(state, 'New Enquiry', 'Qualified', 'Enquiry → Qualified'),
    computeAvgTransition(state, 'Qualified', 'Quotation Issued', 'Qualified → Quotation Issued'),
    computeAvgTransition(state, 'Quotation Issued', 'Won', 'Quotation Issued → Won'),
  ];

  // Equipment Demand & Buyer Interest
  const equipmentDemand: EquipmentDemandMetric[] = state.equipment
    .map((eq) => {
      const eng = state.equipmentEngagement.find((e) => e.equipmentId === eq.id);
      const eqOpps = state.opportunities.filter((o) => o.equipmentId === eq.id);
      const eqWon = eqOpps.filter((o) => o.stage === 'Won');
      const views = eng?.views ?? 0;
      const purchaseInterest = eng?.purchaseInterest ?? 0;
      const hireInterest = eng?.hireInterest ?? 0;
      const specialOrderInterest = eng?.specialOrderInterest ?? 0;

      let dominantIntent: 'Purchase' | 'Hire Enquiry' | 'Special Order' = 'Purchase';
      if (hireInterest > purchaseInterest && hireInterest >= specialOrderInterest) {
        dominantIntent = 'Hire Enquiry';
      } else if (
        specialOrderInterest > purchaseInterest &&
        specialOrderInterest > hireInterest
      ) {
        dominantIntent = 'Special Order';
      }

      return {
        equipmentId: eq.id,
        code: eq.code,
        name: eq.name,
        views,
        specInspections: eng?.specInspections ?? 0,
        comparisons: eng?.comparisons ?? 0,
        enquiriesCount: eqOpps.length,
        wonCount: eqWon.length,
        recordedSalesUsd: eqWon.reduce(
          (sum, o) => sum + (o.recordedSalesValueUsd ?? 0),
          0
        ),
        purchaseInterest,
        hireInterest,
        specialOrderInterest,
        dominantIntent,
        viewToEnquiryRatePct:
          views > 0 ? Math.round((eqOpps.length / views) * 100) : 0,
      };
    })
    .sort((a, b) => b.views - a.views);

  const totalEquipmentViews = equipmentDemand.reduce((acc, e) => acc + e.views, 0);
  const totalComparisons = equipmentDemand.reduce((acc, e) => acc + e.comparisons, 0);
  const totalOutreachTouches = state.campaigns.reduce(
    (acc, c) => acc + c.outreachTouches,
    0
  );
  const viewToEnquiryRatePct =
    totalEquipmentViews > 0
      ? Math.round((totalEnquiries / totalEquipmentViews) * 100)
      : 0;

  // Dynamic "What's Working" vs "What Needs Work" Insights
  const whatsWorking: CommercialInsight[] = [];
  const needsWork: CommercialInsight[] = [];

  const topCampaign = [...enquiriesByCampaign].sort(
    (a, b) => b.recordedSalesUsd - a.recordedSalesUsd || b.enquiriesCount - a.enquiriesCount
  )[0];
  if (topCampaign && topCampaign.enquiriesCount > 0) {
    whatsWorking.push({
      id: 'ins-top-cmp',
      kind: 'working',
      title: `${topCampaign.campaignCode} is driving the highest return`,
      detail: `${topCampaign.enquiriesCount} enquiries and $${topCampaign.recordedSalesUsd.toLocaleString()} USD won from ${topCampaign.channel}.`,
      actionLabel: 'Inspect Campaign',
      targetSection: 'campaigns',
    });
  }

  const topEquipment = equipmentDemand[0];
  if (topEquipment && topEquipment.views > 0) {
    whatsWorking.push({
      id: 'ins-top-eq',
      kind: 'working',
      title: `${topEquipment.code} leads buyer demand (${topEquipment.views} views)`,
      detail: `${topEquipment.specInspections} technical spec checks and ${topEquipment.comparisons} comparisons; dominant intent is ${topEquipment.dominantIntent}.`,
      actionLabel: 'View Demand',
      targetSection: 'reports',
    });
  }

  if (qualificationRatePct >= 60) {
    whatsWorking.push({
      id: 'ins-qual-rate',
      kind: 'working',
      title: `Strong ${qualificationRatePct}% enquiry qualification rate`,
      detail: `${qualifiedCount} of ${totalEnquiries} inbound contractor enquiries matched real project requirements.`,
      actionLabel: 'View Pipeline',
      targetSection: 'opportunities',
    });
  }

  const unassignedEnquiries = state.opportunities.filter((o) => !o.ownerId);
  if (unassignedEnquiries.length > 0) {
    needsWork.push({
      id: 'ins-unassigned',
      kind: 'needs_work',
      title: `${unassignedEnquiries.length} inbound enquir${
        unassignedEnquiries.length === 1 ? 'y has' : 'ies have'
      } no assigned specialist`,
      detail: `${unassignedEnquiries[0].companyName} (${unassignedEnquiries[0].refCode}) is waiting for initial owner assignment.`,
      actionLabel: 'Assign Now',
      targetSection: 'opportunity_detail',
      targetOpportunityId: unassignedEnquiries[0].id,
    });
  }

  if (overdueFollowUps > 0) {
    const firstOverdue = overdueTasks[0];
    needsWork.push({
      id: 'ins-overdue',
      kind: 'needs_work',
      title: `${overdueFollowUps} overdue follow-up task${
        overdueFollowUps === 1 ? '' : 's'
      } risking deal momentum`,
      detail: `${firstOverdue.title} (due ${firstOverdue.dueDate}) needs immediate sales follow-through.`,
      actionLabel: 'Clear Overdue',
      targetSection: 'followups',
    });
  }

  const unquotedTechnical = state.opportunities.filter(
    (o) =>
      o.stage === 'Technical Assessment' &&
      !state.quotations.some((q) => q.opportunityId === o.id)
  );
  if (unquotedTechnical.length > 0) {
    needsWork.push({
      id: 'ins-unquoted',
      kind: 'needs_work',
      title: `${unquotedTechnical.length} technically reviewed deal${
        unquotedTechnical.length === 1 ? '' : 's'
      } awaiting quotation`,
      detail: `${unquotedTechnical[0].companyName} is in Technical Assessment with no proposal issued yet.`,
      actionLabel: 'Issue Quote',
      targetSection: 'opportunity_detail',
      targetOpportunityId: unquotedTechnical[0].id,
    });
  }

  return {
    totalEnquiries,
    qualifiedCount,
    qualificationRatePct,
    enquiriesBySource,
    enquiriesByCampaign,
    opportunitiesByStage,
    quotationsIssuedCount,
    totalQuotedValueUsd,
    activeQuotedValueUsd,
    totalFollowUps,
    completedFollowUps,
    openFollowUps,
    overdueFollowUps,
    followUpCompletionRatePct,
    wonCount,
    lostCount,
    activePipelineCount,
    recordedSalesValueUsd,
    stageTransitions,
    totalOutreachTouches,
    totalEquipmentViews,
    totalComparisons,
    viewToEnquiryRatePct,
    equipmentDemand,
    whatsWorking,
    needsWork,
  };
}
