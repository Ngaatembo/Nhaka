import { useEffect, useMemo, useState } from 'react';
import {
  AttributionContext,
  EngagementEventType,
  InternalSection,
  Opportunity,
  PublicRoute,
  QualificationStatus,
  QuotationStatus,
  SystemState,
  TechnicalChecklist,
  WorkspaceMode,
} from './domain/types';
import { createInitialSeedState } from './domain/seedData';
import { computeIntelligenceReport } from './domain/intelligence';
import {
  AddCampaignInput,
  AddProspectInput,
  CreateFollowUpInput,
  EnquirySubmissionInput,
  RecordQuotationInput,
  addCampaign,
  addProspect,
  assignOpportunityOwner,
  createFollowUp,
  logProspectOutreach,
  recordEquipmentEngagement,
  recordOpportunityOutcome,
  recordQuotation,
  saveTechnicalAssessment,
  submitPublicEnquiry,
  toggleFollowUpComplete,
  updateOpportunityQualification,
  updateQuotationStatus,
} from './domain/workflows';
import { DemoContextBar } from './components/DemoContextBar';
import { PublicShell } from './components/public/PublicShell';
import { PublicDiscoveryView } from './components/public/PublicDiscoveryView';
import { ProductDetailView } from './components/public/ProductDetailView';
import {
  EnquiryConfirmationView,
  StructuredEnquiryView,
} from './components/public/StructuredEnquiryView';
import { ContactTechView } from './components/public/ContactTechView';
import { InternalShell } from './components/internal/InternalShell';
import { OverviewView } from './components/internal/OverviewView';
import { AcquisitionViews } from './components/internal/AcquisitionViews';
import { EnquiriesPipelineViews } from './components/internal/EnquiriesPipelineViews';
import { OpportunityDetailView } from './components/internal/OpportunityDetailView';
import { ReportsView } from './components/internal/ReportsView';
import {
  InternalEquipmentView,
  QuickActionModal,
  TeamSettingsView,
} from './components/internal/CatalogueTeamViews';

const STORAGE_KEY = 'nhaka_demo_system_state_v1';

function loadInitialState(): SystemState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SystemState;
      const hasV2Shape =
        parsed &&
        Array.isArray(parsed.opportunities) &&
        Array.isArray(parsed.equipment) &&
        Array.isArray(parsed.equipmentEngagement) &&
        Array.isArray(parsed.engagementEvents) &&
        Array.isArray(parsed.equipment[0]?.keyHighlights) &&
        Array.isArray(parsed.equipment[0]?.applicationMatrix);
      if (hasV2Shape) {
        return parsed;
      }
    }
  } catch {
    // Fallback to clean seed state
  }
  return createInitialSeedState();
}

