import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Layers,
  ShieldCheck,
  SlidersHorizontal,
  Wrench,
} from 'lucide-react';
import {
  AttributionContext,
  EngagementEventType,
  EquipmentItem,
  PublicRoute,
} from '../../domain/types';
import { SafeImage } from '../shared/SafeImage';

interface ProductDetailViewProps {
  item: EquipmentItem;
  activeAttribution: AttributionContext;
  onNavigate: (route: PublicRoute) => void;
  onTrackEngagement: (
    equipmentId: string,
    eventType: EngagementEventType,
    detail: string,
    supplyFocus?: 'Purchase' | 'Hire Enquiry' | 'Special Order'
  ) => void;
}

type DetailTab = 'specs' | 'applications' | 'spares' | 'supply_guide';

export const ProductDetailView: React.FC<ProductDetailViewProps> = ({
  item,
  activeAttribution,
  onNavigate,
  onTrackEngagement,
}) => {
  const [selectedSupply, setSelectedSupply] = useState<
    'Purchase' | 'Hire Enquiry' | 'Special Order'
  >(item.supplyModes[0] ?? 'Purchase');
  const [activeTab, setActiveTab] = useState<DetailTab>('specs');
  const [copiedSku, setCopiedSku] = useState(false);

  const handleCopySku = () => {
    try {
      navigator.clipboard?.writeText(item.code);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
    setCopiedSku(true);
    setTimeout(() => setCopiedSku(false), 1800);
  };

  const handleSelectSupply = (mode: 'Purchase' | 'Hire Enquiry' | 'Special Order') => {
    setSelectedSupply(mode);
    onTrackEngagement(
      item.id,
      'Spec Inspection',
      `Selected ${mode} commercial pathway on ${item.code}`,
      mode
    );
  };

  const handleSwitchTab = (tab: DetailTab, label: string) => {
    setActiveTab(tab);
    onTrackEngagement(
      item.id,
      'Spec Inspection',
      `Inspected "${label}" engineering tab on ${item.code}`
    );
  };

  const handleStartEnquiry = () => {
    onTrackEngagement(
      item.id,
      'Enquiry Started',
      `Opened structured RFQ for ${item.code} (${selectedSupply})`,
      selectedSupply
    );
    onNavigate({
      page: 'enquiry',
      equipmentId: item.id,
      supplyPreference: selectedSupply,
    });
  };

  const fitTone = (suitability: 'Optimal' | 'Suitable' | 'Consult Desk') => {
    if (suitability === 'Optimal') return 'bg-emerald-50 text-emerald-900 border-emerald-200';
    if (suitability === 'Suitable') return 'bg-blue-50 text-blue-900 border-blue-200';
    return 'bg-amber-50 text-amber-900 border-amber-200';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Top Breadcrumb & Demonstration Status */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-200">
        <div className="text-xs text-slate-500 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'construction' })}
            className="inline-flex items-center gap-1.5 text-slate-700 hover:text-[#0A1628] font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Construction Equipment</span>
          </button>
          <span aria-hidden="true">/</span>
          <button
            type="button"
            onClick={handleCopySku}
            title="Copy pilot SKU"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-200 font-mono text-slate-800 hover:border-slate-300 transition-colors"
          >
            <span>{item.code}</span>
            {copiedSku ? (
              <Check className="w-3 h-3 text-emerald-700" aria-hidden="true" />
            ) : (
              <Copy className="w-3 h-3 text-slate-400" aria-hidden="true" />
            )}
            {copiedSku && <span className="text-[11px] font-sans text-emerald-700">Copied</span>}
          </button>
        </div>

        <div className="text-xs text-slate-500">
          Illustrative Pilot Specification · No Live Stock or Binding Pricing Displayed
        </div>
      </div>

      {/* Hero Split: Industrial Machine Showcase + Buyer Commercial Console */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Gallery */}
        <div className="lg:col-span-6 card-elevated rounded-2xl overflow-hidden">
          <div className="relative aspect-[4/3] bg-slate-100">
            <SafeImage
              src={item.imageUrl}
              alt={item.name}
              className="w-full h-full object-cover"
            />
            {item.isFeaturedPilot && (
              <div className="absolute top-4 right-4 bg-[#D97706] text-white px-3 py-1 rounded-md text-xs font-semibold shadow-sm">
                Featured Pilot Unit
              </div>
            )}
          </div>
          <div className="px-5 py-4 bg-[#0A1628] text-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-white">
              Demonstration Illustration · {item.subCategory}
            </span>
            <span className="font-mono text-amber-300">{item.code}</span>
          </div>
          <div className="p-5 bg-white border-t border-slate-100">
            <div className="text-xs font-semibold text-slate-700">Typical Zimbabwe Site Uses</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {item.applicationTags.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 text-xs bg-slate-100 text-slate-800 rounded-md font-medium"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right Commercial & Technical Decision Panel */}
        <div className="lg:col-span-6 card-elevated rounded-2xl p-6 sm:p-7">
          <div className="text-xs font-semibold text-[#D97706]">
            {item.subCategory} <span aria-hidden="true">·</span> Technical Discovery Record
          </div>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#0A1628] leading-tight [text-wrap:balance]">
            {item.name}
          </h1>
          <p className="mt-3 text-sm text-slate-600 leading-relaxed">{item.shortSummary}</p>

          {/* 2x2 Key Highlight Strip (Sandvik / Vegusa Inspired) */}
          <div className="mt-5 grid grid-cols-2 gap-3">
            {item.keyHighlights.map((hl) => (
              <div
                key={hl.label}
                className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5"
              >
                <div className="text-[11px] font-medium text-slate-500">{hl.label}</div>
                <div className="mt-0.5 text-sm font-bold text-[#0A1628] tabular-nums">
                  {hl.value}
                </div>
              </div>
            ))}
          </div>

          {/* Interactive Supply Pathway Selector (Tracks Purchase vs Hire vs Special Order Demand) */}
          <div className="mt-6">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-bold text-[#0A1628]">
                Select Preferred Supply Pathway
              </span>
              <span className="text-[11px] text-slate-500">Logged to Buyer Demand Analytics</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {item.supplyModes.map((mode) => {
                const active = selectedSupply === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => handleSelectSupply(mode)}
                    className={`px-3 py-2.5 text-xs font-semibold rounded-xl border text-center transition-colors ${
                      active
                        ? 'bg-[#0A1628] text-white border-[#0A1628] shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 border-t border-b border-slate-200/80 py-4 space-y-2.5 text-xs">
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Powertrain (Illustrative)</span>
              <span className="font-semibold text-slate-900 text-right">{item.driveType}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Commercial Terms</span>
              <span className="font-semibold text-slate-900 text-right">
                {item.indicativeRangeLabel}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Availability Verification</span>
              <span className="font-semibold text-[#B45309] text-right">
                {item.availabilityNote}
              </span>
            </div>
          </div>

          <div className="mt-5 bg-[#0A1628] text-slate-200 rounded-xl p-4 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-white">Attributed Buyer Session</span>
              <span className="font-mono text-amber-400">{activeAttribution.campaignCode}</span>
            </div>
            <div className="mt-1 text-slate-300">
              Submitting an RFQ links directly to{' '}
              <span className="font-medium text-white">{activeAttribution.source}</span> inside
              Nhaka&apos;s Commercial Hub.
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={handleStartEnquiry}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-white bg-[#D97706] rounded-xl shadow-md hover:bg-[#B45309] transition-colors"
            >
              <span>Request Quote ({selectedSupply})</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'contact' })}
              className="inline-flex items-center justify-center px-4 py-3.5 text-sm font-semibold text-[#0A1628] bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors"
            >
              Ask Technical Desk
            </button>
          </div>
        </div>
      </div>

      {/* Lower Engineering Workbench Tabs */}
      <div className="mt-10 card-elevated rounded-2xl overflow-hidden">
        <div
          className="flex flex-wrap items-center gap-1 bg-slate-50 border-b border-slate-200 px-4 sm:px-6 pt-3"
          role="tablist"
          aria-label="Equipment engineering and commercial details"
        >
          {(
            [
              { id: 'specs', label: 'Technical Specifications', icon: SlidersHorizontal },
              { id: 'applications', label: 'Soil & Application Fit Matrix', icon: Layers },
              { id: 'spares', label: 'Spares & After-Sales Readiness', icon: ShieldCheck },
              { id: 'supply_guide', label: 'Purchase vs. Hire Guide', icon: Wrench },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSwitchTab(tab.id, tab.label)}
                className={`inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold rounded-t-xl border-b-2 transition-colors ${
                  active
                    ? 'bg-white text-[#0A1628] border-[#D97706]'
                    : 'border-transparent text-slate-600 hover:text-[#0A1628]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-6 sm:p-8">
          {activeTab === 'specs' && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200">
                <div>
                  <h2 className="text-lg font-bold text-[#0A1628]">
                    Illustrative Technical Parameters
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Demonstration figures for contractor requirement matching — verified prior to
                    quotation.
                  </p>
                </div>
                <span className="font-mono text-xs text-slate-600">{item.code}</span>
              </div>

              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <tbody className="divide-y divide-slate-100">
                    {item.specs.map((spec) => (
                      <tr key={spec.label} className="hover:bg-slate-50/70">
                        <td className="py-3.5 pr-4 text-xs font-semibold text-slate-600 w-2/5 align-top">
                          {spec.label}
                        </td>
                        <td className="py-3.5 text-xs text-slate-900 align-top">
                          <div className="font-bold text-[#0A1628] tabular-nums">{spec.value}</div>
                          {spec.note && <div className="text-slate-500 mt-0.5">{spec.note}</div>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'applications' && (
            <div>
              <div className="pb-4 border-b border-slate-200">
                <h2 className="text-lg font-bold text-[#0A1628]">
                  Site Ground & Application Fit Matrix
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Match machine output against real site materials before requesting a formal quote.
                </p>
              </div>
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {item.applicationMatrix.map((row) => (
                  <div
                    key={row.surface}
                    className="border border-slate-200 rounded-xl p-4 bg-slate-50/70 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-[#0A1628]">{row.surface}</h3>
                        <span
                          className={`px-2 py-0.5 text-[11px] font-semibold border rounded-md shrink-0 ${fitTone(
                            row.suitability
                          )}`}
                        >
                          {row.suitability}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-slate-600 leading-relaxed">{row.guidance}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'spares' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-slate-200 rounded-xl p-5 bg-slate-50/60">
                <div className="flex items-center gap-2 text-sm font-bold text-[#0A1628]">
                  <Wrench className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                  <span>Pre-Quote Technical Assessment</span>
                </div>
                <p className="mt-2.5 text-xs text-slate-600 leading-relaxed">
                  {item.technicalSupportNote}
                </p>
              </div>

              <div className="border border-slate-200 rounded-xl p-5 bg-slate-50/60">
                <div className="flex items-center gap-2 text-sm font-bold text-[#0A1628]">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  <span>Spare Parts & Workshop Readiness</span>
                </div>
                <p className="mt-2.5 text-xs text-slate-600 leading-relaxed">
                  {item.sparesReadinessNote}
                </p>
              </div>
            </div>
          )}

          {activeTab === 'supply_guide' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="border border-slate-200 rounded-xl p-5">
                <div className="font-bold text-sm text-[#0A1628]">Outright Fleet Purchase</div>
                <p className="mt-2 text-slate-600 leading-relaxed">
                  Best for multi-month roadworks, municipal maintenance teams, and contractors
                  standardising spares across recurring civil jobs.
                </p>
              </div>
              <div className="border border-slate-200 rounded-xl p-5">
                <div className="font-bold text-sm text-[#0A1628]">Project Hire Enquiry</div>
                <p className="mt-2 text-slate-600 leading-relaxed">
                  Ideal for short-duration slab pours, urgent bridge-approach repairs, or peak site
                  schedules without tying up capex.
                </p>
              </div>
              <div className="border border-slate-200 rounded-xl p-5">
                <div className="font-bold text-sm text-[#0A1628]">Special Order Procurement</div>
                <p className="mt-2 text-slate-600 leading-relaxed">
                  Structured for specific powertrain configurations, heavy-duty fleet bundles, or
                  custom project tender specifications.
                </p>
              </div>
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500">
              Ready to lock specifications and receive a formal proposal?
            </span>
            <button
              type="button"
              onClick={handleStartEnquiry}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0A1628] rounded-lg hover:bg-[#11223D]"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span>Proceed to Structured RFQ ({selectedSupply})</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
