import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import {
  AttributionContext,
  Campaign,
  EquipmentItem,
  Opportunity,
  PublicRoute,
} from '../../domain/types';
import {
  EnquirySubmissionInput,
  ValidationErrors,
  validateEnquiryInput,
} from '../../domain/workflows';

interface StructuredEnquiryViewProps {
  equipment: EquipmentItem[];
  campaigns: Campaign[];
  initialEquipmentId?: string;
  initialSupplyPreference?: 'Purchase' | 'Hire Enquiry' | 'Special Order';
  activeAttribution: AttributionContext;
  onChangeAttribution: (attr: AttributionContext) => void;
  onSubmitEnquiry: (input: EnquirySubmissionInput) => Opportunity;
  onNavigate: (route: PublicRoute) => void;
}

export const StructuredEnquiryView: React.FC<StructuredEnquiryViewProps> = ({
  equipment,
  campaigns,
  initialEquipmentId,
  initialSupplyPreference,
  activeAttribution,
  onChangeAttribution,
  onSubmitEnquiry,
  onNavigate,
}) => {
  const [form, setForm] = useState<EnquirySubmissionInput>({
    companyName: '',
    contactName: '',
    role: '',
    email: '',
    phone: '',
    city: '',
    application: '',
    quantity: 1,
    supplyPreference: initialSupplyPreference ?? 'Purchase',
    requirements: '',
    equipmentId: initialEquipmentId ?? 'EQ-PLATE-95',
  });

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      equipmentId: initialEquipmentId ?? prev.equipmentId,
      supplyPreference: initialSupplyPreference ?? prev.supplyPreference,
    }));
  }, [initialEquipmentId, initialSupplyPreference]);

  const [errors, setErrors] = useState<ValidationErrors>({});

  const fillScenarioBuyer = () => {
    setForm({
      companyName: 'Mupfure Civil Works (Pvt) Ltd (Demo)',
      contactName: 'Tendai Mupfure (Demo)',
      role: 'Plant & Procurement Manager',
      email: 't.mupfure@demo-contractor.invalid',
      phone: '+263 77 000 0101',
      city: 'Harare (Msasa Industrial)',
      application: 'Road sub-base compaction and interlocking kerb bedding',
      quantity: 2,
      supplyPreference: 'Purchase',
      requirements:
        'Require 2 forward plate compactors (~95 kg class) with spare drive belts and pre-delivery workshop inspection.',
      equipmentId: 'EQ-PLATE-95',
    });
    setErrors({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateEnquiryInput(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    const created = onSubmitEnquiry(form);
    onNavigate({ page: 'confirmation', opportunityId: created.id });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <button
        type="button"
        onClick={() => onNavigate({ page: 'construction' })}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0A1628]"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Back to Equipment Catalogue</span>
      </button>

      <div className="mt-4 card-elevated rounded-2xl overflow-hidden">
        <div className="bg-[#0A1628] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-amber-400">
              Structured Equipment RFQ · Demonstration Intake
            </div>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-white">
              Request Technical Assessment & Quotation
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-300 max-w-xl">
              Every submission routes into Nhaka&apos;s Commercial Hub with campaign attribution and
              demand tracking preserved end-to-end.
            </p>
          </div>
          <button
            type="button"
            onClick={fillScenarioBuyer}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#0A1628] bg-amber-400 rounded-xl hover:bg-amber-300 whitespace-nowrap shrink-0 self-start sm:self-center shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Prefill Mupfure Demo Buyer</span>
          </button>
        </div>

        <div className="p-6 sm:p-8">
          {/* Preserved Acquisition Attribution Selector for Demo Testing */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-[#0A1628]">
                  Preserved Acquisition Source (Demo Attribution)
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  <span className="font-mono text-slate-900">{activeAttribution.campaignCode}</span>{' '}
                  · {activeAttribution.channel} · {activeAttribution.source}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="demo-campaign-switch" className="text-xs text-slate-600">
                  Simulate source:
                </label>
                <select
                  id="demo-campaign-switch"
                  value={activeAttribution.campaignId}
                  onChange={(e) => {
                    const cmp = campaigns.find((c) => c.id === e.target.value);
                    if (cmp) {
                      onChangeAttribution({
                        campaignId: cmp.id,
                        campaignCode: cmp.code,
                        campaignName: cmp.name,
                        channel: cmp.channel,
                        source: cmp.source,
                        arrivalMode: 'Simulated Campaign Link',
                      });
                    }
                  }}
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                >
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} ({c.source})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-6">
            {/* Equipment & Supply Selection */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-6">
                <label
                  htmlFor="enquiry-equipment"
                  className="block text-xs font-semibold text-slate-800 mb-1.5"
                >
                  Equipment Selection *
                </label>
                <select
                  id="enquiry-equipment"
                  value={form.equipmentId}
                  onChange={(e) => setForm({ ...form, equipmentId: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0A1628]"
                >
                  {equipment.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.code} — {item.name}
                    </option>
                  ))}
                </select>
                {errors.equipmentId && (
                  <p className="mt-1 text-xs text-rose-700">{errors.equipmentId}</p>
                )}
              </div>

              <div className="sm:col-span-3">
                <label
                  htmlFor="enquiry-supply"
                  className="block text-xs font-semibold text-slate-800 mb-1.5"
                >
                  Enquiry Type *
                </label>
                <select
                  id="enquiry-supply"
                  value={form.supplyPreference}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      supplyPreference: e.target.value as
                        | 'Purchase'
                        | 'Hire Enquiry'
                        | 'Special Order',
                    })
                  }
                  className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0A1628]"
                >
                  <option value="Purchase">Purchase</option>
                  <option value="Hire Enquiry">Hire Enquiry</option>
                  <option value="Special Order">Special Order</option>
                </select>
              </div>

              <div className="sm:col-span-3">
                <label
                  htmlFor="enquiry-qty"
                  className="block text-xs font-semibold text-slate-800 mb-1.5"
                >
                  Quantity (Units) *
                </label>
                <input
                  id="enquiry-qty"
                  type="number"
                  min={1}
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:border-[#0A1628]"
                />
                {errors.quantity && (
                  <p className="mt-1 text-xs text-rose-700">{errors.quantity}</p>
                )}
              </div>
            </div>

            {/* Buyer & Organisation */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200">
              <div>
                <label
                  htmlFor="enquiry-company"
                  className="block text-xs font-semibold text-slate-800 mb-1.5"
                >
                  Company / Organisation *
                </label>
                <input
                  id="enquiry-company"
                  type="text"
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  placeholder="e.g. Mupfure Civil Works (Pvt) Ltd"
                  className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0A1628]"
                />
                {errors.companyName && (
                  <p className="mt-1 text-xs text-rose-700">{errors.companyName}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="enquiry-contact"
                  className="block text-xs font-semibold text-slate-800 mb-1.5"
                >
                  Contact Person *
                </label>
                <input
                  id="enquiry-contact"
                  type="text"
                  value={form.contactName}
                  onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                  placeholder="Full name"
                  className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0A1628]"
                />
                {errors.contactName && (
                  <p className="mt-1 text-xs text-rose-700">{errors.contactName}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="enquiry-role"
                  className="block text-xs font-semibold text-slate-800 mb-1.5"
                >
                  Role / Title
                </label>
                <input
                  id="enquiry-role"
                  type="text"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  placeholder="e.g. Plant Manager, Site Engineer"
                  className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0A1628]"
                />
              </div>

              <div>
                <label
                  htmlFor="enquiry-city"
                  className="block text-xs font-semibold text-slate-800 mb-1.5"
                >
                  Site Location (City / Province) *
                </label>
                <input
                  id="enquiry-city"
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="e.g. Harare, Bulawayo, Mutare"
                  className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0A1628]"
                />
                {errors.city && <p className="mt-1 text-xs text-rose-700">{errors.city}</p>}
              </div>

              <div>
                <label
                  htmlFor="enquiry-email"
                  className="block text-xs font-semibold text-slate-800 mb-1.5"
                >
                  Business Email *
                </label>
                <input
                  id="enquiry-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="name@company.co.zw"
                  className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0A1628]"
                />
                {errors.email && <p className="mt-1 text-xs text-rose-700">{errors.email}</p>}
              </div>

              <div>
                <label
                  htmlFor="enquiry-phone"
                  className="block text-xs font-semibold text-slate-800 mb-1.5"
                >
                  Phone / Contact Number *
                </label>
                <input
                  id="enquiry-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+263 77 ..."
                  className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0A1628]"
                />
                {errors.phone && <p className="mt-1 text-xs text-rose-700">{errors.phone}</p>}
              </div>
            </div>

            {/* Site Application & Requirements */}
            <div className="space-y-4 pt-4 border-t border-slate-200">
              <div>
                <label
                  htmlFor="enquiry-application"
                  className="block text-xs font-semibold text-slate-800 mb-1.5"
                >
                  Intended Site Application *
                </label>
                <input
                  id="enquiry-application"
                  type="text"
                  value={form.application}
                  onChange={(e) => setForm({ ...form, application: e.target.value })}
                  placeholder="e.g. Sub-base roadworks compaction, trench backfill, paving"
                  className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0A1628]"
                />
                {errors.application && (
                  <p className="mt-1 text-xs text-rose-700">{errors.application}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="enquiry-requirements"
                  className="block text-xs font-semibold text-slate-800 mb-1.5"
                >
                  Technical Requirements & Timeline Notes
                </label>
                <textarea
                  id="enquiry-requirements"
                  rows={3}
                  value={form.requirements}
                  onChange={(e) => setForm({ ...form, requirements: e.target.value })}
                  placeholder="Specify fuel preference (petrol/diesel), lift depth, spares kit needs, or target delivery dates..."
                  className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0A1628]"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-xs text-slate-500">
                Demonstration mode only — no automated email or WhatsApp message is transmitted.
              </p>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#D97706] rounded-xl shadow-md hover:bg-[#B45309] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Submit Demonstration Enquiry</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

interface EnquiryConfirmationViewProps {
  opportunity: Opportunity;
  onInspectInWorkspace: (opportunityId: string) => void;
  onNavigate: (route: PublicRoute) => void;
}

export const EnquiryConfirmationView: React.FC<EnquiryConfirmationViewProps> = ({
  opportunity,
  onInspectInWorkspace,
  onNavigate,
}) => {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <div className="card-elevated rounded-2xl overflow-hidden">
        <div className="bg-[#0A1628] text-white p-6 sm:p-8 flex items-start gap-3.5">
          <CheckCircle2
            className="w-7 h-7 text-emerald-400 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <div className="text-xs font-semibold text-emerald-400">
              Demonstration Enquiry Recorded
            </div>
            <h1 className="mt-1 text-2xl font-extrabold text-white">
              Enquiry {opportunity.refCode} Routed for Technical Review
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
              Your structured RFQ is now live inside Nhaka&apos;s internal sales workspace with
              full acquisition attribution and demand signals attached.
            </p>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <div className="border border-slate-200 rounded-xl bg-slate-50 p-5 text-xs space-y-3">
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Enquiry Reference</span>
              <span className="font-mono font-bold text-[#0A1628]">{opportunity.refCode}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Buyer Organisation</span>
              <span className="font-semibold text-slate-900">{opportunity.companyName}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Equipment Requested</span>
              <span className="font-semibold text-slate-900">
                {opportunity.equipmentName} (Qty {opportunity.quantity})
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Supply Pathway</span>
              <span className="font-semibold text-slate-900">{opportunity.supplyPreference}</span>
            </div>
            <div className="flex justify-between gap-4 pt-3 border-t border-slate-200">
              <span className="text-slate-500">Preserved Attribution Source</span>
              <span className="font-semibold text-[#D97706]">
                {opportunity.attribution.campaignCode} · {opportunity.attribution.source}
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'construction' })}
              className="px-4 py-2.5 text-xs font-semibold text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50"
            >
              Return to Construction Catalogue
            </button>

            <button
              type="button"
              onClick={() => onInspectInWorkspace(opportunity.id)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#D97706] rounded-xl shadow-md hover:bg-[#B45309]"
            >
              <span>Inspect This Record in Commercial Hub</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
