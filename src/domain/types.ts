export type WorkspaceMode = 'public' | 'internal';

export type PublicRoute =
  | { page: 'discovery' }
  | { page: 'construction' }
  | { page: 'product'; equipmentId: string }
  | {
      page: 'enquiry';
      equipmentId?: string;
      supplyPreference?: 'Purchase' | 'Hire Enquiry' | 'Special Order';
    }
  | { page: 'confirmation'; opportunityId: string }
  | { page: 'contact' };

export type InternalSection =
  | 'overview'
  | 'acquisition'
  | 'campaigns'
  | 'prospects'
  | 'enquiries'
  | 'opportunities'
  | 'opportunity_detail'
  | 'equipment'
  | 'quotations'
  | 'followups'
  | 'reports'
  | 'team';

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
  supplyModes: Array<'Purchase' | 'Hire Enquiry' | 'Special Order'>;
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

export type IntegrationType =
  | 'Manual Record'
  | 'Simulated Activity'
  | 'Future Integration';

export type CampaignStatus = 'Active (Demo)' | 'Planned (Demo)' | 'Completed (Demo)';

export interface Campaign {
  id: string;
  code: string;
  name: string;
  targetAudience: string;
  purpose: string;
  channel: string;
  source: string;
  status: CampaignStatus;
  integrationType: IntegrationType;
  targetCategory: EquipmentCategoryId;
  startDate: string;
  outreachTouches: number;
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

export type OutreachStatus =
  | 'Identified'
  | 'Outreach Logged'
  | 'Responded'
  | 'Enquiry Submitted';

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

export interface AttributionContext {
  campaignId: string;
  campaignCode: string;
  campaignName: string;
  channel: string;
  source: string;
  prospectId?: string;
  arrivalMode: 'Simulated Campaign Link' | 'Direct Public Entry' | 'Manual Internal Entry';
}

export type OpportunityStage =
  | 'New Enquiry'
  | 'Assigned'
  | 'Qualified'
  | 'Technical Assessment'
  | 'Quotation Issued'
  | 'Follow-up'
  | 'Won'
  | 'Lost';

export type QualificationStatus = 'Pending Review' | 'Qualified' | 'Unqualified';

export interface TechnicalChecklist {
  siteTerrainReviewed: boolean;
  dutyCycleConfirmed: boolean;
  powertrainPreferenceConfirmed: boolean;
  sparesAndServiceChecked: boolean;
}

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
  supplyPreference: 'Purchase' | 'Hire Enquiry' | 'Special Order';
  requirements: string;
  equipmentId: string;
  equipmentName: string;
  attribution: AttributionContext;
  ownerId: string | null;
  qualificationStatus: QualificationStatus;
  qualificationNotes: string;
  technicalAssessmentNotes: string;
  technicalChecklist: TechnicalChecklist;
  outcomeReason?: string;
  recordedSalesValueUsd?: number;
  isDemo: true;
}

export type QuotationStatus = 'Draft' | 'Issued' | 'Revised' | 'Accepted' | 'Declined';

export interface QuotationRecord {
  id: string;
  quoteRef: string;
  opportunityId: string;
  equipmentId: string;
  equipmentName: string;
  quantity: number;
  unitPriceUsd: number;
  totalValueUsd: number;
  issuedDate: string;
  validUntil: string;
  status: QuotationStatus;
  notes: string;
  isDemo: true;
}

export type FollowUpType = 'Call' | 'Site Visit' | 'Technical Sheet' | 'Quote Review';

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

export type ActivityCategory =
  | 'Attribution'
  | 'Assignment'
  | 'Qualification'
  | 'Technical'
  | 'Quotation'
  | 'Follow-up'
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

export type EngagementEventType =
  | 'Product View'
  | 'Spec Inspection'
  | 'Comparison Added'
  | 'Enquiry Started'
  | 'Enquiry Submitted';

export interface EquipmentEngagement {
  equipmentId: string;
  views: number;
  specInspections: number;
  comparisons: number;
  purchaseInterest: number;
  hireInterest: number;
  specialOrderInterest: number;
  lastActivityAt: string;
}

export interface EngagementEvent {
  id: string;
  timestamp: string;
  equipmentId: string;
  equipmentName: string;
  eventType: EngagementEventType;
  campaignCode: string;
  detail: string;
}

export interface SystemState {
  equipment: EquipmentItem[];
  campaigns: Campaign[];
  organisations: TargetOrganisation[];
  prospects: Prospect[];
  opportunities: Opportunity[];
  quotations: QuotationRecord[];
  followUps: FollowUpTask[];
  activities: ActivityLogEntry[];
  staff: StaffMember[];
  equipmentEngagement: EquipmentEngagement[];
  engagementEvents: EngagementEvent[];
  activeAttribution: AttributionContext;
  referenceNowIso: string;
}
