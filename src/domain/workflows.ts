import {
  ActivityCategory,
  ActivityLogEntry,
  AttributionContext,
  BuyerEvent,
  BuyerEventType,
  Campaign,
  CommunicationChannel,
  CommunicationOutcome,
  CommunicationRecord,
  FollowUpTask,
  FollowUpType,
  IntegrationType,
  NextAction,
  Opportunity,
  OpportunityStage,
  OutcomeCategory,
  Prospect,
  PurchaseTimeline,
  QualificationStatus,
  QuotationRecord,
  QuotationReviewStatus,
  QuotationStatus,
  SupplyPreference,
  SystemState,
  TechnicalChecklist,
} from './types';

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

export function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr.slice(0, 10)}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function staffName(state: SystemState, id: string | null | undefined): string {
  return state.staff.find((s) => s.id === id)?.name ?? 'Unassigned';
}

function activity(
  state: SystemState,
  opportunityId: string,
  nowIso: string,
  actor: string,
  category: ActivityCategory,
  summary: string,
  detail?: string
): ActivityLogEntry {
  return {
    id: `ACT-${state.activities.length + 1}`,
    opportunityId,
    timestamp: nowIso,
    actor,
    category,
    summary,
    detail: detail?.trim() ? detail.trim() : undefined,
  };
}

function advanceStage(
  opp: Opportunity,
  nextStage: OpportunityStage,
  nowIso: string
): Pick<Opportunity, 'stage' | 'stageTimestamps'> {
  return {
    stage: nextStage,
    stageTimestamps: {
      ...opp.stageTimestamps,
      ...(nextStage !== opp.stage && !opp.stageTimestamps[nextStage] ? { [nextStage]: nowIso } : {}),
    },
  };
}

function patchOpportunity(
  state: SystemState,
  opportunityId: string,
  patch: (o: Opportunity) => Partial<Opportunity>
): Opportunity[] {
  return state.opportunities.map((o) => (o.id === opportunityId ? { ...o, ...patch(o) } : o));
}

/** Closed = no longer in the active pipeline: Won, Lost, or deferred to a future date. */
export const isClosedStage = (stage: OpportunityStage) => stage === 'Won' || stage === 'Lost' || stage === 'Future';

/* ------------------------------------------------------------------ */
/* Attribution                                                          */
/* ------------------------------------------------------------------ */

export const DIRECT_ATTRIBUTION: AttributionContext = {
  campaignId: null,
  campaignCode: null,
  campaignName: null,
  channel: 'Direct',
  source: 'Direct',
  medium: '(none)',
  arrivalMode: 'Direct Visit',
};

export function attributionForCampaign(
  campaign: Campaign,
  extras: Partial<Pick<AttributionContext, 'content' | 'term' | 'referrer' | 'prospectId'>> = {}
): AttributionContext {
  return {
    campaignId: campaign.id,
    campaignCode: campaign.code,
    campaignName: campaign.name,
    channel: campaign.channel,
    source: campaign.source,
    medium: campaign.utmMedium,
    arrivalMode: campaign.utmMedium === 'referral' ? 'Website Referral' : 'Campaign Link (UTM)',
    ...extras,
  };
}

/**
 * Resolve attribution from a landing URL query string and document.referrer.
 * - utm_campaign that matches a known campaign → that campaign.
 * - utm_source without a matching campaign → uncredited source, no campaign.
 * - a referrer from nhaka.co.zw → website referral (credited only if a campaign is tagged for it).
 * - otherwise → Direct. Direct visitors never inherit a campaign.
 */
export function resolveAttributionFromUrl(
  search: string,
  referrer: string,
  campaigns: Campaign[]
): AttributionContext {
  const params = new URLSearchParams(search);
  const utmCampaign = params.get('utm_campaign')?.trim().toLowerCase();
  const utmSource = params.get('utm_source')?.trim();
  const utmMedium = params.get('utm_medium')?.trim();
  const content = params.get('utm_content')?.trim() || undefined;
  const term = params.get('utm_term')?.trim() || undefined;
  const ref = referrer?.trim() || undefined;

  if (utmCampaign) {
    const match = campaigns.find((c) => c.utmCampaign.toLowerCase() === utmCampaign);
    if (match) return attributionForCampaign(match, { content, term, referrer: ref });
  }
  if (utmSource) {
    return {
      ...DIRECT_ATTRIBUTION,
      channel: 'Untracked tagged link',
      source: utmSource,
      medium: utmMedium || '(not set)',
      content,
      term,
      referrer: ref,
      arrivalMode: 'Campaign Link (UTM)',
    };
  }
  if (ref) {
    let host = '';
    try {
      host = new URL(ref).hostname;
    } catch {
      host = '';
    }
    const selfHost = typeof window !== 'undefined' ? window.location.hostname : '';
    if (host && !host.includes('localhost') && host !== selfHost) {
      const isNhaka = host.endsWith('nhaka.co.zw');
      const websiteCampaign = isNhaka ? campaigns.find((c) => c.utmMedium === 'referral') : undefined;
      if (websiteCampaign) return attributionForCampaign(websiteCampaign, { referrer: ref });
      return {
        ...DIRECT_ATTRIBUTION,
        channel: 'Referral',
        source: host,
        medium: 'referral',
        referrer: ref,
        arrivalMode: 'Website Referral',
      };
    }
  }
  return { ...DIRECT_ATTRIBUTION };
}

