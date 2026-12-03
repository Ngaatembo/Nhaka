import {
  BuyerEvent,
  Campaign,
  EquipmentItem,
  InternalSection,
  MarketingTab,
  BuyersTab,
  Opportunity,
  OpportunityStage,
  OutcomeCategory,
  QuotationStatus,
  SystemState,
} from './types';
import { daysBetween } from './revenueDesk';
import { isClosedStage } from './workflows';

/** Minimum denominator before a percentage is shown as a conversion rate. */
export const MIN_SAMPLE = 5;

export interface Rate {
  numerator: number;
  denominator: number;
  pct: number | null;
  /** False when the denominator is below MIN_SAMPLE — present counts, not a rate. */
  sufficient: boolean;
}

export function rate(numerator: number, denominator: number): Rate {
  return {
    numerator,
    denominator,
    pct: denominator > 0 ? Math.round((numerator / denominator) * 100) : null,
    sufficient: denominator >= MIN_SAMPLE,
  };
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
  'Future',
];
export const ACTIVE_STAGES = ALL_STAGES.filter((s) => s !== 'Won' && s !== 'Lost' && s !== 'Future');

export function isFollowUpOverdue(dueDate: string, completed: boolean, referenceDateStr: string): boolean {
  if (completed) return false;
  return dueDate < referenceDateStr;
}

const hasIssuedQuote = (state: SystemState, oppId: string) =>
  state.quotations.some((q) => q.opportunityId === oppId && q.status !== 'Draft');
const isQualified = (o: Opportunity) => o.qualificationStatus === 'Qualified';
const reachedTechnical = (o: Opportunity) =>
  Boolean(o.stageTimestamps['Technical Assessment'] || o.stageTimestamps['Quotation Issued'] || o.stage === 'Won');

/* ------------------------------------------------------------------ */

export interface FinancialSummary {
  activeOpportunities: number;
  estimatedPipelineUsd: number;
  opportunitiesWithEstimate: number;
  activeQuotationValueUsd: number;
  outstandingQuotations: number;
  confirmedSalesUsd: number;
  wonCount: number;
  lostCount: number;
  recordedCampaignCostUsd: number;
  campaignsWithCost: number;
  campaignsWithoutCost: number;
}

export interface FunnelStep {
  key: string;
  label: string;
  count: number;
  note: string;
}

export interface StageMetric {
  stage: OpportunityStage;
  count: number;
  estimatedValueUsd: number;
  withoutEstimate: number;
}

export interface QuoteOutcomeMetric {
  status: QuotationStatus;
  count: number;
  valueUsd: number;
}

export interface MonthlySales {
  month: string; // YYYY-MM
  label: string;
  confirmedSalesUsd: number;
  wins: number;
}

export interface SourceProgression {
  key: string;
  label: string;
  campaignId: string | null;
  medium: string;
  reach: number | null;
  engagedSessions: number;
  enquiries: number;
  qualified: number;
  opportunities: number;
  quoted: number;
  won: number;
  confirmedSalesUsd: number;
  actualCostUsd: number | null;
  costPerQualifiedUsd: number | null;
  salesPerCostDollar: number | null;
}

export interface EquipmentDemand {
  equipmentId: string;
  code: string;
  name: string;
  engagedSessions: number;
  productViews: number;
  technicalViews: number;
  comparisons: number;
  enquiryStarts: number;
  abandonedStarts: number;
  enquiries: number;
  qualified: number;
  quoted: number;
  won: number;
  confirmedSalesUsd: number;
  highEngagementLowEnquiry: boolean;
}

export interface JourneyStep {
  label: string;
  sessions: number;
}

export interface FollowUpDiscipline {
  open: number;
  overdue: number;
  completed: number;
  completedOnTime: number;
  completedLate: number;
  byOwner: Array<{ ownerId: string; name: string; open: number; overdue: number; completedOnTime: number; completedLate: number }>;
}

export interface AgeingBucket {
  label: string;
  count: number;
  estimatedValueUsd: number;
}

