import {
  ActivityLogEntry,
  AttributionContext,
  BuyerEvent,
  BuyerEventType,
  Campaign,
  CommunicationRecord,
  EquipmentItem,
  Opportunity,
  SystemState,
} from './types';
import { SEED_EQUIPMENT } from './seedEquipment';
import { DIRECT_ATTRIBUTION, attributionForCampaign } from './workflows';

/**
 * ALL DATA IN THIS FILE IS FICTIONAL.
 * Organisations, people, prices, specifications, campaign costs and buyer
 * activity are invented for demonstration and do not represent Nhaka records.
 */

export const OFFICIAL_NHAKA_LINKS = [
  { label: 'Nhaka official website', url: 'https://nhaka.co.zw/', description: 'Primary corporate website' },
  { label: 'About Nhaka', url: 'https://nhaka.co.zw/about-us/', description: 'Company background' },
  {
    label: 'Construction services',
    url: 'https://nhaka.co.zw/service/construction/',
    description: 'Official construction equipment overview',
  },
  { label: 'FAQs', url: 'https://nhaka.co.zw/faqs/', description: 'Official buyer FAQs' },
  { label: 'Contact Nhaka', url: 'https://nhaka.co.zw/contact-us/', description: 'Official contact details' },
];

export const DEMO_REFERENCE_NOW = '2026-12-02T09:00:00.000Z';

/** The single connected demonstration journey. */
export const DEMO_JOURNEY = {
  organisationId: 'ORG-001',
  prospectId: 'PROS-001',
  campaignId: 'CMP-DEMO-01',
  equipmentId: 'EQ-PLATE-95',
  compareWithId: 'EQ-RAM-72',
  company: 'Mupfure Civil Works (Pvt) Ltd (Demo)',
  contact: 'Tendai Mupfure (Demo)',
} as const;

/** The fictional buyer's structured enquiry, used by the presenter prefill. */
export const DEMO_ENQUIRY = {
  companyName: DEMO_JOURNEY.company,
  contactName: DEMO_JOURNEY.contact,
  role: 'Plant & Procurement Manager',
  email: 't.mupfure@demo-contractor.invalid',
  phone: '+263 77 000 0101 (Demo)',
  city: 'Msasa, Harare',
  application: 'Industrial access road — crusher-run sub-base in 200 mm lifts, plus kerb-side block paving',
  quantity: 2,
  supplyPreference: 'Purchase' as const,
  requirements: 'Two forward plate compactors. Need paving pads and a list of routine wear parts. Site starts mid-December.',
  equipmentId: DEMO_JOURNEY.equipmentId,
  purchaseTimeline: 'Within 1 month' as const,
  budgetExpectation: '',
  privacyAcknowledged: true,
};

const SEED_CAMPAIGNS: Campaign[] = [
  {
    id: 'CMP-DEMO-01',
    code: 'CMP-DEMO-01',
    name: 'Harare roadworks compaction — LinkedIn outreach (Demo)',
    targetAudience: 'Civil roadworks contractors, municipal sub-contractors and paving firms in Harare & Mashonaland',
    purpose: 'Generate qualified plate compactor and rammer enquiries ahead of the dry-season road rehabilitation programme.',
    channel: 'LinkedIn sponsored post + direct messages',
    source: 'LinkedIn',
    utmSource: 'linkedin',
    utmMedium: 'social',
    utmCampaign: 'cmp-demo-01-harare-compaction',
    status: 'Active (Demo)',
    integrationType: 'Simulated Activity',
    targetCategory: 'construction',
    startDate: '2026-11-04',
    endDate: '2026-12-18',
    ownerId: 'STF-04',
    outreachTouches: 24,
    actualCostUsd: null,
    reportedReach: null,
    notes: 'LinkedIn Ads is not connected. Visits are simulated; cost has not been supplied.',
    isDemo: true,
  },
  {
    id: 'CMP-DEMO-02',
    code: 'CMP-DEMO-02',
    name: 'Midlands trenching accounts — field & phone (Demo)',
    targetAudience: 'Water and sewer trenching contractors in Kwekwe, Gweru and Bulawayo',
    purpose: 'Qualify fleet replacement and hire requirements for rammers and plate compactors.',
    channel: 'Field visits and phone calls',
    source: 'Field sales',
    utmSource: 'field-sales',
    utmMedium: 'offline',
    utmCampaign: 'cmp-demo-02-midlands-trenching',
    status: 'Active (Demo)',
    integrationType: 'Manual Record',
    targetCategory: 'construction',
    startDate: '2026-11-12',
    ownerId: 'STF-03',
    outreachTouches: 16,
    actualCostUsd: 450,
    reportedReach: null,
    notes: 'Fictional cost: fuel and travel for two field days. Recorded manually.',
    isDemo: true,
  },
  {
    id: 'CMP-DEMO-03',
    code: 'CMP-DEMO-03',
    name: 'nhaka.co.zw construction page referral (Demo)',
    targetAudience: 'Visitors to the Construction Services page on nhaka.co.zw',
    purpose: 'Route website visitors into structured equipment enquiries with attribution intact.',
    channel: 'Official website link',
    source: 'nhaka.co.zw',
    utmSource: 'nhaka.co.zw',
    utmMedium: 'referral',
    utmCampaign: 'cmp-demo-03-website-construction',
    status: 'Active (Demo)',
    integrationType: 'Future Integration',
    targetCategory: 'construction',
    startDate: '2026-11-20',
    ownerId: 'STF-04',
    outreachTouches: 0,
    actualCostUsd: null,
    reportedReach: null,
    notes: 'Requires a tagged link to be added to https://nhaka.co.zw/service/construction/.',
    isDemo: true,
  },
  {
    id: 'CMP-DEMO-04',
    code: 'CMP-DEMO-04',
    name: 'Google search — compaction equipment (Demo)',
    targetAudience: 'Contractors searching for plate compactors, rammers and rollers in Zimbabwe',
    purpose: 'Capture active search demand for compaction equipment.',
    channel: 'Google Ads search',
    source: 'Google',
    utmSource: 'google',
    utmMedium: 'cpc',
    utmCampaign: 'cmp-demo-04-search-compaction',
    status: 'Active (Demo)',
    integrationType: 'Simulated Activity',
    targetCategory: 'construction',
    startDate: '2026-11-10',
    ownerId: 'STF-04',
    outreachTouches: 0,
    actualCostUsd: 620,
    reportedReach: null,
    notes: 'Fictional spend figure. Google Ads is not connected; impressions are not available.',
    isDemo: true,
  },
];

function noChecks() {
  return {
    siteTerrainReviewed: false,
    dutyCycleConfirmed: false,
    powertrainPreferenceConfirmed: false,
    sparesAndServiceChecked: false,
  };
}
function allChecks() {
  return { siteTerrainReviewed: true, dutyCycleConfirmed: true, powertrainPreferenceConfirmed: true, sparesAndServiceChecked: true };
}