export function buildCampaignLink(campaign: Campaign, baseUrl: string, content?: string): string {
  const params = new URLSearchParams({
    utm_source: campaign.utmSource,
    utm_medium: campaign.utmMedium,
    utm_campaign: campaign.utmCampaign,
  });
  if (content?.trim()) params.set('utm_content', content.trim());
  return `${baseUrl}?${params.toString()}`;
}

/* ------------------------------------------------------------------ */
/* Buyer events                                                         */
/* ------------------------------------------------------------------ */

export interface BuyerEventInput {
  type: BuyerEventType;
  equipmentId?: string;
  value?: string;
  detail: string;
}

/** Records an anonymous interaction for the active visitor session. */
export function recordBuyerEvent(
  state: SystemState,
  input: BuyerEventInput,
  nowIso: string = state.referenceNowIso
): SystemState {
  const eq = input.equipmentId ? state.equipment.find((e) => e.id === input.equipmentId) : undefined;
  if (input.equipmentId && !eq) return state;
  const attr = state.activeAttribution;
  const event: BuyerEvent = {
    id: `EVT-${state.buyerEvents.length + 1}`,
    timestamp: nowIso,
    sessionRef: state.activeSessionRef,
    type: input.type,
    equipmentId: eq?.id,
    category: eq?.category ?? 'construction',
    value: input.value?.slice(0, 80),
    detail: input.detail,
    campaignId: attr.campaignId,
    source: attr.source,
    medium: attr.medium,
    origin: 'Demo session',
  };
  return { ...state, buyerEvents: [event, ...state.buyerEvents] };
}

/* ------------------------------------------------------------------ */
/* Enquiry                                                              */
/* ------------------------------------------------------------------ */

export interface EnquirySubmissionInput {
  companyName: string;
  contactName: string;
  role: string;
  email: string;
  phone: string;
  city: string;
  application: string;
  quantity: number;
  supplyPreference: SupplyPreference;
  requirements: string;
  equipmentId: string;
  purchaseTimeline?: PurchaseTimeline;
  budgetExpectation?: string;
  privacyAcknowledged?: boolean;
}

export interface ValidationErrors {
  [field: string]: string;
}

export function validateEnquiryInput(input: EnquirySubmissionInput): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!input.companyName.trim()) errors.companyName = 'Company or organisation name is required.';
  if (!input.contactName.trim()) errors.contactName = 'Contact full name is required.';
  if (!input.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
    errors.email = 'Enter a valid business email address.';
  }
  if (!input.phone.trim()) errors.phone = 'Contact phone number is required.';
  if (!input.city.trim()) errors.city = 'Site location is required.';
  if (!input.application.trim()) errors.application = 'Tell us what the equipment will be used for.';
  if (!Number.isFinite(input.quantity) || input.quantity < 1) {
    errors.quantity = 'Quantity must be at least 1 unit.';
  }
  if (!input.equipmentId.trim()) errors.equipmentId = 'Select the equipment you are enquiring about.';
  return errors;
}

/** Fields the sales team will typically need before a quotation can be prepared. */
export function detectMissingInformation(o: Pick<Opportunity, 'purchaseTimeline' | 'application' | 'requirements' | 'decisionMaker'>): string[] {
  const missing: string[] = [];
  if (!o.purchaseTimeline || o.purchaseTimeline === 'Not yet known') missing.push('Purchasing timeline');
  if (!o.decisionMaker) missing.push('Decision-making contact');
  if (!o.requirements || o.requirements.length < 25) missing.push('Detailed technical requirements');
  if (!o.application || o.application.length < 10) missing.push('Site application detail');
  return missing;
}

