import {
  ActivityLogEntry,
  AttributionContext,
  Campaign,
  EngagementEvent,
  EngagementEventType,
  FollowUpTask,
  FollowUpType,
  IntegrationType,
  Opportunity,
  OpportunityStage,
  Prospect,
  QualificationStatus,
  QuotationRecord,
  QuotationStatus,
  SystemState,
  TechnicalChecklist,
} from './types';

export interface EnquirySubmissionInput {
  companyName: string;
  contactName: string;
  role: string;
  email: string;
  phone: string;
  city: string;
  application: string;
  quantity: number;
  supplyPreference: 'Purchase' | 'Hire Enquiry' | 'Special Order';
  requirements: string;
  equipmentId: string;
}

export interface ValidationErrors {
  [field: string]: string;
}

export function validateEnquiryInput(input: EnquirySubmissionInput): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!input.companyName.trim()) errors.companyName = 'Company or organisation name is required.';
  if (!input.contactName.trim()) errors.contactName = 'Contact full name is required.';
  if (!input.email.trim() || !input.email.includes('@')) {
    errors.email = 'Valid business email address is required.';
  }
  if (!input.phone.trim()) errors.phone = 'Contact phone number is required.';
  if (!input.city.trim()) errors.city = 'Site city or province is required.';
  if (!input.application.trim()) errors.application = 'Intended site application is required.';
  if (!Number.isFinite(input.quantity) || input.quantity < 1) {
    errors.quantity = 'Quantity must be at least 1 unit.';
  }
  if (!input.equipmentId.trim()) errors.equipmentId = 'Please select a demonstration equipment item.';
  return errors;
}

function nextId(prefix: string, existingCount: number): string {
  return `${prefix}-${1000 + existingCount + 1}`;
}

export function recordEquipmentEngagement(
  state: SystemState,
  equipmentId: string,
  eventType: EngagementEventType,
  detail: string,
  supplyFocus?: 'Purchase' | 'Hire Enquiry' | 'Special Order',
  nowIso: string = state.referenceNowIso
): SystemState {
  const eq = state.equipment.find((e) => e.id === equipmentId);
  if (!eq) return state;

  const existingRow = state.equipmentEngagement.find((e) => e.equipmentId === equipmentId);
  const updatedEngagement = existingRow
    ? state.equipmentEngagement.map((row) => {
        if (row.equipmentId !== equipmentId) return row;
        return {
          ...row,
          views: row.views + (eventType === 'Product View' ? 1 : 0),
          specInspections: row.specInspections + (eventType === 'Spec Inspection' ? 1 : 0),
          comparisons: row.comparisons + (eventType === 'Comparison Added' ? 1 : 0),
          purchaseInterest:
            row.purchaseInterest + (supplyFocus === 'Purchase' ? 1 : 0),
          hireInterest:
            row.hireInterest + (supplyFocus === 'Hire Enquiry' ? 1 : 0),
          specialOrderInterest:
            row.specialOrderInterest + (supplyFocus === 'Special Order' ? 1 : 0),
          lastActivityAt: nowIso,
        };
      })
    : [
        ...state.equipmentEngagement,
        {
          equipmentId,
          views: eventType === 'Product View' ? 1 : 0,
          specInspections: eventType === 'Spec Inspection' ? 1 : 0,
          comparisons: eventType === 'Comparison Added' ? 1 : 0,
          purchaseInterest: supplyFocus === 'Purchase' ? 1 : 0,
          hireInterest: supplyFocus === 'Hire Enquiry' ? 1 : 0,
          specialOrderInterest: supplyFocus === 'Special Order' ? 1 : 0,
          lastActivityAt: nowIso,
        },
      ];

  const newEvent: EngagementEvent = {
    id: `ENG-${state.engagementEvents.length + 1}`,
    timestamp: nowIso,
    equipmentId,
    equipmentName: eq.name,
    eventType,
    campaignCode: state.activeAttribution.campaignCode,
    detail,
  };

  return {
    ...state,
    equipmentEngagement: updatedEngagement,
    engagementEvents: [newEvent, ...state.engagementEvents].slice(0, 30),
  };
}