function eqName(id: string) {
  return SEED_EQUIPMENT.find((e) => e.id === id)!.name;
}

function cmpAttr(id: string, extras: Partial<AttributionContext> = {}): AttributionContext {
  return { ...attributionForCampaign(SEED_CAMPAIGNS.find((c) => c.id === id)!), ...extras };
}

const MANUAL_FIELD_ATTR: AttributionContext = {
  ...cmpAttr('CMP-DEMO-02'),
  arrivalMode: 'Manual Internal Entry',
};

const SEED_OPPORTUNITIES: Opportunity[] = [
  {
    id: 'OPP-1001',
    refCode: 'ENQ-DEMO-1001',
    createdAt: '2026-11-18T08:30:00.000Z',
    updatedAt: '2026-11-27T15:10:00.000Z',
    stage: 'Won',
    stageTimestamps: {
      'New Enquiry': '2026-11-18T08:30:00.000Z',
      Assigned: '2026-11-18T10:00:00.000Z',
      Qualified: '2026-11-19T09:15:00.000Z',
      'Technical Assessment': '2026-11-20T14:00:00.000Z',
      'Quotation Issued': '2026-11-22T11:30:00.000Z',
      Won: '2026-11-27T15:10:00.000Z',
    },
    companyName: 'Matopos Paving & Surfacing Co. (Demo)',
    contactName: 'Nomsa Ndlovu (Demo)',
    role: 'Operations Lead',
    email: 'n.ndlovu@demo-contractor.invalid',
    phone: '+263 77 000 0303 (Demo)',
    city: 'Bulawayo',
    application: 'Interlocking block paving & compacted crusher-run base',
    quantity: 2,
    supplyPreference: 'Purchase',
    requirements: 'Two forward plate compactors with protective roll cage and spare drive belts.',
    equipmentId: 'EQ-PLATE-95',
    equipmentName: eqName('EQ-PLATE-95'),
    attribution: cmpAttr('CMP-DEMO-01', { prospectId: 'PROS-003' }),
    sessionRef: 'S-MTP001',
    ownerId: 'STF-01',
    qualificationStatus: 'Qualified',
    qualificationNotes: 'Active commercial yard contract in Belmont; budget approved.',
    purchaseTimeline: 'Within 1 month',
    decisionMaker: 'Nomsa Ndlovu (Demo) — Operations Lead',
    missingInformation: [],
    technicalAssessmentNotes: '95 kg class suits 60 mm pavers; rubber pad kit recommended.',
    technicalChecklist: allChecks(),
    estimatedValueUsd: 3700,
    nextAction: null,
    outcomeCategory: 'Technical fit confirmed',
    outcomeReason: 'Technical fit and spares availability confirmed on site visit.',
    recordedSalesValueUsd: 3700,
    isDemo: true,
  },
  {
    id: 'OPP-1002',
    refCode: 'ENQ-DEMO-1002',
    createdAt: '2026-11-22T09:15:00.000Z',
    updatedAt: '2026-11-28T09:30:00.000Z',
    stage: 'Follow-up',
    stageTimestamps: {
      'New Enquiry': '2026-11-22T09:15:00.000Z',
      Assigned: '2026-11-22T11:45:00.000Z',
      Qualified: '2026-11-24T10:00:00.000Z',
      'Technical Assessment': '2026-11-26T16:20:00.000Z',
      'Quotation Issued': '2026-11-28T09:30:00.000Z',
      'Follow-up': '2026-11-28T09:40:00.000Z',
    },
    companyName: 'Kwekwe Urban Infrastructure Partners (Demo)',
    contactName: 'Farai Dube (Demo)',
    role: 'Contracts Director',
    email: 'f.dube@demo-contractor.invalid',
    phone: '+263 71 000 0202 (Demo)',
    city: 'Kwekwe',
    application: 'Sewer reticulation trench compaction in clay-loam soils',
    quantity: 3,
    supplyPreference: 'Purchase',
    requirements: 'Three trench rammers capable of 500 mm narrow trench access.',
    equipmentId: 'EQ-RAM-72',
    equipmentName: eqName('EQ-RAM-72'),
    attribution: { ...MANUAL_FIELD_ATTR, prospectId: 'PROS-002' },
    ownerId: 'STF-02',
    qualificationStatus: 'Qualified',
    qualificationNotes: 'Municipal subcontract active; procurement committee reviewing quote.',
    purchaseTimeline: 'Within 1 month',
    decisionMaker: 'Procurement committee (meets Thursdays)',
    missingInformation: [],
    technicalAssessmentNotes: 'Clay-loam backfill confirmed; 285 mm shoe clears 500 mm shored trench.',
    technicalChecklist: allChecks(),
    estimatedValueUsd: 4860,
    nextAction: {
      description: 'Call Farai Dube for committee decision on QT-DEMO-2026-044',
      dueDate: '2026-12-01',
      ownerId: 'STF-02',
    },
    isDemo: true,
  },
  {
    id: 'OPP-1003',
    refCode: 'ENQ-DEMO-1003',
    createdAt: '2026-11-25T13:40:00.000Z',
    updatedAt: '2026-11-30T08:50:00.000Z',
    stage: 'Technical Assessment',
    stageTimestamps: {
      'New Enquiry': '2026-11-25T13:40:00.000Z',
      Assigned: '2026-11-25T15:00:00.000Z',
      Qualified: '2026-11-27T11:20:00.000Z',
      'Technical Assessment': '2026-11-30T08:50:00.000Z',
    },
    companyName: 'Eastern Highlands Quarry & Build (Demo)',
    contactName: 'Kudzai Chikwanda (Demo)',
    role: 'Site Engineer',
    email: 'k.chikwanda@demo-contractor.invalid',
    phone: '+263 78 000 0404 (Demo)',
    city: 'Mutare',
    application: 'Roadside storm-drain culvert concrete pouring',
    quantity: 1,
    supplyPreference: 'Hire Enquiry',
    requirements: '8-week site hire or outright purchase depending on mobilisation cost to Mutare.',
    equipmentId: 'EQ-MIX-350',
    equipmentName: eqName('EQ-MIX-350'),
    attribution: cmpAttr('CMP-DEMO-03', { prospectId: 'PROS-004', referrer: 'https://nhaka.co.zw/service/construction/' }),
    sessionRef: 'S-EHQ003',
    ownerId: 'STF-01',
    qualificationStatus: 'Qualified',
    qualificationNotes: 'Comparing 8-week hire vs purchase for Manicaland culvert package.',
    purchaseTimeline: '1–3 months',
    missingInformation: ['Decision-making contact'],
    technicalAssessmentNotes: 'Confirming tow-hitch standard and diesel vs petrol preference.',
    technicalChecklist: { siteTerrainReviewed: true, dutyCycleConfirmed: true, powertrainPreferenceConfirmed: false, sparesAndServiceChecked: false },
    estimatedValueUsd: 2400,
    nextAction: {
      description: 'Send diesel vs petrol operating note to Mutare engineer',
      dueDate: '2026-12-04',
      ownerId: 'STF-01',
    },
    isDemo: true,
  },
  {
    id: 'OPP-1004',
    refCode: 'ENQ-DEMO-1004',
    createdAt: '2026-11-14T10:10:00.000Z',
    updatedAt: '2026-11-24T17:00:00.000Z',
    stage: 'Lost',
    stageTimestamps: {
      'New Enquiry': '2026-11-14T10:10:00.000Z',
      Assigned: '2026-11-14T12:00:00.000Z',
      Qualified: '2026-11-15T14:30:00.000Z',
      'Technical Assessment': '2026-11-17T09:00:00.000Z',
      'Quotation Issued': '2026-11-19T10:00:00.000Z',
      Lost: '2026-11-24T17:00:00.000Z',
    },
    companyName: 'Gweru Civic Surfaces Ltd (Demo)',
    contactName: 'P. Moyo (Demo)',
    role: 'Procurement Officer',
    email: 'p.moyo@demo-contractor.invalid',
    phone: '+263 71 000 0606 (Demo)',
    city: 'Gweru',
    application: 'Parking apron asphalt patching',
    quantity: 1,
    supplyPreference: 'Special Order',
    requirements: 'Twin-drum vibratory roller with water sprinkler system.',
    equipmentId: 'EQ-ROLL-650',
    equipmentName: eqName('EQ-ROLL-650'),
    attribution: MANUAL_FIELD_ATTR,
    ownerId: 'STF-03',
    qualificationStatus: 'Qualified',
    qualificationNotes: 'Tender scope validated; special-order lead time required.',
    purchaseTimeline: '1–3 months',
    missingInformation: [],
    technicalAssessmentNotes: '650 mm twin drum matched parking apron plan.',
    technicalChecklist: allChecks(),
    estimatedValueUsd: 6400,
    nextAction: null,
    outcomeCategory: 'Funding deferred',
    outcomeReason: 'Project funding deferred to next financial quarter.',
    isDemo: true,
  },
  {
    id: 'OPP-1005',
    refCode: 'ENQ-DEMO-1005',
    createdAt: '2026-12-01T14:20:00.000Z',
    updatedAt: '2026-12-01T14:20:00.000Z',
    stage: 'New Enquiry',
    stageTimestamps: { 'New Enquiry': '2026-12-01T14:20:00.000Z' },
    companyName: 'Chitungwiza Road Maintenance Crew (Demo)',
    contactName: 'S. Gumbo (Demo)',
    role: 'Site Foreman',
    email: 's.gumbo@demo-contractor.invalid',
    phone: '+263 77 000 0707 (Demo)',
    city: 'Chitungwiza',
    application: 'Shoulder reinstatement & crushed stone compaction',
    quantity: 1,
    supplyPreference: 'Purchase',
    requirements: 'Availability and parts support timeline.',
    equipmentId: 'EQ-PLATE-95',
    equipmentName: eqName('EQ-PLATE-95'),
    attribution: { ...DIRECT_ATTRIBUTION },
    sessionRef: 'S-CRM005',
    ownerId: null,
    qualificationStatus: 'Pending Review',
    qualificationNotes: '',
    purchaseTimeline: 'Not yet known',
    missingInformation: ['Purchasing timeline', 'Decision-making contact', 'Detailed technical requirements'],
    technicalAssessmentNotes: '',
    technicalChecklist: noChecks(),
    nextAction: null,
    isDemo: true,
  },
  {
    id: 'OPP-1006',
    refCode: 'ENQ-DEMO-1006',
    createdAt: '2026-11-19T07:50:00.000Z',
    updatedAt: '2026-11-30T16:05:00.000Z',
    stage: 'Follow-up',
    stageTimestamps: {
      'New Enquiry': '2026-11-19T07:50:00.000Z',
      Assigned: '2026-11-19T09:00:00.000Z',
      Qualified: '2026-11-20T10:30:00.000Z',
      'Technical Assessment': '2026-11-21T13:00:00.000Z',
      'Quotation Issued': '2026-11-24T10:00:00.000Z',
      'Follow-up': '2026-11-27T09:00:00.000Z',
    },
    companyName: 'Ruwa Estates Developers (Demo)',
    contactName: 'Chipo Marufu (Demo)',
    role: 'Project Manager',
    email: 'c.marufu@demo-contractor.invalid',
    phone: '+263 77 000 0808 (Demo)',
    city: 'Ruwa',
    application: 'Residential estate roads — sub-base and block paving',
    quantity: 4,
    supplyPreference: 'Purchase',
    requirements: 'Four plate compactors for two paving crews; paving pads required.',
    equipmentId: 'EQ-PLATE-95',
    equipmentName: eqName('EQ-PLATE-95'),
    attribution: cmpAttr('CMP-DEMO-01', { content: 'carousel-paving' }),
    sessionRef: 'S-RED006',
    ownerId: 'STF-01',
    qualificationStatus: 'Qualified',
    qualificationNotes: 'Estate phase 2 roadworks start January; board approved equipment budget.',
    purchaseTimeline: '1–3 months',
    budgetExpectation: 'Around USD 7,000 for four units (buyer stated)',
    decisionMaker: 'Chipo Marufu (Demo) with finance director sign-off',
    missingInformation: [],
    technicalAssessmentNotes: 'Paving pads needed for 60 mm and 80 mm blocks.',
    technicalChecklist: allChecks(),
    estimatedValueUsd: 7600,
    nextAction: {
      description: 'Prepare revised quotation with paving pads and 30-day payment terms request',
      dueDate: '2026-12-02',
      ownerId: 'STF-01',
    },
    isDemo: true,
  },
  {
    id: 'OPP-1007',
    refCode: 'ENQ-DEMO-1007',
    createdAt: '2026-11-16T12:05:00.000Z',
    updatedAt: '2026-11-20T09:30:00.000Z',
    stage: 'Qualified',
    stageTimestamps: {
      'New Enquiry': '2026-11-16T12:05:00.000Z',
      Assigned: '2026-11-16T15:30:00.000Z',
      Qualified: '2026-11-20T09:30:00.000Z',
    },
    companyName: 'Masvingo Water Works Contractors (Demo)',
    contactName: 'L. Shumba (Demo)',
    role: 'Plant Coordinator',
    email: 'l.shumba@demo-contractor.invalid',
    phone: '+263 78 000 0909 (Demo)',
    city: 'Masvingo',
    application: 'Water main trench backfill',
    quantity: 2,
    supplyPreference: 'Hire Enquiry',
    requirements: 'Two rammers for 10-week hire; may convert to purchase.',
    equipmentId: 'EQ-RAM-72',
    equipmentName: eqName('EQ-RAM-72'),
    attribution: cmpAttr('CMP-DEMO-04', { term: 'trench rammer hire' }),
    sessionRef: 'S-MWW007',
    ownerId: 'STF-02',
    qualificationStatus: 'Qualified',
    qualificationNotes: 'Contract confirmed; hire terms not yet discussed.',
    purchaseTimeline: 'Within 1 month',
    missingInformation: ['Decision-making contact'],
    technicalAssessmentNotes: '',
    technicalChecklist: noChecks(),
    estimatedValueUsd: 3240,
    nextAction: null,
    isDemo: true,
  },
  {
    id: 'OPP-1008',
    refCode: 'ENQ-DEMO-1008',
    createdAt: '2026-11-12T11:00:00.000Z',
    updatedAt: '2026-11-27T10:15:00.000Z',
    stage: 'Follow-up',
    stageTimestamps: {
      'New Enquiry': '2026-11-12T11:00:00.000Z',
      Assigned: '2026-11-12T13:00:00.000Z',
      Qualified: '2026-11-14T10:00:00.000Z',
      'Technical Assessment': '2026-11-17T11:00:00.000Z',
      'Quotation Issued': '2026-11-20T09:00:00.000Z',
      'Follow-up': '2026-11-27T10:15:00.000Z',
    },
    companyName: 'Norton Agro-Processing (Demo)',
    contactName: 'G. Mlambo (Demo)',
    role: 'Facilities Manager',
    email: 'g.mlambo@demo-contractor.invalid',
    phone: '+263 71 000 1010 (Demo)',
    city: 'Norton',
    application: 'Concrete slabs and drainage for new grain store',
    quantity: 1,
    supplyPreference: 'Purchase',
    requirements: 'One 350 L mixer, diesel preferred.',
    equipmentId: 'EQ-MIX-350',
    equipmentName: eqName('EQ-MIX-350'),
    attribution: cmpAttr('CMP-DEMO-04', { term: 'concrete mixer price' }),
    sessionRef: 'S-NAP008',
    ownerId: 'STF-01',
    qualificationStatus: 'Qualified',
    qualificationNotes: 'Construction start confirmed for January.',
    purchaseTimeline: '1–3 months',
    decisionMaker: 'G. Mlambo (Demo)',
    missingInformation: [],
    technicalAssessmentNotes: 'Diesel unit confirmed; road tow frame suitable.',
    technicalChecklist: allChecks(),
    estimatedValueUsd: 2950,
    nextAction: {
      description: 'Check purchase timing before the quotation expires',
      dueDate: '2026-12-03',
      ownerId: 'STF-01',
    },
    isDemo: true,
  },
  {
    id: 'OPP-1009',
    refCode: 'ENQ-DEMO-1009',
    createdAt: '2026-10-08T09:20:00.000Z',
    updatedAt: '2026-10-21T14:00:00.000Z',
    stage: 'Won',
    stageTimestamps: {
      'New Enquiry': '2026-10-08T09:20:00.000Z',
      Assigned: '2026-10-08T11:00:00.000Z',
      Qualified: '2026-10-09T10:00:00.000Z',
      'Technical Assessment': '2026-10-12T10:00:00.000Z',
      'Quotation Issued': '2026-10-14T09:00:00.000Z',
      Won: '2026-10-21T14:00:00.000Z',
    },
    companyName: 'Chinhoyi Paving Co. (Demo)',
    contactName: 'R. Makoni (Demo)',
    role: 'Owner',
    email: 'r.makoni@demo-contractor.invalid',
    phone: '+263 77 000 1111 (Demo)',
    city: 'Chinhoyi',
    application: 'Driveway block paving',
    quantity: 1,
    supplyPreference: 'Purchase',
    requirements: 'Single plate compactor with paving pad.',
    equipmentId: 'EQ-PLATE-95',
    equipmentName: eqName('EQ-PLATE-95'),
    attribution: { ...DIRECT_ATTRIBUTION },
    sessionRef: 'S-CPC009',
    ownerId: 'STF-01',
    qualificationStatus: 'Qualified',
    qualificationNotes: 'Owner-operator; immediate need.',
    purchaseTimeline: 'Immediately',
    decisionMaker: 'R. Makoni (Demo)',
    missingInformation: [],
    technicalAssessmentNotes: 'Standard configuration.',
    technicalChecklist: allChecks(),
    estimatedValueUsd: 1850,
    nextAction: null,
    outcomeCategory: 'Relationship / responsiveness',
    outcomeReason: 'Same-day quotation and clear spares answer.',
    recordedSalesValueUsd: 1850,
    isDemo: true,
  },
  {
    id: 'OPP-1010',
    refCode: 'ENQ-DEMO-1010',
    createdAt: '2026-11-23T15:10:00.000Z',
    updatedAt: '2026-11-24T09:40:00.000Z',
    stage: 'Lost',
    stageTimestamps: {
      'New Enquiry': '2026-11-23T15:10:00.000Z',
      Assigned: '2026-11-23T16:00:00.000Z',
      Lost: '2026-11-24T09:40:00.000Z',
    },
    companyName: 'Private individual (Demo)',
    contactName: 'A. Banda (Demo)',
    role: 'Homeowner',
    email: 'a.banda@demo-person.invalid',
    phone: '+263 77 000 1212 (Demo)',
    city: 'Harare',
    application: 'Garden path',
    quantity: 1,
    supplyPreference: 'Hire Enquiry',
    requirements: 'One weekend only.',
    equipmentId: 'EQ-ROLL-650',
    equipmentName: eqName('EQ-ROLL-650'),
    attribution: cmpAttr('CMP-DEMO-04', { term: 'twin drum roller' }),
    sessionRef: 'S-PIB010',
    ownerId: 'STF-03',
    qualificationStatus: 'Unqualified',
    qualificationNotes: 'Domestic one-off use; roller is oversized for the job. Referred to general hire options.',
    purchaseTimeline: 'Immediately',
    missingInformation: [],
    technicalAssessmentNotes: '',
    technicalChecklist: noChecks(),
    nextAction: null,
    outcomeCategory: 'Not a qualified requirement',
    outcomeReason: 'Closed at qualification — not a commercial equipment requirement.',
    isDemo: true,
  },
];

