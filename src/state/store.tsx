import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AttributionContext,
  BuyersTab,
  InternalSection,
  MarketingTab,
  NextAction,
  Opportunity,
  OutcomeCategory,
  PublicRoute,
  QuotationReviewStatus,
  QuotationStatus,
  SystemState,
  TechnicalChecklist,
  WorkspaceMode,
} from '../domain/types';
import { createPresentationState, DEMO_ENQUIRY, DEMO_JOURNEY } from '../domain/seedData';
import { computeIntelligenceReport, IntelligenceReport } from '../domain/intelligence';
import { computeRevenueDesk, DeskItem } from '../domain/revenueDesk';
import * as wf from '../domain/workflows';

const STORAGE_KEY = 'nhaka_demo_state_v3';
const STORAGE_DAY_KEY = 'nhaka_demo_state_day';
const todayKey = () => new Date().toDateString();

function newSessionRef(): string {
  const r = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `S-${r.padEnd(5, '0')}`;
}

function loadState(): SystemState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    // Sample data is re-dated every day so "today" always matches the real date.
    if (raw && window.localStorage.getItem(STORAGE_DAY_KEY) === todayKey()) {
      const parsed = JSON.parse(raw) as SystemState;
      if (parsed?.schemaVersion === 2 && Array.isArray(parsed.buyerEvents) && Array.isArray(parsed.communications)) {
        return parsed;
      }
    }
  } catch {
    /* fall back to seed */
  }
  return createPresentationState();
}

export interface Nav {
  mode: WorkspaceMode;
  publicRoute: PublicRoute;
  section: InternalSection;
  buyersTab: BuyersTab;
  marketingTab: MarketingTab;
  opportunityId: string | null;
}

export interface Store {
  state: SystemState;
  report: IntelligenceReport;
  desk: DeskItem[];
  nav: Nav;
  currentStaffId: string;
  setCurrentStaffId: (id: string) => void;
  actor: string;
  goPublic: (route: PublicRoute) => void;
  goInternal: (section: InternalSection, opts?: { buyersTab?: BuyersTab; marketingTab?: MarketingTab }) => void;
  openOpportunity: (id: string) => void;
  actions: {
    trackEvent: (input: wf.BuyerEventInput) => void;
    arriveVia: (attribution: AttributionContext) => void;
    submitEnquiry: (input: wf.EnquirySubmissionInput) => Opportunity;
    addManualEnquiry: (input: wf.EnquirySubmissionInput, campaignId: string | null) => Opportunity;
    assignOwner: (oppId: string, staffId: string) => void;
    setNextAction: (oppId: string, next: NextAction) => void;
    qualify: (oppId: string, input: wf.QualificationInput) => void;
    saveTechnical: (oppId: string, notes: string, checklist: TechnicalChecklist) => void;
    recordQuotation: (input: wf.RecordQuotationInput) => void;
    updateQuotationStatus: (quotationId: string, status: QuotationStatus, response?: string) => void;
    updateQuotationReview: (quotationId: string, review: QuotationReviewStatus) => void;
    reviseQuotation: (quotationId: string, input: wf.ReviseQuotationInput) => void;
    createFollowUp: (input: wf.CreateFollowUpInput) => void;
    toggleFollowUp: (id: string) => void;
    logCommunication: (input: wf.LogCommunicationInput) => void;
    recordOutcome: (oppId: string, outcome: 'Won' | 'Lost', reason: string, valueUsd: number | undefined, category: OutcomeCategory) => void;
    addProspect: (input: wf.AddProspectInput) => void;
    addCampaign: (input: wf.AddCampaignInput) => void;
    updateCampaignCost: (campaignId: string, cost: number | null) => void;
    resetDemo: () => void;
    /** Presenter shortcuts for the five-part management demo (fictional buyer only). */
    presenterArrive: () => void;
    presenterCreateEnquiry: () => Opportunity;
    presenterAdvanceSales: (oppId: string) => void;
    presenterRecordWin: (oppId: string) => void;
  };
  toast: string | null;
  notify: (msg: string) => void;
  prefillTick: number;
  requestPrefill: () => void;
}