export function submitPublicEnquiry(
  state: SystemState,
  input: EnquirySubmissionInput,
  attributionOverride?: AttributionContext,
  nowIso: string = state.referenceNowIso,
  options: { online?: boolean } = { online: true }
): { state: SystemState; opportunity: Opportunity } {
  const eq = state.equipment.find((e) => e.id === input.equipmentId) ?? state.equipment[0];
  const attribution = attributionOverride ?? state.activeAttribution;
  const oppNum = 1000 + state.opportunities.length + 1;
  const oppId = `OPP-${oppNum}`;
  const refCode = `ENQ-DEMO-${oppNum}`;
  const online = options.online !== false;

  const base = {
    purchaseTimeline: input.purchaseTimeline ?? 'Not yet known',
    application: input.application.trim(),
    requirements: input.requirements.trim(),
    decisionMaker: undefined,
  } as const;

  const newOpp: Opportunity = {
    id: oppId,
    refCode,
    createdAt: nowIso,
    updatedAt: nowIso,
    stage: 'New Enquiry',
    stageTimestamps: { 'New Enquiry': nowIso },
    companyName: input.companyName.trim(),
    contactName: input.contactName.trim(),
    role: input.role.trim() || 'Procurement Contact',
    email: input.email.trim(),
    phone: input.phone.trim(),
    city: input.city.trim(),
    application: base.application,
    quantity: Math.max(1, Math.floor(input.quantity)),
    supplyPreference: input.supplyPreference,
    requirements: base.requirements || 'No additional requirements provided.',
    equipmentId: eq.id,
    equipmentName: eq.name,
    attribution: { ...attribution },
    sessionRef: online ? state.activeSessionRef : undefined,
    ownerId: null,
    qualificationStatus: 'Pending Review',
    qualificationNotes: '',
    purchaseTimeline: base.purchaseTimeline,
    budgetExpectation: input.budgetExpectation?.trim() || undefined,
    missingInformation: detectMissingInformation(base),
    technicalAssessmentNotes: '',
    technicalChecklist: {
      siteTerrainReviewed: false,
      dutyCycleConfirmed: false,
      powertrainPreferenceConfirmed: false,
      sparesAndServiceChecked: false,
    },
    nextAction: null,
    isDemo: true,
  };

  const sourceLabel = attribution.campaignCode
    ? `${attribution.campaignCode} (${attribution.source} / ${attribution.medium})`
    : `${attribution.source} (no campaign)`;
  const act = activity(
    state,
    oppId,
    nowIso,
    online ? 'Public enquiry form' : 'Manual entry',
    'Attribution',
    `Enquiry ${refCode} received · ${sourceLabel}`,
    `Arrival: ${attribution.arrivalMode}${attribution.referrer ? ` · Referrer: ${attribution.referrer}` : ''}`
  );

  // Link to a known target contact: either carried by attribution, or because the buyer
  // gave the same business email Nhaka already holds for that contact (exact match only).
  const givenEmail = input.email.trim().toLowerCase();
  const linkedProspectId =
    attribution.prospectId ??
    (givenEmail ? state.prospects.find((p) => p.email.trim().toLowerCase() === givenEmail)?.id : undefined);
  const updatedProspects = linkedProspectId
    ? state.prospects.map((p) =>
        p.id === linkedProspectId
          ? {
              ...p,
              outreachStatus: 'Enquiry Submitted' as const,
              linkedOpportunityIds: Array.from(new Set([...p.linkedOpportunityIds, oppId])),
            }
          : p
      )
    : state.prospects;

  let next: SystemState = {
    ...state,
    opportunities: [newOpp, ...state.opportunities],
    prospects: updatedProspects,
    activities: [act, ...state.activities],
  };

  if (online) {
    next = recordBuyerEvent(
      next,
      {
        type: 'Enquiry Submitted',
        equipmentId: eq.id,
        detail: `Structured enquiry submitted (${newOpp.quantity} × ${eq.code}, ${newOpp.supplyPreference})`,
      },
      nowIso
    );
    // The visitor has now identified themselves: link this session's events to the enquiry.
    next = {
      ...next,
      buyerEvents: next.buyerEvents.map((e) =>
        e.sessionRef === state.activeSessionRef && !e.opportunityId ? { ...e, opportunityId: oppId } : e
      ),
    };
  }

  return { opportunity: newOpp, state: next };
}

/* ------------------------------------------------------------------ */
/* Ownership, next action, qualification                                */
/* ------------------------------------------------------------------ */

export function assignOpportunityOwner(
  state: SystemState,
  opportunityId: string,
  ownerId: string,
  actorName: string,
  nowIso: string = state.referenceNowIso
): SystemState {
  const staff = state.staff.find((s) => s.id === ownerId);
  if (!staff) return state;
  const today = nowIso.slice(0, 10);

  const opportunities = patchOpportunity(state, opportunityId, (opp) => ({
    ownerId,
    updatedAt: nowIso,
    ...(opp.stage === 'New Enquiry' ? advanceStage(opp, 'Assigned', nowIso) : {}),
    nextAction:
      opp.nextAction && opp.nextAction.description
        ? { ...opp.nextAction, ownerId }
        : isClosedStage(opp.stage)
          ? null
          : {
              description: 'Acknowledge enquiry and confirm requirements with buyer',
              dueDate: addDays(today, 1),
              ownerId,
            },
  }));

  return {
    ...state,
    opportunities,
    activities: [
      activity(state, opportunityId, nowIso, actorName, 'Assignment', `Owner assigned: ${staff.name}`),
      ...state.activities,
    ],
  };
}

export function setNextAction(
  state: SystemState,
  opportunityId: string,
  nextAction: NextAction,
  actorName: string,
  nowIso: string = state.referenceNowIso
): SystemState {
  const opportunities = patchOpportunity(state, opportunityId, () => ({
    nextAction: { ...nextAction, description: nextAction.description.trim() },
    updatedAt: nowIso,
  }));
  return {
    ...state,
    opportunities,
    activities: [
      activity(
        state,
        opportunityId,
        nowIso,
        actorName,
        'Next Action',
        `Next action set: ${nextAction.description.trim()} (due ${nextAction.dueDate}, ${staffName(state, nextAction.ownerId)})`
      ),
      ...state.activities,
    ],
  };
}

export interface QualificationInput {
  status: QualificationStatus;
  notes: string;
  purchaseTimeline?: PurchaseTimeline;
  budgetExpectation?: string;
  decisionMaker?: string;
  missingInformation?: string[];
  estimatedValueUsd?: number;
  quantity?: number;
  application?: string;
}