export default function App() {
  const [state, setState] = useState<SystemState>(() => loadInitialState());
  const [mode, setMode] = useState<WorkspaceMode>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('workspace') === 'internal' ? 'internal' : 'public';
  });
  const [publicRoute, setPublicRoute] = useState<PublicRoute>({ page: 'discovery' });
  const [internalSection, setInternalSection] = useState<InternalSection>('overview');
  const [selectedOpportunityId, setSelectedOpportunityId] = useState<string>('OPP-1002');
  const [quickModal, setQuickModal] = useState<
    'add_prospect' | 'add_enquiry' | 'create_followup' | 'record_quotation' | null
  >(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const report = useMemo(() => computeIntelligenceReport(state), [state]);

  const currentActor = state.staff[0]?.name ?? 'R. Chidziva (Demo)';
  const currentIso = () => new Date().toISOString();

  const handleResetDemo = () => {
    const fresh = createInitialSeedState();
    setState(fresh);
    setPublicRoute({ page: 'discovery' });
    setInternalSection('overview');
    setSelectedOpportunityId('OPP-1002');
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const handleTrackEngagement = (
    equipmentId: string,
    eventType: EngagementEventType,
    detail: string,
    supplyFocus?: 'Purchase' | 'Hire Enquiry' | 'Special Order'
  ) => {
    setState((prev) =>
      recordEquipmentEngagement(
        prev,
        equipmentId,
        eventType,
        detail,
        supplyFocus,
        currentIso()
      )
    );
  };

  const handleSimulateCampaignArrival = (campaignId: string, prospectId?: string) => {
    const cmp = state.campaigns.find((c) => c.id === campaignId) ?? state.campaigns[0];
    const nextAttr: AttributionContext = {
      campaignId: cmp.id,
      campaignCode: cmp.code,
      campaignName: cmp.name,
      channel: cmp.channel,
      source: cmp.source,
      prospectId,
      arrivalMode: 'Simulated Campaign Link',
    };
    setState((prev) =>
      recordEquipmentEngagement(
        { ...prev, activeAttribution: nextAttr },
        'EQ-PLATE-95',
        'Product View',
        `Campaign arrival (${cmp.code}) opened Plate Compactor unit`,
        'Purchase',
        currentIso()
      )
    );
    setMode('public');
    setPublicRoute({ page: 'product', equipmentId: 'EQ-PLATE-95' });
    window.scrollTo(0, 0);
  };

  const handleSubmitPublicEnquiry = (input: EnquirySubmissionInput): Opportunity => {
    const result = submitPublicEnquiry(state, input, state.activeAttribution, currentIso());
    setState(result.state);
    setSelectedOpportunityId(result.opportunity.id);
    return result.opportunity;
  };

  const handleAddManualEnquiry = (input: EnquirySubmissionInput) => {
    const manualAttr: AttributionContext = {
      campaignId: 'CMP-DEMO-02',
      campaignCode: 'CMP-DEMO-02',
      campaignName: 'Midlands & Bulawayo Civil Trenching Account List (Demo)',
      channel: 'Manual Direct Field & Phone Outreach',
      source: 'Manual Sales Prospecting',
      arrivalMode: 'Manual Internal Entry',
    };
    const result = submitPublicEnquiry(state, input, manualAttr, currentIso());
    setState(result.state);
    setSelectedOpportunityId(result.opportunity.id);
    setInternalSection('opportunity_detail');
    window.scrollTo(0, 0);
  };

  const handleAssignOwner = (opportunityId: string, ownerId: string) => {
    setState((prev) =>
      assignOpportunityOwner(prev, opportunityId, ownerId, currentActor, currentIso())
    );
  };

  const handleUpdateQualification = (
    opportunityId: string,
    status: QualificationStatus,
    notes: string
  ) => {
    setState((prev) =>
      updateOpportunityQualification(prev, opportunityId, status, notes, currentActor, currentIso())
    );
  };

  const handleSaveTechnical = (
    opportunityId: string,
    notes: string,
    checklist: TechnicalChecklist
  ) => {
    setState((prev) =>
      saveTechnicalAssessment(prev, opportunityId, notes, checklist, currentActor, currentIso())
    );
  };

  const handleRecordQuotation = (input: RecordQuotationInput) => {
    setState((prev) => recordQuotation(prev, input, currentActor, currentIso()).state);
  };

  const handleUpdateQuotationStatus = (quotationId: string, status: QuotationStatus) => {
    setState((prev) =>
      updateQuotationStatus(prev, quotationId, status, currentActor, currentIso())
    );
  };

  const handleCreateFollowUp = (input: CreateFollowUpInput) => {
    setState((prev) => createFollowUp(prev, input, currentActor, currentIso()).state);
  };

  const handleToggleFollowUp = (followUpId: string) => {
    setState((prev) => toggleFollowUpComplete(prev, followUpId, currentActor, currentIso()));
  };

  const handleRecordOutcome = (
    opportunityId: string,
    outcome: 'Won' | 'Lost',
    reason: string,
    valueUsd?: number
  ) => {
    setState((prev) =>
      recordOpportunityOutcome(
        prev,
        opportunityId,
        outcome,
        reason,
        valueUsd,
        currentActor,
        currentIso()
      )
    );
  };

  const handleAddProspect = (input: AddProspectInput) => {
    setState((prev) => addProspect(prev, input, currentIso()).state);
  };

  const handleAddCampaign = (input: AddCampaignInput) => {
    setState((prev) => addCampaign(prev, input, currentIso()).state);
  };

  const handleLogOutreach = (
    prospectId: string,
    nextStatus: 'Identified' | 'Outreach Logged' | 'Responded' | 'Enquiry Submitted',
    note: string
  ) => {
    setState((prev) => logProspectOutreach(prev, prospectId, nextStatus, note, currentIso()));
  };

  const handleInspectOpportunity = (opportunityId: string) => {
    setSelectedOpportunityId(opportunityId);
    setMode('internal');
    setInternalSection('opportunity_detail');
    window.scrollTo(0, 0);
  };

  const handleLaunchGuidedStep = (
    action: 'simulate_arrival' | 'inspect_product' | 'open_enquiry' | 'open_inbox' | 'open_reports'
  ) => {
    if (action === 'simulate_arrival') {
      handleSimulateCampaignArrival('CMP-DEMO-01', 'PROS-001');
    } else if (action === 'inspect_product') {
      setMode('public');
      setPublicRoute({ page: 'product', equipmentId: 'EQ-PLATE-95' });
      window.scrollTo(0, 0);
    } else if (action === 'open_enquiry') {
      setMode('public');
      setPublicRoute({ page: 'enquiry', equipmentId: 'EQ-PLATE-95' });
      window.scrollTo(0, 0);
    } else if (action === 'open_inbox') {
      setMode('internal');
      setInternalSection('enquiries');
      window.scrollTo(0, 0);
    } else if (action === 'open_reports') {
      setMode('internal');
      setInternalSection('reports');
      window.scrollTo(0, 0);
    }
  };

  const selectedOpp =
    state.opportunities.find((o) => o.id === selectedOpportunityId) ?? state.opportunities[0];

  const activeProduct =
    publicRoute.page === 'product'
      ? state.equipment.find((e) => e.id === publicRoute.equipmentId) ?? state.equipment[0]
      : state.equipment[0];

  const confirmedOpp =
    publicRoute.page === 'confirmation'
      ? state.opportunities.find((o) => o.id === publicRoute.opportunityId) ??
        state.opportunities[0]
      : state.opportunities[0];

  return (
    <div className="min-h-screen flex flex-col">
      <DemoContextBar
        mode={mode}
        onSwitchMode={(nextMode) => {
          setMode(nextMode);
          window.scrollTo(0, 0);
        }}
        activeAttribution={state.activeAttribution}
        onResetDemo={handleResetDemo}
        onLaunchGuidedStep={handleLaunchGuidedStep}
      />

      {mode === 'public' ? (
        <PublicShell
          route={publicRoute}
          onNavigate={(r) => {
            setPublicRoute(r);
            window.scrollTo(0, 0);
          }}
          onSwitchToInternal={() => {
            setMode('internal');
            window.scrollTo(0, 0);
          }}
          activeAttribution={state.activeAttribution}
        >
          {(publicRoute.page === 'discovery' || publicRoute.page === 'construction') && (
            <PublicDiscoveryView
              mode={publicRoute.page}
              equipment={state.equipment}
              activeAttribution={state.activeAttribution}
              onNavigate={(r) => {
                setPublicRoute(r);
                window.scrollTo(0, 0);
              }}
              onSwitchToInternal={() => {
                setMode('internal');
                window.scrollTo(0, 0);
              }}
              onTrackEngagement={handleTrackEngagement}
            />
          )}

          {publicRoute.page === 'product' && (
            <ProductDetailView
              item={activeProduct}
              activeAttribution={state.activeAttribution}
              onNavigate={(r) => {
                setPublicRoute(r);
                window.scrollTo(0, 0);
              }}
              onTrackEngagement={handleTrackEngagement}
            />
          )}

          {publicRoute.page === 'enquiry' && (
            <StructuredEnquiryView
              equipment={state.equipment}
              campaigns={state.campaigns}
              initialEquipmentId={publicRoute.equipmentId}
              initialSupplyPreference={publicRoute.supplyPreference}
              activeAttribution={state.activeAttribution}
              onChangeAttribution={(attr) =>
                setState((prev) => ({ ...prev, activeAttribution: attr }))
              }
              onSubmitEnquiry={handleSubmitPublicEnquiry}
              onNavigate={(r) => {
                setPublicRoute(r);
                window.scrollTo(0, 0);
              }}
            />
          )}

          {publicRoute.page === 'confirmation' && (
            <EnquiryConfirmationView
              opportunity={confirmedOpp}
              onInspectInWorkspace={handleInspectOpportunity}
              onNavigate={(r) => {
                setPublicRoute(r);
                window.scrollTo(0, 0);
              }}
            />
          )}

          {publicRoute.page === 'contact' && (
            <ContactTechView
              onNavigate={(r) => {
                setPublicRoute(r);
                window.scrollTo(0, 0);
              }}
            />
          )}
        </PublicShell>
      ) : (
        <InternalShell
          section={internalSection}
          onSelectSection={(sec) => {
            setInternalSection(sec);
            window.scrollTo(0, 0);
          }}
          onSelectOpportunity={handleInspectOpportunity}
          onOpenPublicEquipment={(equipmentId) => {
            setMode('public');
            setPublicRoute(
              equipmentId ? { page: 'product', equipmentId } : { page: 'construction' }
            );
            window.scrollTo(0, 0);
          }}
          onOpenQuickModal={(m) => setQuickModal(m)}
          state={state}
          report={report}
          breadcrumbDetail={
            internalSection === 'opportunity_detail' && selectedOpp
              ? `${selectedOpp.refCode} · ${selectedOpp.companyName}`
              : undefined
          }
        >
          {internalSection === 'overview' && (
            <OverviewView
              state={state}
              report={report}
              onSelectSection={(sec) => {
                setInternalSection(sec);
                window.scrollTo(0, 0);
              }}
              onSelectOpportunity={handleInspectOpportunity}
              onSimulateCampaignArrival={handleSimulateCampaignArrival}
              onToggleFollowUp={handleToggleFollowUp}
            />
          )}

          {(internalSection === 'acquisition' ||
            internalSection === 'campaigns' ||
            internalSection === 'prospects') && (
            <AcquisitionViews
              mode={internalSection}
              state={state}
              report={report}
              onSimulateCampaignArrival={handleSimulateCampaignArrival}
              onAddCampaign={handleAddCampaign}
              onAddProspect={handleAddProspect}
              onLogOutreach={handleLogOutreach}
              onSelectOpportunity={handleInspectOpportunity}
            />
          )}

          {(internalSection === 'enquiries' ||
            internalSection === 'opportunities' ||
            internalSection === 'quotations' ||
            internalSection === 'followups') && (
            <EnquiriesPipelineViews
              mode={internalSection}
              state={state}
              onSelectOpportunity={handleInspectOpportunity}
              onAssignOwner={handleAssignOwner}
              onUpdateQuotationStatus={handleUpdateQuotationStatus}
              onToggleFollowUp={handleToggleFollowUp}
              onOpenQuickModal={(m) => setQuickModal(m)}
            />
          )}

          {internalSection === 'opportunity_detail' && selectedOpp && (
            <OpportunityDetailView
              opportunity={selectedOpp}
              state={state}
              onBack={() => setInternalSection('enquiries')}
              onAssignOwner={handleAssignOwner}
              onUpdateQualification={handleUpdateQualification}
              onSaveTechnical={handleSaveTechnical}
              onRecordQuotation={handleRecordQuotation}
              onUpdateQuotationStatus={handleUpdateQuotationStatus}
              onCreateFollowUp={handleCreateFollowUp}
              onToggleFollowUp={handleToggleFollowUp}
              onRecordOutcome={handleRecordOutcome}
            />
          )}

          {internalSection === 'equipment' && (
            <InternalEquipmentView
              state={state}
              onOpenPublicProduct={(equipmentId) => {
                setMode('public');
                setPublicRoute({ page: 'product', equipmentId });
                window.scrollTo(0, 0);
              }}
            />
          )}

          {internalSection === 'reports' && (
            <ReportsView
              state={state}
              report={report}
              onSelectOpportunity={handleInspectOpportunity}
            />
          )}

          {internalSection === 'team' && <TeamSettingsView state={state} />}

          <QuickActionModal
            modalType={quickModal}
            state={state}
            onClose={() => setQuickModal(null)}
            onAddProspect={handleAddProspect}
            onAddEnquiry={handleAddManualEnquiry}
            onCreateFollowUp={handleCreateFollowUp}
            onRecordQuotation={handleRecordQuotation}
          />
        </InternalShell>
      )}
    </div>
  );
}
