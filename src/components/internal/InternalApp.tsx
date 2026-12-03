import React, { useMemo, useState } from 'react';
import { BarChart3, BookOpen, Boxes, Gauge, Inbox, Megaphone, Plus, Search, Settings2, Users } from 'lucide-react';
import { useStore } from '../../state/store';
import { InternalSection } from '../../domain/types';
import { Button, StageBadge, cx } from '../ui/primitives';
import { DialogHost, useDialogs } from './dialogs';
import { RevenueDeskView } from './RevenueDeskView';
import { BuyersView } from './BuyersView';
import { OpportunityRecordView } from './OpportunityRecordView';
import { MarketingView } from './MarketingView';
import { EquipmentAdminView } from './EquipmentAdminView';
import { IntelligenceView } from './IntelligenceView';
import { ResourcesView } from './ResourcesView';
import { TeamView } from './TeamView';
import { OverviewView } from './OverviewView';
import { stripDemo } from '../../lib/format';
import { BrandLogo } from '../shared/BrandLogo';

type NavItem = { id: InternalSection; label: string; icon: React.ReactNode; audience: string; group: string };
const NAV: NavItem[] = [
  { id: 'overview', group: 'Management', label: 'Management Overview', icon: <Gauge className="h-[18px] w-[18px]" />, audience: 'Buyer acquisition to confirmed sales' },
  { id: 'marketing', group: 'Buyer acquisition', label: 'Buyer Acquisition', icon: <Megaphone className="h-[18px] w-[18px]" />, audience: 'Targets, campaigns, buyer interest' },
  { id: 'desk', group: 'Sales management', label: 'Sales Priorities', icon: <Inbox className="h-[18px] w-[18px]" />, audience: 'What needs action today' },
  { id: 'buyers', group: 'Sales management', label: 'Buyers & Opportunities', icon: <Users className="h-[18px] w-[18px]" />, audience: 'Records, quotations, follow-ups' },
  { id: 'equipment', group: 'Equipment', label: 'Equipment & Enquiries', icon: <Boxes className="h-[18px] w-[18px]" />, audience: 'Demand and enquiries by model' },
  { id: 'intelligence', group: 'Intelligence', label: 'Commercial Intelligence', icon: <BarChart3 className="h-[18px] w-[18px]" />, audience: 'Source to sale reporting' },
];

const SectionTitle: Record<InternalSection, string> = {
  overview: 'Management Overview',
  desk: 'Sales Priorities',
  buyers: 'Buyers & Opportunities',
  opportunity_detail: 'Buyer record',
  marketing: 'Buyer Acquisition',
  equipment: 'Equipment & Enquiries',
  intelligence: 'Commercial Intelligence',
  resources: 'Resources',
  team: 'Team & settings',
};

