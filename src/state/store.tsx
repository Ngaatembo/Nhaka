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
import { createPresentationState } from '../domain/seedData';
import * as scenario from '../domain/demoScenario';
import { AfterSaleChoice, scheduleAfterSale } from '../domain/afterSales';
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
    scheduleAfterSale: (oppId: string, choices: AfterSaleChoice[]) => void;
    recordFuture: (oppId: string, reason: string, revisitDate: string) => void;
    reopen: (oppId: string) => void;
    /** Presenter shortcuts for the five-part management demo (fictional buyer only). */
    presenterArrive: () => void;
    presenterCreateEnquiry: () => Opportunity;
    presenterQualify: (oppId: string) => void;
    presenterQuote: (oppId: string) => void;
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
      recordFuture: (oppId, reason, revisitDate) => {
        setState((s) => wf.recordFutureOutcome(s, oppId, reason, revisitDate, actor, now()));
        notify(`Moved to future business · revisit ${revisitDate}`);
      },
      reopen: (oppId) => {
        setState((s) => wf.reopenOpportunity(s, oppId, actor, now()));
        notify('Opportunity reopened');
      },
      scheduleAfterSale: (oppId, choices) => {
        setState((s) => scheduleAfterSale(s, oppId, choices, actor, now()));
        notify('After-sale follow-ups added');
      },
      presenterArrive: () => {
        setState((s) => ({ ...scenario.scenarioArrive(s), activeSessionRef: newSessionRef() }));
        notify('Visitor arrives from the LinkedIn campaign link');
      },
      presenterCreateEnquiry: () => {
        const res = scenario.scenarioSubmitEnquiry(state, now());
        setState(res.state);
        notify(`Enquiry ${res.opportunity.refCode} received`);
        return res.opportunity;
      },
      presenterQualify: (oppId) => {
        setState((s) => scenario.scenarioQualify(s, oppId, now()));
        notify('Owner assigned, requirement qualified, technical check recorded');
      },
      presenterQuote: (oppId) => {
        setState((s) => scenario.scenarioQuote(s, oppId, now()));
        notify('Quotation issued, WhatsApp logged, follow-up scheduled');
      },
      presenterRecordWin: (oppId) => {
        setState((s) => scenario.scenarioWin(s, oppId, now()));
        notify('Buyer accepted — sale recorded as won');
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
