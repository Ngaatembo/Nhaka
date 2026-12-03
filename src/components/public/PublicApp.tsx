import React from 'react';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { useStore } from '../../state/store';
import { OFFICIAL_NHAKA_LINKS } from '../../domain/seedData';
import { Button, DemoTag, cx } from '../ui/primitives';
import { CatalogueView } from './CatalogueView';
import { ProductView } from './ProductView';
import { EnquiryView, ConfirmationView } from './EnquiryView';
import { ContactView } from './ContactView';
import { BrandLogo } from '../shared/BrandLogo';

export const PublicApp: React.FC = () => {
  const { nav, goPublic, state } = useStore();
  const route = nav.publicRoute;
  const active = (p: string) =>
    route.page === p || (p === 'construction' && route.page === 'product');

  const links: Array<{ label: string; page: 'discovery' | 'construction' | 'contact' }> = [
    { label: 'Overview', page: 'discovery' },
    { label: 'Equipment', page: 'construction' },
    { label: 'Technical help', page: 'contact' },
  ];

  return (
    <div className="flex flex-1 flex-col bg-paper">
      <header className="sticky top-0 z-30 border-b border-line bg-paper">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
          <button type="button" onClick={() => goPublic({ page: 'discovery' })} className="flex shrink-0 items-center" aria-label="Nhaka Equipment home">
            <BrandLogo className="h-11 w-auto sm:h-12" alt="Nhaka Construction Supplies" />
          </button>
          <span className="hidden xl:inline-flex"><DemoTag>Prototype · fictional products</DemoTag></span>
          <nav className="hidden flex-1 items-center gap-1 md:flex" aria-label="Buyer navigation">
            {links.map((l) => (
              <button
                key={l.page}
                type="button"
                onClick={() => goPublic({ page: l.page })}
                className={cx(
                  'rounded-control px-3 py-2 text-[14px] font-semibold transition-colors',
                  active(l.page) ? 'text-fg bg-paper-2' : 'text-fg-2 hover:text-fg'
                )}
              >
                {l.label}
              </button>
            ))}
          </nav>
          <a
            href="https://nhaka.co.zw/"
            target="_blank"
            rel="noreferrer"
            className="ml-auto hidden items-center gap-1 text-[13px] font-medium text-fg-2 hover:text-fg lg:flex"
          >
            nhaka.co.zw <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <Button variant="primary" className="ml-auto lg:ml-0" onClick={() => goPublic({ page: 'enquiry' })}>
            Request a quote
          </Button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2 md:hidden" aria-label="Buyer navigation (mobile)">
          {links.map((l) => (
            <button
              key={l.page}
              type="button"
              onClick={() => goPublic({ page: l.page })}
              className={cx('rounded-full px-3 py-1.5 text-[13px] font-semibold', active(l.page) ? 'bg-ink-900 text-white' : 'bg-paper-2 text-fg-2')}
            >
              {l.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="flex-1">
        {(route.page === 'discovery' || route.page === 'construction') && <CatalogueView mode={route.page} />}
        {route.page === 'product' && <ProductView equipmentId={route.equipmentId} />}
        {route.page === 'enquiry' && <EnquiryView equipmentId={route.equipmentId} supplyPreference={route.supplyPreference} />}
        {route.page === 'confirmation' && <ConfirmationView opportunityId={route.opportunityId} />}
        {route.page === 'contact' && <ContactView />}
      </main>

      <footer className="grain mt-16 bg-ink-950 text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 pb-28 pt-12 sm:px-6 md:grid-cols-[1.3fr_1fr_1fr]">
          <div>
            <BrandLogo plate className="h-14 w-auto sm:h-16" plateClassName="px-3 py-2" />
            <p className="mt-4 max-w-sm text-[14px] leading-relaxed text-ink-300">
              This equipment enquiry experience works alongside the official Nhaka website. Product details shown here are illustrative demonstration records.
            </p>
          </div>
          <div>
            <div className="eyebrow mb-3 text-ink-400">Official website</div>
            <ul className="space-y-2 text-[14px]">
              {OFFICIAL_NHAKA_LINKS.map((l) => (
                <li key={l.url}>
                  <a href={l.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-ink-200 hover:text-white">
                    {l.label} <ArrowUpRight className="h-3 w-3" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="eyebrow mb-3 text-ink-400">Privacy</div>
            <p className="flex gap-2 text-[13px] leading-relaxed text-ink-300">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" aria-hidden="true" />
              <span>
                We record anonymous page interactions (such as which equipment is viewed) to improve this site. They are linked to you only if you submit an enquiry. No fingerprinting or third-party trackers.
                <span className="mt-1 block text-ink-400">Prototype: interactions stay in this browser. Session {state.activeSessionRef}.</span>
              </span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};