export function submitPublicEnquiry(
  state: SystemState,
  input: EnquirySubmissionInput,
  attributionOverride?: AttributionContext,
  nowIso: string = state.referenceNowIso
): { state: SystemState; opportunity: Opportunity } {
  const eq = state.equipment.find((e) => e.id === input.equipmentId) ?? state.equipment[0];
  const attribution = attributionOverride ?? state.activeAttribution;
  const oppNum = 1000 + state.opportunities.length + 1;
  const oppId = `OPP-${oppNum}`;
  const refCode = `ENQ-DEMO-${oppNum}`;

  const newOpp: Opportunity = {
    id: oppId,
    refCode,
    createdAt: nowIso,
    updatedAt: nowIso,
    stage: 'New Enquiry',
    stageTimestamps: {
      'New Enquiry': nowIso,
    },
    companyName: input.companyName.trim(),
    contactName: input.contactName.trim(),
    role: input.role.trim() || 'Procurement Contact',
    email: input.email.trim(),
    phone: input.phone.trim(),
    city: input.city.trim(),
    application: input.application.trim(),
    quantity: Math.max(1, Math.floor(input.quantity)),
    supplyPreference: input.supplyPreference,
    requirements: input.requirements.trim() || 'Standard technical consultation requested.',
    equipmentId: eq.id,
    equipmentName: eq.name,
    attribution: { ...attribution },
    ownerId: null,
    qualificationStatus: 'Pending Review',
    qualificationNotes: '',
    technicalAssessmentNotes: '',
    technicalChecklist: {
      siteTerrainReviewed: false,
      dutyCycleConfirmed: false,
      powertrainPreferenceConfirmed: false,
      sparesAndServiceChecked: false,
    },
    isDemo: true,
  };

  const attributionActivity: ActivityLogEntry = {
    id: `ACT-${state.activities.length + 1}`,
    opportunityId: oppId,
    timestamp: nowIso,
    actor: 'Attribution Engine (Demo)',
    category: 'Attribution',
    summary: `Enquiry ${refCode} submitted via ${attribution.campaignCode} (${attribution.channel})`,
    detail: `Source: ${attribution.source} · Mode: ${attribution.arrivalMode}`,
  };

  const updatedProspects = attribution.prospectId
    ? state.prospects.map((p) =>
        p.id === attribution.prospectId
          ? {
              ...p,
              outreachStatus: 'Enquiry Submitted' as const,
              linkedOpportunityIds: [...p.linkedOpportunityIds, oppId],
            }
          : p
      )
    : state.prospects;

  const stateWithOpp: SystemState = {
    ...state,
    opportunities: [newOpp, ...state.opportunities],
    prospects: updatedProspects,
    activities: [attributionActivity, ...state.activities],
  };

  const finalState = recordEquipmentEngagement(
    stateWithOpp,
    eq.id,
    'Enquiry Submitted',
    `${newOpp.companyName} requested ${newOpp.quantity} unit(s) (${newOpp.supplyPreference})`,
    input.supplyPreference,
    nowIso
  );

  return {
    opportunity: newOpp,
    state: finalState,
  };
}

