export type WorkspaceMode = 'public' | 'internal';

export type SupplyPreference = 'Purchase' | 'Hire Enquiry' | 'Special Order';

export type PublicRoute =
  | { page: 'discovery' }
  | { page: 'construction' }
  | { page: 'product'; equipmentId: string }
  | {
      page: 'enquiry';
      equipmentId?: string;
      supplyPreference?: SupplyPreference;
    }
  | { page: 'confirmation'; opportunityId: string }
  | { page: 'contact' };

/**
 * Internal navigation. Six primary areas plus the opportunity record and team settings.
 */
export type InternalSection =
  | 'overview'
  | 'desk'
  | 'buyers'
  | 'opportunity_detail'
  | 'marketing'
  | 'equipment'
  | 'intelligence'
  | 'resources'
  | 'team';

export type BuyersTab = 'opportunities' | 'enquiries' | 'quotations' | 'followups' | 'communications';
export type MarketingTab = 'demand' | 'campaigns' | 'targets' | 'activity';

export type EquipmentCategoryId = 'construction' | 'mining' | 'industrial';

export interface EquipmentSpec {
  label: string;
  value: string;
  note?: string;
}

export interface EquipmentHighlight {
  label: string;
  value: string;
}

export interface ApplicationFitItem {
  surface: string;
  suitability: 'Optimal' | 'Suitable' | 'Consult Desk';
  guidance: string;
}

export interface EquipmentItem {
  id: string;
  code: string;
  name: string;
  category: EquipmentCategoryId;
  subCategory: string;
  shortSummary: string;
  applicationTags: string[];
  driveType: string;
  availabilityNote: string;
  supplyModes: SupplyPreference[];
  indicativeRangeLabel: string;
  imageUrl: string;
  isFeaturedPilot: boolean;
  isDemo: true;
  keyHighlights: EquipmentHighlight[];
  specs: EquipmentSpec[];
  applicationMatrix: ApplicationFitItem[];
  technicalSupportNote: string;
  sparesReadinessNote: string;
}

export type IntegrationType = 'Manual Record' | 'Simulated Activity' | 'Future Integration';

export type CampaignStatus = 'Active (Demo)' | 'Planned (Demo)' | 'Completed (Demo)';

export interface Campaign {
  id: string;
  code: string;
  name: string;
  targetAudience: string;
  purpose: string;
  channel: string;
  /** Human readable source label used in reports (e.g. "LinkedIn"). */
  source: string;
  /** UTM parameters. utmCampaign is what links an arriving visitor to this campaign. */
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  status: CampaignStatus;
  integrationType: IntegrationType;
  targetCategory: EquipmentCategoryId;
  startDate: string;
  endDate?: string;
  ownerId?: string;
  /** Logged manual outreach touches (calls, messages) recorded by staff. */
  outreachTouches: number;
  /**
   * Actual spend in USD as supplied by Nhaka. null means not supplied —
   * cost-based measures are not calculated.
   */
  actualCostUsd: number | null;
  /** Reach/impressions only when real platform data exists. null = no source data. */
  reportedReach: number | null;
  notes: string;
  isDemo: true;
}

export interface TargetOrganisation {
  id: string;
  name: string;
  sector: string;
  city: string;
  province: string;
  fleetFocus: string;
  priority: 'Primary Target' | 'Secondary Target' | 'Watchlist';
  notes: string;
  isDemo: true;
}

export type OutreachStatus = 'Identified' | 'Outreach Logged' | 'Responded' | 'Enquiry Submitted';

export interface Prospect {
  id: string;
  organisationId: string;
  organisationName: string;
  contactName: string;
  role: string;
  email: string;
  phone: string;
  city: string;
  campaignId: string;
  acquisitionSource: string;
  channel: string;
  outreachStatus: OutreachStatus;
  lastOutreachDate: string;
  notes: string;
  linkedOpportunityIds: string[];
  isDemo: true;
}

