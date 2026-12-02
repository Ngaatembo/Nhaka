import React from 'react';
import { ExternalLink, Wrench, ClipboardCheck, ArrowRight } from 'lucide-react';
import { OFFICIAL_NHAKA_LINKS } from '../../domain/seedData';
import { PublicRoute } from '../../domain/types';
import { SafeImage } from '../shared/SafeImage';

interface ContactTechViewProps {
  onNavigate: (route: PublicRoute) => void;
}

export const ContactTechView: React.FC<ContactTechViewProps> = ({ onNavigate }) => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="bg-[#0A1628] text-white rounded-2xl p-6 sm:p-8 bg-industrial-grid shadow-xl">
        <div className="text-xs font-semibold text-amber-400">
          Nhaka Technical Desk & Official Corporate Channels
        </div>
        <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-white">
          Technical Assistance, Spares Readiness & Official Contacts
        </h1>
        <p className="mt-2 text-sm text-slate-300 max-w-2xl leading-relaxed">
          This system complements Nhaka Construction Supplies&apos; live corporate website. Use the
          official links below for real corporate communication, or test our structured technical
          intake to experience how field requests flow to sales specialists.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 card-elevated rounded-2xl overflow-hidden flex flex-col">
          <div className="aspect-[16/9] bg-slate-100 border-b border-slate-200">
            <SafeImage
              src="/src/assets/images/tech_assistance_workshop_1796237894427.jpg"
              alt="Nhaka technical assistance and spares inspection bay"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-6 flex-1 space-y-5">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-amber-50 text-[#D97706] shrink-0">
                <Wrench className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0A1628]">
                  Application Matching & Technical Assessment
                </h2>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  Before issuing a formal quotation, Nhaka specialists verify soil compaction
                  depth, power source preferences, site terrain, and hire vs. purchase suitability.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 pt-4 border-t border-slate-100">
              <div className="p-2 rounded-lg bg-blue-50 text-[#2563EB] shrink-0">
                <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0A1628]">
                  Spare Parts & Special Orders
                </h2>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  Enquiries can specify routine consumables, special-order machinery lead times, or
                  after-sales workshop support requirements directly in the structured intake form.
                </p>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'enquiry', equipmentId: 'EQ-PLATE-95' })}
                className="inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold text-white bg-[#D97706] rounded-xl shadow-sm hover:bg-[#B45309] transition-colors"
              >
                <span>Open Structured Technical Enquiry</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 card-elevated rounded-2xl p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#0A1628]">
              Official Nhaka Corporate Links
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Direct links to Nhaka Construction Supplies (Pvt) Ltd&apos;s live public website.
            </p>

            <div className="mt-5 divide-y divide-slate-200 border-t border-b border-slate-200">
              {OFFICIAL_NHAKA_LINKS.map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="py-3.5 flex items-center justify-between gap-4 group"
                >
                  <div>
                    <div className="text-sm font-bold text-slate-900 group-hover:text-[#D97706] transition-colors">
                      {link.label}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">{link.description}</div>
                  </div>
                  <ExternalLink
                    className="w-4 h-4 text-slate-400 group-hover:text-[#D97706] shrink-0"
                    aria-hidden="true"
                  />
                </a>
              ))}
            </div>
          </div>

          <div className="mt-6 bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-600 leading-relaxed">
            <span className="font-bold text-[#0A1628]">Transparency Notice:</span> No fake branch
            addresses, phone numbers, or live email/WhatsApp connectors are fabricated in this
            prototype. Real corporate contact details reside on{' '}
            <span className="font-mono text-slate-900">nhaka.co.zw/contact-us/</span>.
          </div>
        </div>
      </div>
    </div>
  );
};
