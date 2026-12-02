import React from 'react';
import { ExternalLink, Menu, X } from 'lucide-react';
import { AttributionContext, PublicRoute } from '../../domain/types';
import { OFFICIAL_NHAKA_LINKS } from '../../domain/seedData';

interface PublicShellProps {
  route: PublicRoute;
  onNavigate: (route: PublicRoute) => void;
  onSwitchToInternal: () => void;
  activeAttribution: AttributionContext;
  children: React.ReactNode;
}

export const PublicShell: React.FC<PublicShellProps> = ({
  route,
  onNavigate,
  onSwitchToInternal,
  activeAttribution,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const navItems: Array<{ label: string; route: PublicRoute; active: boolean }> = [
    {
      label: 'Discovery',
      route: { page: 'discovery' },
      active: route.page === 'discovery',
    },
    {
      label: 'Construction',
      route: { page: 'construction' },
      active: route.page === 'construction' || route.page === 'product',
    },
    {
      label: 'Technical Desk',
      route: { page: 'contact' },
      active: route.page === 'contact',
    },
    {
      label: 'Enquire',
      route: { page: 'enquiry' },
      active: route.page === 'enquiry' || route.page === 'confirmation',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F5F7] text-slate-900">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-10 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-[0_1px_12px_rgba(10,22,40,0.04)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#discovery"
            onClick={(e) => {
              e.preventDefault();
              onNavigate({ page: 'discovery' });
            }}
            className="text-xl font-extrabold tracking-tight text-[#0A1628] whitespace-nowrap shrink-0 font-display"
          >
            Nhaka Equipment
          </a>

          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
            aria-label="Primary buyer navigation"
          >
            {navItems.map((item) => (
              <a
                key={item.label}
                href={`#${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.route);
                }}
                className={`whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
                  item.active
                    ? 'text-[#0A1628] border-[#D97706] font-semibold'
                    : 'border-transparent hover:text-[#0A1628] hover:border-slate-300'
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'enquiry', equipmentId: 'EQ-PLATE-95' })}
              className="hidden sm:inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-[#D97706] rounded-lg shadow-sm hover:bg-[#B45309] transition-colors whitespace-nowrap shrink-0"
            >
              Request Quote
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-2 text-slate-700 hover:text-slate-900 border border-slate-200 rounded-lg"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1.5">
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  onNavigate(item.route);
                  setMobileMenuOpen(false);
                }}
                className={`block w-full text-left px-3 py-2 text-sm rounded-lg ${
                  item.active
                    ? 'bg-amber-50 text-[#0A1628] font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                onNavigate({ page: 'enquiry', equipmentId: 'EQ-PLATE-95' });
                setMobileMenuOpen(false);
              }}
              className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-[#D97706] rounded-lg"
            >
              Request Quote
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-[#0A1628] text-slate-200 border-t border-slate-800 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-3 gap-10">
          <div>
            <h3 className="text-lg font-bold text-white font-display">
              Nhaka Construction Supplies (Pvt) Ltd
            </h3>
            <p className="text-xs text-slate-300 mt-2.5 leading-relaxed max-w-sm">
              Equipment Buyer Acquisition, Demand Tracking & Sales Intelligence Platform built to
              work alongside <span className="font-mono text-amber-300">nhaka.co.zw</span>.
            </p>
            <div className="mt-4 p-3 rounded-xl bg-[#11223D] border border-slate-700/70 text-xs text-slate-300 font-mono">
              Session Attribution: {activeAttribution.campaignCode} · {activeAttribution.source}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-amber-400 tracking-wide">
              Official Corporate Website
            </h4>
            <ul className="mt-3.5 space-y-2.5 text-xs">
              {OFFICIAL_NHAKA_LINKS.map((link) => (
                <li key={link.url}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors"
                  >
                    <span>{link.label}</span>
                    <ExternalLink className="w-3 h-3 text-slate-400" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-amber-400 tracking-wide">
              Commercial System Access
            </h4>
            <div className="mt-3.5 space-y-2.5 text-xs">
              <div>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'construction' })}
                  className="text-slate-300 hover:text-white transition-colors"
                >
                  Construction Equipment Pilot Catalogue
                </button>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'product', equipmentId: 'EQ-PLATE-95' })}
                  className="text-slate-300 hover:text-white transition-colors"
                >
                  Plate Compactor Demonstration Unit
                </button>
              </div>
              <div>
                <button
                  type="button"
                  onClick={onSwitchToInternal}
                  className="mt-2 inline-flex items-center px-4 py-2 bg-[#D97706] text-white font-semibold rounded-lg hover:bg-[#B45309] transition-colors"
                >
                  Open Internal Commercial Hub
                </button>
              </div>
            </div>
          </div>
        </div>
        <div className="border-t border-slate-800/80 px-4 sm:px-6 py-4 max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-400">
          <span>
            Interactive Demonstration · All model specifications, stock status & financial records
            are illustrative demo data.
          </span>
          <span>Harare · Bulawayo · Mutare · Midlands</span>
        </div>
      </footer>
    </div>
  );
};