export function qualifyOpportunity(
  state: SystemState,
  opportunityId: string,
  input: QualificationInput,
  actorName: string,
  nowIso: string = state.referenceNowIso
): SystemState {
  const opportunities = patchOpportunity(state, opportunityId, (opp) => {
    const moveToQualified =
      input.status === 'Qualified' && (opp.stage === 'New Enquiry' || opp.stage === 'Assigned');
    return {
      qualificationStatus: input.status,
      qualificationNotes: input.notes,
      purchaseTimeline: input.purchaseTimeline ?? opp.purchaseTimeline,
      budgetExpectation: input.budgetExpectation ?? opp.budgetExpectation,
      decisionMaker: input.decisionMaker ?? opp.decisionMaker,
      missingInformation: input.missingInformation ?? opp.missingInformation,
      estimatedValueUsd:
        input.estimatedValueUsd !== undefined && Number.isFinite(input.estimatedValueUsd) && input.estimatedValueUsd > 0
          ? input.estimatedValueUsd
          : opp.estimatedValueUsd,
      quantity: input.quantity && input.quantity > 0 ? Math.floor(input.quantity) : opp.quantity,
      application: input.application?.trim() || opp.application,
      updatedAt: nowIso,
      ...(moveToQualified ? advanceStage(opp, 'Qualified', nowIso) : {}),
    };
  });

  const missing = input.missingInformation?.length ? ` · Missing: ${input.missingInformation.join(', ')}` : '';
  return {
    ...state,
    opportunities,
    activities: [
      activity(
        state,
        opportunityId,
        nowIso,
        actorName,
        'Qualification',
        `Qualification recorded: ${input.status}`,
        `${input.notes}${missing}`
      ),
      ...state.activities,
    ],
  };
}

/** Backwards-compatible wrapper for the original qualification signature. */
export function updateOpportunityQualification(
  state: SystemState,
  opportunityId: string,
  qualificationStatus: QualificationStatus,
  qualificationNotes: string,
  actorName: string,
  nowIso: string = state.referenceNowIso
): SystemState {
  return qualifyOpportunity(state, opportunityId, { status: qualificationStatus, notes: qualificationNotes }, actorName, nowIso);
}

export function saveTechnicalAssessment(
  state: SystemState,
  opportunityId: string,
  technicalAssessmentNotes: string,
  technicalChecklist: TechnicalChecklist,
  actorName: string,
  nowIso: string = state.referenceNowIso
): SystemState {
  const opportunities = patchOpportunity(state, opportunityId, (opp) => {
    const shouldAdvance = opp.stage === 'New Enquiry' || opp.stage === 'Assigned' || opp.stage === 'Qualified';
    return {
      technicalAssessmentNotes,
      technicalChecklist,
      updatedAt: nowIso,
      ...(shouldAdvance ? advanceStage(opp, 'Technical Assessment', nowIso) : {}),
    };
  });
  const checkedCount = Object.values(technicalChecklist).filter(Boolean).length;
  return {
    ...state,
    opportunities,
    activities: [
      activity(
        state,
        opportunityId,
        nowIso,
        actorName,
        'Technical',
        `Technical assessment recorded (${checkedCount}/4 checks complete)`,
        technicalAssessmentNotes
      ),
      ...state.activities,
    ],
  };
}

/* ------------------------------------------------------------------ */
/* Quotations                                                           */
/* ------------------------------------------------------------------ */

export interface RecordQuotationInput {
  opportunityId: string;
  unitPriceUsd: number;
  quantity: number;
  validUntil: string;
  status: QuotationStatus;
  notes: string;
  reviewStatus?: QuotationReviewStatus;
  quoteRef?: string;
}

function quoteFollowUpAction(ownerId: string | null, today: string, ref: string): NextAction {
  return {
    description: `Follow up quotation ${ref} with buyer`,
    dueDate: addDays(today, 3),
    ownerId,
  };
}

export function recordQuotation(
  state: SystemState,
  input: RecordQuotationInput,
  actorName: string,
  nowIso: string = state.referenceNowIso
): { state: SystemState; quotation: QuotationRecord } {
  const opp = state.opportunities.find((o) => o.id === input.opportunityId);
  if (!opp) throw new Error(`Opportunity ${input.opportunityId} not found`);

  const num = state.quotations.length + 45;
  const quoteRef = input.quoteRef?.trim() || `QT-DEMO-2026-0${num}`;
  const totalValueUsd = Math.round(input.unitPriceUsd * input.quantity * 100) / 100;
  const today = nowIso.slice(0, 10);

  const quotation: QuotationRecord = {
    id: `QUO-${1000 + state.quotations.length + 1}`,
    quoteRef,
    version: 1,
    opportunityId: opp.id,
    equipmentId: opp.equipmentId,
    equipmentName: opp.equipmentName,
    quantity: input.quantity,
    unitPriceUsd: input.unitPriceUsd,
    totalValueUsd,
    currency: 'USD',
    issuedDate: today,
    validUntil: input.validUntil,
    status: input.status,
    reviewStatus: input.reviewStatus ?? (input.status === 'Draft' ? 'Not submitted' : 'Reviewed'),
    ownerId: opp.ownerId,
    notes: input.notes.trim(),
    isDemo: true,
  };

  const issued = input.status === 'Issued';
  const opportunities = patchOpportunity(state, opp.id, (o) => ({
    updatedAt: nowIso,
    ...(!isClosedStage(o.stage) && issued ? advanceStage(o, 'Quotation Issued', nowIso) : {}),
    ...(issued && !isClosedStage(o.stage) ? { nextAction: quoteFollowUpAction(o.ownerId, today, quoteRef) } : {}),
  }));

  return {
    quotation,
    state: {
      ...state,
      quotations: [quotation, ...state.quotations],
      opportunities,
      activities: [
        activity(
          state,
          opp.id,
          nowIso,
          actorName,
          'Quotation',
          `Quotation ${quoteRef} v1 recorded as ${input.status} (USD ${totalValueUsd.toLocaleString()})`,
          input.notes
        ),
        ...state.activities,
      ],
    },
  };
}

