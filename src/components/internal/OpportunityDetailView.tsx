import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, CheckCircle2, Plus } from 'lucide-react';
import {
  FollowUpType,
  Opportunity,
  OpportunityStage,
  QualificationStatus,
  QuotationStatus,
  SystemState,
  TechnicalChecklist,
} from '../../domain/types';
import { isFollowUpOverdue } from '../../domain/intelligence';
import { CreateFollowUpInput, RecordQuotationInput } from '../../domain/workflows';
import { QuotationStatusLabel, StageIndicator } from '../shared/StatusLabel';

interface OpportunityDetailViewProps {
  opportunity: Opportunity;
  state: SystemState;
  onBack: () => void;
  onAssignOwner: (opportunityId: string, ownerId: string) => void;
  onUpdateQualification: (
    opportunityId: string,
    status: QualificationStatus,
    notes: string
  ) => void;
  onSaveTechnical: (
    opportunityId: string,
    notes: string,
    checklist: TechnicalChecklist
  ) => void;
  onRecordQuotation: (input: RecordQuotationInput) => void;
  onUpdateQuotationStatus: (quotationId: string, status: QuotationStatus) => void;
  onCreateFollowUp: (input: CreateFollowUpInput) => void;
  onToggleFollowUp: (followUpId: string) => void;
  onRecordOutcome: (
    opportunityId: string,
    outcome: 'Won' | 'Lost',
    reason: string,
    valueUsd?: number
  ) => void;
}

const PATH_STEPS: OpportunityStage[] = [
  'New Enquiry',
  'Assigned',
  'Qualified',
  'Technical Assessment',
  'Quotation Issued',
  'Follow-up',
];