export function assignOpportunityOwner(
  state: SystemState,
  opportunityId: string,
  ownerId: string,
  actorName: string,
  nowIso: string = state.referenceNowIso
): SystemState {
  const staff = state.staff.find((s) => s.id === ownerId);
  if (!staff) return state;

  const opportunities = state.opportunities.map((opp) => {
    if (opp.id !== opportunityId) return opp;
    const nextStage: OpportunityStage = opp.stage === 'New Enquiry' ? 'Assigned' : opp.stage;
    return {
      ...opp,
      ownerId,
      stage: nextStage,
      updatedAt: nowIso,
      stageTimestamps: {
        ...opp.stageTimestamps,
        ...(nextStage === 'Assigned' && !opp.stageTimestamps.Assigned ? { Assigned: nowIso } : {}),
      },
    };
  });

  const activity: ActivityLogEntry = {
    id: `ACT-${state.activities.length + 1}`,
    opportunityId,
    timestamp: nowIso,
    actor: actorName,
    category: 'Assignment',
    summary: `Assigned ownership to ${staff.name}`,
  };

  return {
    ...state,
    opportunities,
    activities: [activity, ...state.activities],
  };
}

export function updateOpportunityQualification(
  state: SystemState,
  opportunityId: string,
  qualificationStatus: QualificationStatus,
  qualificationNotes: string,
  actorName: string,
  nowIso: string = state.referenceNowIso
): SystemState {
  const opportunities = state.opportunities.map((opp) => {
    if (opp.id !== opportunityId) return opp;
    let nextStage = opp.stage;
    if (
      qualificationStatus === 'Qualified' &&
      (opp.stage === 'New Enquiry' || opp.stage === 'Assigned')
    ) {
      nextStage = 'Qualified';
    }
    return {
      ...opp,
      qualificationStatus,
      qualificationNotes,
      stage: nextStage,
      updatedAt: nowIso,
      stageTimestamps: {
        ...opp.stageTimestamps,
        ...(nextStage === 'Qualified' && !opp.stageTimestamps.Qualified ? { Qualified: nowIso } : {}),
      },
    };
  });

  const activity: ActivityLogEntry = {
    id: `ACT-${state.activities.length + 1}`,
    opportunityId,
    timestamp: nowIso,
    actor: actorName,
    category: 'Qualification',
    summary: `Updated qualification status to ${qualificationStatus}`,
    detail: qualificationNotes.trim() || undefined,
  };

  return {
    ...state,
    opportunities,
    activities: [activity, ...state.activities],
  };
}

export function saveTechnicalAssessment(
  state: SystemState,
  opportunityId: string,
  technicalAssessmentNotes: string,
  technicalChecklist: TechnicalChecklist,
  actorName: string,
  nowIso: string = state.referenceNowIso
): SystemState {
  const opportunities = state.opportunities.map((opp) => {
    if (opp.id !== opportunityId) return opp;
    const shouldAdvance =
      opp.stage === 'New Enquiry' || opp.stage === 'Assigned' || opp.stage === 'Qualified';
    const nextStage: OpportunityStage = shouldAdvance ? 'Technical Assessment' : opp.stage;
    return {
      ...opp,
      technicalAssessmentNotes,
      technicalChecklist,
      stage: nextStage,
      updatedAt: nowIso,
      stageTimestamps: {
        ...opp.stageTimestamps,
        ...(nextStage === 'Technical Assessment' && !opp.stageTimestamps['Technical Assessment']
          ? { 'Technical Assessment': nowIso }
          : {}),
      },
    };
  });

  const checkedCount = Object.values(technicalChecklist).filter(Boolean).length;
  const activity: ActivityLogEntry = {
    id: `ACT-${state.activities.length + 1}`,
    opportunityId,
    timestamp: nowIso,
    actor: actorName,
    category: 'Technical',
    summary: `Recorded technical assessment (${checkedCount}/4 checks complete)`,
    detail: technicalAssessmentNotes.trim() || undefined,
  };

  return {
    ...state,
    opportunities,
    activities: [activity, ...state.activities],
  };
}

export interface RecordQuotationInput {
  opportunityId: string;
  unitPriceUsd: number;
  quantity: number;
  validUntil: string;
  status: QuotationStatus;
  notes: string;
}