export function updateQuotationStatus(
  state: SystemState,
  quotationId: string,
  status: QuotationStatus,
  actorName: string,
  nowIso: string = state.referenceNowIso,
  customerResponse?: string
): SystemState {
  const target = state.quotations.find((q) => q.id === quotationId);
  if (!target) return state;
  const today = nowIso.slice(0, 10);

  const quotations = state.quotations.map((q) =>
    q.id === quotationId
      ? {
          ...q,
          status,
          customerResponse: customerResponse?.trim() ? customerResponse.trim() : q.customerResponse,
          issuedDate: status === 'Issued' && q.status === 'Draft' ? today : q.issuedDate,
          reviewStatus: status === 'Issued' && q.reviewStatus !== 'Reviewed' ? ('Reviewed' as const) : q.reviewStatus,
        }
      : q
  );

  const opportunities = patchOpportunity(state, target.opportunityId, (o) => {
    if (isClosedStage(o.stage)) return { updatedAt: nowIso };
    if (status === 'Issued') {
      return {
        updatedAt: nowIso,
        ...advanceStage(o, o.stage === 'Follow-up' ? 'Follow-up' : 'Quotation Issued', nowIso),
        nextAction: quoteFollowUpAction(o.ownerId, today, target.quoteRef),
      };
    }
    if (status === 'Revision Requested') {
      return {
        updatedAt: nowIso,
        nextAction: { description: `Prepare revised quotation for ${target.quoteRef}`, dueDate: addDays(today, 2), ownerId: o.ownerId },
      };
    }
    if (status === 'Accepted') {
      return {
        updatedAt: nowIso,
        nextAction: { description: 'Confirm order details and record Won outcome', dueDate: addDays(today, 1), ownerId: o.ownerId },
      };
    }
    return { updatedAt: nowIso };
  });

  return {
    ...state,
    quotations,
    opportunities,
    activities: [
      activity(
        state,
        target.opportunityId,
        nowIso,
        actorName,
        'Quotation',
        `Quotation ${target.quoteRef} v${target.version} → ${status}`,
        customerResponse
      ),
      ...state.activities,
    ],
  };
}

export function updateQuotationReview(
  state: SystemState,
  quotationId: string,
  reviewStatus: QuotationReviewStatus,
  actorName: string,
  nowIso: string = state.referenceNowIso
): SystemState {
  const target = state.quotations.find((q) => q.id === quotationId);
  if (!target) return state;
  return {
    ...state,
    quotations: state.quotations.map((q) => (q.id === quotationId ? { ...q, reviewStatus } : q)),
    activities: [
      activity(state, target.opportunityId, nowIso, actorName, 'Quotation', `Internal review for ${target.quoteRef}: ${reviewStatus}`),
      ...state.activities,
    ],
  };
}

export interface ReviseQuotationInput {
  unitPriceUsd: number;
  quantity: number;
  validUntil: string;
  notes: string;
}

/** Issues a new version and marks the previous version as Superseded. */
export function reviseQuotation(
  state: SystemState,
  quotationId: string,
  input: ReviseQuotationInput,
  actorName: string,
  nowIso: string = state.referenceNowIso
): { state: SystemState; quotation: QuotationRecord | null } {
  const prev = state.quotations.find((q) => q.id === quotationId);
  if (!prev) return { state, quotation: null };
  const today = nowIso.slice(0, 10);
  const totalValueUsd = Math.round(input.unitPriceUsd * input.quantity * 100) / 100;
  const revised: QuotationRecord = {
    ...prev,
    id: `QUO-${1000 + state.quotations.length + 1}`,
    version: prev.version + 1,
    unitPriceUsd: input.unitPriceUsd,
    quantity: input.quantity,
    totalValueUsd,
    issuedDate: today,
    validUntil: input.validUntil,
    status: 'Issued',
    reviewStatus: 'Reviewed',
    customerResponse: undefined,
    lastFollowUpAt: undefined,
    supersedesId: prev.id,
    notes: input.notes.trim(),
  };
  const quotations = [revised, ...state.quotations.map((q) => (q.id === prev.id ? { ...q, status: 'Superseded' as const } : q))];
  const opportunities = patchOpportunity(state, prev.opportunityId, (o) => ({
    updatedAt: nowIso,
    ...(isClosedStage(o.stage) ? {} : { nextAction: quoteFollowUpAction(o.ownerId, today, prev.quoteRef) }),
  }));
  return {
    quotation: revised,
    state: {
      ...state,
      quotations,
      opportunities,
      activities: [
        activity(
          state,
          prev.opportunityId,
          nowIso,
          actorName,
          'Quotation',
          `Revised quotation ${prev.quoteRef} issued as v${revised.version} (USD ${totalValueUsd.toLocaleString()})`,
          input.notes
        ),
        ...state.activities,
      ],
    },
  };
}

