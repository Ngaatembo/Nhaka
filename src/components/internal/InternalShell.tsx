import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Briefcase,
  Building2,
  CheckSquare,
  ExternalLink,
  FileText,
  Inbox,
  LayoutDashboard,
  Megaphone,
  Menu,
  Plus,
  Search,
  Settings,
  Target,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { InternalSection, SystemState } from '../../domain/types';
import { IntelligenceReport, isFollowUpOverdue } from '../../domain/intelligence';
import { OFFICIAL_NHAKA_LINKS } from '../../domain/seedData';

interface InternalShellProps {
  section: InternalSection;
  onSelectSection: (section: InternalSection) => void;
  onSelectOpportunity: (id: string) => void;
  onOpenPublicEquipment: (equipmentId?: string) => void;
  onOpenQuickModal: (
    modal: 'add_prospect' | 'add_enquiry' | 'create_followup' | 'record_quotation'
  ) => void;
  state: SystemState;
  report: IntelligenceReport;
  breadcrumbDetail?: string;
  children: React.ReactNode;
}

export const InternalShell: React.FC<InternalShellProps> = ({
  section,
  onSelectSection,
  onSelectOpportunity,
  onOpenPublicEquipment,
  onOpenQuickModal,
  state,
  report,
  breadcrumbDetail,
  children,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [quickActionsOpen, setQuickActionsOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setCommandOpen(false);
        setQuickActionsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const newEnquiryCount = state.opportunities.filter(
    (o) => o.stage === 'New Enquiry'
  ).length;
  const refDate = state.referenceNowIso.slice(0, 10);
  const overdueCount = state.followUps.filter((f) =>
    isFollowUpOverdue(f.dueDate, f.completed, refDate)
  ).length;

  const navGroups: Array<{
    groupLabel: string;
    items: Array<{
      id: InternalSection;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      count?: number | string;
      alert?: boolean;
    }>;
  }> = [
    {
      groupLabel: 'Command Center',
      items: [{ id: 'overview', label: 'Overview', icon: LayoutDashboard }],
    },
    {
      groupLabel: 'Buyer Acquisition',
      items: [
        { id: 'acquisition', label: 'Buyer Acquisition', icon: Target },
        { id: 'campaigns', label: 'Campaigns', icon: Megaphone, count: state.campaigns.length },
        { id: 'prospects', label: 'Prospects', icon: Users, count: state.prospects.length },
      ],
    },
    {
      groupLabel: 'Sales Operations',
      items: [
        {
          id: 'enquiries',
          label: 'Enquiries',
          icon: Inbox,
          count: newEnquiryCount > 0 ? newEnquiryCount : undefined,
        },
        {
          id: 'opportunities',
          label: 'Opportunities',
          icon: Briefcase,
          count: report.activePipelineCount,
        },
        {
          id: 'equipment',
          label: 'Equipment',
          icon: Wrench,
          count: `${report.totalEquipmentViews} views`,
        },
        { id: 'quotations', label: 'Quotations', icon: FileText, count: state.quotations.length },
        {
          id: 'followups',
          label: 'Follow-ups',
          icon: CheckSquare,
          count: overdueCount > 0 ? overdueCount : report.openFollowUps,
          alert: overdueCount > 0,
        },
      ],
    },
    {
      groupLabel: 'Intelligence & Admin',
      items: [
        { id: 'reports', label: 'Reports', icon: BarChart3 },
        { id: 'team', label: 'Team & Settings', icon: Settings },
      ],
    },
  ];

  const sectionTitleMap: Record<InternalSection, string> = {
    overview: 'Commercial Command Center',
    acquisition: 'Buyer Acquisition Overview',
    campaigns: 'Acquisition Campaigns',
    prospects: 'Target Organisations & Prospects',
    enquiries: 'Enquiry Inbox',
    opportunities: 'Opportunity Pipeline',
    opportunity_detail: breadcrumbDetail ?? 'Opportunity Detail',
    equipment: 'Equipment Catalogue (Pilot)',
    quotations: 'Quotations Ledger',
    followups: 'Follow-up Tasks',
    reports: 'Commercial Intelligence Reports',
    team: 'Team, Resources & Settings',
  };

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    const oppMatches = state.opportunities
      .filter(
        (o) =>
          !q ||
          o.companyName.toLowerCase().includes(q) ||
          o.refCode.toLowerCase().includes(q) ||
          o.contactName.toLowerCase().includes(q) ||
          o.equipmentName.toLowerCase().includes(q)
      )
      .slice(0, 5);

    const cmpMatches = state.campaigns
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.code.toLowerCase().includes(q)
      )
      .slice(0, 3);

    const eqMatches = state.equipment
      .filter(
        (e) =>
          !q ||
          e.name.toLowerCase().includes(q) ||
          e.code.toLowerCase().includes(q)
      )
      .slice(0, 4);

    const prosMatches = state.prospects
      .filter(
        (p) =>
          !q ||
          p.contactName.toLowerCase().includes(q) ||
          p.organisationName.toLowerCase().includes(q)
      )
      .slice(0, 3);

    return { oppMatches, cmpMatches, eqMatches, prosMatches };
  }, [query, state]);

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#0A1628] text-slate-200 border-r border-slate-800/90">
      <div className="px-4 py-4 border-b border-slate-800/90">
        <div className="text-base font-extrabold text-white font-display tracking-tight">
          Nhaka Commercial Hub
        </div>
        <div className="text-[11px] text-amber-400 font-medium mt-0.5">
          Acquisition & Sales Intelligence
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {navGroups.map((group) => (
          <div key={group.groupLabel}>
            <div className="px-2.5 text-[11px] font-semibold text-slate-400 tracking-wide mb-1.5">
              {group.groupLabel}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  section === item.id ||
                  (item.id === 'opportunities' && section === 'opportunity_detail');
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectSection(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 text-xs font-medium rounded-lg ${
                      active
                        ? 'bg-[#D97706] text-white font-semibold shadow-sm'
                        : 'text-slate-300 hover:bg-[#11223D] hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.count !== undefined && (
                      <span
                        className={`font-mono text-[11px] tabular-nums shrink-0 ${
                          active
                            ? 'text-amber-100'
                            : item.alert
                            ? 'text-rose-400 font-semibold'
                            : 'text-slate-400'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {/* Official Website Links */}
        <div className="pt-4 border-t border-slate-800/90 px-2.5">
          <div className="text-[11px] font-semibold text-slate-400 tracking-wide mb-2.5">
            Official Website Quick Links
          </div>
          <div className="space-y-2 text-xs">
            {OFFICIAL_NHAKA_LINKS.slice(0, 3).map((link) => (
              <a
                key={link.url}
                href={link.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between gap-2 text-slate-300 hover:text-amber-300"
              >
                <span className="truncate">{link.label}</span>
                <ExternalLink className="w-3 h-3 shrink-0 text-slate-500" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-2.5rem)] flex bg-[#F4F5F7] text-slate-900">
      {/* Desktop Sidebar aligned to sticky top-10 DemoContextBar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-10 h-[calc(100vh-2.5rem)]">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 max-w-[80vw] h-full">{SidebarContent}</div>
          <button
            type="button"
            aria-label="Close navigation drawer"
            onClick={() => setSidebarOpen(false)}
            className="flex-1 bg-slate-950/60"
          />
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Contextual Breadcrumb & Global Action Bar */}
        <header className="bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 h-14 flex items-center justify-between gap-4 shadow-[0_1px_8px_rgba(10,22,40,0.03)]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open workspace navigation"
              className="lg:hidden p-1.5 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs text-slate-500 flex items-center gap-1.5 truncate">
              <span>Nhaka Workspace</span>
              <span aria-hidden="true">/</span>
              <span className="font-bold text-[#0A1628] truncate">
                {sectionTitleMap[section]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Search & Jump</span>
              <span className="hidden md:inline font-mono text-[10px] text-slate-400">⌘K</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setQuickActionsOpen((v) => !v)}
                aria-expanded={quickActionsOpen}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#D97706] rounded-lg shadow-sm hover:bg-[#B45309] whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Quick Action</span>
              </button>

              {quickActionsOpen && (
                <div className="absolute right-0 mt-1.5 w-56 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 z-30 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setQuickActionsOpen(false);
                      onOpenQuickModal('add_prospect');
                    }}
                    className="w-full text-left px-3.5 py-2 hover:bg-slate-50 text-slate-800 font-medium"
                  >
                    Add Prospect
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickActionsOpen(false);
                      onOpenQuickModal('add_enquiry');
                    }}
                    className="w-full text-left px-3.5 py-2 hover:bg-slate-50 text-slate-800 font-medium"
                  >
                    Add Manual Enquiry
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickActionsOpen(false);
                      onOpenQuickModal('record_quotation');
                    }}
                    className="w-full text-left px-3.5 py-2 hover:bg-slate-50 text-slate-800 font-medium"
                  >
                    Record Quotation
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickActionsOpen(false);
                      onOpenQuickModal('create_followup');
                    }}
                    className="w-full text-left px-3.5 py-2 hover:bg-slate-50 text-slate-800 font-medium"
                  >
                    Create Follow-up Task
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={() => {
                      setQuickActionsOpen(false);
                      onSelectSection('equipment');
                    }}
                    className="w-full text-left px-3.5 py-2 hover:bg-slate-50 text-slate-700"
                  >
                    Find Equipment
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickActionsOpen(false);
                      onSelectSection('followups');
                    }}
                    className="w-full text-left px-3.5 py-2 hover:bg-slate-50 text-rose-700 font-semibold"
                  >
                    Open Overdue Activities ({overdueCount})
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1380px] w-full mx-auto">{children}</main>
      </div>

      {/* Command Palette / Global Search Dialog */}
      {commandOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-[2px] flex items-start justify-center pt-16 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Global search and command navigation"
        >
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-3.5 border-b border-slate-200">
              <Search className="w-4 h-4 text-slate-400" aria-hidden="true" />
              <label htmlFor="global-cmd-search" className="sr-only">
                Search enquiries, prospects, campaigns, or equipment
              </label>
              <input
                id="global-cmd-search"
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search opportunities, prospects, campaigns, or equipment..."
                className="flex-1 text-sm focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setCommandOpen(false)}
                aria-label="Close search"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[65vh] overflow-y-auto p-4 space-y-4 text-xs">
              <div>
                <div className="px-2 text-[11px] font-semibold text-slate-400 mb-1.5">
                  Quick Navigation & Actions
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCommandOpen(false);
                      onOpenQuickModal('add_prospect');
                    }}
                    className="text-left px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold text-slate-800"
                  >
                    + Add Prospect
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCommandOpen(false);
                      onSelectSection('reports');
                    }}
                    className="text-left px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold text-slate-800"
                  >
                    Open Intelligence Reports
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCommandOpen(false);
                      onSelectSection('followups');
                    }}
                    className="text-left px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold text-rose-700"
                  >
                    View Overdue Follow-ups ({overdueCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCommandOpen(false);
                      onOpenPublicEquipment('EQ-PLATE-95');
                    }}
                    className="text-left px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold text-slate-800"
                  >
                    Public Plate Compactor Page
                  </button>
                </div>
              </div>

              {searchResults.oppMatches.length > 0 && (
                <div>
                  <div className="px-2 text-[11px] font-semibold text-slate-400 mb-1">
                    Enquiries & Opportunities
                  </div>
                  <div className="space-y-1">
                    {searchResults.oppMatches.map((opp) => (
                      <button
                        key={opp.id}
                        type="button"
                        onClick={() => {
                          setCommandOpen(false);
                          onSelectOpportunity(opp.id);
                        }}
                        className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-100 flex items-center justify-between gap-2"
                      >
                        <span className="truncate">
                          <span className="font-mono text-slate-500 mr-2">{opp.refCode}</span>
                          <span className="font-semibold text-slate-900">{opp.companyName}</span>
                        </span>
                        <span className="text-slate-500 shrink-0">{opp.stage}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {searchResults.cmpMatches.length > 0 && (
                <div>
                  <div className="px-2 text-[11px] font-semibold text-slate-400 mb-1">
                    Campaigns
                  </div>
                  <div className="space-y-1">
                    {searchResults.cmpMatches.map((cmp) => (
                      <button
                        key={cmp.id}
                        type="button"
                        onClick={() => {
                          setCommandOpen(false);
                          onSelectSection('campaigns');
                        }}
                        className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-100 flex items-center justify-between gap-2"
                      >
                        <span className="truncate font-semibold text-slate-900">
                          <span className="font-mono text-slate-500 mr-2">{cmp.code}</span>
                          {cmp.name}
                        </span>
                        <span className="text-slate-500 shrink-0">{cmp.integrationType}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {searchResults.prosMatches.length > 0 && (
                <div>
                  <div className="px-2 text-[11px] font-semibold text-slate-400 mb-1">
                    Prospects
                  </div>
                  <div className="space-y-1">
                    {searchResults.prosMatches.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setCommandOpen(false);
                          onSelectSection('prospects');
                        }}
                        className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-100 flex items-center justify-between gap-2"
                      >
                        <span className="truncate font-semibold text-slate-900">
                          {p.contactName} — {p.organisationName}
                        </span>
                        <span className="text-slate-500 shrink-0">{p.outreachStatus}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {searchResults.eqMatches.length > 0 && (
                <div>
                  <div className="px-2 text-[11px] font-semibold text-slate-400 mb-1">
                    Equipment Catalogue
                  </div>
                  <div className="space-y-1">
                    {searchResults.eqMatches.map((eq) => (
                      <button
                        key={eq.id}
                        type="button"
                        onClick={() => {
                          setCommandOpen(false);
                          onSelectSection('equipment');
                        }}
                        className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-100 flex items-center justify-between gap-2"
                      >
                        <span className="truncate font-semibold text-slate-900">
                          <span className="font-mono text-slate-500 mr-2">{eq.code}</span>
                          {eq.name}
                        </span>
                        <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
