import React, { useMemo, useState } from 'react';
import { Check, Plus, Search } from 'lucide-react';
import { QuotationStatus, SystemState } from '../../domain/types';
import { ALL_STAGES, isFollowUpOverdue } from '../../domain/intelligence';
import { QuotationStatusLabel, StageIndicator } from '../shared/StatusLabel';

interface EnquiriesPipelineViewsProps {
  mode: 'enquiries' | 'opportunities' | 'quotations' | 'followups';
  state: SystemState;
  onSelectOpportunity: (opportunityId: string) => void;
  onAssignOwner: (opportunityId: string, ownerId: string) => void;
  onUpdateQuotationStatus: (quotationId: string, status: QuotationStatus) => void;
  onToggleFollowUp: (followUpId: string) => void;
  onOpenQuickModal: (
    modal: 'add_prospect' | 'add_enquiry' | 'create_followup' | 'record_quotation'
  ) => void;
}

export const EnquiriesPipelineViews: React.FC<EnquiriesPipelineViewsProps> = ({
  mode,
  state,
  onSelectOpportunity,
  onAssignOwner,
  onUpdateQuotationStatus,
  onToggleFollowUp,
  onOpenQuickModal,
}) => {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('All');
  const [sourceFilter, setSourceFilter] = useState<string>('All');
  const [pipelineLayout, setPipelineLayout] = useState<'table' | 'board'>('table');
  const [followUpFilter, setFollowUpFilter] = useState<'all' | 'overdue' | 'open' | 'completed'>(
    'all'
  );

  const refDate = state.referenceNowIso.slice(0, 10);

  const uniqueSources = useMemo(
    () => ['All', ...Array.from(new Set(state.opportunities.map((o) => o.attribution.source)))],
    [state.opportunities]
  );

  const filteredOpps = useMemo(() => {
    return state.opportunities.filter((o) => {
      const q = search.trim().toLowerCase();
      const matchesQ =
        !q ||
        o.companyName.toLowerCase().includes(q) ||
        o.refCode.toLowerCase().includes(q) ||
        o.contactName.toLowerCase().includes(q) ||
        o.equipmentName.toLowerCase().includes(q);
      const matchesStage = stageFilter === 'All' || o.stage === stageFilter;
      const matchesSource = sourceFilter === 'All' || o.attribution.source === sourceFilter;
      return matchesQ && matchesStage && matchesSource;
    });
  }, [state.opportunities, search, stageFilter, sourceFilter]);

  const filteredFollowUps = useMemo(() => {
    return state.followUps.filter((f) => {
      const overdue = isFollowUpOverdue(f.dueDate, f.completed, refDate);
      if (followUpFilter === 'overdue') return overdue;
      if (followUpFilter === 'open') return !f.completed;
      if (followUpFilter === 'completed') return f.completed;
      return true;
    });
  }, [state.followUps, followUpFilter, refDate]);

  if (mode === 'enquiries' || mode === 'opportunities') {
    return (
      <div className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2">
          <div>
            <div className="text-xs font-semibold text-[#D97706]">
              Sales Operations · Demonstration Records
            </div>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0A1628]">
              {mode === 'enquiries' ? 'Enquiry Inbox' : 'Opportunity Pipeline'}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {mode === 'opportunities' && (
              <div className="flex items-center bg-white p-1 rounded-xl border border-slate-200 text-xs shadow-sm">
                <button
                  type="button"
                  onClick={() => setPipelineLayout('table')}
                  className={`px-3 py-1.5 rounded-lg font-semibold ${
                    pipelineLayout === 'table'
                      ? 'bg-[#0A1628] text-white'
                      : 'text-slate-600 hover:text-[#0A1628]'
                  }`}
                >
                  Table View
                </button>
                <button
                  type="button"
                  onClick={() => setPipelineLayout('board')}
                  className={`px-3 py-1.5 rounded-lg font-semibold ${
                    pipelineLayout === 'board'
                      ? 'bg-[#0A1628] text-white'
                      : 'text-slate-600 hover:text-[#0A1628]'
                  }`}
                >
                  Stage Board
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => onOpenQuickModal('add_enquiry')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#D97706] rounded-xl shadow-sm hover:bg-[#B45309]"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add Manual Enquiry</span>
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="card-elevated rounded-2xl p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <label htmlFor="opp-search" className="sr-only">
              Search enquiries
            </label>
            <input
              id="opp-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search buyer, ref, equipment..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-[#0A1628]"
            />
          </div>

          <select
            aria-label="Filter by pipeline stage"
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
          >
            <option value="All">All Stages</option>
            {ALL_STAGES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by acquisition source"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
          >
            {uniqueSources.map((src) => (
              <option key={src} value={src}>
                {src === 'All' ? 'All Acquisition Sources' : src}
              </option>
            ))}
          </select>
        </div>

        {mode === 'opportunities' && pipelineLayout === 'board' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {ALL_STAGES.map((stage) => {
              const stageItems = filteredOpps.filter((o) => o.stage === stage);
              return (
                <div
                  key={stage}
                  className="card-elevated rounded-2xl flex flex-col min-h-[210px] overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-slate-200/80 bg-slate-50 flex items-center justify-between text-xs">
                    <span className="font-bold text-[#0A1628]">{stage}</span>
                    <span className="font-mono font-bold text-[#D97706] tabular-nums">
                      {stageItems.length}
                    </span>
                  </div>
                  <div className="p-3 space-y-2.5 flex-1">
                    {stageItems.length === 0 ? (
                      <div className="text-[11px] text-slate-400 p-2">No records in stage</div>
                    ) : (
                      stageItems.map((opp) => (
                        <button
                          key={opp.id}
                          type="button"
                          onClick={() => onSelectOpportunity(opp.id)}
                          className="w-full text-left p-3.5 border border-slate-200 rounded-xl hover:border-[#D97706] bg-white transition-colors shadow-xs"
                        >
                          <div className="font-mono text-[11px] text-slate-500">
                            {opp.refCode} · {opp.attribution.campaignCode}
                          </div>
                          <div className="font-bold text-xs text-[#0A1628] mt-1">
                            {opp.companyName}
                          </div>
                          <div className="text-[11px] text-slate-600 mt-1 truncate">
                            {opp.equipmentName} (×{opp.quantity})
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="card-elevated rounded-2xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <th className="py-3 px-4 font-semibold">Enquiry & Buyer</th>
                  <th className="py-3 px-3 font-semibold">Equipment Requested</th>
                  <th className="py-3 px-3 font-semibold">Acquisition Source</th>
                  <th className="py-3 px-3 font-semibold">Assigned Owner</th>
                  <th className="py-3 px-3 font-semibold">Stage</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOpps.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      No enquiries match the active filters.
                    </td>
                  </tr>
                ) : (
                  filteredOpps.map((opp) => (
                    <tr key={opp.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => onSelectOpportunity(opp.id)}
                          className="text-left group"
                        >
                          <div className="font-mono text-[11px] text-slate-500">
                            {opp.refCode} · {opp.createdAt.slice(0, 10)}
                          </div>
                          <div className="font-bold text-[#0A1628] group-hover:text-[#D97706]">
                            {opp.companyName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {opp.contactName} · {opp.city}
                          </div>
                        </button>
                      </td>
                      <td className="py-3.5 px-3 text-slate-700">
                        <div className="font-semibold text-[#0A1628]">{opp.equipmentName}</div>
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          Qty {opp.quantity} · {opp.supplyPreference}
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-mono text-[11px] text-slate-800">
                          {opp.attribution.campaignCode}
                        </div>
                        <div className="text-[11px] text-slate-500">{opp.attribution.source}</div>
                      </td>
                      <td className="py-3.5 px-3">
                        <select
                          aria-label={`Assign owner for ${opp.refCode}`}
                          value={opp.ownerId ?? ''}
                          onChange={(e) => {
                            if (e.target.value) onAssignOwner(opp.id, e.target.value);
                          }}
                          className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                        >
                          <option value="">Unassigned</option>
                          {state.staff.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-3">
                        <StageIndicator stage={opp.stage} />
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onSelectOpportunity(opp.id)}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0A1628] rounded-lg hover:bg-[#11223D] whitespace-nowrap"
                        >
                          Open Workspace
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  if (mode === 'quotations') {
    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2">
          <div>
            <div className="text-xs font-semibold text-[#D97706]">
              Illustrative Commercial Proposals · Demonstration Figures
            </div>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0A1628]">
              Quotations Ledger
            </h1>
          </div>
          <button
            type="button"
            onClick={() => onOpenQuickModal('record_quotation')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#D97706] rounded-xl shadow-sm hover:bg-[#B45309]"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Record Demo Quotation</span>
          </button>
        </div>

        <div className="card-elevated rounded-2xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <th className="py-3 px-4 font-semibold">Quote Ref</th>
                <th className="py-3 px-3 font-semibold">Buyer & Opportunity</th>
                <th className="py-3 px-3 font-semibold">Equipment</th>
                <th className="py-3 px-3 font-semibold text-right">Qty</th>
                <th className="py-3 px-3 font-semibold text-right">Total (USD Demo)</th>
                <th className="py-3 px-3 font-semibold">Issued / Valid</th>
                <th className="py-3 px-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.quotations.map((q) => {
                const opp = state.opportunities.find((o) => o.id === q.opportunityId);
                return (
                  <tr key={q.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-mono font-bold text-[#0A1628]">
                      {q.quoteRef}
                    </td>
                    <td className="py-3.5 px-3">
                      {opp ? (
                        <button
                          type="button"
                          onClick={() => onSelectOpportunity(opp.id)}
                          className="text-left font-semibold text-[#D97706] hover:underline"
                        >
                          {opp.companyName} ({opp.refCode})
                        </button>
                      ) : (
                        q.opportunityId
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-slate-700 font-medium">{q.equipmentName}</td>
                    <td className="py-3.5 px-3 text-right tabular-nums">{q.quantity}</td>
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-[#0A1628] tabular-nums">
                      ${q.totalValueUsd.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-3 font-mono text-[11px] text-slate-500 tabular-nums">
                      {q.issuedDate} → {q.validUntil}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <QuotationStatusLabel status={q.status} />
                        <select
                          aria-label={`Change status for ${q.quoteRef}`}
                          value={q.status}
                          onChange={(e) =>
                            onUpdateQuotationStatus(q.id, e.target.value as QuotationStatus)
                          }
                          className="px-2 py-1 text-[11px] border border-slate-300 rounded-lg bg-white"
                        >
                          <option value="Draft">Draft</option>
                          <option value="Issued">Issued</option>
                          <option value="Revised">Revised</option>
                          <option value="Accepted">Accepted</option>
                          <option value="Declined">Declined</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Follow-ups mode
  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2">
        <div>
          <div className="text-xs font-semibold text-[#D97706]">
            Sales Execution · Demo Reference Date {refDate}
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0A1628]">
            Follow-up Tasks
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onOpenQuickModal('create_followup')}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#D97706] rounded-xl shadow-sm hover:bg-[#B45309]"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Create Follow-up</span>
        </button>
      </div>

      <div className="flex items-center gap-1 p-1 bg-white rounded-xl border border-slate-200 w-fit text-xs shadow-sm">
        {(['all', 'overdue', 'open', 'completed'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFollowUpFilter(tab)}
            className={`px-3.5 py-1.5 rounded-lg font-semibold capitalize ${
              followUpFilter === tab
                ? 'bg-[#0A1628] text-white'
                : 'text-slate-600 hover:text-[#0A1628]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="card-elevated rounded-2xl divide-y divide-slate-100 overflow-hidden">
        {filteredFollowUps.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No follow-up tasks in this filter.
          </div>
        ) : (
          filteredFollowUps.map((task) => {
            const overdue = isFollowUpOverdue(task.dueDate, task.completed, refDate);
            const opp = state.opportunities.find((o) => o.id === task.opportunityId);
            const assignee = state.staff.find((s) => s.id === task.assigneeId);
            return (
              <div
                key={task.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`font-mono tabular-nums ${
                        task.completed
                          ? 'text-emerald-700 font-semibold'
                          : overdue
                          ? 'text-rose-700 font-bold'
                          : 'text-slate-600'
                      }`}
                    >
                      {task.completed
                        ? 'COMPLETED'
                        : overdue
                        ? `OVERDUE · Due ${task.dueDate}`
                        : `Due ${task.dueDate}`}
                    </span>
                    <span className="text-slate-400" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-700 font-semibold">{task.type}</span>
                    {assignee && (
                      <>
                        <span className="text-slate-400" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-600">{assignee.name}</span>
                      </>
                    )}
                  </div>

                  <div
                    className={`mt-1 text-sm font-bold ${
                      task.completed ? 'line-through text-slate-500' : 'text-[#0A1628]'
                    }`}
                  >
                    {task.title}
                  </div>
                  {opp && (
                    <button
                      type="button"
                      onClick={() => onSelectOpportunity(opp.id)}
                      className="mt-1 text-xs font-semibold text-[#D97706] hover:underline"
                    >
                      {opp.companyName} ({opp.refCode}) →
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onToggleFollowUp(task.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border shrink-0 ${
                    task.completed
                      ? 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      : 'border-[#0A1628] bg-[#0A1628] text-white hover:bg-[#11223D]'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{task.completed ? 'Reopen' : 'Mark Complete'}</span>
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