export function recordQuotation(
  state: SystemState,
  input: RecordQuotationInput,
  actorName: string,
  nowIso: string = state.referenceNowIso
): { state: SystemState; quotation: QuotationRecord } {
  const opp = state.opportunities.find((o) => o.id === input.opportunityId);
  if (!opp) {
    throw new Error(`Opportunity ${input.opportunityId} not found`);
  }

  const num = state.quotations.length + 45;
  const quoteRef = `QT-DEMO-2026-0${num}`;
  const totalValueUsd = Math.round(input.unitPriceUsd * input.quantity * 100) / 100;

  const quotation: QuotationRecord = {
    id: nextId('QUO', state.quotations.length),
    quoteRef,
    opportunityId: opp.id,
    equipmentId: opp.equipmentId,
    equipmentName: opp.equipmentName,
    quantity: input.quantity,
    unitPriceUsd: input.unitPriceUsd,
    totalValueUsd,
    issuedDate: nowIso.slice(0, 10),
    validUntil: input.validUntil,
    status: input.status,
    notes: input.notes.trim(),
    isDemo: true,
  };

  const opportunities = state.opportunities.map((o) => {
    if (o.id !== opp.id) return o;
    const isTerminal = o.stage === 'Won' || o.stage === 'Lost';
    const nextStage: OpportunityStage =
      !isTerminal && input.status !== 'Draft' ? 'Quotation Issued' : o.stage;
    return {
      ...o,
      stage: nextStage,
      updatedAt: nowIso,
      stageTimestamps: {
        ...o.stageTimestamps,
        ...(nextStage === 'Quotation Issued' && !o.stageTimestamps['Quotation Issued']
          ? { 'Quotation Issued': nowIso }
          : {}),
      },
    };
  });

  const activity: ActivityLogEntry = {
    id: `ACT-${state.activities.length + 1}`,
    opportunityId: opp.id,
    timestamp: nowIso,
    actor: actorName,
    category: 'Quotation',
    summary: `Recorded ${input.status.toLowerCase()} quotation ${quoteRef} ($${totalValueUsd.toLocaleString()} USD)`,
    detail: input.notes.trim() || undefined,
  };

  return {
    quotation,
    state: {
      ...state,
      quotations: [quotation, ...state.quotations],
      opportunities,
      activities: [activity, ...state.activities],
    },
  };
}

export function updateQuotationStatus(
  state: SystemState,
  quotationId: string,
  status: QuotationStatus,
  actorName: string,
  nowIso: string = state.referenceNowIso
): SystemState {
  const target = state.quotations.find((q) => q.id === quotationId);
  if (!target) return state;

  const quotations = state.quotations.map((q) =>
    q.id === quotationId ? { ...q, status } : q
  );

  const opportunities = state.opportunities.map((o) => {
    if (o.id !== target.opportunityId) return o;
    const isTerminal = o.stage === 'Won' || o.stage === 'Lost';
    const nextStage: OpportunityStage =
      !isTerminal && status === 'Issued' ? 'Quotation Issued' : o.stage;
    return {
      ...o,
      stage: nextStage,
      updatedAt: nowIso,
      stageTimestamps: {
        ...o.stageTimestamps,
        ...(nextStage === 'Quotation Issued' && !o.stageTimestamps['Quotation Issued']
          ? { 'Quotation Issued': nowIso }
          : {}),
      },
    };
  });

  const activity: ActivityLogEntry = {
    id: `ACT-${state.activities.length + 1}`,
    opportunityId: target.opportunityId,
    timestamp: nowIso,
    actor: actorName,
    category: 'Quotation',
    summary: `Updated quotation ${target.quoteRef} status to ${status}`,
  };

  return {
    ...state,
    quotations,
    opportunities,
    activities: [activity, ...state.activities],
  };
}

export interface CreateFollowUpInput {
  opportunityId: string;
  title: string;
  type: FollowUpType;
  dueDate: string;
  assigneeId: string;
  notes: string;
}