const Body: React.FC = () => {
  const { nav, state, desk, goInternal, openOpportunity, currentStaffId, setCurrentStaffId } = useStore();
  const open = useDialogs();
  const [q, setQ] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const critical = desk.filter((d) => d.flags.some((f) => f.severity === 'critical')).length;
  const current = nav.section === 'opportunity_detail' ? 'buyers' : nav.section;
  const opp = nav.opportunityId ? state.opportunities.find((o) => o.id === nav.opportunityId) : undefined;

  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [];
    return state.opportunities
      .filter((o) => [o.companyName, o.contactName, o.refCode, o.equipmentName, o.city].join(' ').toLowerCase().includes(t))
      .slice(0, 7);
  }, [q, state.opportunities]);

  return (
    <div className="flex flex-1">
      <aside className="grain sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col bg-ink-900 text-white lg:flex">
        <div className="px-4 pb-5 pt-5">
          <button type="button" onClick={() => goInternal('overview')} className="block w-full" aria-label="Management Overview">
            <BrandLogo plate className="h-auto w-full max-w-[170px]" plateClassName="flex w-full justify-center px-3 py-2" />
          </button>
          <div className="mt-3 px-1 leading-tight">
            <div className="font-display text-[14px] font-bold leading-snug">Buyer Acquisition &amp; Sales Intelligence</div>
            <div className="mt-1 inline-flex rounded border border-dashed border-white/25 px-1.5 py-px text-[10.5px] font-medium text-white/65">Prototype · fictional data</div>
          </div>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3" aria-label="Workspace">
          {NAV.map((n, i) => {
            const active = current === n.id;
            const groupStart = n.group === 'Sales management' && NAV[i - 1]?.group !== n.group;
            const badge = n.id === 'desk' ? critical : n.id === 'buyers' ? desk.length : undefined;
            return (
              <React.Fragment key={n.id}>
              {groupStart && <div className="px-3 pb-1 pt-3 text-[10.5px] font-semibold uppercase tracking-wider text-ink-400">Sales management</div>}
              <button
                type="button"
                onClick={() => goInternal(n.id)}
                className={cx(
                  'group relative flex w-full items-center gap-3 rounded-control px-3 py-2.5 text-left transition-colors',
                  active ? 'bg-white/10 text-white' : 'text-ink-300 hover:bg-white/5 hover:text-white'
                )}
              >
                {active && <span className="absolute -left-3 top-2 bottom-2 w-[3px] rounded-r bg-accent" />}
                <span className={active ? 'text-[#f0a46b]' : ''}>{n.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-semibold">{n.label}</span>
                  <span className="block truncate text-[11px] text-ink-400">{n.audience}</span>
                </span>
                {badge !== undefined && badge > 0 && (
                  <span className={cx('num rounded-full px-1.5 text-[11px] font-bold', n.id === 'desk' ? 'bg-risk text-white' : 'bg-white/10 text-ink-200')}>{badge}</span>
                )}
              </button>
              </React.Fragment>
            );
          })}
        </nav>
        <div className="border-t border-white/10 px-3 py-3">
          <button
            type="button"
            onClick={() => goInternal('team')}
            className={cx('flex w-full items-center gap-3 rounded-control px-3 py-2 text-[13px] font-medium', current === 'team' ? 'bg-white/10 text-white' : 'text-ink-300 hover:text-white')}
          >
            <Settings2 className="h-4 w-4" /> Team & settings
          </button>
          <button
            type="button"
            onClick={() => goInternal('resources')}
            className={cx('flex w-full items-center gap-3 rounded-control px-3 py-2 text-[13px] font-medium', current === 'resources' ? 'bg-white/10 text-white' : 'text-ink-300 hover:text-white')}
          >
            <BookOpen className="h-4 w-4" /> Forms & guides
          </button>
          <label className="mt-2 block px-3 text-[11px] text-ink-400" htmlFor="working-as">
            Working as
          </label>
          <select
            id="working-as"
            value={currentStaffId}
            onChange={(e) => setCurrentStaffId(e.target.value)}
            className="mx-3 mt-1 w-[calc(100%-24px)] rounded-md border border-white/15 bg-ink-800 px-2 py-1.5 text-[13px] text-white"
          >
            {state.staff.map((s) => (
              <option key={s.id} value={s.id}>
                {stripDemo(s.name)} · {s.role}
              </option>
            ))}
          </select>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="sticky top-0 z-30 border-b border-line bg-paper/92 backdrop-blur">
          <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
            <button type="button" onClick={() => goInternal('overview')} className="shrink-0 lg:hidden" aria-label="Management Overview">
              <BrandLogo className="h-9 w-auto" alt="Nhaka Construction Supplies" />
            </button>
            <div className="hidden min-w-0 items-center gap-2 text-[13px] sm:flex">
              <span className="text-fg-3">Workspace</span>
              <span className="text-fg-3">/</span>
              <button type="button" onClick={() => goInternal(current === 'buyers' ? 'buyers' : current)} className="font-semibold text-fg">
                {SectionTitle[current]}
              </button>
              {nav.section === 'opportunity_detail' && opp && (
                <>
                  <span className="text-fg-3">/</span>
                  <span className="truncate font-mono text-[12px] text-fg-2">{opp.refCode}</span>
                </>
              )}
            </div>
            <div className="relative ml-auto w-full max-w-[300px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-3" />
              <label htmlFor="ws-search" className="sr-only">
                Find buyer or opportunity
              </label>
              <input
                id="ws-search"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setSearchOpen(true);
                }}
                onFocus={() => setSearchOpen(true)}
                onBlur={() => window.setTimeout(() => setSearchOpen(false), 150)}
                placeholder="Find buyer, company or ref…"
                className="field-input !h-9 !py-0 !pl-9 text-[13px]"
              />
              {searchOpen && results.length > 0 && (
                <div className="anim-rise absolute right-0 top-11 w-[380px] max-w-[90vw] overflow-hidden rounded-panel border border-line bg-surface shadow-[var(--shadow-float)]">
                  {results.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onMouseDown={() => {
                        openOpportunity(o.id);
                        setQ('');
                      }}
                      className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-paper"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13.5px] font-semibold">{stripDemo(o.companyName)}</div>
                        <div className="truncate text-[12px] text-fg-3">
                          <span className="font-mono">{o.refCode}</span> · {stripDemo(o.equipmentName)}
                        </div>
                      </div>
                      <StageBadge stage={o.stage} />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <Button variant="dark" size="sm" onClick={() => open({ kind: 'newEnquiry' })} icon={<Plus className="h-4 w-4" />}>
              <span className="hidden sm:inline">Add enquiry</span>
            </Button>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-2 [mask-image:linear-gradient(to_right,black_88%,transparent)] lg:hidden" aria-label="Workspace (mobile)">
            {NAV.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => goInternal(n.id)}
                className={cx('flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-semibold', current === n.id ? 'bg-ink-900 text-white' : 'bg-paper-2 text-fg-2')}
              >
                {n.label}
                {n.id === 'desk' && critical > 0 && <span className="num rounded-full bg-risk px-1 text-[10px] text-white">{critical}</span>}
              </button>
            ))}
          </nav>
        </div>

        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 pb-28 pt-7 sm:px-6 lg:px-8">
          {nav.section === 'overview' && <OverviewView />}
          {nav.section === 'desk' && <RevenueDeskView />}
          {nav.section === 'buyers' && <BuyersView />}
          {nav.section === 'opportunity_detail' && <OpportunityRecordView />}
          {nav.section === 'marketing' && <MarketingView />}
          {nav.section === 'equipment' && <EquipmentAdminView />}
          {nav.section === 'intelligence' && <IntelligenceView />}
          {nav.section === 'resources' && <ResourcesView />}
          {nav.section === 'team' && <TeamView />}
        </main>
      </div>
    </div>
  );
};

export const InternalApp: React.FC = () => (
  <DialogHost>
    <Body />
  </DialogHost>
);