/** Deterministic PRNG so the fictional event log is identical on every reset. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface SourceProfile {
  campaignId: string | null;
  source: string;
  medium: string;
  sessions: number;
  startDay: number; // day-of-period index (0 = 2026-11-03)
}

const SEARCH_TERMS = [
  'plate compactor',
  'trench rammer',
  'roller hire',
  'concrete mixer price',
  'compactor for paving',
  'twin drum roller',
  'rammer hire harare',
];

/**
 * Builds a fictional buyer-event log. Each anonymous session is a plausible
 * browse path. Product weights deliberately make the roller high-engagement /
 * low-enquiry so the demand analysis has something to find.
 */
export function buildSeedBuyerEvents(equipment: EquipmentItem[], opportunities: Opportunity[]): BuyerEvent[] {
  const rnd = mulberry32(20261202);
  const events: BuyerEvent[] = [];
  const start = Date.parse('2026-11-03T06:00:00.000Z');
  const DAY = 86400000;
  let n = 0;

  const push = (
    sessionRef: string,
    t: number,
    type: BuyerEventType,
    prof: { campaignId: string | null; source: string; medium: string },
    detail: string,
    equipmentId?: string,
    value?: string,
    opportunityId?: string
  ) => {
    n += 1;
    events.push({
      id: `EVT-S${String(n).padStart(4, '0')}`,
      timestamp: new Date(t).toISOString(),
      sessionRef,
      type,
      equipmentId,
      category: 'construction',
      value,
      detail,
      campaignId: prof.campaignId,
      source: prof.source,
      medium: prof.medium,
      opportunityId,
      origin: 'Fictional seed',
    });
  };

  const weights: Array<[string, number]> = [
    ['EQ-PLATE-95', 0.36],
    ['EQ-ROLL-650', 0.27],
    ['EQ-RAM-72', 0.22],
    ['EQ-MIX-350', 0.15],
  ];
  const pickEq = () => {
    let r = rnd();
    for (const [id, w] of weights) {
      if ((r -= w) <= 0) return id;
    }
    return weights[0][0];
  };
  const code = (id: string) => equipment.find((e) => e.id === id)?.code ?? id;

  const profiles: SourceProfile[] = [
    { campaignId: 'CMP-DEMO-01', source: 'LinkedIn', medium: 'social', sessions: 20, startDay: 1 },
    { campaignId: 'CMP-DEMO-04', source: 'Google', medium: 'cpc', sessions: 26, startDay: 7 },
    { campaignId: 'CMP-DEMO-03', source: 'nhaka.co.zw', medium: 'referral', sessions: 11, startDay: 17 },
    { campaignId: null, source: 'Direct', medium: '(none)', sessions: 17, startDay: 0 },
  ];

  let s = 0;
  for (const prof of profiles) {
    for (let i = 0; i < prof.sessions; i++) {
      s += 1;
      const ref = `S-${(0x1a2b + s * 7919).toString(36).toUpperCase().slice(-5).padStart(5, '0')}`;
      const day = prof.startDay + Math.floor(rnd() * (29 - prof.startDay));
      let t = start + day * DAY + Math.floor(rnd() * 10 * 3600000);
      const step = () => (t += 30000 + Math.floor(rnd() * 150000));

      const sawCategory = rnd() < 0.6;
      if (sawCategory) push(ref, step(), 'Category Viewed', prof, 'Opened construction equipment catalogue');
      if (sawCategory && rnd() < 0.18) continue; // left after the catalogue page
      if (rnd() < 0.32) {
        const term = SEARCH_TERMS[Math.floor(rnd() * SEARCH_TERMS.length)];
        push(ref, step(), 'Search Performed', prof, `Searched "${term}"`, undefined, term);
      }
      if (rnd() < 0.22) {
        const f = rnd() < 0.5 ? 'Hire Enquiry' : 'Soil & Aggregate Compaction';
        push(ref, step(), 'Filter Applied', prof, `Filtered by ${f}`, undefined, f);
      }
      const primary = pickEq();
      push(ref, step(), 'Product Viewed', prof, `Viewed ${code(primary)}`, primary);
      const isRoller = primary === 'EQ-ROLL-650';
      if (rnd() < (isRoller ? 0.75 : 0.5)) push(ref, step(), 'Technical Info Viewed', prof, `Opened specifications for ${code(primary)}`, primary, 'Specifications');
      if (rnd() < (isRoller ? 0.5 : 0.3)) push(ref, step(), 'Technical Info Viewed', prof, `Opened application fit guide for ${code(primary)}`, primary, 'Application fit');
      if (rnd() < (isRoller ? 0.45 : 0.22)) {
        const other = pickEq();
        if (other !== primary) {
          push(ref, step(), 'Comparison Added', prof, `Compared ${code(primary)} with ${code(other)}`, primary);
          push(ref, step(), 'Product Viewed', prof, `Viewed ${code(other)}`, other);
        }
      }
      if (rnd() < 0.14) push(ref, step(), 'Resource Accessed', prof, `Opened spec sheet placeholder for ${code(primary)}`, primary, 'Spec sheet');
      if (rnd() < (isRoller ? 0.2 : 0.11)) push(ref, step(), 'Enquiry Started', prof, `Started enquiry form for ${code(primary)} — not submitted`, primary);
      if (rnd() < 0.07) push(ref, step(), 'Contact Action', prof, 'Selected "Call Nhaka" contact option', primary, 'Phone');
    }
  }

  // Sessions that ended in the seeded online enquiries.
  for (const opp of opportunities) {
    if (!opp.sessionRef) continue;
    const prof = { campaignId: opp.attribution.campaignId, source: opp.attribution.source, medium: opp.attribution.medium };
    let t = Date.parse(opp.createdAt) - 14 * 60000;
    const step = () => (t += 90000 + Math.floor(rnd() * 60000));
    if (opp.attribution.term) {
      push(opp.sessionRef, step(), 'Search Performed', prof, `Searched "${opp.attribution.term}"`, undefined, opp.attribution.term, opp.id);
    } else {
      push(opp.sessionRef, step(), 'Category Viewed', prof, 'Opened construction equipment catalogue', undefined, undefined, opp.id);
    }
    push(opp.sessionRef, step(), 'Product Viewed', prof, `Viewed ${code(opp.equipmentId)}`, opp.equipmentId, undefined, opp.id);
    push(opp.sessionRef, step(), 'Technical Info Viewed', prof, `Opened specifications for ${code(opp.equipmentId)}`, opp.equipmentId, 'Specifications', opp.id);
    if (rnd() < 0.6) push(opp.sessionRef, step(), 'Comparison Added', prof, `Compared ${code(opp.equipmentId)} with alternatives`, opp.equipmentId, undefined, opp.id);
    push(opp.sessionRef, step(), 'Enquiry Started', prof, `Started enquiry form for ${code(opp.equipmentId)}`, opp.equipmentId, undefined, opp.id);
    push(opp.sessionRef, Date.parse(opp.createdAt), 'Enquiry Submitted', prof, `Structured enquiry submitted (${opp.quantity} × ${code(opp.equipmentId)})`, opp.equipmentId, undefined, opp.id);
  }

  return events.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

const SEED_COMMUNICATIONS: CommunicationRecord[] = [
  {
    id: 'COM-1001',
    timestamp: '2026-11-29T10:20:00.000Z',
    staffId: 'STF-01',
    channel: 'Phone',
    direction: 'Outbound',
    prospectId: 'PROS-001',
    contactName: 'Tendai Mupfure (Demo)',
    summary: 'Introductory call following LinkedIn message about the Msasa access road contract.',
    customerResponse: 'Interested in 95 kg plate compactors; will review specifications online before enquiring.',
    outcome: 'Positive — moving forward',
    nextAction: 'Wait for online enquiry; call again in two days if none received',
    followUpDate: '2026-12-04',
    recordedManually: true,
    isDemo: true,
  },
  {
    id: 'COM-1002',
    timestamp: '2026-11-28T09:35:00.000Z',
    staffId: 'STF-02',
    channel: 'Email',
    direction: 'Outbound',
    opportunityId: 'OPP-1002',
    contactName: 'Farai Dube (Demo)',
    summary: 'Sent quotation QT-DEMO-2026-044 for three trench rammers.',
    customerResponse: 'Committee will review at its next weekly meeting.',
    outcome: 'Awaiting buyer decision',
    nextAction: 'Call for committee decision',
    followUpDate: '2026-12-01',
    recordedManually: true,
    isDemo: true,
  },
  {
    id: 'COM-1003',
    timestamp: '2026-11-30T16:05:00.000Z',
    staffId: 'STF-01',
    channel: 'WhatsApp',
    direction: 'Inbound',
    opportunityId: 'OPP-1006',
    contactName: 'Chipo Marufu (Demo)',
    summary: 'Buyer replied to quotation follow-up.',
    customerResponse: 'Asked for paving pads to be included and whether 30-day payment terms are possible.',
    outcome: 'Information requested',
    nextAction: 'Prepare revised quotation',
    followUpDate: '2026-12-02',
    recordedManually: true,
    isDemo: true,
  },
  {
    id: 'COM-1004',
    timestamp: '2026-11-27T10:15:00.000Z',
    staffId: 'STF-01',
    channel: 'Email',
    direction: 'Outbound',
    opportunityId: 'OPP-1008',
    contactName: 'G. Mlambo (Demo)',
    summary: 'Followed up quotation QT-DEMO-2026-043.',
    customerResponse: 'No reply yet.',
    outcome: 'No response',
    nextAction: 'Check purchase timing before quotation expires',
    followUpDate: '2026-12-03',
    recordedManually: true,
    isDemo: true,
  },
  {
    id: 'COM-1005',
    timestamp: '2026-11-30T08:40:00.000Z',
    staffId: 'STF-01',
    channel: 'Phone',
    direction: 'Outbound',
    opportunityId: 'OPP-1003',
    contactName: 'Kudzai Chikwanda (Demo)',
    summary: 'Discussed hire versus purchase and site access.',
    customerResponse: 'Prefers diesel if running costs are similar; finance manager decides.',
    outcome: 'Information requested',
    nextAction: 'Send diesel vs petrol operating note',
    followUpDate: '2026-12-04',
    recordedManually: true,
    isDemo: true,
  },
  {
    id: 'COM-1006',
    timestamp: '2026-11-28T11:00:00.000Z',
    staffId: 'STF-03',
    channel: 'Phone',
    direction: 'Outbound',
    prospectId: 'PROS-005',
    contactName: 'Brian Nyamande (Demo)',
    summary: 'Discovery call about Q1 culvert tenders.',
    customerResponse: 'Tender schedule not yet published.',
    outcome: 'Awaiting buyer decision',
    nextAction: 'Re-contact when tender is published',
    recordedManually: true,
    isDemo: true,
  },
];

function seedActivities(): ActivityLogEntry[] {
  const list: Array<Omit<ActivityLogEntry, 'id'>> = [];
  for (const o of SEED_OPPORTUNITIES) {
    const a = o.attribution;
    list.push({
      opportunityId: o.id,
      timestamp: o.createdAt,
      actor: a.arrivalMode === 'Manual Internal Entry' ? 'Manual entry' : 'Public enquiry form',
      category: 'Attribution',
      summary: `Enquiry ${o.refCode} received · ${a.campaignCode ? `${a.campaignCode} (${a.source} / ${a.medium})` : `${a.source} (no campaign)`}`,
      detail: `Arrival: ${a.arrivalMode}`,
    });
    if (o.stageTimestamps.Assigned && o.ownerId) {
      list.push({ opportunityId: o.id, timestamp: o.stageTimestamps.Assigned, actor: 'M. Sibanda (Demo)', category: 'Assignment', summary: `Owner assigned: ${o.ownerId}` });
    }
    if (o.stageTimestamps.Qualified) {
      list.push({ opportunityId: o.id, timestamp: o.stageTimestamps.Qualified, actor: 'Owner', category: 'Qualification', summary: 'Qualification recorded: Qualified', detail: o.qualificationNotes });
    }
    if (o.stageTimestamps['Technical Assessment']) {
      list.push({ opportunityId: o.id, timestamp: o.stageTimestamps['Technical Assessment'], actor: 'Owner', category: 'Technical', summary: 'Technical assessment recorded', detail: o.technicalAssessmentNotes });
    }
    if (o.stageTimestamps.Won) {
      list.push({ opportunityId: o.id, timestamp: o.stageTimestamps.Won, actor: 'Owner', category: 'Outcome', summary: `Outcome recorded: Won · confirmed sale USD ${(o.recordedSalesValueUsd ?? 0).toLocaleString()}`, detail: o.outcomeReason });
    }
    if (o.stageTimestamps.Lost) {
      list.push({ opportunityId: o.id, timestamp: o.stageTimestamps.Lost, actor: 'Owner', category: 'Outcome', summary: 'Outcome recorded: Lost', detail: o.outcomeReason });
    }
  }
  return list
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .map((a, i, arr) => ({ ...a, id: `ACT-${arr.length - i}` }));
}

export function createInitialSeedState(): SystemState {
  const staff = [
    { id: 'STF-01', name: 'R. Chidziva (Demo)', role: 'Equipment Sales Specialist', territory: 'Harare & Mashonaland', email: 'demo.specialist@nhaka-example.invalid', isDemo: true as const },
    { id: 'STF-02', name: 'T. Ncube (Demo)', role: 'Technical Sales Lead', territory: 'Bulawayo & Midlands', email: 'demo.technical@nhaka-example.invalid', isDemo: true as const },
    { id: 'STF-03', name: 'M. Sibanda (Demo)', role: 'Commercial Sales Manager', territory: 'National accounts', email: 'demo.manager@nhaka-example.invalid', isDemo: true as const },
    { id: 'STF-04', name: 'P. Gwatidzo (Demo)', role: 'Marketing Coordinator', territory: 'Campaigns & website', email: 'demo.marketing@nhaka-example.invalid', isDemo: true as const },
  ];

  // Replace owner ids in assignment activity text with names.
  const activities = seedActivities().map((a) =>
    a.category === 'Assignment'
      ? { ...a, summary: a.summary.replace(/STF-\d+/, (id) => staff.find((s) => s.id === id)?.name ?? id) }
      : a
  );

  const opportunities = SEED_OPPORTUNITIES.map((o) => ({ ...o }));

  return {
    schemaVersion: 2,
    referenceNowIso: DEMO_REFERENCE_NOW,
    activeAttribution: { ...DIRECT_ATTRIBUTION },
    activeSessionRef: 'S-VISIT1',
    staff,
    equipment: SEED_EQUIPMENT.map((e) => ({ ...e })),
    campaigns: SEED_CAMPAIGNS.map((c) => ({ ...c })),
    organisations: [
      { id: 'ORG-001', name: 'Mupfure Civil Works (Pvt) Ltd (Demo)', sector: 'Roadworks & municipal civil contracting', city: 'Harare', province: 'Harare Metropolitan', fleetFocus: 'Sub-base compaction, kerb laying, trench backfill', priority: 'Primary Target', notes: 'Central demonstration buyer. Won Msasa access road contract (fictional).', isDemo: true },
      { id: 'ORG-002', name: 'Kwekwe Urban Infrastructure Partners (Demo)', sector: 'Water reticulation & trenching', city: 'Kwekwe', province: 'Midlands', fleetFocus: 'Trench rammers, portable batching', priority: 'Primary Target', notes: 'Recurring trench compaction requirements.', isDemo: true },
      { id: 'ORG-003', name: 'Matopos Paving & Surfacing Co. (Demo)', sector: 'Commercial paving & driveways', city: 'Bulawayo', province: 'Bulawayo Metropolitan', fleetFocus: 'Paver compaction, rollers', priority: 'Primary Target', notes: 'Existing customer (fictional).', isDemo: true },
      { id: 'ORG-004', name: 'Eastern Highlands Quarry & Build (Demo)', sector: 'Aggregate supply & civil works', city: 'Mutare', province: 'Manicaland', fleetFocus: 'Concrete mixers and compaction', priority: 'Secondary Target', notes: 'Evaluating hire vs purchase.', isDemo: true },
      { id: 'ORG-005', name: 'Mazowe Valley Agri-Civils (Demo)', sector: 'Culvert & farm road construction', city: 'Bindura', province: 'Mashonaland Central', fleetFocus: 'Culvert casting, rural roads', priority: 'Watchlist', notes: 'Waiting for Q1 tender schedule.', isDemo: true },
    ],
    prospects: [
      { id: 'PROS-001', organisationId: 'ORG-001', organisationName: 'Mupfure Civil Works (Pvt) Ltd (Demo)', contactName: 'Tendai Mupfure (Demo)', role: 'Plant & Procurement Manager', email: 't.mupfure@demo-contractor.invalid', phone: '+263 77 000 0101 (Demo)', city: 'Harare', campaignId: 'CMP-DEMO-01', acquisitionSource: 'LinkedIn', channel: 'LinkedIn sponsored post + direct messages', outreachStatus: 'Responded', lastOutreachDate: '2026-11-29', notes: 'Needs compaction equipment for the Msasa industrial access road.', linkedOpportunityIds: [], isDemo: true },
      { id: 'PROS-002', organisationId: 'ORG-002', organisationName: 'Kwekwe Urban Infrastructure Partners (Demo)', contactName: 'Farai Dube (Demo)', role: 'Contracts Director', email: 'f.dube@demo-contractor.invalid', phone: '+263 71 000 0202 (Demo)', city: 'Kwekwe', campaignId: 'CMP-DEMO-02', acquisitionSource: 'Field sales', channel: 'Field visits and phone calls', outreachStatus: 'Enquiry Submitted', lastOutreachDate: '2026-11-22', notes: 'Requested trench rammer assessment.', linkedOpportunityIds: ['OPP-1002'], isDemo: true },
      { id: 'PROS-003', organisationId: 'ORG-003', organisationName: 'Matopos Paving & Surfacing Co. (Demo)', contactName: 'Nomsa Ndlovu (Demo)', role: 'Operations Lead', email: 'n.ndlovu@demo-contractor.invalid', phone: '+263 77 000 0303 (Demo)', city: 'Bulawayo', campaignId: 'CMP-DEMO-01', acquisitionSource: 'LinkedIn', channel: 'LinkedIn sponsored post + direct messages', outreachStatus: 'Enquiry Submitted', lastOutreachDate: '2026-11-18', notes: 'Purchased two plate compactors.', linkedOpportunityIds: ['OPP-1001'], isDemo: true },
      { id: 'PROS-004', organisationId: 'ORG-004', organisationName: 'Eastern Highlands Quarry & Build (Demo)', contactName: 'Kudzai Chikwanda (Demo)', role: 'Site Engineer', email: 'k.chikwanda@demo-contractor.invalid', phone: '+263 78 000 0404 (Demo)', city: 'Mutare', campaignId: 'CMP-DEMO-03', acquisitionSource: 'nhaka.co.zw', channel: 'Official website link', outreachStatus: 'Enquiry Submitted', lastOutreachDate: '2026-11-25', notes: 'Evaluating 350 L mixer for culvert works.', linkedOpportunityIds: ['OPP-1003'], isDemo: true },
      { id: 'PROS-005', organisationId: 'ORG-005', organisationName: 'Mazowe Valley Agri-Civils (Demo)', contactName: 'Brian Nyamande (Demo)', role: 'Projects Coordinator', email: 'b.nyamande@demo-contractor.invalid', phone: '+263 77 000 0505 (Demo)', city: 'Bindura', campaignId: 'CMP-DEMO-02', acquisitionSource: 'Field sales', channel: 'Field visits and phone calls', outreachStatus: 'Outreach Logged', lastOutreachDate: '2026-11-28', notes: 'Awaiting Q1 culvert tender schedule.', linkedOpportunityIds: [], isDemo: true },
    ],
    opportunities,
    quotations: [
      { id: 'QUO-1001', quoteRef: 'QT-DEMO-2026-041', version: 1, opportunityId: 'OPP-1001', equipmentId: 'EQ-PLATE-95', equipmentName: eqName('EQ-PLATE-95'), quantity: 2, unitPriceUsd: 1850, totalValueUsd: 3700, currency: 'USD', issuedDate: '2026-11-22', validUntil: '2026-12-22', status: 'Accepted', reviewStatus: 'Reviewed', ownerId: 'STF-01', customerResponse: 'Accepted by email.', lastFollowUpAt: '2026-11-25T10:00:00.000Z', notes: 'Fictional price for demonstration.', isDemo: true },
      { id: 'QUO-1002', quoteRef: 'QT-DEMO-2026-044', version: 1, opportunityId: 'OPP-1002', equipmentId: 'EQ-RAM-72', equipmentName: eqName('EQ-RAM-72'), quantity: 3, unitPriceUsd: 1620, totalValueUsd: 4860, currency: 'USD', issuedDate: '2026-11-28', validUntil: '2026-12-18', status: 'Issued', reviewStatus: 'Reviewed', ownerId: 'STF-02', notes: 'Fictional fleet package price.', isDemo: true },
      { id: 'QUO-1003', quoteRef: 'QT-DEMO-2026-039', version: 1, opportunityId: 'OPP-1004', equipmentId: 'EQ-ROLL-650', equipmentName: eqName('EQ-ROLL-650'), quantity: 1, unitPriceUsd: 6400, totalValueUsd: 6400, currency: 'USD', issuedDate: '2026-11-19', validUntil: '2026-12-10', status: 'Declined', reviewStatus: 'Reviewed', ownerId: 'STF-03', customerResponse: 'Funding deferred.', notes: 'Fictional special-order price.', isDemo: true },
      { id: 'QUO-1004', quoteRef: 'QT-DEMO-2026-042', version: 1, opportunityId: 'OPP-1006', equipmentId: 'EQ-PLATE-95', equipmentName: eqName('EQ-PLATE-95'), quantity: 4, unitPriceUsd: 1900, totalValueUsd: 7600, currency: 'USD', issuedDate: '2026-11-24', validUntil: '2026-12-15', status: 'Revision Requested', reviewStatus: 'Reviewed', ownerId: 'STF-01', customerResponse: 'Include paving pads; asks about 30-day payment terms.', lastFollowUpAt: '2026-11-27T09:00:00.000Z', notes: 'Fictional price.', isDemo: true },
      { id: 'QUO-1005', quoteRef: 'QT-DEMO-2026-043', version: 1, opportunityId: 'OPP-1008', equipmentId: 'EQ-MIX-350', equipmentName: eqName('EQ-MIX-350'), quantity: 1, unitPriceUsd: 2950, totalValueUsd: 2950, currency: 'USD', issuedDate: '2026-11-20', validUntil: '2026-12-05', status: 'Issued', reviewStatus: 'Reviewed', ownerId: 'STF-01', lastFollowUpAt: '2026-11-27T10:15:00.000Z', notes: 'Fictional price.', isDemo: true },
      { id: 'QUO-1006', quoteRef: 'QT-DEMO-2026-031', version: 1, opportunityId: 'OPP-1009', equipmentId: 'EQ-PLATE-95', equipmentName: eqName('EQ-PLATE-95'), quantity: 1, unitPriceUsd: 1850, totalValueUsd: 1850, currency: 'USD', issuedDate: '2026-10-14', validUntil: '2026-11-14', status: 'Accepted', reviewStatus: 'Reviewed', ownerId: 'STF-01', customerResponse: 'Accepted.', notes: 'Fictional price.', isDemo: true },
    ],
    followUps: [
      { id: 'FUP-1001', opportunityId: 'OPP-1001', title: 'Confirm Bulawayo dispatch & handover checklist', type: 'Call', dueDate: '2026-11-26', assigneeId: 'STF-01', completed: true, completedAt: '2026-11-26T14:00:00.000Z', notes: 'Handover complete.', isDemo: true },
      { id: 'FUP-1002', opportunityId: 'OPP-1002', title: 'Call Farai Dube for committee decision on QT-DEMO-2026-044', type: 'Quote Review', dueDate: '2026-12-01', assigneeId: 'STF-02', completed: false, notes: 'Committee has met; decision pending.', isDemo: true },
      { id: 'FUP-1003', opportunityId: 'OPP-1003', title: 'Send diesel vs petrol operating note to Mutare engineer', type: 'Technical Sheet', dueDate: '2026-12-04', assigneeId: 'STF-01', completed: false, notes: '', isDemo: true },
      { id: 'FUP-1004', opportunityId: 'OPP-1006', title: 'Prepare revised quotation with paving pads and 30-day payment terms request', type: 'Quote Review', dueDate: '2026-12-02', assigneeId: 'STF-01', completed: false, notes: 'Payment terms need management decision.', isDemo: true },
      { id: 'FUP-1005', opportunityId: 'OPP-1008', title: 'Check purchase timing before the quotation expires', type: 'Call', dueDate: '2026-12-03', assigneeId: 'STF-01', completed: false, notes: '', isDemo: true },
    ],
    communications: SEED_COMMUNICATIONS.map((c) => ({ ...c })),
    activities,
    buyerEvents: buildSeedBuyerEvents(SEED_EQUIPMENT, opportunities),
  };
}

/* ------------------------------------------------------------------
   Presentation clock
   The sample data is written around DEMO_REFERENCE_NOW. For live
   presentations every date is moved forward by whole days so that
   "today" in the system is the real date, while all relative ages
   (overdue by 1 day, quote expires in 3 days…) stay exactly the same.
------------------------------------------------------------------- */
const ISO_DATE = /^(\d{4}-\d{2}-\d{2})(T[\d:.]+Z)?$/;

function shiftIso(value: string, days: number): string {
  const m = ISO_DATE.exec(value);
  if (!m) return value;
  const d = new Date(m[2] ? value : `${m[1]}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return m[2] ? d.toISOString() : d.toISOString().slice(0, 10);
}

function shiftDeep<T>(v: T, days: number): T {
  if (typeof v === 'string') return shiftIso(v, days) as unknown as T;
  if (Array.isArray(v)) return v.map((x) => shiftDeep(x, days)) as unknown as T;
  if (v && typeof v === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) out[k] = shiftDeep(x, days);
    return out as T;
  }
  return v;
}

/** Days between the sample-data reference date and `today` (local calendar date). */
export function daysFromReference(today: Date = new Date()): number {
  const ref = Date.parse(DEMO_REFERENCE_NOW.slice(0, 10) + 'T00:00:00.000Z');
  const local = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((local - ref) / 86_400_000);
}

/** Seed state with every date moved so the system's "today" is the real date. */
export function createPresentationState(today: Date = new Date()): SystemState {
  const days = daysFromReference(today);
  const state = createInitialSeedState();
  return days === 0 ? state : shiftDeep(state, days);
}