export function createFollowUp(
  state: SystemState,
  input: CreateFollowUpInput,
  actorName: string,
  nowIso: string = state.referenceNowIso
): { state: SystemState; followUp: FollowUpTask } {
  const followUp: FollowUpTask = {
    id: nextId('FUP', state.followUps.length),
    opportunityId: input.opportunityId,
    title: input.title.trim(),
    type: input.type,
    dueDate: input.dueDate,
    assigneeId: input.assigneeId,
    completed: false,
    notes: input.notes.trim(),
    isDemo: true,
  };

  const opportunities = state.opportunities.map((o) => {
    if (o.id !== input.opportunityId) return o;
    const canMoveToFollowUp = o.stage === 'Quotation Issued';
    const nextStage: OpportunityStage = canMoveToFollowUp ? 'Follow-up' : o.stage;
    return {
      ...o,
      stage: nextStage,
      updatedAt: nowIso,
      stageTimestamps: {
        ...o.stageTimestamps,
        ...(nextStage === 'Follow-up' && !o.stageTimestamps['Follow-up']
          ? { 'Follow-up': nowIso }
          : {}),
      },
    };
  });

  const activity: ActivityLogEntry = {
    id: `ACT-${state.activities.length + 1}`,
    opportunityId: input.opportunityId,
    timestamp: nowIso,
    actor: actorName,
    category: 'Follow-up',
    summary: `Scheduled ${input.type} follow-up: "${followUp.title}" (due ${input.dueDate})`,
  };

  return {
    followUp,
    state: {
      ...state,
      followUps: [followUp, ...state.followUps],
      opportunities,
      activities: [activity, ...state.activities],
    },
  };
}

export function toggleFollowUpComplete(
  state: SystemState,
  followUpId: string,
  actorName: string,
  nowIso: string = state.referenceNowIso
): SystemState {
  const target = state.followUps.find((f) => f.id === followUpId);
  if (!target) return state;

  const nextCompleted = !target.completed;
  const followUps = state.followUps.map((f) =>
    f.id === followUpId
      ? {
          ...f,
          completed: nextCompleted,
          completedAt: nextCompleted ? nowIso : undefined,
        }
      : f
  );

  const activity: ActivityLogEntry = {
    id: `ACT-${state.activities.length + 1}`,
    opportunityId: target.opportunityId,
    timestamp: nowIso,
    actor: actorName,
    category: 'Follow-up',
    summary: `${nextCompleted ? 'Completed' : 'Reopened'} follow-up: "${target.title}"`,
  };

  return {
    ...state,
    followUps,
    activities: [activity, ...state.activities],
  };
}

export function recordOpportunityOutcome(
  state: SystemState,
  opportunityId: string,
  outcome: 'Won' | 'Lost',
  outcomeReason: string,
  recordedSalesValueUsd: number | undefined,
  actorName: string,
  nowIso: string = state.referenceNowIso
): SystemState {
  const finalValue =
    outcome === 'Won' ? Math.max(0, recordedSalesValueUsd ?? 0) : undefined;

  const opportunities = state.opportunities.map((opp) => {
    if (opp.id !== opportunityId) return opp;
    return {
      ...opp,
      stage: outcome,
      outcomeReason: outcomeReason.trim(),
      recordedSalesValueUsd: finalValue,
      updatedAt: nowIso,
      stageTimestamps: {
        ...opp.stageTimestamps,
        [outcome]: nowIso,
      },
    };
  });

  const activity: ActivityLogEntry = {
    id: `ACT-${state.activities.length + 1}`,
    opportunityId,
    timestamp: nowIso,
    actor: actorName,
    category: 'Outcome',
    summary:
      outcome === 'Won'
        ? `Recorded outcome: Won ($${(finalValue ?? 0).toLocaleString()} USD)`
        : 'Recorded outcome: Lost',
    detail: outcomeReason.trim(),
  };

  return {
    ...state,
    opportunities,
    activities: [activity, ...state.activities],
  };
}

export interface AddProspectInput {
  organisationName: string;
  contactName: string;
  role: string;
  email: string;
  phone: string;
  city: string;
  campaignId: string;
  notes: string;
}

