import React from 'react';
import { OpportunityStage, OutreachStatus, QuotationStatus } from '../../domain/types';

export const StageIndicator: React.FC<{ stage: OpportunityStage }> = ({ stage }) => {
  const toneMap: Record<OpportunityStage, string> = {
    'New Enquiry': 'bg-blue-50 text-blue-900 border-blue-200',
    Assigned: 'bg-slate-100 text-slate-800 border-slate-300',
    Qualified: 'bg-indigo-50 text-indigo-900 border-indigo-200',
    'Technical Assessment': 'bg-amber-50 text-amber-900 border-amber-200',
    'Quotation Issued': 'bg-sky-50 text-sky-900 border-sky-200',
    'Follow-up': 'bg-orange-50 text-orange-900 border-orange-200',
    Won: 'bg-emerald-50 text-emerald-900 border-emerald-200',
    Lost: 'bg-rose-50 text-rose-900 border-rose-200',
  };

  return (
    <span
      className={`inline-block px-2.5 py-0.5 text-xs font-semibold border rounded-md whitespace-nowrap shrink-0 ${toneMap[stage]}`}
    >
      {stage}
    </span>
  );
};

export const QuotationStatusLabel: React.FC<{ status: QuotationStatus }> = ({ status }) => {
  const toneMap: Record<QuotationStatus, string> = {
    Draft: 'bg-slate-100 text-slate-700 border-slate-300',
    Issued: 'bg-blue-50 text-blue-900 border-blue-200',
    Revised: 'bg-amber-50 text-amber-900 border-amber-200',
    Accepted: 'bg-emerald-50 text-emerald-900 border-emerald-200',
    Declined: 'bg-rose-50 text-rose-900 border-rose-200',
  };

  return (
    <span
      className={`inline-block px-2.5 py-0.5 text-xs font-semibold border rounded-md whitespace-nowrap shrink-0 ${toneMap[status]}`}
    >
      {status}
    </span>
  );
};

export const OutreachStatusLabel: React.FC<{ status: OutreachStatus }> = ({ status }) => {
  const toneMap: Record<OutreachStatus, string> = {
    Identified: 'text-slate-600',
    'Outreach Logged': 'text-blue-700',
    Responded: 'text-amber-700 font-semibold',
    'Enquiry Submitted': 'text-emerald-700 font-semibold',
  };

  return <span className={`text-xs font-medium whitespace-nowrap ${toneMap[status]}`}>{status}</span>;
};
