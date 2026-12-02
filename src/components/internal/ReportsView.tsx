import React from 'react';
import { SystemState } from '../../domain/types';
import { IntelligenceReport } from '../../domain/intelligence';

interface ReportsViewProps {
  state: SystemState;
  report: IntelligenceReport;
  onSelectOpportunity: (opportunityId: string) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  state,
  report,
  onSelectOpportunity,
}) => {
  const maxSourceCount = Math.max(
    1,
    ...report.enquiriesBySource.map((s) => s.enquiries)
  );
  const maxStageCount = Math.max(
    1,
    ...report.opportunitiesByStage.map((s) => s.count)
  );
  const maxEquipViews = Math.max(
    1,
    ...report.equipmentDemand.map((e) => e.views)
  );

  const closedOutcomes = state.opportunities.filter(
    (o) => o.stage === 'Won' || o.stage === 'Lost'
  );

  return (
    <div className="space-y-6">
      <div className="bg-[#0A1628] text-white rounded-2xl p-6 sm:p-7 bg-industrial-grid shadow-lg">
        <div className="text-xs font-semibold text-amber-400">
          Commercial Intelligence · 100% Reconciled with Demonstration Records
        </div>
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-white">
          Buyer Demand, Campaign Attribution & Sales Intelligence
        </h1>
        <p className="mt-1.5 text-xs sm:text-sm text-slate-300 max-w-3xl">
          Every chart and metric computes directly from live storefront interactions and internal
          deal records. Inspect what equipment buyers favour, which channels deliver Won revenue,
          and where cycle time slows down.
        </p>
      </div>

      {/* Top 6 Reconciled Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4 text-xs">
        <div className="card-elevated rounded-xl p-4">
          <div className="text-slate-500 font-medium">Equipment Views</div>
          <div className="mt-1 text-2xl font-extrabold text-[#2563EB] tabular-nums">
            {report.totalEquipmentViews}
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums">
            {report.totalComparisons} compares
          </div>
        </div>
        <div className="card-elevated rounded-xl p-4">
          <div className="text-slate-500 font-medium">Inbound Enquiries</div>
          <div className="mt-1 text-2xl font-extrabold text-[#0A1628] tabular-nums">
            {report.totalEnquiries}
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums">
            {report.viewToEnquiryRatePct}% view-to-RFQ
          </div>
        </div>
        <div className="card-elevated rounded-xl p-4">
          <div className="text-slate-500 font-medium">Qualification Rate</div>
          <div className="mt-1 text-2xl font-extrabold text-[#0A1628] tabular-nums">
            {report.qualificationRatePct}%
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums">
            {report.qualifiedCount} of {report.totalEnquiries} qualified
          </div>
        </div>
        <div className="card-elevated rounded-xl p-4">
          <div className="text-slate-500 font-medium">Quotations Issued</div>
          <div className="mt-1 text-2xl font-extrabold text-[#0A1628] tabular-nums">
            {report.quotationsIssuedCount}
          </div>
          <div className="text-[11px] text-slate-500 font-mono tabular-nums">
            ${report.totalQuotedValueUsd.toLocaleString()}
          </div>
        </div>
        <div className="card-elevated rounded-xl p-4">
          <div className="text-slate-500 font-medium">Follow-up Done</div>
          <div className="mt-1 text-2xl font-extrabold text-[#0A1628] tabular-nums">
            {report.followUpCompletionRatePct}%
          </div>
          <div className="text-[11px] text-rose-700 font-semibold tabular-nums">
            {report.overdueFollowUps} overdue
          </div>
        </div>
        <div className="card-elevated rounded-xl p-4">
          <div className="text-slate-500 font-medium">Recorded Demo Sales</div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-700 font-display tabular-nums">
            ${report.recordedSalesValueUsd.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums">
            {report.wonCount} won / {report.lostCount} lost
          </div>
        </div>
      </div>

      {/* Custom SVG Equipment Demand & Buyer Intent Split Chart */}
      <div className="card-elevated rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200/80">
          <div>
            <h2 className="text-base font-bold text-[#0A1628]">
              What Buyers Are Liking: Equipment Views, Spec Checks & Supply Intent
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compares buyer browsing volume against technical inspections and Purchase vs. Hire
              interest per machine
            </p>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5 text-slate-700">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#0A1628]" /> Views
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-700">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#2563EB]" /> Spec Checks
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-700">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#D97706]" /> RFQs
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7">
            <svg
              viewBox="0 0 600 225"
              className="w-full h-auto"
              role="img"
              aria-label="Equipment views, technical spec inspections, and RFQ breakdown"
            >
              {report.equipmentDemand.map((eq, idx) => {
                const y = idx * 54 + 8;
                const barMax = 245;
                const viewsW = Math.max(8, (eq.views / maxEquipViews) * barMax);
                const specW = Math.max(4, (eq.specInspections / maxEquipViews) * barMax);
                const rfqW = Math.max(4, (eq.enquiriesCount / maxEquipViews) * barMax);
                const cleanName = eq.name.replace(' (Demo Unit)', '');
                return (
                  <g key={eq.equipmentId}>
                    <text x="0" y={y + 13} fontSize="11.5" fontWeight="700" fill="#0A1628">
                      {eq.code}
                    </text>
                    <text x="0" y={y + 28} fontSize="9.5" fill="#64748B">
                      {cleanName}
                    </text>

                    <rect x="218" y={y + 3} width={viewsW} height="9" rx="4" fill="#0A1628" />
                    <rect x="218" y={y + 15} width={specW} height="8" rx="4" fill="#2563EB" />
                    <rect x="218" y={y + 26} width={rfqW} height="8" rx="4" fill="#D97706" />

                    <text
                      x="480"
                      y={y + 16}
                      fontSize="11"
                      fontWeight="700"
                      fill="#0A1628"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {eq.views}v / {eq.specInspections}s / {eq.enquiriesCount}r
                    </text>
                    <text x="480" y={y + 30} fontSize="10" fill="#64748B">
                      {eq.dominantIntent}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="lg:col-span-5 space-y-3">
            {report.equipmentDemand.map((eq) => {
              const totalIntent = Math.max(
                1,
                eq.purchaseInterest + eq.hireInterest + eq.specialOrderInterest
              );
              const pPct = Math.round((eq.purchaseInterest / totalIntent) * 100);
              const hPct = Math.round((eq.hireInterest / totalIntent) * 100);
              const sPct = Math.max(0, 100 - pPct - hPct);
              return (
                <div
                  key={eq.equipmentId}
                  className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/70 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#0A1628]">{eq.code}</span>
                    <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                      Purchase {pPct}% · Hire {hPct}% · Special {sPct}%
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 w-full rounded-full overflow-hidden flex bg-slate-200">
                    <div
                      className="bg-[#0A1628] h-full"
                      style={{ width: `${pPct}%` }}
                      title={`Purchase ${pPct}%`}
                    />
                    <div
                      className="bg-[#D97706] h-full"
                      style={{ width: `${hPct}%` }}
                      title={`Hire ${hPct}%`}
                    />
                    <div
                      className="bg-[#2563EB] h-full"
                      style={{ width: `${sPct}%` }}
                      title={`Special Order ${sPct}%`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Enquiries by Source & Opportunities by Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 card-elevated rounded-2xl p-6">
          <h2 className="text-base font-bold text-[#0A1628] pb-3 border-b border-slate-200/80">
            Enquiries & Sales by Acquisition Source
          </h2>
          <div className="mt-4 space-y-4">
            {report.enquiriesBySource.map((src) => (
              <div key={src.source} className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#0A1628]">{src.source}</span>
                  <span className="font-mono text-slate-700 tabular-nums">
                    {src.enquiries} enquiries · {src.qualified} qualified · {src.won} won ($
                    {src.recordedSalesUsd.toLocaleString()})
                  </span>
                </div>
                <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#0A1628] rounded-full"
                    style={{ width: `${(src.enquiries / maxSourceCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 card-elevated rounded-2xl p-6">
          <h2 className="text-base font-bold text-[#0A1628] pb-3 border-b border-slate-200/80">
            Opportunities by Workflow Stage
          </h2>
          <div className="mt-4 space-y-3 text-xs">
            {report.opportunitiesByStage.map((st) => (
              <div key={st.stage} className="grid grid-cols-12 items-center gap-3">
                <div className="col-span-5 text-slate-700 font-semibold truncate">
                  {st.stage}
                </div>
                <div className="col-span-5 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      st.stage === 'Won'
                        ? 'bg-emerald-700'
                        : st.stage === 'Lost'
                        ? 'bg-rose-700'
                        : 'bg-[#D97706]'
                    }`}
                    style={{ width: `${(st.count / maxStageCount) * 100}%` }}
                  />
                </div>
                <div className="col-span-2 text-right font-mono font-bold text-[#0A1628] tabular-nums">
                  {st.count}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Enquiries by Campaign Table */}
      <div className="card-elevated rounded-2xl overflow-x-auto">
        <div className="px-6 py-4 border-b border-slate-200/80">
          <h2 className="text-base font-bold text-[#0A1628]">
            Campaign Attribution & Prospect-to-Enquiry Conversion
          </h2>
        </div>
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <th className="py-2.5 px-5 font-semibold">Campaign</th>
              <th className="py-2.5 px-3 font-semibold">Mode</th>
              <th className="py-2.5 px-3 font-semibold text-right">Prospects</th>
              <th className="py-2.5 px-3 font-semibold text-right">Progression</th>
              <th className="py-2.5 px-3 font-semibold text-right">Enquiries</th>
              <th className="py-2.5 px-3 font-semibold text-right">Qualified</th>
              <th className="py-2.5 px-3 font-semibold text-right">Quoted (USD)</th>
              <th className="py-2.5 px-5 font-semibold text-right">Won Sales (USD)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {report.enquiriesByCampaign.map((c) => (
              <tr key={c.campaignId} className="hover:bg-slate-50/70">
                <td className="py-3 px-5">
                  <div className="font-mono text-[11px] text-slate-500">{c.campaignCode}</div>
                  <div className="font-semibold text-[#0A1628]">{c.campaignName}</div>
                </td>
                <td className="py-3 px-3 text-slate-600">{c.integrationType}</td>
                <td className="py-3 px-3 text-right tabular-nums">{c.prospectsCount}</td>
                <td className="py-3 px-3 text-right font-mono tabular-nums">
                  {c.progressionRatePct !== null ? `${c.progressionRatePct}%` : '—'}
                </td>
                <td className="py-3 px-3 text-right font-bold tabular-nums">
                  {c.enquiriesCount}
                </td>
                <td className="py-3 px-3 text-right tabular-nums">{c.qualifiedCount}</td>
                <td className="py-3 px-3 text-right font-mono tabular-nums">
                  ${c.quotedValueUsd.toLocaleString()}
                </td>
                <td className="py-3 px-5 text-right font-mono font-bold text-emerald-700 tabular-nums">
                  ${c.recordedSalesUsd.toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Stage Transition Duration & Outcome Reasons */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 card-elevated rounded-2xl p-6">
          <h2 className="text-base font-bold text-[#0A1628] pb-3 border-b border-slate-200/80">
            Workflow Stage Transition Timing (Demo Sample)
          </h2>
          <p className="text-[11px] text-slate-500 mt-2">
            Calculated strictly where both stage timestamps exist in demonstration records.
          </p>
          <div className="mt-4 divide-y divide-slate-100 text-xs">
            {report.stageTransitions.map((t) => (
              <div key={t.label} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-[#0A1628]">{t.label}</div>
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    Sample size: {t.sampleCount} record{t.sampleCount === 1 ? '' : 's'}
                  </div>
                </div>
                <div className="font-mono font-bold text-[#D97706] tabular-nums">
                  {t.avgDays !== null ? `${t.avgDays} days avg` : 'Insufficient data'}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 card-elevated rounded-2xl p-6">
          <h2 className="text-base font-bold text-[#0A1628] pb-3 border-b border-slate-200/80">
            Won & Lost Commercial Outcomes
          </h2>
          {closedOutcomes.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">No closed outcomes recorded yet.</p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100 text-xs">
              {closedOutcomes.map((opp) => (
                <div
                  key={opp.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onSelectOpportunity(opp.id)}
                      className="font-bold text-[#0A1628] hover:text-[#D97706]"
                    >
                      {opp.companyName} ({opp.refCode})
                    </button>
                    <div className="text-slate-600 mt-0.5">
                      {opp.outcomeReason ?? 'Reason not specified'} · Source:{' '}
                      {opp.attribution.campaignCode}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`font-bold ${
                        opp.stage === 'Won' ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {opp.stage}
                    </span>
                    {opp.stage === 'Won' && (
                      <div className="font-mono font-bold text-[#0A1628] tabular-nums">
                        ${(opp.recordedSalesValueUsd ?? 0).toLocaleString()} USD
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
