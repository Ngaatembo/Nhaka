import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, Circle, Compass, Link2, RotateCcw } from 'lucide-react';
import { useStore } from '../../state/store';
import { Button, Drawer, Notice, cx } from '../ui/primitives';
import { attributionForCampaign, DIRECT_ATTRIBUTION } from '../../domain/workflows';
import { DEMO_JOURNEY } from '../../domain/seedData';
import { computeJourney, journeyOpportunity, JourneyStep } from './journey';
import { stripDemo } from '../../lib/format';

const WHO_TONE: Record<JourneyStep['who'], string> = {
  Marketing: 'text-info',
  Buyer: 'text-accent-strong',
  Sales: 'text-fg',
  Management: 'text-pos',
};

export const DemoBar: React.FC = () => {
  const store = useStore();
  const { state, nav, goInternal, goPublic, openOpportunity, actions } = store;
  const [journeyOpen, setJourneyOpen] = useState(false);
  const [arrivalOpen, setArrivalOpen] = useState(false);
  const steps = computeJourney(state);
  const doneCount = steps.filter((s) => s.done).length;
  const attr = state.activeAttribution;

  const arriveFromCampaign = (campaignId: string, prospectId?: string) => {
    const cmp = state.campaigns.find((c) => c.id === campaignId);
    if (!cmp) return;
    actions.arriveVia(attributionForCampaign(cmp, prospectId ? { prospectId } : {}));
    setArrivalOpen(false);
    goPublic({ page: 'discovery' });
  };

  const runStep = (s: JourneyStep) => {
    const go = s.go;
    if (go.kind === 'arrive') {
      arriveFromCampaign(DEMO_JOURNEY.campaignId, DEMO_JOURNEY.prospectId);
    } else if (go.kind === 'public') {
      goPublic(go.page === 'product' ? { page: 'product', equipmentId: DEMO_JOURNEY.equipmentId } : go.page === 'enquiry' ? { page: 'enquiry', equipmentId: DEMO_JOURNEY.equipmentId } : { page: 'discovery' });
    } else if (go.kind === 'record') {
      const opp = journeyOpportunity(state);
      if (opp) openOpportunity(opp.id);
      else goInternal('desk');
    } else if (go.section === 'marketing') {
      goInternal('marketing', { marketingTab: go.tab });
    } else {
      goInternal(go.section);
    }
    setJourneyOpen(false);
  };

  const next = steps.find((s) => !s.done);

  return (
    <div className="no-print sticky top-0 z-40 bg-ink-950 text-white">
      <div className="mx-auto flex h-11 max-w-[1600px] items-center gap-3 px-3 sm:px-4 text-[12.5px]">
        <span className="hidden sm:inline-flex items-center gap-1.5 rounded border border-dashed border-white/25 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-white/70">
          Prototype · fictional data
        </span>

        <div role="group" aria-label="Workspace" className="flex rounded-md bg-white/8 p-0.5">
          {(['public', 'internal'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => (m === 'public' ? goPublic(nav.publicRoute) : goInternal(nav.section === 'opportunity_detail' && !nav.opportunityId ? 'desk' : nav.section))}
              className={cx(
                'rounded px-2.5 py-1 font-semibold transition-colors',
                nav.mode === m ? 'bg-white text-ink-950' : 'text-white/75 hover:text-white'
              )}
            >
              {m === 'public' ? 'Buyer site' : 'Nhaka workspace'}
            </button>
          ))}
        </div>

        <div className="relative hidden md:block">
          <button
            type="button"
            onClick={() => setArrivalOpen((v) => !v)}
            className="flex items-center gap-1.5 rounded-md px-2 py-1 text-white/80 hover:bg-white/8 hover:text-white"
            aria-expanded={arrivalOpen}
          >
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="text-white/55">Visitor arrived via</span>
            <span className="font-semibold text-white">{attr.campaignCode ?? attr.source}</span>
            <span className="text-white/55">/{attr.medium}</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
          {arrivalOpen && (
            <div className="anim-rise absolute left-0 top-9 w-[360px] rounded-panel bg-surface p-2 text-fg shadow-[var(--shadow-float)]">
              <div className="px-2 pb-2 pt-1 text-[12px] text-fg-3">
                Simulate how the next buyer session arrives. Real visits read UTM tags from the link; visitors without tags are recorded as <b>Direct</b>.
              </div>
              <button
                type="button"
                className="w-full rounded-md px-2 py-2 text-left hover:bg-paper"
                onClick={() => {
                  actions.arriveVia({ ...DIRECT_ATTRIBUTION });
                  setArrivalOpen(false);
                  goPublic({ page: 'discovery' });
                }}
              >
                <div className="text-[13px] font-semibold">Direct visit</div>
                <div className="text-[12px] text-fg-3">Typed URL or bookmark — no campaign credited</div>
              </button>
              {state.campaigns.map((c) => (
                <button key={c.id} type="button" className="w-full rounded-md px-2 py-2 text-left hover:bg-paper" onClick={() => arriveFromCampaign(c.id)}>
                  <div className="text-[13px] font-semibold">{stripDemo(c.name)}</div>
                  <div className="font-mono text-[11px] text-fg-3">
                    utm_source={c.utmSource} · utm_medium={c.utmMedium}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setJourneyOpen(true)}
            className="flex items-center gap-2 rounded-md bg-accent px-2.5 py-1 font-semibold text-white hover:bg-accent-strong"
          >
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Demo journey</span>
            <span className="num rounded bg-black/20 px-1">{doneCount}/15</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Reset all demonstration data to the starting point?')) actions.resetDemo();
            }}
            className="flex items-center gap-1.5 rounded-md px-2 py-1 text-white/75 hover:bg-white/8 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      <Drawer
        open={journeyOpen}
        onClose={() => setJourneyOpen(false)}
        title="One buyer, end to end"
        subtitle={`${stripDemo(DEMO_JOURNEY.contact)} at ${stripDemo(DEMO_JOURNEY.company)} needs plate compactors. Every step writes to the same shared records.`}
        width={480}
        footer={
          <>
            <Button variant="ghost" onClick={() => actions.resetDemo()} icon={<RotateCcw className="h-4 w-4" />}>
              Reset demo
            </Button>
            {next && (
              <Button variant="primary" onClick={() => runStep(next)}>
                Go to step {next.n}
              </Button>
            )}
          </>
        }
      >
        <Notice tone="neutral" className="mb-4">
          All people, organisations, prices and activity are fictional. Steps tick themselves off from the real state of the records — not from clicks on this list.
        </Notice>
        <ol className="relative">
          {steps.map((s, i) => (
            <li key={s.n} className="relative flex gap-3 pb-1">
              {i < steps.length - 1 && <span className={cx('absolute left-[11px] top-6 bottom-0 w-px', s.done ? 'bg-pos/40' : 'bg-line-strong')} />}
              <span className="relative z-[1] mt-1.5 bg-paper">
                {s.done ? <CheckCircle2 className="h-[23px] w-[23px] text-pos" /> : <Circle className={cx('h-[23px] w-[23px]', s === next ? 'text-accent' : 'text-line-strong')} />}
              </span>
              <button
                type="button"
                onClick={() => runStep(s)}
                className={cx('mb-1 flex-1 rounded-control px-3 py-2 text-left transition-colors hover:bg-surface', s === next && 'bg-surface ring-1 ring-accent/40')}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className={cx('text-[14px] font-semibold', s.done ? 'text-fg-2' : 'text-fg')}>
                    <span className="num mr-1.5 text-fg-3">{String(s.n).padStart(2, '0')}</span>
                    {s.title}
                  </span>
                  <span className={cx('eyebrow !text-[9.5px]', WHO_TONE[s.who])}>{s.who}</span>
                </div>
                <div className="mt-0.5 pl-7 text-[12.5px] text-fg-3">{s.hint}</div>
              </button>
            </li>
          ))}
        </ol>
      </Drawer>
    </div>
  );
};