/* ------------------------------------------------------------------ */
/* Follow-ups                                                           */
/* ------------------------------------------------------------------ */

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
    id: `FUP-${1000 + state.followUps.length + 1}`,
    opportunityId: input.opportunityId,
    title: input.title.trim(),
    type: input.type,
    dueDate: input.dueDate,
    assigneeId: input.assigneeId,
    completed: false,
    notes: input.notes.trim(),
    isDemo: true,
  };

  const opportunities = patchOpportunity(state, input.opportunityId, (o) => ({
    updatedAt: nowIso,
    ...(o.stage === 'Quotation Issued' ? advanceStage(o, 'Follow-up', nowIso) : {}),
    nextAction: isClosedStage(o.stage)
      ? o.nextAction ?? null
      : { description: followUp.title, dueDate: followUp.dueDate, ownerId: followUp.assigneeId },
  }));

  return {
    followUp,
    state: {
      ...state,
      followUps: [followUp, ...state.followUps],
      opportunities,
      activities: [
        activity(
          state,
          input.opportunityId,
          nowIso,
          actorName,
          'Follow-up',
          `Follow-up scheduled: ${followUp.title} (${input.type}, due ${input.dueDate}, ${staffName(state, input.assigneeId)})`
        ),
        ...state.activities,
      ],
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
    f.id === followUpId ? { ...f, completed: nextCompleted, completedAt: nextCompleted ? nowIso : undefined } : f
  );
  // Completing the task that was the opportunity's next action clears it, so the desk flags "no next action".
  const opportunities = patchOpportunity(state, target.opportunityId, (o) =>
    nextCompleted && o.nextAction?.description === target.title ? { nextAction: null, updatedAt: nowIso } : { updatedAt: nowIso }
  );
  return {
    ...state,
    followUps,
    opportunities,
    activities: [
      activity(
        state,
        target.opportunityId,
        nowIso,
        actorName,
        'Follow-up',
        `${nextCompleted ? 'Completed' : 'Reopened'} follow-up: ${target.title}`
      ),
      ...state.activities,
    ],
  };
}

/* ------------------------------------------------------------------ */
/* Communication                                                        */
/* ------------------------------------------------------------------ */

export interface LogCommunicationInput {
  opportunityId?: string;
  prospectId?: string;
  staffId: string;
  channel: CommunicationChannel;
  direction: 'Outbound' | 'Inbound';
  contactName: string;
  summary: string;
  customerResponse: string;
  outcome: CommunicationOutcome;
  nextAction: string;
  followUpDate?: string;
  templateId?: string;
}

const CHANNEL_TO_FOLLOWUP: Record<CommunicationChannel, FollowUpType> = {
  Phone: 'Call',
  WhatsApp: 'WhatsApp',
  Email: 'Email',
  Meeting: 'Meeting',
  'Site Visit': 'Site Visit',
  Other: 'Call',
};

/**
 * Records a manually logged interaction. If a next action and follow-up date
 * are given against an opportunity, a follow-up task is created and becomes
 * the opportunity's next action.
 */