export interface OutcomeReasonMetric {
  outcome: 'Won' | 'Lost';
  category: OutcomeCategory | 'Not recorded';
  count: number;
}

export interface Insight {
  id: string;
  tone: 'positive' | 'attention' | 'risk' | 'data_gap';
  title: string;
  detail: string;
  action?: { label: string; section: InternalSection; marketingTab?: MarketingTab; buyersTab?: BuyersTab; opportunityId?: string };
}

export interface IntelligenceReport {
  financial: FinancialSummary;
  funnel: FunnelStep[];
  conversion: {
    enquiryToQualified: Rate;
    qualifiedToQuotation: Rate;
    quotationToWin: Rate;
  };
  pipelineByStage: StageMetric[];
  quotationOutcomes: QuoteOutcomeMetric[];
  salesByMonth: MonthlySales[];
  sources: SourceProgression[];
  campaigns: SourceProgression[];
  equipmentDemand: EquipmentDemand[];
  searchTerms: Array<{ term: string; count: number }>;
  technicalTopics: Array<{ topic: string; count: number }>;
  journey: JourneyStep[];
  followUps: FollowUpDiscipline;
  ageing: AgeingBucket[];
  outcomeReasons: OutcomeReasonMetric[];
  eventCounts: { total: number; fictional: number; demoSession: number; sessions: number };
  insights: Insight[];
}

/* ------------------------------------------------------------------ */

function sessionsWhere(events: BuyerEvent[], pred: (e: BuyerEvent) => boolean): Set<string> {
  const s = new Set<string>();
  for (const e of events) if (pred(e)) s.add(e.sessionRef);
  return s;
}

function progressionFor(
  state: SystemState,
  key: string,
  label: string,
  campaign: Campaign | null,
  oppFilter: (o: Opportunity) => boolean,
  eventFilter: (e: BuyerEvent) => boolean,
  medium: string
): SourceProgression {
  const opps = state.opportunities.filter(oppFilter);
  const qualified = opps.filter(isQualified).length;
  const won = opps.filter((o) => o.stage === 'Won');
  const confirmedSalesUsd = won.reduce((a, o) => a + (o.recordedSalesValueUsd ?? 0), 0);
  const cost = campaign?.actualCostUsd ?? null;
  return {
    key,
    label,
    campaignId: campaign?.id ?? null,
    medium,
    reach: campaign?.reportedReach ?? null,
    engagedSessions: sessionsWhere(state.buyerEvents, eventFilter).size,
    enquiries: opps.length,
    qualified,
    opportunities: opps.filter((o) => isQualified(o) && reachedTechnical(o)).length,
    quoted: opps.filter((o) => hasIssuedQuote(state, o.id)).length,
    won: won.length,
    confirmedSalesUsd,
    actualCostUsd: cost,
    costPerQualifiedUsd: cost !== null && qualified > 0 ? Math.round(cost / qualified) : null,
    salesPerCostDollar: cost !== null && cost > 0 && confirmedSalesUsd > 0 ? Math.round((confirmedSalesUsd / cost) * 10) / 10 : null,
  };
}