export type ArrivalMode =
  | 'Campaign Link (UTM)'
  | 'Website Referral'
  | 'Direct Visit'
  | 'Manual Internal Entry';

/**
 * How a buyer arrived. Direct visitors carry campaignId === null and are never
 * credited to a campaign.
 */
export interface AttributionContext {
  campaignId: string | null;
  campaignCode: string | null;
  campaignName: string | null;
  channel: string;
  source: string;
  medium: string;
  content?: string;
  term?: string;
  referrer?: string;
  prospectId?: string;
  arrivalMode: ArrivalMode;
}

export type OpportunityStage =
  | 'New Enquiry'
  | 'Assigned'
  | 'Qualified'
  | 'Technical Assessment'
  | 'Quotation Issued'
  | 'Follow-up'
  | 'Won'
  | 'Lost'
  /** Not now: the buyer expects to decide later (tender, funding, project start). Not pipeline, not lost. */
  | 'Future';

export type QualificationStatus = 'Pending Review' | 'Qualified' | 'Unqualified';

export type PurchaseTimeline =
  | 'Immediately'
  | 'Within 1 month'
  | '1–3 months'
  | '3–6 months'
  | 'Over 6 months'
  | 'Not yet known';

export interface TechnicalChecklist {
  siteTerrainReviewed: boolean;
  dutyCycleConfirmed: boolean;
  powertrainPreferenceConfirmed: boolean;
  sparesAndServiceChecked: boolean;
}

export interface NextAction {
  description: string;
  dueDate: string; // YYYY-MM-DD
  ownerId: string | null;
}

export type OutcomeCategory =
  | 'Technical fit confirmed'
  | 'Price / commercial terms'
  | 'Availability / lead time'
  | 'Support & spares confidence'
  | 'Relationship / responsiveness'
  | 'Funding deferred'
  | 'Chose competitor'
  | 'Requirement cancelled'
  | 'No response from buyer'
  | 'Not a qualified requirement'
  | 'Other';

export interface Opportunity {
  id: string;
  refCode: string;
  createdAt: string;
  updatedAt: string;
  stage: OpportunityStage;
  stageTimestamps: Partial<Record<OpportunityStage, string>>;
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
  equipmentName: string;
  attribution: AttributionContext;
  /** Anonymous session reference that submitted the enquiry, if online. */
  sessionRef?: string;
  ownerId: string | null;
  qualificationStatus: QualificationStatus;
  qualificationNotes: string;
  purchaseTimeline?: PurchaseTimeline;
  /** Only when voluntarily provided by the buyer. */
  budgetExpectation?: string;
  decisionMaker?: string;
  missingInformation?: string[];
  technicalAssessmentNotes: string;
  technicalChecklist: TechnicalChecklist;
  /** Salesperson's estimate. Never counted as revenue. */
  estimatedValueUsd?: number;
  nextAction?: NextAction | null;
  outcomeReason?: string;
  /** Date to revisit a 'Future' opportunity. */
  revisitDate?: string;
  outcomeCategory?: OutcomeCategory;
  /** Confirmed sales value — only set when an opportunity is Won. */
  recordedSalesValueUsd?: number;
  isDemo: true;
}

export type QuotationStatus =
  | 'Draft'
  | 'Issued'
  | 'Revision Requested'
  | 'Superseded'
  | 'Accepted'
  | 'Declined'
  | 'Expired';

/** Internal review recorded manually — not an automated approval workflow. */
export type QuotationReviewStatus = 'Not submitted' | 'Awaiting review' | 'Reviewed';

export interface QuotationRecord {
  id: string;
  quoteRef: string;
  version: number;
  opportunityId: string;
  equipmentId: string;
  equipmentName: string;
  quantity: number;
  unitPriceUsd: number;
  totalValueUsd: number;
  currency: 'USD';
  issuedDate: string;
  validUntil: string;
  status: QuotationStatus;
  reviewStatus: QuotationReviewStatus;
  ownerId: string | null;
  customerResponse?: string;
  lastFollowUpAt?: string;
  supersedesId?: string;
  notes: string;
  isDemo: true;
}

