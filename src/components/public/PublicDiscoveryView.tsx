import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckSquare,
  Layers,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Square,
  TrendingUp,
} from 'lucide-react';
import {
  AttributionContext,
  EngagementEventType,
  EquipmentItem,
  PublicRoute,
} from '../../domain/types';
import { SafeImage } from '../shared/SafeImage';

interface PublicDiscoveryViewProps {
  mode: 'discovery' | 'construction';
  equipment: EquipmentItem[];
  activeAttribution: AttributionContext;
  onNavigate: (route: PublicRoute) => void;
  onSwitchToInternal: () => void;
  onTrackEngagement: (
    equipmentId: string,
    eventType: EngagementEventType,
    detail: string,
    supplyFocus?: 'Purchase' | 'Hire Enquiry' | 'Special Order'
  ) => void;
}

export const PublicDiscoveryView: React.FC<PublicDiscoveryViewProps> = ({
  mode,
  equipment,
  activeAttribution,
  onNavigate,
  onSwitchToInternal,
  onTrackEngagement,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('All');
  const [selectedSupplyMode, setSelectedSupplyMode] = useState<string>('All');
  const [compareIds, setCompareIds] = useState<string[]>(['EQ-PLATE-95', 'EQ-RAM-72']);
  const [showCompareDrawer, setShowCompareDrawer] = useState(false);

  const subCategories = useMemo(() => {
    const unique = Array.from(new Set(equipment.map((e) => e.subCategory)));
    return ['All', ...unique];
  }, [equipment]);

  const filteredEquipment = useMemo(() => {
    return equipment.filter((item) => {
      const matchesSearch =
        !searchTerm.trim() ||
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.applicationTags.some((t) =>
          t.toLowerCase().includes(searchTerm.toLowerCase())
        );
      const matchesSub =
        selectedSubCategory === 'All' || item.subCategory === selectedSubCategory;
      const matchesSupply =
        selectedSupplyMode === 'All' ||
        item.supplyModes.includes(
          selectedSupplyMode as 'Purchase' | 'Hire Enquiry' | 'Special Order'
        );
      return matchesSearch && matchesSub && matchesSupply;
    });
  }, [equipment, searchTerm, selectedSubCategory, selectedSupplyMode]);

  const toggleCompare = (item: EquipmentItem) => {
    const exists = compareIds.includes(item.id);
    if (!exists) {
      onTrackEngagement(
        item.id,
        'Comparison Added',
        `Contractor added ${item.code} to side-by-side spec comparison`
      );
    }
    setCompareIds((prev) => {
      if (prev.includes(item.id)) return prev.filter((x) => x !== item.id);
      if (prev.length >= 3) return [...prev.slice(1), item.id];
      return [...prev, item.id];
    });
  };

  const openProduct = (item: EquipmentItem) => {
    onTrackEngagement(
      item.id,
      'Product View',
      `Opened ${item.code} specification & application page`
    );
    onNavigate({ page: 'product', equipmentId: item.id });
  };

  const startEnquiry = (item: EquipmentItem) => {
    onTrackEngagement(
      item.id,
      'Enquiry Started',
      `Clicked Enquire directly on ${item.code}`
    );
    onNavigate({ page: 'enquiry', equipmentId: item.id });
  };

  const comparedItems = equipment.filter((e) => compareIds.includes(e.id));

  return (
    <div>
      {mode === 'discovery' ? (
        <section className="bg-[#0A1628] text-white bg-industrial-grid border-b border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between">
              <div>
                <div className="text-xs font-semibold text-amber-400">
                  Nhaka Construction Supplies (Pvt) Ltd · Zimbabwe Equipment Pilot
                </div>
                <h1 className="mt-3 text-3xl sm:text-4xl lg:text-[2.85rem] font-extrabold tracking-tight text-white leading-[1.08] [text-wrap:balance]">
                  Construction machinery built for site output — tracked from click to quote
                </h1>
                <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                  Operating seamlessly alongside{' '}
                  <span className="font-mono text-amber-300">nhaka.co.zw</span>. Contractors compare
                  technical fit and request purchase or hire quotes in seconds while Nhaka captures
                  live buyer demand and campaign ROI.
                </p>

                <div className="mt-6 rounded-xl bg-[#11223D] border border-slate-700/80 p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white">
                      Tracked Campaign Arrival (Demo)
                    </span>
                    <span className="font-mono text-amber-400">{activeAttribution.campaignCode}</span>
                  </div>
                  <div className="mt-1 text-slate-300">
                    {activeAttribution.channel} <span aria-hidden="true">·</span>{' '}
                    {activeAttribution.source}
                  </div>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => openProduct(equipment[0])}
                  className="inline-flex items-center gap-2 px-5 py-3 text-xs sm:text-sm font-semibold text-white bg-[#D97706] rounded-xl shadow-lg shadow-amber-950/30 hover:bg-[#B45309] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Inspect Plate Compactor</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'construction' })}
                  className="inline-flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold text-white bg-[#11223D] border border-slate-600/80 rounded-xl hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Browse Full Lineup</span>
                </button>
                <button
                  type="button"
                  onClick={onSwitchToInternal}
                  className="inline-flex items-center gap-1.5 px-3 py-3 text-xs sm:text-sm font-semibold text-amber-300 hover:text-amber-200 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Open Commercial Hub</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-64 sm:h-80 lg:h-full min-h-[340px] rounded-2xl overflow-hidden border border-slate-700/80 shadow-2xl">
                <SafeImage
                  src="/src/assets/images/hero_construction_compaction_1796237892677.jpg"
                  alt="Zimbabwe civil roadworks sub-base preparation and compaction equipment demonstration scene"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#060E1A]/95 via-[#060E1A]/60 to-transparent p-5 sm:p-6">
                  <div className="text-xs font-semibold text-amber-400">
                    Construction Pilot · Illustrative Lineup
                  </div>
                  <div className="text-sm sm:text-base font-bold text-white mt-0.5">
                    Outright Purchase · Short-Term Hire · Special Orders · Spares Support
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="bg-[#0A1628] text-white border-b border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
            <div className="text-xs text-amber-400 font-medium">
              Equipment Discovery <span aria-hidden="true">/</span> Construction Equipment Pilot
            </div>
            <div className="mt-2 flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                  Construction Equipment Pilot Catalogue
                </h1>
                <p className="mt-1.5 text-sm text-slate-300 max-w-2xl">
                  Compare key specs, check ground-condition suitability, and request formal
                  quotations. Every view and comparison feeds Nhaka&apos;s live demand tracker
                  (illustrative demo records).
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'enquiry', equipmentId: 'EQ-PLATE-95' })}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#D97706] rounded-xl hover:bg-[#B45309] whitespace-nowrap shrink-0 self-start md:self-auto"
              >
                <span>Submit Structured RFQ</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Catalogue Filter & Equipment Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="card-elevated rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#0A1628]">
              Construction Machinery Lineup
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Showing {filteredEquipment.length} of {equipment.length} demonstration models · Click
              Compare to evaluate specs side by side
            </p>
          </div>

          <div className="flex flex-wrap xl:flex-nowrap items-center gap-2.5">
            <div className="relative w-full sm:w-52">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <label htmlFor="buyer-equipment-search" className="sr-only">
                Search demonstration equipment
              </label>
              <input
                id="buyer-equipment-search"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search model or job..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-[#0A1628]"
              />
            </div>

            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
              <label htmlFor="subcat-filter" className="sr-only">
                Filter by category
              </label>
              <select
                id="subcat-filter"
                value={selectedSubCategory}
                onChange={(e) => setSelectedSubCategory(e.target.value)}
                className="px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0A1628] max-w-[180px]"
              >
                {subCategories.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub === 'All' ? 'All Applications' : sub}
                  </option>
                ))}
              </select>

              <label htmlFor="supply-filter" className="sr-only">
                Filter by supply option
              </label>
              <select
                id="supply-filter"
                value={selectedSupplyMode}
                onChange={(e) => setSelectedSupplyMode(e.target.value)}
                className="px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0A1628]"
              >
                <option value="All">All Supply Modes</option>
                <option value="Purchase">Purchase</option>
                <option value="Hire Enquiry">Hire Enquiry</option>
                <option value="Special Order">Special Order</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowCompareDrawer((v) => !v)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 tabular-nums transition-colors ${
                showCompareDrawer
                  ? 'bg-[#0A1628] text-white border-[#0A1628]'
                  : 'bg-white text-[#0A1628] border-slate-300 hover:bg-slate-50'
              }`}
            >
              {showCompareDrawer
                ? 'Hide Comparison'
                : `Compare (${comparedItems.length})`}
            </button>
          </div>
        </div>

        {/* Side-by-side comparison matrix */}
        {showCompareDrawer && (
          <div className="mt-6 card-elevated rounded-2xl p-5 sm:p-6 overflow-x-auto">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="text-base font-bold text-[#0A1628]">
                  Side-by-Side Specification Comparison
                </h3>
                <p className="text-xs text-slate-500">
                  Illustrative pilot specifications — verified during Nhaka technical assessment.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCompareDrawer(false)}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                Close
              </button>
            </div>
            {comparedItems.length === 0 ? (
              <p className="text-xs text-slate-600">
                Select up to 3 units below to compare specifications.
              </p>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-4 font-semibold">Parameter</th>
                    {comparedItems.map((item) => (
                      <th key={item.id} className="py-2.5 px-3 font-bold text-[#0A1628]">
                        {item.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-3 pr-4 text-slate-500">Pilot SKU</td>
                    {comparedItems.map((item) => (
                      <td key={item.id} className="py-3 px-3 font-mono font-medium text-slate-800">
                        {item.code}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-slate-500">Primary Application</td>
                    {comparedItems.map((item) => (
                      <td key={item.id} className="py-3 px-3 text-slate-700">
                        {item.subCategory}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-slate-500">Key Spec Highlights</td>
                    {comparedItems.map((item) => (
                      <td key={item.id} className="py-3 px-3 text-slate-900 font-medium tabular-nums">
                        {item.keyHighlights.slice(0, 2).map((h) => `${h.label}: ${h.value}`).join(' · ')}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-slate-500">Powertrain (Illustrative)</td>
                    {comparedItems.map((item) => (
                      <td key={item.id} className="py-3 px-3 text-slate-700">
                        {item.driveType}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-slate-500">Supply Options</td>
                    {comparedItems.map((item) => (
                      <td key={item.id} className="py-3 px-3 text-slate-700 font-medium">
                        {item.supplyModes.join(' · ')}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Product Grid */}
        {filteredEquipment.length === 0 ? (
          <div className="mt-8 card-elevated rounded-2xl p-10 text-center">
            <p className="text-sm font-semibold text-slate-900">
              No demonstration units match the current filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSelectedSubCategory('All');
                setSelectedSupplyMode('All');
              }}
              className="mt-3 px-4 py-2 text-xs font-semibold bg-[#0A1628] text-white rounded-lg"
            >
              Reset Catalogue Filters
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredEquipment.map((item) => {
              const isCompared = compareIds.includes(item.id);
              return (
                <article
                  key={item.id}
                  className="card-elevated rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-150 hover:-translate-y-0.5 hover:shadow-xl"
                >
                  <div>
                    <div className="relative aspect-[4/3] bg-slate-100 border-b border-slate-200/80 overflow-hidden">
                      <SafeImage
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-3 left-3 bg-[#0A1628]/90 text-white px-2.5 py-1 rounded-md text-[11px] font-mono">
                        {item.code}
                      </div>
                      {item.isFeaturedPilot && (
                        <div className="absolute top-3 right-3 bg-[#D97706] text-white px-2.5 py-1 rounded-md text-[11px] font-semibold">
                          Featured Pilot Showcase
                        </div>
                      )}
                    </div>

                    <div className="p-6">
                      <div className="text-xs font-medium text-slate-500">
                        {item.subCategory} <span aria-hidden="true">·</span> Illustrative Demo Spec
                      </div>

                      <h3 className="mt-1.5 text-xl font-bold text-[#0A1628]">
                        {item.name}
                      </h3>

                      <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                        {item.shortSummary}
                      </p>

                      {/* Clean 2x2 Key Technical Strip */}
                      <div className="mt-4 grid grid-cols-2 gap-2.5 bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-xs">
                        {item.keyHighlights.slice(0, 4).map((hl) => (
                          <div key={hl.label}>
                            <div className="text-[11px] text-slate-500">{hl.label}</div>
                            <div className="font-semibold text-[#0A1628] tabular-nums">
                              {hl.value}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="mt-3.5 text-xs text-slate-500">
                        <span className="font-semibold text-slate-700">Supply Options:</span>{' '}
                        {item.supplyModes.join(' · ')}
                      </div>
                    </div>
                  </div>

                  <div className="px-6 py-4 bg-slate-50/90 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleCompare(item)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-[#0A1628]"
                    >
                      {isCompared ? (
                        <CheckSquare className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400" aria-hidden="true" />
                      )}
                      <span>{isCompared ? 'In Comparison' : 'Compare'}</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openProduct(item)}
                        className="px-3.5 py-2 text-xs font-semibold border border-slate-300 bg-white text-slate-800 rounded-lg hover:bg-slate-100 whitespace-nowrap shrink-0"
                      >
                        Specs & Fit
                      </button>
                      <button
                        type="button"
                        onClick={() => startEnquiry(item)}
                        className="px-4 py-2 text-xs font-semibold bg-[#0A1628] text-white rounded-lg hover:bg-[#11223D] whitespace-nowrap shrink-0"
                      >
                        Request Quote
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Commercial Value & Future Expansion Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 bg-[#0A1628] text-white rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-xl">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-400">
                <TrendingUp className="w-4 h-4" aria-hidden="true" />
                <span>Built to Scale Across Nhaka&apos;s Portfolio</span>
              </div>
              <h2 className="mt-2 text-2xl font-bold text-white">
                Validated on Construction — engineered to expand into Mining & Industrial
              </h2>
              <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">
                Every view, comparison, and technical enquiry on this storefront feeds directly into
                Nhaka&apos;s internal sales operations and marketing attribution — showing management
                what contractors actually want before stock and campaign budgets are committed.
              </p>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="border border-slate-700/80 rounded-xl p-4 bg-[#11223D]">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                    <Layers className="w-4 h-4" aria-hidden="true" />
                    <span>Mining Equipment (Phase 2 Slot)</span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                    Ready for dewatering pumps, rock drills, and site lighting towers once pilot
                    adoption is signed off.
                  </p>
                </div>
                <div className="border border-slate-700/80 rounded-xl p-4 bg-[#11223D]">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    <span>Industrial & Spares (Phase 2 Slot)</span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                    Ready for generators, air compressors, and scheduled wear-parts contracts.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-700/80 flex flex-wrap items-center justify-between gap-4">
              <span className="text-xs text-slate-300">
                Inspect live demand analytics & sales pipeline inside the workspace.
              </span>
              <button
                type="button"
                onClick={onSwitchToInternal}
                className="text-xs font-semibold text-amber-400 hover:text-amber-300 whitespace-nowrap shrink-0"
              >
                Open Internal Commercial Hub →
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 card-elevated rounded-2xl overflow-hidden flex flex-col">
            <div className="aspect-[16/9] bg-slate-100 border-b border-slate-200">
              <SafeImage
                src="/src/assets/images/tech_assistance_workshop_1796237894427.jpg"
                alt="Nhaka technical workshop and after-sales equipment inspection bay"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#0A1628]">
                  Workshop Commissioning & Spares Readiness
                </h3>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                  Contractors buy uptime. Every enquiry routes through pre-quote technical review so
                  Nhaka confirms terrain suitability, powertrain, and spare parts availability before
                  issuing a proposal.
                </p>
              </div>
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'contact' })}
                  className="text-xs font-semibold text-[#D97706] hover:text-[#B45309]"
                >
                  Contact Technical Desk & Official Channels →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
