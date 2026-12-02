import React, { useState } from 'react';
import { ArrowRight, Plus, ExternalLink } from 'lucide-react';
import {
  Campaign,
  IntegrationType,
  Prospect,
  SystemState,
} from '../../domain/types';
import { IntelligenceReport } from '../../domain/intelligence';
import { AddCampaignInput, AddProspectInput } from '../../domain/workflows';
import { OutreachStatusLabel } from '../shared/StatusLabel';

interface AcquisitionViewsProps {
  mode: 'acquisition' | 'campaigns' | 'prospects';
  state: SystemState;
  report: IntelligenceReport;
  onSimulateCampaignArrival: (campaignId: string, prospectId?: string) => void;
  onAddCampaign: (input: AddCampaignInput) => void;
  onAddProspect: (input: AddProspectInput) => void;
  onLogOutreach: (
    prospectId: string,
    nextStatus: Prospect['outreachStatus'],
    note: string
  ) => void;
  onSelectOpportunity: (opportunityId: string) => void;
}

export const AcquisitionViews: React.FC<AcquisitionViewsProps> = ({
  mode,
  state,
  report,
  onSimulateCampaignArrival,
  onAddCampaign,
  onAddProspect,
  onLogOutreach,
  onSelectOpportunity,
}) => {
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(
    state.campaigns[0]?.id ?? 'CMP-DEMO-01'
  );
  const [showCampaignForm, setShowCampaignForm] = useState(false);
  const [campaignForm, setCampaignForm] = useState<AddCampaignInput>({
    name: '',
    targetAudience: '',
    purpose: '',
    channel: 'Manual Direct Outreach',
    source: 'Manual Sales Prospecting',
    integrationType: 'Manual Record',
    notes: '',
  });

  const [showProspectForm, setShowProspectForm] = useState(false);
  const [prospectForm, setProspectForm] = useState<AddProspectInput>({
    organisationName: '',
    contactName: '',
    role: '',
    email: '',
    phone: '',
    city: '',
    campaignId: state.campaigns[0]?.id ?? 'CMP-DEMO-01',
    notes: '',
  });
  const [outreachNotes, setOutreachNotes] = useState<Record<string, string>>({});

  const selectedCampaign: Campaign | undefined =
    state.campaigns.find((c) => c.id === selectedCampaignId) ?? state.campaigns[0];

  const handleCreateCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!campaignForm.name.trim() || !campaignForm.targetAudience.trim()) return;
    onAddCampaign(campaignForm);
    setCampaignForm({
      name: '',
      targetAudience: '',
      purpose: '',
      channel: 'Manual Direct Outreach',
      source: 'Manual Sales Prospecting',
      integrationType: 'Manual Record',
      notes: '',
    });
    setShowCampaignForm(false);
  };

  const handleCreateProspect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prospectForm.organisationName.trim() || !prospectForm.contactName.trim()) return;
    onAddProspect(prospectForm);
    setProspectForm({
      organisationName: '',
      contactName: '',
      role: '',
      email: '',
      phone: '',
      city: '',
      campaignId: state.campaigns[0]?.id ?? 'CMP-DEMO-01',
      notes: '',
    });
    setShowProspectForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2">
        <div>
          <div className="text-xs font-semibold text-[#D97706]">
            Buyer Acquisition Workspace · Manual & Simulated Activity Only
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0A1628]">
            {mode === 'acquisition'
              ? 'Buyer Acquisition & Enquiry Attribution'
              : mode === 'campaigns'
              ? 'Acquisition Campaigns & Channel ROI'
              : 'Target Organisations & Prospect Outreach'}
          </h1>
          <p className="mt-1 text-xs text-slate-600 max-w-2xl">
            No external ad accounts, Google, LinkedIn, email, or WhatsApp connectors are active in
            this prototype. All channels distinguish clearly between Manual Records, Simulated
            Activity, and Future Integration pathways.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowProspectForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-300 bg-white text-slate-800 rounded-xl hover:bg-slate-50"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Prospect</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCampaignForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#D97706] rounded-xl shadow-sm hover:bg-[#B45309]"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New Demo Campaign</span>
          </button>
        </div>
      </div>

      {/* Inline Add Campaign Form */}
      {showCampaignForm && (
        <form
          onSubmit={handleCreateCampaign}
          className="card-elevated rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0A1628]">
              Create Demonstration Acquisition Campaign
            </h2>
            <button
              type="button"
              onClick={() => setShowCampaignForm(false)}
              className="text-xs text-slate-500 hover:text-slate-900"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Campaign Name *</label>
              <input
                type="text"
                required
                value={campaignForm.name}
                onChange={(e) => setCampaignForm({ ...campaignForm, name: e.target.value })}
                placeholder="e.g. Manicaland Paving Fleet Outreach (Demo)"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Target Audience *</label>
              <input
                type="text"
                required
                value={campaignForm.targetAudience}
                onChange={(e) =>
                  setCampaignForm({ ...campaignForm, targetAudience: e.target.value })
                }
                placeholder="Civil contractors & municipal road teams"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Channel</label>
              <input
                type="text"
                value={campaignForm.channel}
                onChange={(e) => setCampaignForm({ ...campaignForm, channel: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Record Type</label>
              <select
                value={campaignForm.integrationType}
                onChange={(e) =>
                  setCampaignForm({
                    ...campaignForm,
                    integrationType: e.target.value as IntegrationType,
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="Manual Record">Manual Record</option>
                <option value="Simulated Activity">Simulated Activity</option>
                <option value="Future Integration">Future Integration</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold bg-[#0A1628] text-white rounded-lg"
            >
              Save Campaign
            </button>
          </div>
        </form>
      )}

      {/* Inline Add Prospect Form */}
      {showProspectForm && (
        <form
          onSubmit={handleCreateProspect}
          className="card-elevated rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0A1628]">
              Add Target Buyer Prospect (Manual Record)
            </h2>
            <button
              type="button"
              onClick={() => setShowProspectForm(false)}
              className="text-xs text-slate-500 hover:text-slate-900"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Organisation *</label>
              <input
                type="text"
                required
                value={prospectForm.organisationName}
                onChange={(e) =>
                  setProspectForm({ ...prospectForm, organisationName: e.target.value })
                }
                placeholder="Contractor name"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Contact Name *</label>
              <input
                type="text"
                required
                value={prospectForm.contactName}
                onChange={(e) =>
                  setProspectForm({ ...prospectForm, contactName: e.target.value })
                }
                placeholder="Buyer contact"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Role</label>
              <input
                type="text"
                value={prospectForm.role}
                onChange={(e) => setProspectForm({ ...prospectForm, role: e.target.value })}
                placeholder="Plant Manager"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">City</label>
              <input
                type="text"
                value={prospectForm.city}
                onChange={(e) => setProspectForm({ ...prospectForm, city: e.target.value })}
                placeholder="Harare"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={prospectForm.email}
                onChange={(e) => setProspectForm({ ...prospectForm, email: e.target.value })}
                placeholder="buyer@demo.invalid"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Attributed Campaign</label>
              <select
                value={prospectForm.campaignId}
                onChange={(e) => setProspectForm({ ...prospectForm, campaignId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {state.campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.source}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold bg-[#0A1628] text-white rounded-lg"
            >
              Add Prospect Record
            </button>
          </div>
        </form>
      )}

      {/* Acquisition Overview Summary & Attribution Table */}
      {(mode === 'acquisition' || mode === 'campaigns') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Campaigns List */}
          <div className="lg:col-span-7 card-elevated rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0A1628]">
                Campaign Attribution & Progression
              </h2>
              <span className="text-xs text-slate-500 tabular-nums">
                {state.campaigns.length} campaigns
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                    <th className="py-2.5 px-4 font-semibold">Campaign</th>
                    <th className="py-2.5 px-3 font-semibold">Integration Mode</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Prospects</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Enquiries</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.campaigns.map((cmp) => {
                    const metrics = report.enquiriesByCampaign.find(
                      (m) => m.campaignId === cmp.id
                    );
                    const isSelected = selectedCampaign?.id === cmp.id;
                    return (
                      <tr
                        key={cmp.id}
                        className={isSelected ? 'bg-amber-50/50' : 'hover:bg-slate-50'}
                      >
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => setSelectedCampaignId(cmp.id)}
                            className="text-left"
                          >
                            <div className="font-mono text-[11px] text-slate-500">{cmp.code}</div>
                            <div className="font-semibold text-[#0A1628]">{cmp.name}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5">{cmp.channel}</div>
                          </button>
                        </td>
                        <td className="py-3 px-3 text-slate-700 font-medium">
                          {cmp.integrationType}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums">
                          {metrics?.prospectsCount ?? 0}
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-[#0A1628] tabular-nums">
                          {metrics?.enquiriesCount ?? 0}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              onSimulateCampaignArrival(
                                cmp.id,
                                cmp.id === 'CMP-DEMO-01' ? 'PROS-001' : undefined
                              )
                            }
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#D97706] hover:text-[#B45309] whitespace-nowrap"
                          >
                            <span>Simulate Arrival</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Campaign Detail Panel */}
          {selectedCampaign && (
            <div className="lg:col-span-5 card-elevated rounded-2xl p-6 space-y-4">
              <div className="border-b border-slate-200/80 pb-3">
                <div className="text-xs font-mono text-slate-500">
                  {selectedCampaign.code} · {selectedCampaign.status}
                </div>
                <h3 className="text-base font-bold text-[#0A1628] mt-1">
                  {selectedCampaign.name}
                </h3>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-slate-500 block">Target Audience</span>
                  <span className="font-semibold text-slate-900">
                    {selectedCampaign.targetAudience}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Campaign Purpose</span>
                  <span className="text-slate-800">{selectedCampaign.purpose}</span>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <span className="text-slate-500 block">Channel</span>
                    <span className="font-semibold text-slate-900">{selectedCampaign.channel}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">System Status</span>
                    <span className="font-semibold text-[#D97706]">
                      {selectedCampaign.integrationType}
                    </span>
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 block">Operational Notes</span>
                  <span className="text-slate-700 leading-relaxed">{selectedCampaign.notes}</span>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200/80 flex items-center justify-between gap-3">
                <div className="text-xs text-slate-500 tabular-nums">
                  Outreach touches: <strong className="text-[#0A1628]">{selectedCampaign.outreachTouches}</strong>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onSimulateCampaignArrival(
                      selectedCampaign.id,
                      selectedCampaign.id === 'CMP-DEMO-01' ? 'PROS-001' : undefined
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#D97706] rounded-xl hover:bg-[#B45309]"
                >
                  <span>Test Buyer Arrival Link</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Target Organisations & Prospect Progression Table */}
      {(mode === 'acquisition' || mode === 'prospects') && (
        <div className="space-y-6">
          <div className="card-elevated rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#0A1628]">
                  Prospect Records & Prospect-to-Enquiry Progression
                </h2>
                <p className="text-xs text-slate-500">
                  Log manual outreach updates or simulate buyer arrival into equipment discovery
                </p>
              </div>
              <span className="text-xs text-slate-500 tabular-nums">
                {state.prospects.length} prospects
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                    <th className="py-2.5 px-4 font-semibold">Contact & Organisation</th>
                    <th className="py-2.5 px-3 font-semibold">Campaign Source</th>
                    <th className="py-2.5 px-3 font-semibold">Outreach Status</th>
                    <th className="py-2.5 px-3 font-semibold">Linked Enquiries</th>
                    <th className="py-2.5 px-4 font-semibold">Log Activity / Simulate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.prospects.map((pros) => (
                    <tr key={pros.id} className="align-top hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="font-bold text-[#0A1628]">{pros.contactName}</div>
                        <div className="text-slate-700">{pros.organisationName}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {pros.role} · {pros.city}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-mono text-[11px] text-slate-800">{pros.campaignId}</div>
                        <div className="text-[11px] text-slate-500">{pros.channel}</div>
                      </td>
                      <td className="py-3 px-3">
                        <OutreachStatusLabel status={pros.outreachStatus} />
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5 tabular-nums">
                          Last: {pros.lastOutreachDate}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        {pros.linkedOpportunityIds.length === 0 ? (
                          <span className="text-slate-400">No enquiry yet</span>
                        ) : (
                          <div className="space-y-1">
                            {pros.linkedOpportunityIds.map((oppId) => (
                              <button
                                key={oppId}
                                type="button"
                                onClick={() => onSelectOpportunity(oppId)}
                                className="block font-mono text-[11px] font-bold text-[#D97706] hover:underline"
                              >
                                {oppId} →
                              </button>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            aria-label={`Outreach note for ${pros.contactName}`}
                            value={outreachNotes[pros.id] ?? ''}
                            onChange={(e) =>
                              setOutreachNotes({ ...outreachNotes, [pros.id]: e.target.value })
                            }
                            placeholder="Outreach note..."
                            className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg w-36"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              onLogOutreach(
                                pros.id,
                                pros.outreachStatus === 'Identified'
                                  ? 'Outreach Logged'
                                  : 'Responded',
                                outreachNotes[pros.id] ?? 'Manual follow-up logged'
                              );
                              setOutreachNotes({ ...outreachNotes, [pros.id]: '' });
                            }}
                            className="px-2.5 py-1 text-xs font-semibold border border-slate-300 bg-white rounded-lg hover:bg-slate-100"
                          >
                            Log Touch
                          </button>
                          <button
                            type="button"
                            onClick={() => onSimulateCampaignArrival(pros.campaignId, pros.id)}
                            className="px-2.5 py-1 text-xs font-semibold text-white bg-[#0A1628] rounded-lg hover:bg-[#11223D]"
                          >
                            Simulate Arrival
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Target Organisations Registry */}
          <div className="card-elevated rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0A1628]">
                Target Organisations Registry (Zimbabwe Construction Sector — Demo)
              </h2>
              <span className="text-xs text-slate-500 tabular-nums">
                {state.organisations.length} organisations
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                    <th className="py-2.5 px-4 font-semibold">Organisation</th>
                    <th className="py-2.5 px-3 font-semibold">Sector & Focus</th>
                    <th className="py-2.5 px-3 font-semibold">Location</th>
                    <th className="py-2.5 px-4 font-semibold">Target Priority</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.organisations.map((org) => (
                    <tr key={org.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-semibold text-[#0A1628]">{org.name}</td>
                      <td className="py-3 px-3 text-slate-700">
                        <div>{org.sector}</div>
                        <div className="text-[11px] text-slate-500">{org.fleetFocus}</div>
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        {org.city}, {org.province}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#D97706]">{org.priority}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