export function logCommunication(
  state: SystemState,
  input: LogCommunicationInput,
  actorName: string,
  nowIso: string = state.referenceNowIso
): { state: SystemState; communication: CommunicationRecord } {
  const comm: CommunicationRecord = {
    id: `COM-${1000 + state.communications.length + 1}`,
    timestamp: nowIso,
    staffId: input.staffId,
    channel: input.channel,
    direction: input.direction,
    opportunityId: input.opportunityId,
    prospectId: input.prospectId,
    contactName: input.contactName.trim(),
    summary: input.summary.trim(),
    customerResponse: input.customerResponse.trim(),
    outcome: input.outcome,
    nextAction: input.nextAction.trim(),
    followUpDate: input.followUpDate || undefined,
    templateId: input.templateId,
    recordedManually: true,
    isDemo: true,
  };

  let next: SystemState = { ...state, communications: [comm, ...state.communications] };

  if (input.opportunityId) {
    next = {
      ...next,
      opportunities: patchOpportunity(next, input.opportunityId, () => ({ updatedAt: nowIso })),
      activities: [
        activity(
          next,
          input.opportunityId,
          nowIso,
          actorName,
          'Communication',
          `${input.direction} ${input.channel.toLowerCase()} with ${comm.contactName}: ${comm.outcome}`,
          [comm.summary, comm.customerResponse && `Buyer: ${comm.customerResponse}`].filter(Boolean).join(' · ')
        ),
        ...next.activities,
      ],
    };
    // Record that an open quotation was followed up.
    const openQuote = next.quotations.find(
      (q) => q.opportunityId === input.opportunityId && (q.status === 'Issued' || q.status === 'Revision Requested')
    );
    if (openQuote && input.direction === 'Outbound') {
      next = {
        ...next,
        quotations: next.quotations.map((q) => (q.id === openQuote.id ? { ...q, lastFollowUpAt: nowIso } : q)),
      };
    }
    if (comm.nextAction && comm.followUpDate) {
      next = createFollowUp(
        next,
        {
          opportunityId: input.opportunityId,
          title: comm.nextAction,
          type: CHANNEL_TO_FOLLOWUP[input.channel],
          dueDate: comm.followUpDate,
          assigneeId: input.staffId,
          notes: `From ${input.channel} log ${comm.id}`,
        },
        actorName,
        nowIso
      ).state;
    }
  }

  if (input.prospectId) {
    next = {
      ...next,
      prospects: next.prospects.map((p) =>
        p.id === input.prospectId && p.outreachStatus !== 'Enquiry Submitted'
          ? {
              ...p,
              outreachStatus: input.direction === 'Inbound' || input.outcome !== 'No response' ? 'Responded' : 'Outreach Logged',
              lastOutreachDate: nowIso.slice(0, 10),
            }
          : p
      ),
      campaigns: next.campaigns.map((c) => {
        const pros = next.prospects.find((p) => p.id === input.prospectId);
        return pros && c.id === pros.campaignId && input.direction === 'Outbound'
          ? { ...c, outreachTouches: c.outreachTouches + 1 }
          : c;
      }),
    };
  }

  return { state: next, communication: comm };
}

/* ------------------------------------------------------------------ */
/* Outcome                                                              */
/* ------------------------------------------------------------------ */

export function recordOpportunityOutcome(
  state: SystemState,
  opportunityId: string,
  outcome: 'Won' | 'Lost',
  outcomeReason: string,
  recordedSalesValueUsd: number | undefined,
  actorName: string,
  nowIso: string = state.referenceNowIso,
  outcomeCategory?: OutcomeCategory
): SystemState {
  const finalValue = outcome === 'Won' ? Math.max(0, recordedSalesValueUsd ?? 0) : undefined;

  const opportunities = patchOpportunity(state, opportunityId, (opp) => ({
    stage: outcome,
    outcomeReason: outcomeReason.trim(),
    outcomeCategory,
    recordedSalesValueUsd: finalValue,
    nextAction: null,
    updatedAt: nowIso,
    stageTimestamps: { ...opp.stageTimestamps, [outcome]: nowIso },
  }));

  // Resolve open quotations so none are left dangling without an owner/next action.
  const quotations = state.quotations.map((q) => {
    if (q.opportunityId !== opportunityId) return q;
    if (q.status === 'Issued' || q.status === 'Revision Requested' || q.status === 'Draft') {
      return { ...q, status: outcome === 'Won' ? ('Accepted' as const) : ('Declined' as const) };
    }
    return q;
  });

  // Close any open follow-ups on the record.
  const followUps = state.followUps.map((f) =>
    f.opportunityId === opportunityId && !f.completed
      ? { ...f, completed: true, completedAt: nowIso, notes: `${f.notes} (closed with opportunity)`.trim() }
      : f
  );

  return {
    ...state,
    opportunities,
    quotations,
    followUps,
    activities: [
      activity(
        state,
        opportunityId,
        nowIso,
        actorName,
        'Outcome',
        outcome === 'Won'
          ? `Outcome recorded: Won · confirmed sale USD ${(finalValue ?? 0).toLocaleString()}`
          : 'Outcome recorded: Lost',
        [outcomeCategory, outcomeReason].filter(Boolean).join(' — ')
      ),
      ...state.activities,
    ],
  };
}

/**
 * Future business: the buyer will decide later. The opportunity leaves the active pipeline
 * (not counted as pipeline, quotation value or a loss) and gets one dated revisit follow-up.
 */
export function recordFutureOutcome(
  state: SystemState,
  opportunityId: string,
  reason: string,
  revisitDate: string,
  actorName: string,
  nowIso: string = state.referenceNowIso
): SystemState {
  const opp = state.opportunities.find((o) => o.id === opportunityId);
  if (!opp || isClosedStage(opp.stage) || !reason.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(revisitDate) || revisitDate <= nowIso.slice(0, 10)) return state;
  const assignee = opp.ownerId ?? state.staff[0]?.id ?? '';
  // Open quotations will lapse before the revisit date: mark them expired so they leave quotation value.
  const quotations = state.quotations.map((q) =>
    q.opportunityId === opportunityId && (q.status === 'Issued' || q.status === 'Revision Requested' || q.status === 'Draft')
      ? { ...q, status: 'Expired' as const }
      : q
  );
  const followUps = state.followUps.map((f) =>
    f.opportunityId === opportunityId && !f.completed ? { ...f, completed: true, completedAt: nowIso, notes: `${f.notes} (closed: deferred to a future date)`.trim() } : f
  );
  let next: SystemState = {
    ...state,
    quotations,
    followUps,
    opportunities: patchOpportunity(state, opportunityId, (o) => ({
      stage: 'Future',
      outcomeReason: reason.trim(),
      revisitDate,
      updatedAt: nowIso,
      stageTimestamps: { ...o.stageTimestamps, Future: nowIso },
    })),
    activities: [
      activity(state, opportunityId, nowIso, actorName, 'Outcome', `Deferred to future business · revisit ${revisitDate}`, reason.trim()),
      ...state.activities,
    ],
  };
  next = createFollowUp(next, { opportunityId, title: `Revisit: ${reason.trim()}`, type: 'Call', dueDate: revisitDate, assigneeId: assignee, notes: 'Future business revisit.' }, actorName, nowIso).state;
  return {
    ...next,
    opportunities: patchOpportunity(next, opportunityId, () => ({ nextAction: { description: `Revisit: ${reason.trim()}`, dueDate: revisitDate, ownerId: assignee || null } })),
  };
}