export const OpportunityDetailView: React.FC<OpportunityDetailViewProps> = ({
  opportunity,
  state,
  onBack,
  onAssignOwner,
  onUpdateQualification,
  onSaveTechnical,
  onRecordQuotation,
  onUpdateQuotationStatus,
  onCreateFollowUp,
  onToggleFollowUp,
  onRecordOutcome,
}) => {
  const [qualStatus, setQualStatus] = useState<QualificationStatus>(
    opportunity.qualificationStatus
  );
  const [qualNotes, setQualNotes] = useState(opportunity.qualificationNotes);
  const [techNotes, setTechNotes] = useState(opportunity.technicalAssessmentNotes);
  const [checklist, setChecklist] = useState<TechnicalChecklist>(
    opportunity.technicalChecklist
  );
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Quotation form
  const [showQuoteForm, setShowQuoteForm] = useState(false);
  const [unitPriceUsd, setUnitPriceUsd] = useState<number>(1900);
  const [quoteQty, setQuoteQty] = useState<number>(opportunity.quantity);
  const [validUntil, setValidUntil] = useState('2026-12-24');
  const [quoteStatus, setQuoteStatus] = useState<QuotationStatus>('Issued');
  const [quoteNotes, setQuoteNotes] = useState(
    'Illustrative demonstration quotation including pre-delivery workshop inspection.'
  );

  // Follow-up form
  const [showFollowUpForm, setShowFollowUpForm] = useState(false);
  const [followTitle, setFollowTitle] = useState('');
  const [followType, setFollowType] = useState<FollowUpType>('Call');
  const [followDueDate, setFollowDueDate] = useState('2026-12-05');
  const [followAssigneeId, setFollowAssigneeId] = useState(
    opportunity.ownerId ?? state.staff[0].id
  );

  // Outcome form
  const [outcomeChoice, setOutcomeChoice] = useState<'Won' | 'Lost'>('Won');
  const [outcomeReason, setOutcomeReason] = useState(
    opportunity.outcomeReason ?? ''
  );
  const [outcomeValue, setOutcomeValue] = useState<number>(
    opportunity.recordedSalesValueUsd ?? unitPriceUsd * opportunity.quantity
  );

  useEffect(() => {
    setQualStatus(opportunity.qualificationStatus);
    setQualNotes(opportunity.qualificationNotes);
    setTechNotes(opportunity.technicalAssessmentNotes);
    setChecklist(opportunity.technicalChecklist);
    setQuoteQty(opportunity.quantity);
  }, [opportunity]);

  const oppQuotes = state.quotations.filter((q) => q.opportunityId === opportunity.id);
  const oppFollowUps = state.followUps.filter((f) => f.opportunityId === opportunity.id);
  const oppActivities = state.activities.filter((a) => a.opportunityId === opportunity.id);
  const owner = state.staff.find((s) => s.id === opportunity.ownerId);
  const refDate = state.referenceNowIso.slice(0, 10);

  const terminalOutcome =
    opportunity.stage === 'Won' || opportunity.stage === 'Lost'
      ? opportunity.stage
      : null;

  const activePathIdx = terminalOutcome
    ? PATH_STEPS.length
    : Math.max(0, PATH_STEPS.indexOf(opportunity.stage));

  const recommendedNextAction = (() => {
    if (!opportunity.ownerId) return 'Assign a sales specialist owner to begin review.';
    if (opportunity.qualificationStatus === 'Pending Review') {
      return 'Qualify buyer need, budget timeline, and record qualification notes.';
    }
    if (!Object.values(opportunity.technicalChecklist).every(Boolean)) {
      return 'Complete technical assessment checks and save workshop assessment notes.';
    }
    if (oppQuotes.length === 0) {
      return 'Record and issue an illustrative demonstration quotation.';
    }
    if (oppFollowUps.some((f) => !f.completed)) {
      return 'Complete open follow-up activity with buyer before closing.';
    }
    if (opportunity.stage !== 'Won' && opportunity.stage !== 'Lost') {
      return 'Record final commercial outcome (Won or Lost) with structured reason.';
    }
    return `Opportunity closed as ${opportunity.stage}. Reconciled in Management Reports.`;
  })();

  const notifySaved = (msg: string) => {
    setSaveNotice(msg);
    setTimeout(() => setSaveNotice(null), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0A1628]"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Enquiries & Pipeline</span>
          </button>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0A1628]">
              {opportunity.companyName}
            </h1>
            <StageIndicator stage={opportunity.stage} />
            <span className="font-mono text-xs text-slate-500">{opportunity.refCode}</span>
          </div>
          <div className="mt-1 text-xs text-slate-600">
            {opportunity.contactName} ({opportunity.role}) · {opportunity.city} ·{' '}
            {opportunity.email} · {opportunity.phone}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label
              htmlFor="detail-owner-select"
              className="block text-[11px] font-semibold text-slate-500 mb-1"
            >
              Opportunity Owner
            </label>
            <select
              id="detail-owner-select"
              value={opportunity.ownerId ?? ''}
              onChange={(e) => {
                if (e.target.value) {
                  onAssignOwner(opportunity.id, e.target.value);
                  notifySaved('Ownership assigned.');
                }
              }}
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg font-semibold"
            >
              <option value="">Unassigned — Select Owner</option>
              {state.staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Salesforce Lightning-Style Horizontal Stage Progression Path */}
      <div className="card-elevated rounded-2xl p-4 sm:p-5 overflow-x-auto">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-xs font-bold text-[#0A1628]">
            Commercial Workflow Stage Path
          </span>
          <span className="text-[11px] text-slate-500">
            Updates automatically as qualification, technical review, quotes, and outcomes are saved
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 min-w-[640px]">
          {[...PATH_STEPS, terminalOutcome ?? ('Won / Lost' as const)].map((stepLabel, idx) => {
            const isTerminalSlot = idx === PATH_STEPS.length;
            const isCompleted = !isTerminalSlot && idx < activePathIdx;
            const isCurrent =
              (!isTerminalSlot && idx === activePathIdx) ||
              (isTerminalSlot && terminalOutcome !== null);
            const ts = isTerminalSlot
              ? terminalOutcome
                ? opportunity.stageTimestamps[terminalOutcome]
                : undefined
              : opportunity.stageTimestamps[stepLabel as OpportunityStage];

            let pillStyle = 'bg-slate-50 border-slate-200 text-slate-500';
            if (isCompleted) {
              pillStyle = 'bg-emerald-50 border-emerald-300 text-emerald-900';
            } else if (isCurrent) {
              pillStyle =
                terminalOutcome === 'Lost'
                  ? 'bg-rose-700 border-rose-700 text-white shadow-sm'
                  : terminalOutcome === 'Won'
                  ? 'bg-emerald-700 border-emerald-700 text-white shadow-sm'
                  : 'bg-[#0A1628] border-[#0A1628] text-white shadow-sm';
            }

            const displayLabel =
              stepLabel === 'Technical Assessment' ? 'Tech Assessment' : stepLabel;

            return (
              <div
                key={stepLabel}
                className={`border rounded-xl px-2.5 py-2.5 text-xs flex flex-col justify-between ${pillStyle}`}
              >
                <div className="flex items-center justify-between gap-1 font-bold leading-tight">
                  <span>{displayLabel}</span>
                  {isCompleted && (
                    <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                  )}
                </div>
                <div
                  className={`mt-1 text-[10px] font-mono tabular-nums ${
                    isCurrent ? 'text-amber-300' : 'text-slate-400'
                  }`}
                >
                  {ts ? ts.slice(0, 10) : isCurrent ? 'Active Stage' : 'Pending'}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {saveNotice && (
        <div
          role="status"
          className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-sm"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
          <span>{saveNotice}</span>
        </div>
      )}

      {/* Key Operational Context Strip */}
      <div className="card-elevated rounded-2xl grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200/80 text-xs">
        <div className="p-5">
          <div className="text-slate-500 font-medium">Equipment & Supply Request</div>
          <div className="mt-1 font-bold text-[#0A1628] text-sm">
            {opportunity.equipmentName}
          </div>
          <div className="mt-1 text-slate-600 tabular-nums">
            Quantity: {opportunity.quantity} · {opportunity.supplyPreference}
          </div>
        </div>

        <div className="p-5">
          <div className="text-slate-500 font-medium">Preserved Acquisition Source</div>
          <div className="mt-1 font-bold text-[#0A1628] text-sm">
            {opportunity.attribution.campaignCode} — {opportunity.attribution.source}
          </div>
          <div className="mt-1 text-slate-600">
            Channel: {opportunity.attribution.channel}
          </div>
        </div>

        <div className="p-5">
          <div className="text-slate-500 font-medium">Buyer Application & Requirements</div>
          <div className="mt-1 font-semibold text-slate-900">{opportunity.application}</div>
          <div className="mt-1 text-slate-600 line-clamp-2">{opportunity.requirements}</div>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Operational Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Qualification & Technical Assessment */}
          <div className="card-elevated rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
              <div>
                <h2 className="text-base font-bold text-[#0A1628]">
                  Qualification & Technical Assessment
                </h2>
                <p className="text-xs text-slate-500">
                  Qualify buyer readiness and record technical workshop evaluation notes
                </p>
              </div>
              <span className="text-xs font-semibold text-slate-600">
                Owner: {owner ? owner.name : 'Unassigned'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 text-xs">
              <div className="sm:col-span-4">
                <label
                  htmlFor="qual-status-select"
                  className="block font-semibold text-slate-800 mb-1.5"
                >
                  Qualification Status
                </label>
                <select
                  id="qual-status-select"
                  value={qualStatus}
                  onChange={(e) =>
                    setQualStatus(e.target.value as QualificationStatus)
                  }
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                >
                  <option value="Pending Review">Pending Review</option>
                  <option value="Qualified">Qualified</option>
                  <option value="Unqualified">Unqualified</option>
                </select>
              </div>
              <div className="sm:col-span-8">
                <label
                  htmlFor="qual-notes-input"
                  className="block font-semibold text-slate-800 mb-1.5"
                >
                  Qualification Notes
                </label>
                <input
                  id="qual-notes-input"
                  type="text"
                  value={qualNotes}
                  onChange={(e) => setQualNotes(e.target.value)}
                  placeholder="Confirm project timeline, procurement readiness, and budget..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  onUpdateQualification(opportunity.id, qualStatus, qualNotes);
                  notifySaved('Qualification updated.');
                }}
                className="px-4 py-2 text-xs font-semibold border border-slate-300 bg-white text-slate-900 rounded-lg hover:bg-slate-50"
              >
                Save Qualification
              </button>
            </div>

            <div className="pt-4 border-t border-slate-200/80 space-y-3 text-xs">
              <div className="font-bold text-[#0A1628]">
                Technical Suitability Checklist
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(
                  [
                    ['siteTerrainReviewed', 'Soil / site terrain conditions reviewed'],
                    ['dutyCycleConfirmed', 'Daily operating hours & lift depth confirmed'],
                    ['powertrainPreferenceConfirmed', 'Petrol / diesel powertrain preference confirmed'],
                    ['sparesAndServiceChecked', 'Spare parts & servicing support checked'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center gap-2.5 p-3 border border-slate-200 rounded-xl bg-slate-50/70 cursor-pointer hover:bg-slate-100/70"
                  >
                    <input
                      type="checkbox"
                      checked={checklist[key]}
                      onChange={(e) =>
                        setChecklist({ ...checklist, [key]: e.target.checked })
                      }
                      className="rounded border-slate-300"
                    />
                    <span className="text-slate-800 font-medium">{label}</span>
                  </label>
                ))}
              </div>

              <div>
                <label
                  htmlFor="tech-notes-textarea"
                  className="block font-semibold text-slate-800 mb-1.5"
                >
                  Technical Assessment Notes
                </label>
                <textarea
                  id="tech-notes-textarea"
                  rows={3}
                  value={techNotes}
                  onChange={(e) => setTechNotes(e.target.value)}
                  placeholder="Record compaction depth guidance, machine suitability, spares kit recommendation..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onSaveTechnical(opportunity.id, techNotes, checklist);
                    notifySaved('Technical assessment saved.');
                  }}
                  className="px-4 py-2 text-xs font-semibold bg-[#0A1628] text-white rounded-lg hover:bg-[#11223D]"
                >
                  Save Technical Assessment
                </button>
              </div>
            </div>
          </div>

          {/* Quotations Section */}
          <div className="card-elevated rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
              <div>
                <h2 className="text-base font-bold text-[#0A1628]">
                  Demonstration Quotations
                </h2>
                <p className="text-xs text-slate-500">
                  Illustrative pricing records tracked against this opportunity
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowQuoteForm((v) => !v)}
                className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold bg-[#D97706] text-white rounded-lg hover:bg-[#B45309]"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Record Quotation</span>
              </button>
            </div>

            {showQuoteForm && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onRecordQuotation({
                    opportunityId: opportunity.id,
                    unitPriceUsd,
                    quantity: quoteQty,
                    validUntil,
                    status: quoteStatus,
                    notes: quoteNotes,
                  });
                  setShowQuoteForm(false);
                  setOutcomeValue(unitPriceUsd * quoteQty);
                  notifySaved('Demonstration quotation recorded.');
                }}
                className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs"
              >
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">
                      Unit Value (USD Demo)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={unitPriceUsd}
                      onChange={(e) => setUnitPriceUsd(Number(e.target.value) || 0)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Quantity</label>
                    <input
                      type="number"
                      min={1}
                      value={quoteQty}
                      onChange={(e) => setQuoteQty(Number(e.target.value) || 1)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Valid Until</label>
                    <input
                      type="date"
                      value={validUntil}
                      onChange={(e) => setValidUntil(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Status</label>
                    <select
                      value={quoteStatus}
                      onChange={(e) => setQuoteStatus(e.target.value as QuotationStatus)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg"
                    >
                      <option value="Draft">Draft</option>
                      <option value="Issued">Issued</option>
                      <option value="Revised">Revised</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Quotation Notes</label>
                  <input
                    type="text"
                    value={quoteNotes}
                    onChange={(e) => setQuoteNotes(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="font-mono font-bold text-[#0A1628] tabular-nums">
                    Total Illustrative Value: ${(unitPriceUsd * quoteQty).toLocaleString()} USD
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowQuoteForm(false)}
                      className="px-3 py-1.5 border border-slate-300 bg-white rounded-lg"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 bg-[#0A1628] text-white font-semibold rounded-lg"
                    >
                      Save Quotation
                    </button>
                  </div>
                </div>
              </form>
            )}

            {oppQuotes.length === 0 ? (
              <p className="text-xs text-slate-500">
                No demonstration quotations recorded for this opportunity yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {oppQuotes.map((q) => (
                  <div
                    key={q.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#0A1628]">
                          {q.quoteRef}
                        </span>
                        <QuotationStatusLabel status={q.status} />
                      </div>
                      <div className="text-slate-600 mt-0.5">
                        {q.quantity} × ${q.unitPriceUsd.toLocaleString()} ={' '}
                        <strong className="font-mono text-[#0A1628]">
                          ${q.totalValueUsd.toLocaleString()} USD
                        </strong>{' '}
                        · Issued {q.issuedDate}
                      </div>
                    </div>
                    <select
                      aria-label={`Update quotation ${q.quoteRef} status`}
                      value={q.status}
                      onChange={(e) => {
                        onUpdateQuotationStatus(q.id, e.target.value as QuotationStatus);
                        notifySaved(`Quotation ${q.quoteRef} updated.`);
                      }}
                      className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-xs self-start sm:self-auto"
                    >
                      <option value="Draft">Draft</option>
                      <option value="Issued">Issued</option>
                      <option value="Revised">Revised</option>
                      <option value="Accepted">Accepted</option>
                      <option value="Declined">Declined</option>
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Follow-up Tasks Section */}
          <div className="card-elevated rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
              <div>
                <h2 className="text-base font-bold text-[#0A1628]">Follow-up Activities</h2>
                <p className="text-xs text-slate-500">
                  Schedule and complete sales & technical follow-ups
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFollowUpForm((v) => !v)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-300 bg-white text-slate-800 rounded-lg hover:bg-slate-50"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Create Follow-up</span>
              </button>
            </div>

            {showFollowUpForm && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!followTitle.trim()) return;
                  onCreateFollowUp({
                    opportunityId: opportunity.id,
                    title: followTitle,
                    type: followType,
                    dueDate: followDueDate,
                    assigneeId: followAssigneeId,
                    notes: '',
                  });
                  setFollowTitle('');
                  setShowFollowUpForm(false);
                  notifySaved('Follow-up task scheduled.');
                }}
                className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block font-medium text-slate-700 mb-1">Task Title *</label>
                    <input
                      type="text"
                      required
                      value={followTitle}
                      onChange={(e) => setFollowTitle(e.target.value)}
                      placeholder="e.g. Confirm quotation terms with Plant Manager"
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Type</label>
                    <select
                      value={followType}
                      onChange={(e) => setFollowType(e.target.value as FollowUpType)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg"
                    >
                      <option value="Call">Call</option>
                      <option value="Quote Review">Quote Review</option>
                      <option value="Technical Sheet">Technical Sheet</option>
                      <option value="Site Visit">Site Visit</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Due Date</label>
                    <input
                      type="date"
                      value={followDueDate}
                      onChange={(e) => setFollowDueDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-medium text-slate-700 mb-1">Assignee</label>
                    <select
                      value={followAssigneeId}
                      onChange={(e) => setFollowAssigneeId(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg"
                    >
                      {state.staff.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowFollowUpForm(false)}
                    className="px-3 py-1.5 border border-slate-300 bg-white rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 bg-[#0A1628] text-white font-semibold rounded-lg"
                  >
                    Schedule Task
                  </button>
                </div>
              </form>
            )}

            {oppFollowUps.length === 0 ? (
              <p className="text-xs text-slate-500">No follow-up tasks created yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {oppFollowUps.map((task) => {
                  const overdue = isFollowUpOverdue(task.dueDate, task.completed, refDate);
                  return (
                    <div
                      key={task.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-mono tabular-nums ${
                              task.completed
                                ? 'text-emerald-700'
                                : overdue
                                ? 'text-rose-700 font-semibold'
                                : 'text-slate-500'
                            }`}
                          >
                            {task.completed
                              ? 'Completed'
                              : overdue
                              ? `OVERDUE (${task.dueDate})`
                              : `Due ${task.dueDate}`}
                          </span>
                          <span className="text-slate-400" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-slate-600">{task.type}</span>
                        </div>
                        <div
                          className={`mt-0.5 font-semibold ${
                            task.completed ? 'line-through text-slate-500' : 'text-[#0A1628]'
                          }`}
                        >
                          {task.title}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onToggleFollowUp(task.id);
                          notifySaved(
                            task.completed ? 'Follow-up reopened.' : 'Follow-up completed.'
                          );
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 rounded-lg hover:bg-slate-50 font-semibold"
                      >
                        <Check className="w-3 h-3" aria-hidden="true" />
                        <span>{task.completed ? 'Reopen' : 'Complete'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Rail: Next Action, Outcome Recording, Activity Timeline */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-[#0A1628] text-white rounded-2xl p-5 shadow-lg">
            <div className="text-xs font-semibold text-amber-400">Recommended Next Action</div>
            <p className="mt-1.5 text-sm font-medium leading-relaxed text-slate-100">
              {recommendedNextAction}
            </p>
          </div>

          {/* Won / Lost Outcome Panel */}
          <div className="card-elevated rounded-2xl p-5 space-y-4">
            <div className="border-b border-slate-200/80 pb-3">
              <h2 className="text-base font-bold text-[#0A1628]">Record Commercial Outcome</h2>
              <p className="text-xs text-slate-500">
                Updates pipeline status and Management Intelligence sales totals
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!outcomeReason.trim()) return;
                onRecordOutcome(
                  opportunity.id,
                  outcomeChoice,
                  outcomeReason,
                  outcomeChoice === 'Won' ? outcomeValue : undefined
                );
                notifySaved(`Outcome recorded as ${outcomeChoice}.`);
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setOutcomeChoice('Won')}
                  className={`py-2 font-semibold rounded-lg border ${
                    outcomeChoice === 'Won'
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  Won
                </button>
                <button
                  type="button"
                  onClick={() => setOutcomeChoice('Lost')}
                  className={`py-2 font-semibold rounded-lg border ${
                    outcomeChoice === 'Lost'
                      ? 'bg-rose-700 text-white border-rose-700'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  Lost
                </button>
              </div>

              {outcomeChoice === 'Won' && (
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Recorded Demo Sales Value (USD)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={outcomeValue}
                    onChange={(e) => setOutcomeValue(Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg font-mono tabular-nums"
                  />
                </div>
              )}

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Outcome Reason *
                </label>
                <input
                  type="text"
                  required
                  value={outcomeReason}
                  onChange={(e) => setOutcomeReason(e.target.value)}
                  placeholder={
                    outcomeChoice === 'Won'
                      ? 'e.g. Technical spec & spares confirmed'
                      : 'e.g. Budget deferred / alternate supplier'
                  }
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-[#D97706] text-white font-semibold rounded-xl hover:bg-[#B45309]"
              >
                Save {outcomeChoice} Outcome
              </button>
            </form>
          </div>

          {/* Activity History */}
          <div className="card-elevated rounded-2xl p-5">
            <h2 className="text-base font-bold text-[#0A1628] pb-3 border-b border-slate-200/80">
              Activity History ({oppActivities.length})
            </h2>
            <div className="mt-3 space-y-3 text-xs">
              {oppActivities.map((act) => (
                <div
                  key={act.id}
                  className="pb-3 border-b border-slate-100 last:border-b-0 last:pb-0"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="font-semibold text-[#D97706]">{act.category}</span>
                    <span className="font-mono tabular-nums">{act.timestamp.slice(0, 10)}</span>
                  </div>
                  <div className="text-slate-900 font-semibold mt-0.5">{act.summary}</div>
                  {act.detail && <div className="text-slate-600 mt-0.5">{act.detail}</div>}
                  <div className="text-[11px] text-slate-400 mt-0.5">{act.actor}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