const Ctx = createContext<Store | null>(null);

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside provider');
  return s;
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<SystemState>(() => {
    const s = loadState();
    // Each page load is a new anonymous visitor session. Attribution comes from the landing URL only.
    const attr = wf.resolveAttributionFromUrl(window.location.search, document.referrer, s.campaigns);
    return { ...s, activeSessionRef: newSessionRef(), activeAttribution: attr };
  });
  const [nav, setNav] = useState<Nav>(() => {
    const p = new URLSearchParams(window.location.search);
    return {
      mode: p.get('workspace') === 'public' ? 'public' : 'internal',
      publicRoute: { page: 'discovery' },
      section: 'overview',
      buyersTab: 'opportunities',
      marketingTab: 'demand',
      opportunityId: null,
    };
  });
  const [currentStaffId, setCurrentStaffId] = useState('STF-01');
  const [prefillTick, setPrefillTick] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const sessionStart = useRef(Date.now());
  const toastTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      window.localStorage.setItem(STORAGE_DAY_KEY, todayKey());
    } catch {
      /* ignore quota */
    }
  }, [state]);

  const report = useMemo(() => computeIntelligenceReport(state), [state]);
  const desk = useMemo(() => computeRevenueDesk(state), [state]);
  const actor = state.staff.find((s) => s.id === currentStaffId)?.name ?? 'Staff';

  /**
   * Demo clock: the fixed reference date plus real time elapsed since the page loaded,
   * so new records sort correctly but overdue calculations stay reproducible.
   */
  const now = useCallback(
    () => new Date(Date.parse(state.referenceNowIso) + (Date.now() - sessionStart.current)).toISOString(),
    [state.referenceNowIso]
  );

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  const scrollTop = () => window.scrollTo({ top: 0 });

  const goPublic = useCallback((route: PublicRoute) => {
    setNav((n) => ({ ...n, mode: 'public', publicRoute: route }));
    scrollTop();
  }, []);
  const goInternal = useCallback((section: InternalSection, opts?: { buyersTab?: BuyersTab; marketingTab?: MarketingTab }) => {
    setNav((n) => ({
      ...n,
      mode: 'internal',
      section,
      buyersTab: opts?.buyersTab ?? n.buyersTab,
      marketingTab: opts?.marketingTab ?? n.marketingTab,
    }));
    scrollTop();
  }, []);
  const openOpportunity = useCallback((id: string) => {
    setNav((n) => ({ ...n, mode: 'internal', section: 'opportunity_detail', opportunityId: id }));
    scrollTop();
  }, []);

  const actions = useMemo<Store['actions']>(
    () => ({
      trackEvent: (input) => setState((s) => wf.recordBuyerEvent(s, input, now())),
      arriveVia: (attribution) =>
        setState((s) => ({ ...s, activeAttribution: attribution, activeSessionRef: newSessionRef() })),
      submitEnquiry: (input) => {
        const res = wf.submitPublicEnquiry(state, input, undefined, now());
        setState(res.state);
        return res.opportunity;
      },
      addManualEnquiry: (input, campaignId) => {
        const cmp = state.campaigns.find((c) => c.id === campaignId);
        const attr: AttributionContext = cmp
          ? { ...wf.attributionForCampaign(cmp), arrivalMode: 'Manual Internal Entry' }
          : { ...wf.DIRECT_ATTRIBUTION, channel: 'Phone / walk-in', source: 'Direct contact', arrivalMode: 'Manual Internal Entry' };
        const res = wf.submitPublicEnquiry(state, input, attr, now(), { online: false });
        setState(res.state);
        notify(`Enquiry ${res.opportunity.refCode} added`);
        return res.opportunity;
      },
      assignOwner: (oppId, staffId) => {
        setState((s) => wf.assignOpportunityOwner(s, oppId, staffId, actor, now()));
        notify('Owner assigned');
      },
      setNextAction: (oppId, next) => {
        setState((s) => wf.setNextAction(s, oppId, next, actor, now()));
        notify('Next action saved');
      },
      qualify: (oppId, input) => {
        setState((s) => wf.qualifyOpportunity(s, oppId, input, actor, now()));
        notify('Qualification saved');
      },
      saveTechnical: (oppId, notes, checklist) => {
        setState((s) => wf.saveTechnicalAssessment(s, oppId, notes, checklist, actor, now()));
        notify('Technical assessment saved');
      },
      recordQuotation: (input) => {
        setState((s) => wf.recordQuotation(s, input, actor, now()).state);
        notify('Quotation recorded');
      },
      updateQuotationStatus: (id, status, response) => {
        setState((s) => wf.updateQuotationStatus(s, id, status, actor, now(), response));
        notify(`Quotation marked ${status}`);
      },
      updateQuotationReview: (id, review) => setState((s) => wf.updateQuotationReview(s, id, review, actor, now())),
      reviseQuotation: (id, input) => {
        setState((s) => wf.reviseQuotation(s, id, input, actor, now()).state);
        notify('Revised quotation issued');
      },
      createFollowUp: (input) => {
        setState((s) => wf.createFollowUp(s, input, actor, now()).state);
        notify('Follow-up scheduled');
      },
      toggleFollowUp: (id) => setState((s) => wf.toggleFollowUpComplete(s, id, actor, now())),
      logCommunication: (input) => {
        setState((s) => wf.logCommunication(s, input, actor, now()).state);
        notify('Communication recorded');
      },
      recordOutcome: (oppId, outcome, reason, valueUsd, category) => {
        setState((s) => wf.recordOpportunityOutcome(s, oppId, outcome, reason, valueUsd, actor, now(), category));
        notify(`Outcome recorded: ${outcome}`);
      },
      addProspect: (input) => {
        setState((s) => wf.addProspect(s, input, now()).state);
        notify('Target contact added');
      },
      addCampaign: (input) => {
        setState((s) => wf.addCampaign(s, input, now()).state);
        notify('Campaign created');
      },
      updateCampaignCost: (id, cost) => {
        setState((s) => wf.updateCampaignCost(s, id, cost));
        notify('Campaign cost updated');
      },
      presenterArrive: () => {
        const cmp = state.campaigns.find((c) => c.id === DEMO_JOURNEY.campaignId);
        if (!cmp) return;
        setState((s) => ({ ...s, activeAttribution: wf.attributionForCampaign(cmp, { prospectId: DEMO_JOURNEY.prospectId }), activeSessionRef: newSessionRef() }));
        notify('Visitor arrives from the LinkedIn campaign link');
      },
      presenterCreateEnquiry: () => {
        const cmp = state.campaigns.find((c) => c.id === DEMO_JOURNEY.campaignId);
        const attr = cmp ? wf.attributionForCampaign(cmp, { prospectId: DEMO_JOURNEY.prospectId }) : undefined;
        const res = wf.submitPublicEnquiry(state, { ...DEMO_ENQUIRY }, attr, now());
        setState(res.state);
        notify(`Enquiry ${res.opportunity.refCode} received`);
        return res.opportunity;
      },
      presenterAdvanceSales: (oppId) => {
        setState((s0) => {
          const opp = s0.opportunities.find((o) => o.id === oppId);
          if (!opp) return s0;
          const owner = 'STF-01';
          const ownerName = s0.staff.find((x) => x.id === owner)?.name ?? actor;
          const t = now();
          const today = t.slice(0, 10);
          let s = opp.ownerId ? s0 : wf.assignOpportunityOwner(s0, oppId, owner, ownerName, t);
          if (opp.qualificationStatus !== 'Qualified') {
            s = wf.qualifyOpportunity(s, oppId, {
              status: 'Qualified',
              notes: 'Confirmed by phone: two units for the Msasa access road, site starts mid-December.',
              purchaseTimeline: 'Within 1 month',
              decisionMaker: 'Tendai Mupfure (Plant & Procurement Manager)',
              estimatedValueUsd: 3700,
              quantity: 2,
              missingInformation: [],
            }, ownerName, t);
          }
          if (!opp.stageTimestamps['Technical Assessment']) {
            s = wf.saveTechnicalAssessment(s, oppId, 'Crusher-run sub-base in 200 mm lifts suits the 90–100 kg class. Paving pad required for block paving.', {
              siteTerrainReviewed: true, dutyCycleConfirmed: true, powertrainPreferenceConfirmed: true, sparesAndServiceChecked: true,
            }, ownerName, t);
          }
          if (!s.quotations.some((q) => q.opportunityId === oppId)) {
            s = wf.recordQuotation(s, {
              opportunityId: oppId, unitPriceUsd: 1850, quantity: 2, validUntil: wf.addDays(today, 14), status: 'Issued',
              notes: 'Fictional price. Includes paving pads.', reviewStatus: 'Reviewed',
            }, ownerName, t).state;
          }
          if (!s.communications.some((c) => c.opportunityId === oppId)) {
            s = wf.logCommunication(s, {
              opportunityId: oppId, staffId: owner, channel: 'WhatsApp', direction: 'Outbound', contactName: DEMO_JOURNEY.contact,
              summary: 'Sent quotation and paving-pad wear-parts list by WhatsApp.', customerResponse: 'Will confirm with site manager this week.',
              outcome: 'Awaiting buyer decision', nextAction: 'Call to confirm decision', followUpDate: wf.addDays(today, 2),
            }, ownerName, t).state;
          }
          return s;
        });
        notify('Owner, qualification, technical check, quotation and follow-up recorded');
      },
      presenterRecordWin: (oppId) => {
        setState((s0) => {
          let s = s0;
          const q = s.quotations.find((x) => x.opportunityId === oppId && x.status === 'Issued');
          if (q) s = wf.updateQuotationStatus(s, q.id, 'Accepted', actor, now(), 'Accepted by WhatsApp.');
          const value = q?.totalValueUsd ?? 3700;
          return wf.recordOpportunityOutcome(s, oppId, 'Won', 'Technical fit and quick response on paving pads.', value, actor, now(), 'Technical fit confirmed');
        });
        notify('Sale recorded as won');
      },
      resetDemo: () => {
        try {
          window.localStorage.removeItem(STORAGE_KEY);
        } catch {
          /* ignore */
        }
        sessionStart.current = Date.now();
        const fresh = createPresentationState();
        setState({ ...fresh, activeSessionRef: newSessionRef() });
        setNav((n) => ({ ...n, publicRoute: { page: 'discovery' }, section: 'overview', opportunityId: null }));
        notify('Sample data reset');
        scrollTop();
      },
    }),
    [state, actor, now, notify]
  );

  const value: Store = {
    state,
    report,
    desk,
    nav,
    currentStaffId,
    setCurrentStaffId,
    actor,
    goPublic,
    goInternal,
    openOpportunity,
    actions,
    toast,
    notify,
    prefillTick,
    requestPrefill: () => setPrefillTick((n) => n + 1),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};