export function addProspect(
  state: SystemState,
  input: AddProspectInput,
  nowIso: string = state.referenceNowIso
): { state: SystemState; prospect: Prospect } {
  const campaign = state.campaigns.find((c) => c.id === input.campaignId) ?? state.campaigns[0];
  const existingOrg = state.organisations.find(
    (o) => o.name.toLowerCase() === input.organisationName.trim().toLowerCase()
  );

  let organisations = state.organisations;
  let orgId = existingOrg?.id ?? '';
  if (!existingOrg) {
    orgId = `ORG-00${state.organisations.length + 1}`;
    organisations = [
      {
        id: orgId,
        name: input.organisationName.trim(),
        sector: 'Construction & Civil Contracting (Demo)',
        city: input.city.trim(),
        province: input.city.trim(),
        fleetFocus: 'Construction equipment enquiry prospect',
        priority: 'Primary Target',
        notes: 'Added via internal acquisition workspace.',
        isDemo: true,
      },
      ...state.organisations,
    ];
  }

  const prospect: Prospect = {
    id: `PROS-00${state.prospects.length + 1}`,
    organisationId: orgId,
    organisationName: existingOrg ? existingOrg.name : input.organisationName.trim(),
    contactName: input.contactName.trim(),
    role: input.role.trim() || 'Procurement Contact',
    email: input.email.trim(),
    phone: input.phone.trim(),
    city: input.city.trim(),
    campaignId: campaign.id,
    acquisitionSource: campaign.source,
    channel: campaign.channel,
    outreachStatus: 'Identified',
    lastOutreachDate: nowIso.slice(0, 10),
    notes: input.notes.trim(),
    linkedOpportunityIds: [],
    isDemo: true,
  };

  return {
    prospect,
    state: {
      ...state,
      organisations,
      prospects: [prospect, ...state.prospects],
    },
  };
}

export function logProspectOutreach(
  state: SystemState,
  prospectId: string,
  nextStatus: Prospect['outreachStatus'],
  noteAppend: string,
  nowIso: string = state.referenceNowIso
): SystemState {
  const target = state.prospects.find((p) => p.id === prospectId);
  if (!target) return state;

  const prospects = state.prospects.map((p) =>
    p.id === prospectId
      ? {
          ...p,
          outreachStatus: nextStatus,
          lastOutreachDate: nowIso.slice(0, 10),
          notes: noteAppend.trim() ? `${p.notes} · ${noteAppend.trim()}`.replace(/^ · /, '') : p.notes,
        }
      : p
  );

  const campaigns = state.campaigns.map((c) =>
    c.id === target.campaignId ? { ...c, outreachTouches: c.outreachTouches + 1 } : c
  );

  return {
    ...state,
    prospects,
    campaigns,
  };
}

export interface AddCampaignInput {
  name: string;
  targetAudience: string;
  purpose: string;
  channel: string;
  source: string;
  integrationType: IntegrationType;
  notes: string;
}

export function addCampaign(
  state: SystemState,
  input: AddCampaignInput,
  nowIso: string = state.referenceNowIso
): { state: SystemState; campaign: Campaign } {
  const num = state.campaigns.length + 1;
  const code = `CMP-DEMO-0${num}`;
  const campaign: Campaign = {
    id: code,
    code,
    name: input.name.trim(),
    targetAudience: input.targetAudience.trim(),
    purpose: input.purpose.trim(),
    channel: input.channel.trim(),
    source: input.source.trim(),
    status: 'Active (Demo)',
    integrationType: input.integrationType,
    targetCategory: 'construction',
    startDate: nowIso.slice(0, 10),
    outreachTouches: 0,
    notes: input.notes.trim(),
    isDemo: true,
  };

  return {
    campaign,
    state: {
      ...state,
      campaigns: [campaign, ...state.campaigns],
    },
  };
}
