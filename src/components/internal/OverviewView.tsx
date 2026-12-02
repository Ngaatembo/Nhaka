import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  TrendingUp,
} from 'lucide-react';
import { InternalSection, SystemState } from '../../domain/types';
import { IntelligenceReport, isFollowUpOverdue } from '../../domain/intelligence';
import { StageIndicator } from '../shared/StatusLabel';

interface OverviewViewProps {
  state: SystemState;
  report: IntelligenceReport;
  onSelectSection: (section: InternalSection) => void;
  onSelectOpportunity: (opportunityId: string) => void;
  onSimulateCampaignArrival: (campaignId: string, prospectId?: string) => void;
  onToggleFollowUp: (followUpId: string) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  state,
  report,
  onSelectSection,
  onSelectOpportunity,
  onSimulateCampaignArrival,
  onToggleFollowUp,
}) => {
  const refDate = state.referenceNowIso.slice(0, 10);
  const openFollowUps = state.followUps.filter((f) => !f.completed);
  const recentOpps = state.opportunities.slice(0, 5);

  const funnelStages = [
    {
      label: 'Outreach Touches',
      value: report.totalOutreachTouches,
      color: '#1E3A5F',
      sub: `${state.campaigns.length} active demo campaigns`,
    },
    {
      label: 'Equipment Views',
      value: report.totalEquipmentViews,
      color: '#2563EB',
      sub: `${report.totalComparisons} side-by-side comparisons`,
    },
    {
      label: 'Inbound Enquiries',
      value: report.totalEnquiries,
      color: '#0284C7',
      sub: `${report.viewToEnquiryRatePct}% view-to-RFQ rate`,
    },
    {
      label: 'Qualified Deals',
      value: report.qualifiedCount,
      color: '#D97706',
      sub: `${report.qualificationRatePct}% qualification rate`,
    },
    {
      label: 'Quotations Issued',
      value: report.quotationsIssuedCount,
      color: '#B45309',
      sub: `$${report.totalQuotedValueUsd.toLocaleString()} quoted`,
    },
    {
      label: 'Closed Won',
      value: report.wonCount,
      color: '#047857',
      sub: `$${report.recordedSalesValueUsd.toLocaleString()} USD won`,
    },
  ];
  const maxFunnelVal = Math.max(1, ...funnelStages.map((s) => s.value));

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div className="bg-[#0A1628] text-white rounded-2xl p-6 sm:p-7 bg-industrial-grid shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-amber-400">
            Reconciled Revenue Command Center · Construction Equipment Pilot
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-white">
            Commercial Growth, Buyer Demand & Sales Operations
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-300 max-w-2xl">
            Every product view, comparison, outreach touch, quotation, and closed deal is tracked in
            one unified loop — showing Nhaka leadership what drives revenue and what needs work.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onSimulateCampaignArrival('CMP-DEMO-01', 'PROS-001')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#D97706] rounded-xl shadow-md hover:bg-[#B45309] whitespace-nowrap shrink-0"
          >
            <span>Simulate Buyer Arrival (CMP-DEMO-01)</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onSelectSection('reports')}
            className="px-4 py-2.5 text-xs font-semibold border border-slate-600 bg-[#11223D] text-white rounded-xl hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            Open Full Reports
          </button>
        </div>
      </div>

      {/* 5 Elevated Executive KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="card-elevated rounded-xl p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">Total Enquiries (Demo)</div>
          <div className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#0A1628] tabular-nums">
            {report.totalEnquiries}
          </div>
          <div className="mt-1.5 text-[11px] font-medium text-emerald-700 tabular-nums">
            {report.qualifiedCount} qualified ({report.qualificationRatePct}%)
          </div>
        </div>

        <div className="card-elevated rounded-xl p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">Live Equipment Views</div>
          <div className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#2563EB] tabular-nums">
            {report.totalEquipmentViews}
          </div>
          <div className="mt-1.5 text-[11px] text-slate-600 tabular-nums">
            {report.totalComparisons} compares · {report.viewToEnquiryRatePct}% RFQ rate
          </div>
        </div>

        <div className="card-elevated rounded-xl p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">Quotations Issued</div>
          <div className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#0A1628] tabular-nums">
            {report.quotationsIssuedCount}
          </div>
          <div className="mt-1.5 text-[11px] text-slate-600 font-mono tabular-nums">
            ${report.totalQuotedValueUsd.toLocaleString()} USD quoted
          </div>
        </div>

        <div className="card-elevated rounded-xl p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">Recorded Demo Sales</div>
          <div className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-emerald-700 font-display tabular-nums">
            ${report.recordedSalesValueUsd.toLocaleString()}
          </div>
          <div className="mt-1.5 text-[11px] text-slate-600 tabular-nums">
            {report.wonCount} won · {report.lostCount} lost
          </div>
        </div>

        <div className="card-elevated rounded-xl p-4 sm:p-5 col-span-2 md:col-span-1">
          <div className="text-xs font-medium text-slate-500">Overdue Follow-ups</div>
          <div
            className={`mt-1.5 text-2xl sm:text-3xl font-extrabold tabular-nums ${
              report.overdueFollowUps > 0 ? 'text-rose-700' : 'text-[#0A1628]'
            }`}
          >
            {report.overdueFollowUps}
          </div>
          <div className="mt-1.5 text-[11px] text-slate-600 tabular-nums">
            {report.openFollowUps} open · {report.followUpCompletionRatePct}% done
          </div>
        </div>
      </div>

      {/* Custom SVG Revenue Conversion Funnel + "What's Working vs. What Needs Work" */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* SVG Commercial Conversion Funnel */}
        <div className="lg:col-span-6 card-elevated rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200/80">
              <div>
                <h2 className="text-base font-bold text-[#0A1628]">
                  Commercial Acquisition-to-Revenue Funnel
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Reconciled progression from outreach touches & buyer views to closed revenue
                </p>
              </div>
              <span className="text-xs font-mono font-semibold text-[#D97706] tabular-nums whitespace-nowrap shrink-0">
                {report.activePipelineCount} active deals
              </span>
            </div>

            <div className="mt-4">
              <svg
                viewBox="0 0 560 255"
                className="w-full h-auto"
                role="img"
                aria-label="Commercial conversion funnel from outreach touches to won revenue"
              >
                {funnelStages.map((stage, idx) => {
                  const y = idx * 41 + 6;
                  const barMaxW = 240;
                  const barW = Math.max(14, (stage.value / maxFunnelVal) * barMaxW);
                  return (
                    <g key={stage.label}>
                      <text
                        x="0"
                        y={y + 15}
                        fontSize="11.5"
                        fontWeight="600"
                        fill="#0F172A"
                      >
                        {stage.label}
                      </text>
                      <text x="0" y={y + 29} fontSize="10" fill="#64748B">
                        {stage.sub}
                      </text>
                      <rect
                        x="195"
                        y={y + 5}
                        width={barMaxW}
                        height="18"
                        rx="6"
                        fill="#F1F5F9"
                      />
                      <rect
                        x="195"
                        y={y + 5}
                        width={barW}
                        height="18"
                        rx="6"
                        fill={stage.color}
                      />
                      <text
                        x="450"
                        y={y + 18}
                        fontSize="13"
                        fontWeight="700"
                        fill="#0A1628"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {stage.value}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>All values update immediately on enquiry or quote actions</span>
            <button
              type="button"
              onClick={() => onSelectSection('opportunities')}
              className="font-semibold text-[#D97706] hover:text-[#B45309]"
            >
              Inspect Pipeline →
            </button>
          </div>
        </div>

        {/* Actionable Executive Diagnostics: What's Working vs What Needs Work */}
        <div className="lg:col-span-6 card-elevated rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="pb-3 border-b border-slate-200/80">
              <h2 className="text-base font-bold text-[#0A1628]">
                Executive Diagnostics: What&apos;s Working vs. What Needs Work
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Live operational signals highlighting winning channels and pipeline bottlenecks
              </p>
            </div>

            <div className="mt-4 space-y-4">
              {/* Working */}
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 mb-2">
                  <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>What&apos;s Working</span>
                </div>
                <div className="space-y-2">
                  {report.whatsWorking.slice(0, 2).map((ins) => (
                    <div
                      key={ins.id}
                      className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 p-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-emerald-950">{ins.title}</div>
                        <div className="text-emerald-900/80 mt-0.5">{ins.detail}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          ins.targetOpportunityId
                            ? onSelectOpportunity(ins.targetOpportunityId)
                            : onSelectSection(ins.targetSection)
                        }
                        className="px-2.5 py-1.5 bg-white border border-emerald-300 text-emerald-900 font-semibold rounded-lg hover:bg-emerald-100 whitespace-nowrap shrink-0"
                      >
                        {ins.actionLabel}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Needs Work */}
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 mb-2">
                  <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Needs Attention</span>
                </div>
                {report.needsWork.length === 0 ? (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
                    No immediate pipeline blockers detected — all enquiries assigned and tasks on track.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {report.needsWork.slice(0, 2).map((ins) => (
                      <div
                        key={ins.id}
                        className="rounded-xl bg-amber-50/80 border border-amber-200 p-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-amber-950">{ins.title}</div>
                          <div className="text-amber-900/85 mt-0.5">{ins.detail}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            ins.targetOpportunityId
                              ? onSelectOpportunity(ins.targetOpportunityId)
                              : onSelectSection(ins.targetSection)
                          }
                          className="px-2.5 py-1.5 bg-[#D97706] text-white font-semibold rounded-lg hover:bg-[#B45309] whitespace-nowrap shrink-0"
                        >
                          {ins.actionLabel}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* "What Buyers Are Liking" — Equipment Demand Tracker & Live Engagement Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 card-elevated rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-[#0A1628]">
                What Buyers Are Liking: Equipment Demand Signals
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Live buyer interest from storefront views, spec tab inspections, comparisons, and RFQs
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectSection('reports')}
              className="text-xs font-semibold text-[#D97706] hover:text-[#B45309] whitespace-nowrap shrink-0"
            >
              Demand Charts →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <th className="py-2.5 px-4 font-semibold">Equipment Unit</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Views</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Spec Checks</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Compares</th>
                  <th className="py-2.5 px-3 font-semibold text-right">RFQs</th>
                  <th className="py-2.5 px-4 font-semibold">Top Intent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.equipmentDemand.map((eq) => (
                  <tr key={eq.equipmentId} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-mono text-[11px] text-slate-500">{eq.code}</div>
                      <div className="font-semibold text-[#0A1628]">{eq.name}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold text-[#0A1628] tabular-nums">
                      {eq.views}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-700 tabular-nums">
                      {eq.specInspections}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-700 tabular-nums">
                      {eq.comparisons}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-[#D97706] tabular-nums">
                      {eq.enquiriesCount}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800">{eq.dominantIntent}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 card-elevated rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#0A1628]">
                Live Buyer Interaction Stream
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Updated as buyers explore the public equipment experience
              </p>
            </div>
            <Eye className="w-4 h-4 text-[#2563EB] shrink-0" aria-hidden="true" />
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {state.engagementEvents.slice(0, 5).map((ev) => (
              <div key={ev.id} className="px-5 py-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#0A1628]">{ev.eventType}</span>
                    <span className="font-mono text-[11px] text-[#D97706]">{ev.campaignCode}</span>
                  </div>
                  <div className="text-slate-600 mt-0.5">{ev.detail}</div>
                </div>
                <span className="font-mono text-[11px] text-slate-400 shrink-0 tabular-nums">
                  {ev.timestamp.slice(0, 10)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Two-Column Operational Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Recent Enquiries & Opportunities */}
        <div className="lg:col-span-7 card-elevated rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-[#0A1628]">
                Recent Enquiries & Pipeline Opportunities
              </h2>
              <p className="text-xs text-slate-500">
                Click any buyer to assign specialists, complete technical review, and issue quotes
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectSection('enquiries')}
              className="text-xs font-semibold text-[#D97706] hover:text-[#B45309] whitespace-nowrap shrink-0"
            >
              View Inbox →
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <th className="py-2.5 px-4 font-semibold">Buyer & Ref</th>
                  <th className="py-2.5 px-3 font-semibold">Equipment</th>
                  <th className="py-2.5 px-3 font-semibold">Attribution</th>
                  <th className="py-2.5 px-4 font-semibold">Stage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOpps.map((opp) => (
                  <tr key={opp.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => onSelectOpportunity(opp.id)}
                        className="text-left group"
                      >
                        <div className="font-semibold text-[#0A1628] group-hover:text-[#D97706]">
                          {opp.companyName}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                          {opp.refCode} · {opp.contactName}
                        </div>
                      </button>
                    </td>
                    <td className="py-3 px-3 text-slate-700">
                      <div className="truncate max-w-[180px] font-medium">{opp.equipmentName}</div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        Qty {opp.quantity} · {opp.supplyPreference}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-600">
                      <div className="font-mono text-[11px] text-slate-800">
                        {opp.attribution.campaignCode}
                      </div>
                      <div className="text-[11px] text-slate-500">{opp.attribution.source}</div>
                    </td>
                    <td className="py-3 px-4">
                      <StageIndicator stage={opp.stage} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Follow-ups Queue & Campaign Snapshot */}
        <div className="lg:col-span-5 space-y-6">
          <div className="card-elevated rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between gap-4">
              <h2 className="text-base font-bold text-[#0A1628]">
                Pending & Overdue Follow-ups
              </h2>
              <button
                type="button"
                onClick={() => onSelectSection('followups')}
                className="text-xs font-semibold text-[#D97706] hover:text-[#B45309]"
              >
                All Tasks →
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {openFollowUps.length === 0 ? (
                <div className="p-5 text-xs text-slate-500 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  <span>All scheduled follow-up activities are complete.</span>
                </div>
              ) : (
                openFollowUps.slice(0, 4).map((task) => {
                  const overdue = isFollowUpOverdue(task.dueDate, task.completed, refDate);
                  const opp = state.opportunities.find((o) => o.id === task.opportunityId);
                  return (
                    <div key={task.id} className="p-4 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs">
                          <span
                            className={`font-mono tabular-nums ${
                              overdue ? 'text-rose-700 font-semibold' : 'text-slate-500'
                            }`}
                          >
                            {overdue ? `OVERDUE (${task.dueDate})` : `Due ${task.dueDate}`}
                          </span>
                          <span className="text-slate-400" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-slate-600">{task.type}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => opp && onSelectOpportunity(opp.id)}
                          className="mt-1 text-left text-xs font-semibold text-[#0A1628] hover:text-[#D97706]"
                        >
                          {task.title}
                        </button>
                        {opp && (
                          <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                            {opp.companyName} ({opp.refCode})
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleFollowUp(task.id)}
                        aria-label={`Mark "${task.title}" complete`}
                        className="px-3 py-1 text-[11px] font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-800 shrink-0"
                      >
                        Complete
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Campaign Attribution Snapshot */}
          <div className="card-elevated rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between gap-4">
              <h2 className="text-base font-bold text-[#0A1628]">
                Campaign ROI Snapshot
              </h2>
              <button
                type="button"
                onClick={() => onSelectSection('acquisition')}
                className="text-xs font-semibold text-[#D97706] hover:text-[#B45309]"
              >
                Acquisition →
              </button>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              {report.enquiriesByCampaign.map((cmp) => (
                <div
                  key={cmp.campaignId}
                  className="px-5 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] text-slate-500">
                      {cmp.campaignCode} · {cmp.integrationType}
                    </div>
                    <div className="font-semibold text-[#0A1628] truncate">
                      {cmp.campaignName}
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <div className="font-bold text-[#0A1628]">
                      {cmp.enquiriesCount} enquiries
                    </div>
                    <div className="text-[11px] text-emerald-700 font-mono font-semibold">
                      ${cmp.recordedSalesUsd.toLocaleString()} won
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
