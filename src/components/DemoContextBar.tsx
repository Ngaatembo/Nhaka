import React, { useState } from 'react';
import { Compass, RotateCcw, X, ArrowRight } from 'lucide-react';
import { AttributionContext, WorkspaceMode } from '../domain/types';

interface DemoContextBarProps {
  mode: WorkspaceMode;
  onSwitchMode: (mode: WorkspaceMode) => void;
  activeAttribution: AttributionContext;
  onResetDemo: () => void;
  onLaunchGuidedStep: (
    action:
      | 'simulate_arrival'
      | 'inspect_product'
      | 'open_enquiry'
      | 'open_inbox'
      | 'open_reports'
  ) => void;
}

export const DemoContextBar: React.FC<DemoContextBarProps> = ({
  mode,
  onSwitchMode,
  activeAttribution,
  onResetDemo,
  onLaunchGuidedStep,
}) => {
  const [guideOpen, setGuideOpen] = useState(false);

  return (
    <>
      <div className="sticky top-0 z-40 bg-[#060E1A] text-slate-100 border-b border-slate-800/90 h-10 px-3 sm:px-6 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="font-semibold text-amber-400 whitespace-nowrap shrink-0">
            <span className="sm:hidden">Nhaka Demo</span>
            <span className="hidden sm:inline">Interactive Prototype</span>
          </span>
          <span className="hidden md:inline text-slate-600" aria-hidden="true">
            ·
          </span>
          <span className="hidden md:inline text-slate-300 truncate">
            Fictional Pilot Records · Live Attribution:{' '}
            <span className="font-mono text-white">{activeAttribution.campaignCode}</span> (
            {activeAttribution.source})
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div
            className="flex items-center bg-[#0F1E36] border border-slate-700/80 rounded-lg p-0.5"
            role="group"
            aria-label="Workspace mode switcher"
          >
            <button
              type="button"
              onClick={() => onSwitchMode('public')}
              className={`px-2.5 sm:px-3 py-1 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 ${
                mode === 'public'
                  ? 'bg-white text-[#0A1628] shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <span className="sm:hidden">Buyer View</span>
              <span className="hidden sm:inline">Public Buyer View</span>
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode('internal')}
              className={`px-2.5 sm:px-3 py-1 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 ${
                mode === 'internal'
                  ? 'bg-[#D97706] text-white shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <span className="sm:hidden">Commercial Hub</span>
              <span className="hidden sm:inline">Internal Workspace</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-200 hover:text-white border border-slate-700/80 rounded-lg hover:bg-[#11223D] whitespace-nowrap shrink-0"
          >
            <Compass className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            <span>Guided Tour</span>
          </button>

          <button
            type="button"
            onClick={onResetDemo}
            title="Reset demonstration data to initial seed state"
            aria-label="Reset demonstration data"
            className="inline-flex items-center gap-1 px-2 py-1 text-xs text-slate-300 hover:text-white rounded-lg hover:bg-[#11223D] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">Reset</span>
          </button>
        </div>
      </div>

      {guideOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="guided-scenario-title"
        >
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-semibold text-amber-700">
                  Executive Walkthrough · End-to-End Revenue Loop
                </p>
                <h2
                  id="guided-scenario-title"
                  className="text-xl font-bold text-[#0A1628] mt-1"
                >
                  How Nhaka Captures Demand & Converts Equipment Enquiries
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="Close guided scenario"
                className="p-2 text-slate-500 hover:text-slate-900 rounded-lg border border-slate-200 hover:bg-slate-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm text-slate-700">
              <p className="text-xs leading-relaxed text-slate-600">
                Built to work alongside <span className="font-mono text-slate-900">nhaka.co.zw</span>.
                Test how outbound campaigns attract contractors, track which machines buyers inspect
                and compare, capture structured RFQs, and turn enquiries into closed revenue.
              </p>

              <ol className="space-y-2.5 pt-2">
                <li className="border border-slate-200 rounded-xl p-3.5 flex items-center justify-between gap-4 hover:border-slate-300 bg-slate-50/60">
                  <div>
                    <div className="font-semibold text-slate-900 text-xs sm:text-sm">
                      1. Simulate Contractor Arrival from Campaign (CMP-DEMO-01)
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Bring Tendai Mupfure (Mupfure Civil Works) onto the Plate Compactor page with
                      campaign attribution intact.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onLaunchGuidedStep('simulate_arrival');
                      setGuideOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#D97706] text-white rounded-lg hover:bg-[#B45309] whitespace-nowrap shrink-0"
                  >
                    <span>Launch Arrival</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </li>

                <li className="border border-slate-200 rounded-xl p-3.5 flex items-center justify-between gap-4 hover:border-slate-300">
                  <div>
                    <div className="font-semibold text-slate-900 text-xs sm:text-sm">
                      2. Inspect Plate Compactor & Application Matrix (DEMO-COMP-95)
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Explore specs, soil fit matrix, and live buyer engagement tracking.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onLaunchGuidedStep('inspect_product');
                      setGuideOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-300 text-slate-800 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <span>Open Unit</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </li>

                <li className="border border-slate-200 rounded-xl p-3.5 flex items-center justify-between gap-4 hover:border-slate-300">
                  <div>
                    <div className="font-semibold text-slate-900 text-xs sm:text-sm">
                      3. Submit Structured Buyer RFQ
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Capture site location, quantity, purchase vs hire preference, and campaign source.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onLaunchGuidedStep('open_enquiry');
                      setGuideOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-300 text-slate-800 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <span>Open RFQ Form</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </li>

                <li className="border border-slate-200 rounded-xl p-3.5 flex items-center justify-between gap-4 hover:border-slate-300">
                  <div>
                    <div className="font-semibold text-slate-900 text-xs sm:text-sm">
                      4. Process Deal in Sales Workspace
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Assign specialist, assess technical fit, issue quote, clear follow-ups, and close Won/Lost.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onLaunchGuidedStep('open_inbox');
                      setGuideOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-300 text-slate-800 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <span>Open Inbox</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </li>

                <li className="border border-slate-200 rounded-xl p-3.5 flex items-center justify-between gap-4 hover:border-slate-300">
                  <div>
                    <div className="font-semibold text-slate-900 text-xs sm:text-sm">
                      5. See What&apos;s Working & Reconciled Revenue Intelligence
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Track machine popularity, campaign ROI, stage conversion, and overdue risks.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onLaunchGuidedStep('open_reports');
                      setGuideOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-300 text-slate-800 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <span>View Intelligence</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </li>
              </ol>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