/** Bring a 'Future' opportunity back into the active pipeline. */
export function reopenOpportunity(state: SystemState, opportunityId: string, actorName: string, nowIso: string = state.referenceNowIso): SystemState {
  const opp = state.opportunities.find((o) => o.id === opportunityId);
  if (!opp || opp.stage !== 'Future') return state;
  const stage: OpportunityStage = opp.qualificationStatus === 'Qualified' ? 'Qualified' : opp.ownerId ? 'Assigned' : 'New Enquiry';
  return {
    ...state,
    opportunities: patchOpportunity(state, opportunityId, (o) => ({ stage, updatedAt: nowIso, stageTimestamps: { ...o.stageTimestamps, [stage]: nowIso } })),
    activities: [activity(state, opportunityId, nowIso, actorName, 'Outcome', `Reopened from future business to ${stage}`), ...state.activities],
  };
}

/* ------------------------------------------------------------------ */
/* Acquisition                                                          */
/* ------------------------------------------------------------------ */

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
    orgId = `ORG-${String(state.organisations.length + 1).padStart(3, '0')}`;
    organisations = [
      {
        id: orgId,
        name: input.organisationName.trim(),
        sector: 'Construction & Civil Contracting',
        city: input.city.trim(),
        province: input.city.trim(),
        fleetFocus: 'To be confirmed',
        priority: 'Secondary Target',
        notes: 'Added from the target accounts list.',
        isDemo: true,
      },
      ...state.organisations,
    ];
  }

  const prospect: Prospect = {
    id: `PROS-${String(state.prospects.length + 1).padStart(3, '0')}`,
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

  return { prospect, state: { ...state, organisations, prospects: [prospect, ...state.prospects] } };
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
          notes: noteAppend.trim() ? [p.notes, noteAppend.trim()].filter(Boolean).join(' · ') : p.notes,
        }
      : p
  );
  const campaigns = state.campaigns.map((c) =>
    c.id === target.campaignId ? { ...c, outreachTouches: c.outreachTouches + 1 } : c
  );
  return { ...state, prospects, campaigns };
}

export interface AddCampaignInput {
  name: string;
  targetAudience: string;
  purpose: string;
  channel: string;
  source: string;
  utmSource: string;
  utmMedium: string;
  integrationType: IntegrationType;
  startDate?: string;
  endDate?: string;
  ownerId?: string;
  actualCostUsd?: number | null;
  notes: string;
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/\(demo\)/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

export function addCampaign(
  state: SystemState,
  input: AddCampaignInput,
  nowIso: string = state.referenceNowIso
): { state: SystemState; campaign: Campaign } {
  const num = state.campaigns.length + 1;
  const code = `CMP-DEMO-${String(num).padStart(2, '0')}`;
  const campaign: Campaign = {
    id: code,
    code,
    name: input.name.trim(),
    targetAudience: input.targetAudience.trim(),
    purpose: input.purpose.trim(),
    channel: input.channel.trim(),
    source: input.source.trim() || input.utmSource.trim(),
    utmSource: slugify(input.utmSource || input.source) || 'unknown',
    utmMedium: slugify(input.utmMedium) || 'other',
    utmCampaign: `${code.toLowerCase()}-${slugify(input.name)}`.slice(0, 60),
    status: 'Active (Demo)',
    integrationType: input.integrationType,
    targetCategory: 'construction',
    startDate: input.startDate || nowIso.slice(0, 10),
    endDate: input.endDate || undefined,
    ownerId: input.ownerId,
    outreachTouches: 0,
    actualCostUsd:
      input.actualCostUsd !== undefined && input.actualCostUsd !== null && Number.isFinite(input.actualCostUsd)
        ? input.actualCostUsd
        : null,
    reportedReach: null,
    notes: input.notes.trim(),
    isDemo: true,
  };
  return { campaign, state: { ...state, campaigns: [campaign, ...state.campaigns] } };
}

export function updateCampaignCost(
  state: SystemState,
  campaignId: string,
  actualCostUsd: number | null
): SystemState {
  return {
    ...state,
    campaigns: state.campaigns.map((c) =>
      c.id === campaignId
        ? { ...c, actualCostUsd: actualCostUsd !== null && Number.isFinite(actualCostUsd) && actualCostUsd >= 0 ? actualCostUsd : null }
        : c
    ),
  };
}