export type FollowUpType =
  | 'Call'
  | 'WhatsApp'
  | 'Email'
  | 'Meeting'
  | 'Site Visit'
  | 'Technical Sheet'
  | 'Quote Review';

export interface FollowUpTask {
  id: string;
  opportunityId: string;
  title: string;
  type: FollowUpType;
  dueDate: string;
  assigneeId: string;
  completed: boolean;
  completedAt?: string;
  notes: string;
  isDemo: true;
}

export type CommunicationChannel = 'Phone' | 'WhatsApp' | 'Email' | 'Meeting' | 'Site Visit' | 'Other';

export type CommunicationOutcome =
  | 'Positive — moving forward'
  | 'Information requested'
  | 'Awaiting buyer decision'
  | 'No response'
  | 'Negative — not proceeding';

export interface CommunicationRecord {
  id: string;
  timestamp: string;
  staffId: string;
  channel: CommunicationChannel;
  direction: 'Outbound' | 'Inbound';
  opportunityId?: string;
  prospectId?: string;
  contactName: string;
  summary: string;
  customerResponse: string;
  outcome: CommunicationOutcome;
  nextAction: string;
  followUpDate?: string;
  templateId?: string;
  /** Recorded manually by staff — no channel integration exists. */
  recordedManually: true;
  isDemo: true;
}

export type ActivityCategory =
  | 'Attribution'
  | 'Assignment'
  | 'Qualification'
  | 'Technical'
  | 'Quotation'
  | 'Follow-up'
  | 'Communication'
  | 'Next Action'
  | 'Outcome';

export interface ActivityLogEntry {
  id: string;
  opportunityId: string;
  timestamp: string;
  actor: string;
  category: ActivityCategory;
  summary: string;
  detail?: string;
}

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  territory: string;
  email: string;
  isDemo: true;
}

/** Buyer-journey interactions recorded on the public equipment experience. */
export type BuyerEventType =
  | 'Category Viewed'
  | 'Product Viewed'
  | 'Search Performed'
  | 'Filter Applied'
  | 'Comparison Added'
  | 'Technical Info Viewed'
  | 'Resource Accessed'
  | 'Enquiry Started'
  | 'Enquiry Submitted'
  | 'Contact Action';

/**
 * 'Fictional seed' — invented demonstration activity.
 * 'Demo session' — generated by someone clicking through this prototype in a browser.
 * Neither represents a real Nhaka buyer.
 */
export type BuyerEventOrigin = 'Fictional seed' | 'Demo session';

export interface BuyerEvent {
  id: string;
  timestamp: string;
  /** Anonymous, random per-browser-session reference. Not a person. */
  sessionRef: string;
  type: BuyerEventType;
  equipmentId?: string;
  category?: EquipmentCategoryId;
  /** Search term or filter value, where relevant. */
  value?: string;
  detail: string;
  campaignId: string | null;
  source: string;
  medium: string;
  /** Set only when the visitor later identified themselves by submitting an enquiry. */
  opportunityId?: string;
  origin: BuyerEventOrigin;
}

export interface SystemState {
  schemaVersion: 2;
  equipment: EquipmentItem[];
  campaigns: Campaign[];
  organisations: TargetOrganisation[];
  prospects: Prospect[];
  opportunities: Opportunity[];
  quotations: QuotationRecord[];
  followUps: FollowUpTask[];
  communications: CommunicationRecord[];
  activities: ActivityLogEntry[];
  staff: StaffMember[];
  buyerEvents: BuyerEvent[];
  /** Attribution of the current public visitor session. */
  activeAttribution: AttributionContext;
  /** Anonymous reference for the current public visitor session. */
  activeSessionRef: string;
  /** Fixed demo clock so that overdue / ageing calculations are reproducible. */
  referenceNowIso: string;
}