export function computeIntelligenceReport(state: SystemState): IntelligenceReport {
  const nowIso = state.referenceNowIso;
  const today = nowIso.slice(0, 10);
  const opps = state.opportunities;
  const active = opps.filter((o) => !isClosedStage(o.stage));
  const won = opps.filter((o) => o.stage === 'Won');
  const lost = opps.filter((o) => o.stage === 'Lost');

  /* Financial — each figure kept separate; none is called revenue except confirmed sales. */
  const openQuotes = state.quotations.filter((q) => {
    if (q.status !== 'Issued' && q.status !== 'Revision Requested') return false;
    const o = opps.find((x) => x.id === q.opportunityId);
    return o ? !isClosedStage(o.stage) : false;
  });
  const financial: FinancialSummary = {
    activeOpportunities: active.length,
    estimatedPipelineUsd: active.reduce((a, o) => a + (o.estimatedValueUsd ?? 0), 0),
    opportunitiesWithEstimate: active.filter((o) => o.estimatedValueUsd).length,
    activeQuotationValueUsd: openQuotes.reduce((a, q) => a + q.totalValueUsd, 0),
    outstandingQuotations: openQuotes.length,
    confirmedSalesUsd: won.reduce((a, o) => a + (o.recordedSalesValueUsd ?? 0), 0),
    wonCount: won.length,
    lostCount: lost.length,
    recordedCampaignCostUsd: state.campaigns.reduce((a, c) => a + (c.actualCostUsd ?? 0), 0),
    campaignsWithCost: state.campaigns.filter((c) => c.actualCostUsd !== null).length,
    campaignsWithoutCost: state.campaigns.filter((c) => c.actualCostUsd === null).length,
  };

  /* Funnel */
  const qualifiedOpps = opps.filter(isQualified);
  const quotedOpps = opps.filter((o) => hasIssuedQuote(state, o.id));
  const quotedQualified = qualifiedOpps.filter((o) => hasIssuedQuote(state, o.id));
  // Only Won or Lost are decisions; a deferred ('Future') opportunity is not counted as decided.
  const quotedDecided = quotedOpps.filter((o) => o.stage === 'Won' || o.stage === 'Lost');
  const funnel: FunnelStep[] = [
    { key: 'enquiries', label: 'Enquiries received', count: opps.length, note: 'All structured and manual enquiries' },
    { key: 'qualified', label: 'Qualified', count: qualifiedOpps.length, note: 'Genuine requirement confirmed' },
    { key: 'quoted', label: 'Quotation issued', count: quotedOpps.length, note: 'At least one quotation sent' },
    { key: 'won', label: 'Won', count: won.length, note: 'Confirmed sale recorded' },
  ];
  const conversion = {
    enquiryToQualified: rate(qualifiedOpps.length, opps.filter((o) => o.qualificationStatus !== 'Pending Review').length),
    qualifiedToQuotation: rate(quotedQualified.length, qualifiedOpps.length),
    quotationToWin: rate(quotedDecided.filter((o) => o.stage === 'Won').length, quotedDecided.length),
  };

  const pipelineByStage: StageMetric[] = ACTIVE_STAGES.map((stage) => {
    const inStage = active.filter((o) => o.stage === stage);
    return {
      stage,
      count: inStage.length,
      estimatedValueUsd: inStage.reduce((a, o) => a + (o.estimatedValueUsd ?? 0), 0),
      withoutEstimate: inStage.filter((o) => !o.estimatedValueUsd).length,
    };
  });

  const statuses: QuotationStatus[] = ['Accepted', 'Declined', 'Issued', 'Revision Requested', 'Expired', 'Draft'];
  const currentQuotes = state.quotations.filter((q) => q.status !== 'Superseded');
  const quotationOutcomes = statuses.map((status) => {
    const matches = currentQuotes.filter((q) =>
      status === 'Expired' ? q.status === 'Expired' || (q.status === 'Issued' && q.validUntil < today) : status === 'Issued' ? q.status === 'Issued' && q.validUntil >= today : q.status === status
    );
    return { status, count: matches.length, valueUsd: matches.reduce((a, q) => a + q.totalValueUsd, 0) };
  });

  /* Confirmed sales by month: from the first enquiry month to the reference month. */
  const firstMonth = opps.map((o) => o.createdAt.slice(0, 7)).sort()[0] ?? today.slice(0, 7);
  const months: string[] = [];
  {
    let [y, m] = firstMonth.split('-').map(Number);
    const [ey, em] = today.slice(0, 7).split('-').map(Number);
    while (y < ey || (y === ey && m <= em)) {
      months.push(`${y}-${String(m).padStart(2, '0')}`);
      m += 1;
      if (m > 12) {
        m = 1;
        y += 1;
      }
    }
  }
  const salesByMonth: MonthlySales[] = months.map((month) => {
    const w = won.filter((o) => (o.stageTimestamps.Won ?? o.updatedAt).slice(0, 7) === month);
    const d = new Date(`${month}-01T00:00:00Z`);
    return {
      month,
      label: d.toLocaleString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' }),
      confirmedSalesUsd: w.reduce((a, o) => a + (o.recordedSalesValueUsd ?? 0), 0),
      wins: w.length,
    };
  });

  /* Source & campaign progression */
  const campaigns = state.campaigns.map((c) =>
    progressionFor(
      state,
      c.id,
      c.name,
      c,
      (o) => o.attribution.campaignId === c.id,
      (e) => e.campaignId === c.id,
      c.utmMedium
    )
  );
  const uncreditedSources = Array.from(
    new Set([
      ...opps.filter((o) => !o.attribution.campaignId).map((o) => o.attribution.source),
      ...state.buyerEvents.filter((e) => !e.campaignId).map((e) => e.source),
    ])
  );
  const sources = [
    ...campaigns,
    ...uncreditedSources.map((src) =>
      progressionFor(
        state,
        `src:${src}`,
        src === 'Direct' ? 'Direct (no campaign)' : `${src} (no campaign)`,
        null,
        (o) => !o.attribution.campaignId && o.attribution.source === src,
        (e) => !e.campaignId && e.source === src,
        src === 'Direct' ? '(none)' : 'untracked'
      )
    ),
  ].sort((a, b) => b.confirmedSalesUsd - a.confirmedSalesUsd || b.qualified - a.qualified || b.enquiries - a.enquiries);

  /* Equipment demand from buyer events */
  const events = state.buyerEvents;
  const equipmentDemand: EquipmentDemand[] = state.equipment
    .map((eq: EquipmentItem) => {
      const eqEvents = events.filter((e) => e.equipmentId === eq.id);
      const eqOpps = opps.filter((o) => o.equipmentId === eq.id);
      const started = sessionsWhere(eqEvents, (e) => e.type === 'Enquiry Started');
      const submitted = sessionsWhere(eqEvents, (e) => e.type === 'Enquiry Submitted');
      const engagedSessions = sessionsWhere(eqEvents, (e) => e.type !== 'Enquiry Submitted').size;
      const wonOpps = eqOpps.filter((o) => o.stage === 'Won');
      return {
        equipmentId: eq.id,
        code: eq.code,
        name: eq.name,
        engagedSessions,
        productViews: eqEvents.filter((e) => e.type === 'Product Viewed').length,
        technicalViews: eqEvents.filter((e) => e.type === 'Technical Info Viewed' || e.type === 'Resource Accessed').length,
        comparisons: eqEvents.filter((e) => e.type === 'Comparison Added').length,
        enquiryStarts: started.size,
        abandonedStarts: Array.from(started).filter((s) => !submitted.has(s)).length,
        enquiries: eqOpps.length,
        qualified: eqOpps.filter(isQualified).length,
        quoted: eqOpps.filter((o) => hasIssuedQuote(state, o.id)).length,
        won: wonOpps.length,
        confirmedSalesUsd: wonOpps.reduce((a, o) => a + (o.recordedSalesValueUsd ?? 0), 0),
        highEngagementLowEnquiry: engagedSessions >= 10 && eqOpps.length / engagedSessions < 0.1,
      };
    })
    .sort((a, b) => b.engagedSessions - a.engagedSessions);

  const termMap = new Map<string, number>();
  for (const e of events) if (e.type === 'Search Performed' && e.value) termMap.set(e.value.toLowerCase(), (termMap.get(e.value.toLowerCase()) ?? 0) + 1);
  const searchTerms = Array.from(termMap, ([term, count]) => ({ term, count })).sort((a, b) => b.count - a.count);

  const topicMap = new Map<string, number>();
  for (const e of events)
    if ((e.type === 'Technical Info Viewed' || e.type === 'Resource Accessed') && e.value) topicMap.set(e.value, (topicMap.get(e.value) ?? 0) + 1);
  const technicalTopics = Array.from(topicMap, ([topic, count]) => ({ topic, count })).sort((a, b) => b.count - a.count);

  const allSessions = sessionsWhere(events, () => true);
  const journey: JourneyStep[] = [
    { label: 'Sessions', sessions: allSessions.size },
    { label: 'Viewed a product', sessions: sessionsWhere(events, (e) => e.type === 'Product Viewed').size },
    { label: 'Viewed technical information', sessions: sessionsWhere(events, (e) => e.type === 'Technical Info Viewed' || e.type === 'Resource Accessed').size },
    { label: 'Started an enquiry', sessions: sessionsWhere(events, (e) => e.type === 'Enquiry Started').size },
    { label: 'Submitted an enquiry', sessions: sessionsWhere(events, (e) => e.type === 'Enquiry Submitted').size },
  ];

  /* Follow-up discipline */
  const fu = state.followUps;
  const completed = fu.filter((f) => f.completed);
  const onTime = (f: (typeof fu)[number]) => (f.completedAt ?? '').slice(0, 10) <= f.dueDate;
  const followUps: FollowUpDiscipline = {
    open: fu.filter((f) => !f.completed).length,
    overdue: fu.filter((f) => isFollowUpOverdue(f.dueDate, f.completed, today)).length,
    completed: completed.length,
    completedOnTime: completed.filter(onTime).length,
    completedLate: completed.filter((f) => !onTime(f)).length,
    byOwner: state.staff
      .map((s) => {
        const mine = fu.filter((f) => f.assigneeId === s.id);
        const done = mine.filter((f) => f.completed);
        return {
          ownerId: s.id,
          name: s.name,
          open: mine.filter((f) => !f.completed).length,
          overdue: mine.filter((f) => isFollowUpOverdue(f.dueDate, f.completed, today)).length,
          completedOnTime: done.filter(onTime).length,
          completedLate: done.filter((f) => !onTime(f)).length,
        };
      })
      .filter((r) => r.open + r.completedOnTime + r.completedLate > 0),
  };

  /* Opportunity ageing (active, by days since enquiry) */
  const buckets: Array<[string, number, number]> = [
    ['0–7 days', 0, 7],
    ['8–14 days', 8, 14],
    ['15–30 days', 15, 30],
    ['Over 30 days', 31, Infinity],
  ];
  const ageing = buckets.map(([label, lo, hi]) => {
    const inB = active.filter((o) => {
      const d = daysBetween(o.createdAt, nowIso);
      return d >= lo && d <= hi;
    });
    return { label, count: inB.length, estimatedValueUsd: inB.reduce((a, o) => a + (o.estimatedValueUsd ?? 0), 0) };
  });

  const reasonMap = new Map<string, OutcomeReasonMetric>();
  for (const o of [...won, ...lost]) {
    const outcome = o.stage as 'Won' | 'Lost';
    const category = o.outcomeCategory ?? 'Not recorded';
    const k = `${outcome}|${category}`;
    const cur = reasonMap.get(k) ?? { outcome, category, count: 0 };
    cur.count += 1;
    reasonMap.set(k, cur);
  }
  const outcomeReasons = Array.from(reasonMap.values()).sort((a, b) => b.count - a.count);

  const eventCounts = {
    total: events.length,
    fictional: events.filter((e) => e.origin === 'Fictional seed').length,
    demoSession: events.filter((e) => e.origin === 'Demo session').length,
    sessions: allSessions.size,
  };

  /* Insights — every statement derived from the figures above. */
  const insights: Insight[] = [];
  const unassigned = active.filter((o) => !o.ownerId);
  if (unassigned.length) {
    insights.push({
      id: 'unassigned',
      tone: 'risk',
      title: `${unassigned.length} enquir${unassigned.length === 1 ? 'y has' : 'ies have'} no owner`,
      detail: `${unassigned[0].companyName} ${(() => { const d = daysBetween(unassigned[0].createdAt, nowIso); return d <= 0 ? 'enquired today' : `has waited ${d} day${d === 1 ? '' : 's'}`; })()}. Unowned enquiries are the first place leads go cold.`,
      action: { label: 'Assign owner', section: 'opportunity_detail', opportunityId: unassigned[0].id },
    });
  }
  if (followUps.overdue) {
    insights.push({
      id: 'overdue',
      tone: 'risk',
      title: `${followUps.overdue} follow-up${followUps.overdue === 1 ? ' is' : 's are'} overdue`,
      detail: `${followUps.completedOnTime} of ${followUps.completed} completed follow-ups were done on time.`,
      action: { label: 'Open follow-ups', section: 'buyers', buyersTab: 'followups' },
    });
  }
  const expiringValue = openQuotes.filter((q) => daysBetween(today, q.validUntil) <= 5);
  if (expiringValue.length) {
    insights.push({
      id: 'expiring',
      tone: 'attention',
      title: `USD ${expiringValue.reduce((a, q) => a + q.totalValueUsd, 0).toLocaleString()} in quotations expire within 5 days`,
      detail: `${expiringValue.length} quotation(s) need a buyer decision or a revised validity date.`,
      action: { label: 'Review quotations', section: 'buyers', buyersTab: 'quotations' },
    });
  }
  const leaky = equipmentDemand.filter((e) => e.highEngagementLowEnquiry);
  for (const e of leaky) {
    insights.push({
      id: `leak-${e.equipmentId}`,
      tone: 'attention',
      title: `${e.code}: high interest, few enquiries`,
      detail: `${e.engagedSessions} sessions engaged (${e.technicalViews} technical views, ${e.comparisons} comparisons) but ${e.enquiries} enquir${e.enquiries === 1 ? 'y' : 'ies'}; ${e.abandonedStarts} enquiry form${e.abandonedStarts === 1 ? ' was' : 's were'} started and abandoned. Review pricing guidance, hire options and the enquiry prompt on this product page.`,
      action: { label: 'See demand', section: 'marketing', marketingTab: 'demand' },
    });
  }
  const bestSource = sources.find((s) => s.won > 0);
  if (bestSource) {
    insights.push({
      id: 'best-source',
      tone: 'positive',
      title: `${bestSource.label} has produced the most confirmed sales`,
      detail: `USD ${bestSource.confirmedSalesUsd.toLocaleString()} from ${bestSource.won} win(s) out of ${bestSource.enquiries} enquiries. ${
        bestSource.actualCostUsd === null ? 'No cost has been supplied, so return on spend cannot be assessed.' : ''
      }`,
      action: { label: 'Compare sources', section: 'intelligence' },
    });
  }
  const zeroQualified = campaigns.filter((c) => c.engagedSessions >= 10 && c.qualified === 0);
  for (const c of zeroQualified) {
    insights.push({
      id: `noqual-${c.key}`,
      tone: 'attention',
      title: `${c.label.replace(' (Demo)', '')} drives visits but no qualified enquiries yet`,
      detail: `${c.engagedSessions} engaged sessions, ${c.enquiries} enquiries.${c.actualCostUsd !== null ? ` Recorded cost USD ${c.actualCostUsd.toLocaleString()}.` : ''}`,
      action: { label: 'Open campaign', section: 'marketing', marketingTab: 'campaigns' },
    });
  }
  if (!conversion.quotationToWin.sufficient) {
    insights.push({
      id: 'gap-win-rate',
      tone: 'data_gap',
      title: 'Too few decided quotations for a reliable win rate',
      detail: `${conversion.quotationToWin.denominator} quotation(s) have a final outcome. At least ${MIN_SAMPLE} are needed before a quotation-to-win rate is meaningful.`,
    });
  }
  if (financial.campaignsWithoutCost > 0) {
    insights.push({
      id: 'gap-cost',
      tone: 'data_gap',
      title: `${financial.campaignsWithoutCost} campaign${financial.campaignsWithoutCost === 1 ? ' has' : 's have'} no cost recorded`,
      detail: 'Return on campaign spend is not calculated without actual cost. Gross profit is not available because cost of sales is not recorded.',
      action: { label: 'Add campaign costs', section: 'marketing', marketingTab: 'campaigns' },
    });
  }

  return {
    financial,
    funnel,
    conversion,
    pipelineByStage,
    quotationOutcomes,
    salesByMonth,
    sources,
    campaigns,
    equipmentDemand,
    searchTerms,
    technicalTopics,
    journey,
    followUps,
    ageing,
    outcomeReasons,
    eventCounts,
    insights,
  };
}
