import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Compass, Globe, LayoutDashboard, Link2, RotateCcw, Wand2 } from 'lucide-react';
import { useStore } from '../../state/store';
import { Button, Drawer, cx } from '../ui/primitives';
import { attributionForCampaign, DIRECT_ATTRIBUTION } from '../../domain/workflows';
import { DEMO_JOURNEY } from '../../domain/seedData';
import { computeJourney, journeyOpportunity, JourneyStep } from './journey';
import { stripDemo } from '../../lib/format';

const WHO_TONE: Record<JourneyStep['who'], string> = {
  Marketing: 'bg-info-soft text-info',
  Buyer: 'bg-accent-soft text-accent-strong',
  Sales: 'bg-paper-2 text-fg',
  Management: 'bg-pos-soft text-pos',
};

/**
 * Presenter controls. A small floating dock switches between the buyer website and the
 * sales workspace, and opens the five-part guide. It never sits on top of the content.
 */
export const DemoBar: React.FC = () => {
  const { state, nav, goInternal, goPublic, openOpportunity, actions, requestPrefill } = useStore();
  const [open, setOpen] = useState(false);
  const steps = computeJourney(state);
  const doneCount = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);
  const attr = state.activeAttribution;

  const show = (s: JourneyStep) => {
    const go = s.go;
    if (go.kind === 'public') {
      goPublic(go.page === 'product' ? { page: 'product', equipmentId: DEMO_JOURNEY.equipmentId } : go.page === 'enquiry' ? { page: 'enquiry', equipmentId: DEMO_JOURNEY.equipmentId } : { page: 'discovery' });
    } else if (go.kind === 'record') {
      const opp = journeyOpportunity(state);
      if (opp) openOpportunity(opp.id);
      else goInternal('desk');
    } else if (go.kind === 'arrive') {
      goPublic({ page: 'discovery' });
    } else if (go.section === 'marketing') {
      goInternal('marketing', { marketingTab: go.tab });
    } else {
      goInternal(go.section);
    }
    setOpen(false);
  };

  const runAction = (s: JourneyStep) => {
    const a = s.action;
    if (!a) return;
    const opp = journeyOpportunity(state);
    if (a.kind === 'arrive') {
      actions.presenterArrive();
      goPublic({ page: 'product', equipmentId: DEMO_JOURNEY.equipmentId });
    } else if (a.kind === 'prefill') {
      if (!state.activeAttribution.campaignId) actions.presenterArrive();
      goPublic({ page: 'enquiry', equipmentId: DEMO_JOURNEY.equipmentId });
      window.setTimeout(requestPrefill, 50);
    } else if (a.kind === 'createEnquiry') {
      const created = actions.presenterCreateEnquiry();
      openOpportunity(created.id);
    } else if (a.kind === 'qualify' && opp) {
      actions.presenterQualify(opp.id);
      openOpportunity(opp.id);
    } else if (a.kind === 'quote' && opp) {
      actions.presenterQuote(opp.id);
      openOpportunity(opp.id);
    } else if (a.kind === 'recordWin' && opp) {
      actions.presenterRecordWin(opp.id);
      goInternal('overview');
    }
    setOpen(false);
  };

  const views: Array<{ id: 'public' | 'internal'; label: string; short: string; icon: React.ReactNode }> = [
    { id: 'internal', label: 'Nhaka workspace', short: 'Workspace', icon: <LayoutDashboard className="h-4 w-4" aria-hidden="true" /> },
    { id: 'public', label: 'Buyer website', short: 'Buyer site', icon: <Globe className="h-4 w-4" aria-hidden="true" /> },
  ];

  return (
    <div className="no-print">
      <div className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 sm:bottom-5">
        <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/10 bg-ink-950/92 p-1.5 text-white shadow-[var(--shadow-float)] backdrop-blur-md">
          <div role="group" aria-label="Switch view" className="flex items-center gap-1">
            {views.map((v) => (
              <button
                key={v.id}
                type="button"
                aria-pressed={nav.mode === v.id}
                onClick={() => (v.id === 'public' ? goPublic(nav.publicRoute) : goInternal(nav.section === 'opportunity_detail' && !nav.opportunityId ? 'overview' : nav.section))}
                className={cx(
                  'flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold transition-colors duration-200',
                  nav.mode === v.id ? 'bg-white text-ink-950' : 'text-white/70 hover:bg-white/10 hover:text-white'
                )}
              >
                {v.icon}
                <span className="sm:hidden">{v.short}</span>
                <span className="hidden sm:inline">{v.label}</span>
              </button>
            ))}
          </div>
          <span className="mx-0.5 h-6 w-px bg-white/15" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex items-center gap-1.5 rounded-full bg-accent px-3 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-accent-strong"
            aria-label={`Presentation guide, ${doneCount} of ${steps.length} parts shown`}
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Guide</span>
            <span className="num">{doneCount}/{steps.length}</span>
          </button>
        </div>
      </div>

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title="Five-part management demo"
        subtitle={`One fictional buyer throughout: ${stripDemo(DEMO_JOURNEY.contact)}, ${stripDemo(DEMO_JOURNEY.company)}, buying plate compactors.`}
        width={480}
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => {
                if (window.confirm('Reset all fictional sample data to the starting point?')) actions.resetDemo();
              }}
              icon={<RotateCcw className="h-4 w-4" />}
            >
              Reset sample data
            </Button>
            {next && (
              <Button variant="primary" onClick={() => show(next)}>
                Show part {next.n}
              </Button>
            )}
          </>
        }
      >
        <ol className="space-y-3">
          {steps.map((s) => (
            <li
              key={s.n}
              className={cx('rounded-panel border bg-surface p-4 transition-shadow', s === next ? 'border-accent/50 shadow-[var(--shadow-panel)]' : 'border-line')}
            >
              <div className="flex items-start gap-3">
                <span
                  className={cx(
                    'num mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold',
                    s.done ? 'bg-pos text-white' : s === next ? 'bg-accent text-white' : 'bg-paper-2 text-fg-2'
                  )}
                >
                  {s.done ? <CheckCircle2 className="h-4 w-4" aria-label="Shown" /> : s.n}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[15px] font-bold text-fg">{s.title}</span>
                    <span className={cx('rounded-full px-2 py-0.5 text-[11px] font-semibold', WHO_TONE[s.who])}>{s.who}</span>
                  </div>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-fg-2">{s.hint}</p>
                  {s.show && <p className="mt-1.5 text-[12.5px] text-fg-3">Point to: {s.show}</p>}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button size="sm" variant="dark" onClick={() => show(s)} icon={<ArrowRight className="h-3.5 w-3.5" />}>
                      Show
                    </Button>
                    {s.action && (
                      <Button size="sm" variant="secondary" onClick={() => runAction(s)} icon={<Wand2 className="h-3.5 w-3.5" />}>
                        {s.action.label}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>

        <details className="mt-5 rounded-panel border border-line bg-surface p-4">
          <summary className="flex cursor-pointer items-center gap-1.5 text-[13px] font-semibold text-fg-2">
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" /> Simulate how the next visitor arrives
            <span className="ml-auto rounded-full bg-paper-2 px-2 py-0.5 text-[11.5px] text-fg">{attr.campaignCode ?? attr.source}</span>
          </summary>
          <p className="mt-2 text-[12.5px] text-fg-3">Real visits would read the tag on the link. Untagged visits count as Direct. No ad platform is connected.</p>
          <div className="mt-2 grid gap-1">
            <button
              type="button"
              className="rounded-control px-2 py-1.5 text-left text-[13px] hover:bg-paper"
              onClick={() => {
                actions.arriveVia({ ...DIRECT_ATTRIBUTION });
                setOpen(false);
                goPublic({ page: 'discovery' });
              }}
            >
              <span className="font-semibold">Direct visit</span> <span className="text-fg-3">· no campaign credited</span>
            </button>
            {state.campaigns.map((c) => (
              <button
                key={c.id}
                type="button"
                className="rounded-control px-2 py-1.5 text-left text-[13px] hover:bg-paper"
                onClick={() => {
                  actions.arriveVia(attributionForCampaign(c));
                  setOpen(false);
                  goPublic({ page: 'discovery' });
                }}
              >
                <span className="font-semibold">{stripDemo(c.name)}</span> <span className="text-fg-3">· {c.utmSource}/{c.utmMedium}</span>
              </button>
            ))}
          </div>
        </details>
      </Drawer>
    </div>
  );
};
