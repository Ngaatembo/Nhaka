import React, { useState } from 'react';
import { ExternalLink, FileText, X } from 'lucide-react';
import { SystemState } from '../../domain/types';
import { INTERNAL_RESOURCE_PLACEHOLDERS, OFFICIAL_NHAKA_LINKS } from '../../domain/seedData';
import {
  AddProspectInput,
  CreateFollowUpInput,
  EnquirySubmissionInput,
  RecordQuotationInput,
} from '../../domain/workflows';
import { SafeImage } from '../shared/SafeImage';

export const InternalEquipmentView: React.FC<{
  state: SystemState;
  onOpenPublicProduct: (equipmentId: string) => void;
}> = ({ state, onOpenPublicProduct }) => {
  return (
    <div className="space-y-6">
      <div className="pb-2">
        <div className="text-xs font-semibold text-[#D97706]">
          Pilot Category: Construction Equipment · Expansion-Ready Schema
        </div>
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0A1628]">
          Internal Equipment Reference Catalogue
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {state.equipment.map((item) => {
          const eng = state.equipmentEngagement.find((e) => e.equipmentId === item.id);
          return (
            <div
              key={item.id}
              className="card-elevated rounded-2xl overflow-hidden flex flex-col sm:flex-row"
            >
              <div className="sm:w-48 aspect-[4/3] sm:aspect-auto bg-slate-100 shrink-0">
                <SafeImage
                  src={item.imageUrl}
                  alt={item.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between text-xs">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-slate-500">{item.code}</span>
                    {eng && (
                      <span className="font-mono font-semibold text-[#2563EB] tabular-nums">
                        {eng.views} views
                      </span>
                    )}
                  </div>
                  <div className="font-bold text-sm text-[#0A1628] mt-1">{item.name}</div>
                  <p className="text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                    {item.shortSummary}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-slate-500 font-medium">
                    {item.supplyModes.join(' / ')}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenPublicProduct(item.id)}
                    className="font-semibold text-[#D97706] hover:underline"
                  >
                    Open Public Page →
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const TeamSettingsView: React.FC<{ state: SystemState }> = ({ state }) => {
  return (
    <div className="space-y-6">
      <div className="pb-2">
        <div className="text-xs font-semibold text-[#D97706]">
          Demonstration Governance · Team & Resource Placeholders
        </div>
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0A1628]">
          Team Roster, Official Links & Internal Resources
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 card-elevated rounded-2xl p-6">
          <h2 className="text-base font-bold text-[#0A1628] pb-3 border-b border-slate-200/80">
            Sales & Technical Team (Fictional Demo Roster)
          </h2>
          <div className="mt-3 divide-y divide-slate-100 text-xs">
            {state.staff.map((member) => (
              <div key={member.id} className="py-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-[#0A1628]">{member.name}</div>
                  <div className="text-slate-600">{member.role}</div>
                </div>
                <div className="text-right text-slate-500">
                  <div className="font-medium text-slate-700">{member.territory}</div>
                  <div className="font-mono text-[11px]">{member.email}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 card-elevated rounded-2xl p-6">
          <h2 className="text-base font-bold text-[#0A1628] pb-3 border-b border-slate-200/80">
            Official Nhaka Website Links
          </h2>
          <div className="mt-3 divide-y divide-slate-100 text-xs">
            {OFFICIAL_NHAKA_LINKS.map((link) => (
              <a
                key={link.url}
                href={link.url}
                target="_blank"
                rel="noreferrer"
                className="py-3.5 flex items-center justify-between gap-3 group"
              >
                <div>
                  <div className="font-bold text-[#0A1628] group-hover:text-[#D97706]">
                    {link.label}
                  </div>
                  <div className="text-slate-500">{link.description}</div>
                </div>
                <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-[#D97706] shrink-0" />
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Internal Placeholders */}
      <div className="card-elevated rounded-2xl p-6">
        <h2 className="text-base font-bold text-[#0A1628] pb-3 border-b border-slate-200/80">
          Internal Brochures, Quotation Templates & Policy Placeholders
        </h2>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {INTERNAL_RESOURCE_PLACEHOLDERS.map((doc) => (
            <div key={doc.id} className="border border-slate-200 rounded-xl p-4 bg-slate-50/70">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#0A1628]">
                  <FileText className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
                  <span>{doc.title}</span>
                </span>
                <span className="font-mono text-[11px] font-semibold text-[#D97706]">
                  {doc.status}
                </span>
              </div>
              <div className="text-slate-500 mt-1">{doc.category}</div>
              <p className="text-slate-600 mt-1.5 leading-relaxed">{doc.note}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

interface QuickActionModalProps {
  modalType: 'add_prospect' | 'add_enquiry' | 'create_followup' | 'record_quotation' | null;
  state: SystemState;
  onClose: () => void;
  onAddProspect: (input: AddProspectInput) => void;
  onAddEnquiry: (input: EnquirySubmissionInput) => void;
  onCreateFollowUp: (input: CreateFollowUpInput) => void;
  onRecordQuotation: (input: RecordQuotationInput) => void;
}

export const QuickActionModal: React.FC<QuickActionModalProps> = ({
  modalType,
  state,
  onClose,
  onAddProspect,
  onAddEnquiry,
  onCreateFollowUp,
  onRecordQuotation,
}) => {
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [city, setCity] = useState('Harare');
  const [email, setEmail] = useState('buyer@demo.invalid');
  const [phone, setPhone] = useState('+263 77 000 0000');
  const [campaignId, setCampaignId] = useState(state.campaigns[0]?.id ?? 'CMP-DEMO-01');
  const [equipmentId, setEquipmentId] = useState(state.equipment[0]?.id ?? 'EQ-PLATE-95');
  const [application, setApplication] = useState('Roadworks sub-base compaction');
  const [quantity, setQuantity] = useState(1);

  const [opportunityId, setOpportunityId] = useState(state.opportunities[0]?.id ?? '');
  const [followTitle, setFollowTitle] = useState('');
  const [dueDate, setDueDate] = useState('2026-12-05');
  const [unitPriceUsd, setUnitPriceUsd] = useState(1900);

  if (!modalType) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h2 className="text-base font-bold text-[#0A1628]">
            {modalType === 'add_prospect'
              ? 'Quick Action: Add Prospect'
              : modalType === 'add_enquiry'
              ? 'Quick Action: Add Manual Enquiry'
              : modalType === 'create_followup'
              ? 'Quick Action: Create Follow-up'
              : 'Quick Action: Record Demonstration Quotation'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {(modalType === 'add_prospect' || modalType === 'add_enquiry') && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!companyName.trim() || !contactName.trim()) return;
              if (modalType === 'add_prospect') {
                onAddProspect({
                  organisationName: companyName,
                  contactName,
                  role: 'Procurement Contact',
                  email,
                  phone,
                  city,
                  campaignId,
                  notes: 'Added via Quick Action',
                });
              } else {
                onAddEnquiry({
                  companyName,
                  contactName,
                  role: 'Procurement Contact',
                  email,
                  phone,
                  city,
                  application,
                  quantity,
                  supplyPreference: 'Purchase',
                  requirements: 'Manual internal enquiry entry',
                  equipmentId,
                });
              }
              onClose();
            }}
            className="space-y-3 text-xs"
          >
            <div>
              <label className="block font-medium text-slate-700 mb-1">Company Name *</label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Contact Name *</label>
                <input
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            {modalType === 'add_prospect' ? (
              <div>
                <label className="block font-medium text-slate-700 mb-1">Campaign</label>
                <select
                  value={campaignId}
                  onChange={(e) => setCampaignId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {state.campaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.source}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block font-medium text-slate-700 mb-1">Equipment</label>
                  <select
                    value={equipmentId}
                    onChange={(e) => setEquipmentId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {state.equipment.map((eq) => (
                      <option key={eq.id} value={eq.id}>
                        {eq.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Qty</label>
                  <input
                    type="number"
                    min={1}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value) || 1)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="col-span-3">
                  <label className="block font-medium text-slate-700 mb-1">Application</label>
                  <input
                    type="text"
                    value={application}
                    onChange={(e) => setApplication(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 border border-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-[#D97706] text-white font-semibold rounded-lg"
              >
                Save Record
              </button>
            </div>
          </form>
        )}

        {(modalType === 'create_followup' || modalType === 'record_quotation') && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!opportunityId) return;
              if (modalType === 'create_followup') {
                if (!followTitle.trim()) return;
                onCreateFollowUp({
                  opportunityId,
                  title: followTitle,
                  type: 'Call',
                  dueDate,
                  assigneeId: state.staff[0].id,
                  notes: 'Created via Quick Action',
                });
              } else {
                const opp = state.opportunities.find((o) => o.id === opportunityId);
                onRecordQuotation({
                  opportunityId,
                  unitPriceUsd,
                  quantity: opp?.quantity ?? 1,
                  validUntil: '2026-12-24',
                  status: 'Issued',
                  notes: 'Recorded via Quick Action',
                });
              }
              onClose();
            }}
            className="space-y-3 text-xs"
          >
            <div>
              <label className="block font-medium text-slate-700 mb-1">Opportunity *</label>
              <select
                value={opportunityId}
                onChange={(e) => setOpportunityId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {state.opportunities.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.refCode} — {o.companyName}
                  </option>
                ))}
              </select>
            </div>

            {modalType === 'create_followup' ? (
              <>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Task Title *</label>
                  <input
                    type="text"
                    required
                    value={followTitle}
                    onChange={(e) => setFollowTitle(e.target.value)}
                    placeholder="Call procurement lead..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Due Date</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </>
            ) : (
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Unit Price (USD Demo)
                </label>
                <input
                  type="number"
                  min={1}
                  value={unitPriceUsd}
                  onChange={(e) => setUnitPriceUsd(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono tabular-nums"
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 border border-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-[#D97706] text-white font-semibold rounded-lg"
              >
                Confirm
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
