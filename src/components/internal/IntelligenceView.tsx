import React from 'react';
import { useStore } from '../../state/store';
import { MIN_SAMPLE, Rate } from '../../domain/intelligence';
import { DemoTag, Figure, FigureStrip, Notice, PageHeader, Section } from '../ui/primitives';
import { ChartFrame, ColumnChart, FunnelChart, HBarChart, MiniTable, StatusStack } from '../ui/charts';
import { InsightList } from './InsightList';
import { stripDemo, usd } from '../../lib/format';

const RateFigure: React.FC<{ label: string; r: Rate; sub: string }> = ({ label, r, sub }) => (
  <Figure
    label={label}
    value={r.sufficient && r.pct !== null ? `${r.pct}%` : <span className="text-[18px] text-fg-3">Too few</span>}
    sub={
      <>
        <span className="num">
          {r.numerator} of {r.denominator}
        </span>{' '}
        · {r.sufficient ? sub : `needs ≥${MIN_SAMPLE} to show a rate`}
      </>
    }
  />
);

export const IntelligenceView: React.FC = () => {
  const { report, goInternal } = useStore();
  const f = report.financial;
  const c = report.conversion;
  const stageMax = Math.max(1, ...report.pipelineByStage.map((s) => s.count));
  const salesWithData = report.salesByMonth.filter((m) => m.wins > 0).length;

  return (
    <div className="anim-rise">
      <PageHeader
        eyebrow={
          <span className="flex items-center gap-2">
            Commercial Intelligence <DemoTag>Fictional data</DemoTag>
          </span>
        }
        title="From demand to confirmed revenue"
        description="Management view. Pipeline and quotations are shown separately from confirmed sales — they are expectations, not revenue."
      />

      {/* Money, kept in separate lanes */}
      <div className="grain overflow-hidden rounded-panel bg-ink-900 p-5 text-white">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <div className="eyebrow text-ink-300">Value, by certainty</div>
          <div className="text-[12px] text-ink-400">Only “Confirmed sales” is revenue.</div>
        </div>
        <FigureStrip dark>
          <Figure dark label="Estimated pipeline" value={usd(f.estimatedPipelineUsd)} sub={`${f.opportunitiesWithEstimate} of ${f.activeOpportunities} active have an estimate`} />
          <Figure dark label="Open quotation value" value={usd(f.activeQuotationValueUsd)} sub={`${f.outstandingQuotations} quotations awaiting a decision`} />
          <Figure dark emphasis label="Confirmed sales" value={<span className="text-[#6fd39b]">{usd(f.confirmedSalesUsd)}</span>} sub={`${f.wonCount} won · ${f.lostCount} lost`} />
          <Figure
            dark
            label="Recorded campaign cost"
            value={usd(f.recordedCampaignCostUsd)}
            sub={f.campaignsWithoutCost > 0 ? `${f.campaignsWithoutCost} campaigns have no cost supplied` : 'All campaigns costed'}
          />
        </FigureStrip>
      </div>

      <FigureStrip className="mt-4">
        <Figure label="Active opportunities" value={f.activeOpportunities} onClick={() => goInternal('buyers', { buyersTab: 'opportunities' })} />
        <RateFigure label="Enquiry → qualified" r={c.enquiryToQualified} sub="of decided enquiries" />
        <RateFigure label="Qualified → quotation" r={c.qualifiedToQuotation} sub="of qualified" />
        <RateFigure label="Quotation → won" r={c.quotationToWin} sub="of decided quotations" />
        <Figure
          label="Overdue follow-ups"
          value={report.followUps.overdue}
          tone={report.followUps.overdue > 0 ? 'risk' : 'default'}
          sub={`${report.followUps.open} open`}
          onClick={() => goInternal('buyers', { buyersTab: 'followups' })}
        />
      </FigureStrip>

      <Section title="What needs management attention" className="mt-8">
        <div className="panel px-5 py-1">
          <InsightList insights={report.insights} />
        </div>
      </Section>

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <ChartFrame
          title="Enquiry-to-sale funnel"
          question="How many enquiries reached each commercial stage?"
          footnote="Counts every opportunity that ever reached the stage. Step rates are hidden when the earlier step is too small to compare."
          table={<MiniTable head={['Stage', 'Opportunities', 'Basis']} align={['l', 'r', 'l']} rows={report.funnel.map((s) => [s.label, s.count, s.note])} />}
        >
          <FunnelChart minSample={MIN_SAMPLE} steps={report.funnel} />
        </ChartFrame>

        <ChartFrame
          title="Pipeline by stage"
          question="Where are active opportunities sitting right now?"
          footnote="Value is the sales team’s estimate, not a quotation or sale."
          table={
            <MiniTable
              head={['Stage', 'Count', 'Estimated value', 'No estimate']}
              align={['l', 'r', 'r', 'r']}
              rows={report.pipelineByStage.map((s) => [s.stage, s.count, usd(s.estimatedValueUsd), s.withoutEstimate])}
            />
          }
        >
          <HBarChart
            labelWidth={170}
            max={stageMax}
            data={report.pipelineByStage.map((s) => ({
              key: s.stage,
              label: s.stage,
              value: s.count,
              display: String(s.count),
              sub: s.estimatedValueUsd > 0 ? `est. ${usd(s.estimatedValueUsd)}` : undefined,
              tooltip: (
                <>
                  {s.stage}: <b className="num">{s.count}</b> · est. {usd(s.estimatedValueUsd)}
                  {s.withoutEstimate ? ` · ${s.withoutEstimate} without estimate` : ''}
                </>
              ),
            }))}
          />
        </ChartFrame>

        <ChartFrame
          title="Quotation outcomes"
          question="What happened to the quotations Nhaka issued?"
          footnote="Superseded versions are excluded; each quotation counts once at its latest version."
          table={
            <MiniTable head={['Status', 'Count', 'Value']} align={['l', 'r', 'r']} rows={report.quotationOutcomes.map((q) => [q.status, q.count, usd(q.valueUsd)])} />
          }
        >
          <StatusStack
            segments={report.quotationOutcomes
              .filter((q) => q.status !== 'Superseded')
              .map((q) => ({
                key: q.status,
                label: q.status,
                value: q.count,
                detail: usd(q.valueUsd),
                tone: q.status === 'Accepted' ? 'pos' : q.status === 'Declined' || q.status === 'Expired' ? 'risk' : q.status === 'Revision Requested' ? 'warn' : q.status === 'Draft' ? 'muted' : 'ink',
              }))}
          />
        </ChartFrame>

        <ChartFrame
          title="Confirmed sales by month"
          question="How much confirmed revenue was recorded each month?"
          footnote={salesWithData < 3 ? 'Too few months with sales to describe a trend. Shown as recorded values only.' : 'Recorded won value at the date the sale was confirmed.'}
          table={
            <MiniTable
              head={['Month', 'Won', 'Confirmed sales']}
              align={['l', 'r', 'r']}
              rows={report.salesByMonth.map((m) => [m.label, m.wins, usd(m.confirmedSalesUsd)])}
            />
          }
        >
          <ColumnChart
            tone="pos"
            height={180}
            data={report.salesByMonth.map((m) => ({
              key: m.month,
              label: m.label,
              value: m.confirmedSalesUsd,
              display: usd(m.confirmedSalesUsd, { compact: true }),
              tooltip: (
                <>
                  {m.label}: <b className="num">{usd(m.confirmedSalesUsd)}</b> · {m.wins} won
                </>
              ),
            }))}
          />
        </ChartFrame>
      </div>

      <Section className="mt-8" title="Source performance" description="Which sources produce qualified buyers and confirmed sales — not just enquiries. Direct visitors are never credited to a campaign.">
        <div className="panel overflow-x-auto">
          <table className="dtable">
            <thead>
              <tr>
                <th>Source</th>
                <th className="!text-right">Enquiries</th>
                <th className="!text-right">Qualified</th>
                <th className="!text-right">Quoted</th>
                <th className="!text-right">Won</th>
                <th className="!text-right">Confirmed sales</th>
                <th className="!text-right">Actual cost</th>
                <th className="!text-right">Sales per $1 spent</th>
              </tr>
            </thead>
            <tbody>
              {report.sources.map((s) => (
                <tr key={s.key}>
                  <td className="font-semibold">{stripDemo(s.label)}</td>
                  <td className="num text-right">{s.enquiries}</td>
                  <td className="num text-right">{s.qualified}</td>
                  <td className="num text-right">{s.quoted}</td>
                  <td className="num text-right">{s.won}</td>
                  <td className="num text-right font-semibold">{s.confirmedSalesUsd ? usd(s.confirmedSalesUsd) : '—'}</td>
                  <td className="num text-right">{s.actualCostUsd === null ? <span className="text-[12px] text-warn">Not supplied</span> : usd(s.actualCostUsd)}</td>
                  <td className="num text-right">{s.salesPerCostDollar === null ? <span className="text-fg-3">—</span> : `$${s.salesPerCostDollar.toFixed(2)}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <ChartFrame
          title="Equipment demand versus outcomes"
          question="Which models attract interest, and which convert into enquiries and sales?"
          table={
            <MiniTable
              head={['Model', 'Engaged sessions', 'Enquiries', 'Won', 'Confirmed sales']}
              align={['l', 'r', 'r', 'r', 'r']}
              rows={report.equipmentDemand.map((d) => [stripDemo(d.name), d.engagedSessions, d.enquiries, d.won, usd(d.confirmedSalesUsd)])}
            />
          }
        >
          <HBarChart
            labelWidth={190}
            data={report.equipmentDemand.map((d) => ({
              key: d.equipmentId,
              label: stripDemo(d.name),
              value: d.engagedSessions,
              display: `${d.engagedSessions}`,
              tone: d.highEngagementLowEnquiry ? 'warn' : 'ink',
              sub: `${d.enquiries} enquiries · ${d.won} won${d.highEngagementLowEnquiry ? ' · low enquiry rate' : ''}`,
            }))}
          />
          <p className="mt-3 text-[12px] text-fg-3">Bar = engaged sessions. Amber marks a model with high interest but few enquiries.</p>
        </ChartFrame>

        <ChartFrame
          title="Follow-up discipline"
          question="Are follow-ups done on time, and by whom?"
          table={
            <MiniTable
              head={['Owner', 'Open', 'Overdue', 'On time', 'Late']}
              align={['l', 'r', 'r', 'r', 'r']}
              rows={report.followUps.byOwner.map((o) => [stripDemo(o.name), o.open, o.overdue, o.completedOnTime, o.completedLate])}
            />
          }
        >
          <StatusStack
            segments={[
              { key: 'ontime', label: 'Completed on time', value: report.followUps.completedOnTime, tone: 'pos' },
              { key: 'late', label: 'Completed late', value: report.followUps.completedLate, tone: 'warn' },
              { key: 'open', label: 'Open, not yet due', value: report.followUps.open - report.followUps.overdue, tone: 'muted' },
              { key: 'overdue', label: 'Overdue', value: report.followUps.overdue, tone: 'risk' },
            ]}
          />
          <div className="mt-4">
            <MiniTable
              head={['Owner', 'Open', 'Overdue']}
              align={['l', 'r', 'r']}
              rows={report.followUps.byOwner.filter((o) => o.open + o.completedOnTime + o.completedLate > 0).map((o) => [stripDemo(o.name), o.open, o.overdue])}
            />
          </div>
        </ChartFrame>

        <ChartFrame
          title="Opportunity ageing"
          question="How long have active opportunities been open?"
          footnote="Days since the enquiry was received."
          table={<MiniTable head={['Age', 'Count', 'Estimated value']} align={['l', 'r', 'r']} rows={report.ageing.map((a) => [a.label, a.count, usd(a.estimatedValueUsd)])} />}
        >
          <ColumnChart
            height={160}
            data={report.ageing.map((a) => ({ key: a.label, label: a.label, value: a.count, display: String(a.count), tooltip: <>{a.label}: <b className="num">{a.count}</b> · est. {usd(a.estimatedValueUsd)}</> }))}
          />
        </ChartFrame>

        <ChartFrame
          title="Why deals are won and lost"
          question="What reasons do staff record when an opportunity closes?"
          footnote={report.outcomeReasons.reduce((a, r) => a + r.count, 0) < MIN_SAMPLE ? 'Too few closed opportunities to identify a pattern yet.' : undefined}
          table={<MiniTable head={['Outcome', 'Reason', 'Count']} align={['l', 'l', 'r']} rows={report.outcomeReasons.map((r) => [r.outcome, r.category, r.count])} />}
        >
          {report.outcomeReasons.length === 0 ? (
            <p className="text-[13px] text-fg-3">No closed opportunities yet.</p>
          ) : (
            <HBarChart
              compact
              labelWidth={210}
              data={report.outcomeReasons.map((r) => ({
                key: `${r.outcome}-${r.category}`,
                label: (
                  <span>
                    <b className={r.outcome === 'Won' ? 'text-pos' : 'text-risk'}>{r.outcome}</b> · {r.category}
                  </span>
                ),
                value: r.count,
                display: String(r.count),
                tone: r.outcome === 'Won' ? 'pos' : 'risk',
              }))}
            />
          )}
        </ChartFrame>
      </div>

      <Notice tone="neutral" className="mt-8">
        All measures are calculated from records in this prototype. Rates need at least {MIN_SAMPLE} records in the base before they are shown; cost-based measures need actual
        spend supplied by Nhaka. No growth, trend or ROI figure is estimated or projected.
      </Notice>
    </div>
  );
};
