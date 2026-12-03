import React, { createContext, useContext, useMemo, useState } from 'react';
import { Copy, Check, MessageSquareText } from 'lucide-react';
import { useStore } from '../../state/store';
import {
  CommunicationChannel,
  CommunicationOutcome,
  FollowUpType,
  OutcomeCategory,
  PurchaseTimeline,
  QualificationStatus,
  QuotationStatus,
  SupplyPreference,
  TechnicalChecklist,
} from '../../domain/types';
import { addDays, detectMissingInformation } from '../../domain/workflows';
import { MESSAGE_TEMPLATES, fillTemplate } from '../../domain/templates';
import { openQuotationFor } from '../../domain/revenueDesk';
import { Button, Drawer, Field, Modal, Notice, cx } from '../ui/primitives';
import { stripDemo, usd } from '../../lib/format';
import { SPECIAL_ORDER_TERMS } from '../../domain/demoScenario';

export type DialogState =
  | { kind: 'log'; opportunityId?: string; prospectId?: string; templateId?: string }
  | { kind: 'nextAction'; opportunityId: string }
  | { kind: 'followUp'; opportunityId: string }
  | { kind: 'qualify'; opportunityId: string }
  | { kind: 'technical'; opportunityId: string }
  | { kind: 'quote'; opportunityId: string }
  | { kind: 'quoteResponse'; quotationId: string }
  | { kind: 'revise'; quotationId: string }
  | { kind: 'outcome'; opportunityId: string; outcome?: 'Won' | 'Lost' | 'Future' }
  | { kind: 'newEnquiry' };

const DialogCtx = createContext<(d: DialogState) => void>(() => undefined);
export const useDialogs = () => useContext(DialogCtx);

export const DialogHost: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [d, setD] = useState<DialogState | null>(null);
  const close = () => setD(null);
  return (
    <DialogCtx.Provider value={setD}>
      {children}
      {d?.kind === 'log' && <LogCommunicationDrawer {...d} onClose={close} />}
      {d?.kind === 'nextAction' && <NextActionModal opportunityId={d.opportunityId} onClose={close} />}
      {d?.kind === 'followUp' && <FollowUpModal opportunityId={d.opportunityId} onClose={close} />}
      {d?.kind === 'qualify' && <QualifyDrawer opportunityId={d.opportunityId} onClose={close} />}
      {d?.kind === 'technical' && <TechnicalDrawer opportunityId={d.opportunityId} onClose={close} />}
      {d?.kind === 'quote' && <QuoteModal opportunityId={d.opportunityId} onClose={close} />}
      {d?.kind === 'quoteResponse' && <QuoteResponseModal quotationId={d.quotationId} onClose={close} />}
      {d?.kind === 'revise' && <ReviseModal quotationId={d.quotationId} onClose={close} />}
      {d?.kind === 'outcome' && <OutcomeModal opportunityId={d.opportunityId} initial={d.outcome} onClose={close} />}
      {d?.kind === 'newEnquiry' && <NewEnquiryDrawer onClose={close} />}
    </DialogCtx.Provider>
  );
};

/* ------------------------------------------------------------------ */

export const StaffSelect: React.FC<{ value: string | null; onChange: (id: string) => void; id?: string; placeholder?: string; className?: string }> = ({
  value,
  onChange,
  id,
  placeholder = 'Choose owner…',
  className,
}) => {
  const { state } = useStore();
  return (
    <select id={id} value={value ?? ''} onChange={(e) => e.target.value && onChange(e.target.value)} className={cx('field-input', className)}>
      {!value && <option value="">{placeholder}</option>}
      {state.staff.map((s) => (
        <option key={s.id} value={s.id}>
          {stripDemo(s.name)} — {s.role}
        </option>
      ))}
    </select>
  );
};

const today = (iso: string) => iso.slice(0, 10);

/* ------------------------------- Log communication ------------------------------- */

const CHANNELS: CommunicationChannel[] = ['Phone', 'WhatsApp', 'Email', 'Meeting', 'Site Visit', 'Other'];
const OUTCOMES: CommunicationOutcome[] = [
  'Positive — moving forward',
  'Information requested',
  'Awaiting buyer decision',
  'No response',
  'Negative — not proceeding',
];

const LogCommunicationDrawer: React.FC<{ opportunityId?: string; prospectId?: string; templateId?: string; onClose: () => void }> = ({
  opportunityId: givenOppId,
  prospectId,
  templateId,
  onClose,
}) => {
  const { state, actions, currentStaffId } = useStore();
  const [pickedOppId, setPickedOppId] = useState<string>('');
  const opportunityId = givenOppId ?? (prospectId ? undefined : pickedOppId || undefined);
  const needsPick = !givenOppId && !prospectId;
  const opp = state.opportunities.find((o) => o.id === opportunityId);
  const pros = state.prospects.find((p) => p.id === prospectId);
  const [tplId, setTplId] = useState<string>(templateId ?? '');
  const tpl = MESSAGE_TEMPLATES.find((t) => t.id === tplId);
  const quote = opp ? openQuotationFor(state, opp.id) : null;
  const filled = useMemo(
    () =>
      tpl
        ? fillTemplate(tpl, {
            opportunity: opp,
            quotation: quote,
            staff: state.staff.find((s) => s.id === currentStaffId),
            contactName: pros?.contactName,
            company: pros?.organisationName,
          })
        : null,
    [tpl, opp, quote, state.staff, currentStaffId, pros]
  );
  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState({
    channel: (tpl?.channels[0] === 'Phone' ? 'Phone' : tpl?.channels[0] ?? 'Phone') as CommunicationChannel,
    direction: 'Outbound' as 'Outbound' | 'Inbound',
    summary: tpl ? `Sent "${tpl.title}" message` : '',
    customerResponse: '',
    outcome: 'Awaiting buyer decision' as CommunicationOutcome,
    nextAction: '',
    followUpDate: addDays(today(state.referenceNowIso), 2),
  });
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  const pickTemplate = (id: string) => {
    setTplId(id);
    const t = MESSAGE_TEMPLATES.find((x) => x.id === id);
    if (t) {
      setForm((f) => ({
        ...f,
        channel: t.channels[0] === 'Phone' ? 'Phone' : (t.channels[0] as CommunicationChannel),
        summary: f.summary && !f.summary.startsWith('Sent "') ? f.summary : `Sent "${t.title}" message`,
      }));
    }
  };

  const copy = async () => {
    if (!filled) return;
    try {
      await navigator.clipboard.writeText(`${filled.subject ? `${filled.subject}\n\n` : ''}${filled.body}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  };

  const contactName = opp?.contactName ?? pros?.contactName ?? '';
  const canSave = form.summary.trim().length > 0 && Boolean(opp || pros);
  const save = () => {
    actions.logCommunication({
      opportunityId,
      prospectId,
      staffId: currentStaffId,
      channel: form.channel,
      direction: form.direction,
      contactName,
      summary: form.summary,
      customerResponse: form.customerResponse,
      outcome: form.outcome,
      nextAction: form.nextAction,
      followUpDate: form.nextAction.trim() ? form.followUpDate : undefined,
      templateId: tplId || undefined,
    });
    onClose();
  };

  return (
    <Drawer
      open
      onClose={onClose}
      width={620}
      title="Record communication"
      subtitle={`${stripDemo(contactName)} · ${stripDemo(opp?.companyName ?? pros?.organisationName ?? '')}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" disabled={!canSave} onClick={save}>
            Save to history
          </Button>
        </>
      }
    >
      <Notice tone="neutral" className="mb-5">
        Manual record. Phone, WhatsApp and email are not connected — send the message from your usual app, then log it here.
      </Notice>

      {needsPick && (
        <Field label="Buyer / opportunity" className="mb-5">
          {(id) => (
            <select id={id} value={pickedOppId} onChange={(e) => setPickedOppId(e.target.value)} className="field-input">
              <option value="">Choose the buyer this conversation was with…</option>
              {state.opportunities
                .filter((o) => o.stage !== 'Won' && o.stage !== 'Lost')
                .map((o) => (
                  <option key={o.id} value={o.id}>
                    {stripDemo(o.companyName)} — {stripDemo(o.contactName)} ({o.refCode})
                  </option>
                ))}
            </select>
          )}
        </Field>
      )}

      <div className="mb-6">
        <div className="mb-2 flex items-center gap-2 text-[13px] font-semibold">
          <MessageSquareText className="h-4 w-4 text-fg-3" /> Message template <span className="font-normal text-fg-3">(optional)</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {MESSAGE_TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => pickTemplate(tplId === t.id ? '' : t.id)}
              className={cx(
                'rounded-full border px-2.5 py-1 text-[12.5px] font-medium',
                tplId === t.id ? 'border-ink-900 bg-ink-900 text-white' : 'border-line-strong bg-surface text-fg-2 hover:border-ink-400'
              )}
            >
              {t.title}
            </button>
          ))}
        </div>
        {filled && tpl && (
          <div className="mt-3 rounded-panel border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line px-3 py-2">
              <span className="text-[12px] text-fg-3">{tpl.useWhen}</span>
              <Button size="sm" variant="ghost" onClick={copy} icon={copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}>
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
            {filled.subject && <div className="border-b border-line px-3 py-2 text-[13px] font-semibold">{filled.subject}</div>}
            <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap px-3 py-3 font-sans text-[13px] leading-relaxed text-fg-2">{filled.body}</pre>
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Channel">
          {(id) => (
            <select id={id} value={form.channel} onChange={(e) => set('channel', e.target.value as CommunicationChannel)} className="field-input">
              {CHANNELS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Direction">
          {(id) => (
            <select id={id} value={form.direction} onChange={(e) => set('direction', e.target.value as 'Outbound' | 'Inbound')} className="field-input">
              <option value="Outbound">We contacted the buyer</option>
              <option value="Inbound">Buyer contacted us</option>
            </select>
          )}
        </Field>
        <Field label="What was discussed" className="sm:col-span-2">
          {(id) => <textarea id={id} value={form.summary} onChange={(e) => set('summary', e.target.value)} className="field-input" />}
        </Field>
        <Field label="Buyer's response" optional className="sm:col-span-2">
          {(id) => <textarea id={id} value={form.customerResponse} onChange={(e) => set('customerResponse', e.target.value)} className="field-input !min-h-[56px]" />}
        </Field>
        <Field label="Outcome" className="sm:col-span-2">
          {(id) => (
            <select id={id} value={form.outcome} onChange={(e) => set('outcome', e.target.value as CommunicationOutcome)} className="field-input">
              {OUTCOMES.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Next action" optional hint={opportunityId ? 'Creates a follow-up task and becomes the opportunity’s next action' : undefined}>
          {(id) => <input id={id} value={form.nextAction} onChange={(e) => set('nextAction', e.target.value)} className="field-input" placeholder="e.g. Call back for decision" />}
        </Field>
        <Field label="Follow-up date">
          {(id) => <input id={id} type="date" value={form.followUpDate} onChange={(e) => set('followUpDate', e.target.value)} className="field-input" disabled={!form.nextAction.trim()} />}
        </Field>
      </div>
    </Drawer>
  );
};

/* ------------------------------- Next action / Follow-up ------------------------------- */

const NextActionModal: React.FC<{ opportunityId: string; onClose: () => void }> = ({ opportunityId, onClose }) => {
  const { state, actions } = useStore();
  const opp = state.opportunities.find((o) => o.id === opportunityId)!;
  const [description, setDescription] = useState(opp.nextAction?.description ?? '');
  const [dueDate, setDueDate] = useState(opp.nextAction?.dueDate ?? addDays(today(state.referenceNowIso), 1));
  const [ownerId, setOwnerId] = useState<string | null>(opp.nextAction?.ownerId ?? opp.ownerId);
  const suggestions = ['Call buyer to confirm requirements', 'Request missing technical information', 'Prepare quotation', 'Follow up quotation', 'Confirm purchasing timeline'];
  return (
    <Modal
      open
      onClose={onClose}
      title="Set next action"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!description.trim() || !ownerId}
            onClick={() => {
              actions.setNextAction(opportunityId, { description, dueDate, ownerId });
              onClose();
            }}
          >
            Save next action
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="What needs to happen next?">
          {(id) => <input id={id} value={description} onChange={(e) => setDescription(e.target.value)} className="field-input" autoFocus />}
        </Field>
        <div className="flex flex-wrap gap-1.5">
          {suggestions.map((s) => (
            <button key={s} type="button" onClick={() => setDescription(s)} className="rounded-full bg-paper-2 px-2.5 py-1 text-[12px] text-fg-2 hover:bg-line">
              {s}
            </button>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Due">{(id) => <input id={id} type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="field-input" />}</Field>
          <Field label="Responsible">{(id) => <StaffSelect id={id} value={ownerId} onChange={setOwnerId} />}</Field>
        </div>
      </div>
    </Modal>
  );
};

const FU_TYPES: FollowUpType[] = ['Call', 'WhatsApp', 'Email', 'Meeting', 'Site Visit', 'Technical Sheet', 'Quote Review'];

const FollowUpModal: React.FC<{ opportunityId: string; onClose: () => void }> = ({ opportunityId, onClose }) => {
  const { state, actions } = useStore();
  const opp = state.opportunities.find((o) => o.id === opportunityId)!;
  const [title, setTitle] = useState('');
  const [type, setType] = useState<FollowUpType>('Call');
  const [dueDate, setDueDate] = useState(addDays(today(state.referenceNowIso), 2));
  const [assigneeId, setAssignee] = useState<string | null>(opp.ownerId);
  const [notes, setNotes] = useState('');
  return (
    <Modal
      open
      onClose={onClose}
      title="Schedule follow-up"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!title.trim() || !assigneeId}
            onClick={() => {
              actions.createFollowUp({ opportunityId, title, type, dueDate, assigneeId: assigneeId!, notes });
              onClose();
            }}
          >
            Schedule
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Follow-up" className="sm:col-span-2">
          {(id) => <input id={id} value={title} onChange={(e) => setTitle(e.target.value)} className="field-input" placeholder="e.g. Call for committee decision" autoFocus />}
        </Field>
        <Field label="Type">
          {(id) => (
            <select id={id} value={type} onChange={(e) => setType(e.target.value as FollowUpType)} className="field-input">
              {FU_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Due">{(id) => <input id={id} type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="field-input" />}</Field>
        <Field label="Assigned to" className="sm:col-span-2">
          {(id) => <StaffSelect id={id} value={assigneeId} onChange={setAssignee} />}
        </Field>
        <Field label="Notes" optional className="sm:col-span-2">
          {(id) => <textarea id={id} value={notes} onChange={(e) => setNotes(e.target.value)} className="field-input !min-h-[56px]" />}
        </Field>
      </div>
      <p className="mt-3 text-[12px] text-fg-3">The follow-up becomes this opportunity&apos;s next action.</p>
    </Modal>
  );
};

/* ------------------------------- Qualification ------------------------------- */

const TIMELINES: PurchaseTimeline[] = ['Immediately', 'Within 1 month', '1–3 months', '3–6 months', 'Over 6 months', 'Not yet known'];
const MISSING_OPTIONS = ['Purchasing timeline', 'Decision-making contact', 'Detailed technical requirements', 'Site application detail', 'Site soil / ground conditions', 'Delivery location', 'Budget confirmation'];

const QualifyDrawer: React.FC<{ opportunityId: string; onClose: () => void }> = ({ opportunityId, onClose }) => {
  const { state, actions } = useStore();
  const opp = state.opportunities.find((o) => o.id === opportunityId)!;
  const [status, setStatus] = useState<QualificationStatus>(opp.qualificationStatus === 'Pending Review' ? 'Qualified' : opp.qualificationStatus);
  const [notes, setNotes] = useState(opp.qualificationNotes);
  const [timeline, setTimeline] = useState<PurchaseTimeline>(opp.purchaseTimeline ?? 'Not yet known');
  const [decisionMaker, setDecisionMaker] = useState(opp.decisionMaker ?? '');
  const [budget, setBudget] = useState(opp.budgetExpectation ?? '');
  const [quantity, setQuantity] = useState(opp.quantity);
  const [application, setApplication] = useState(opp.application);
  const [estimate, setEstimate] = useState<string>(opp.estimatedValueUsd ? String(opp.estimatedValueUsd) : '');
  const [missing, setMissing] = useState<string[]>(
    opp.missingInformation ?? detectMissingInformation({ purchaseTimeline: opp.purchaseTimeline, application: opp.application, requirements: opp.requirements, decisionMaker: opp.decisionMaker })
  );
  const toggle = (m: string) => setMissing((x) => (x.includes(m) ? x.filter((y) => y !== m) : [...x, m]));

  return (
    <Drawer
      open
      onClose={onClose}
      width={600}
      title="Qualify enquiry"
      subtitle={`${opp.refCode} · ${stripDemo(opp.companyName)}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!notes.trim()}
            onClick={() => {
              actions.qualify(opportunityId, {
                status,
                notes,
                purchaseTimeline: timeline,
                decisionMaker: decisionMaker.trim() || undefined,
                budgetExpectation: budget.trim() || undefined,
                missingInformation: missing,
                estimatedValueUsd: estimate ? Number(estimate) : undefined,
                quantity,
                application,
              });
              onClose();
            }}
          >
            Save qualification
          </Button>
        </>
      }
    >
      <div className="mb-5">
        <div className="mb-2 text-[13px] font-semibold">Result</div>
        <div className="grid grid-cols-3 gap-2">
          {(['Qualified', 'Pending Review', 'Unqualified'] as QualificationStatus[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              className={cx(
                'rounded-control border px-3 py-2.5 text-left text-[13.5px] font-semibold',
                status === s ? (s === 'Qualified' ? 'border-pos bg-pos-soft text-pos' : s === 'Unqualified' ? 'border-risk bg-risk-soft text-risk' : 'border-warn bg-warn-soft text-warn') : 'border-line-strong bg-surface'
              )}
            >
              {s === 'Pending Review' ? 'Needs more info' : s}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Intended application" className="sm:col-span-2">
          {(id) => <input id={id} value={application} onChange={(e) => setApplication(e.target.value)} className="field-input" />}
        </Field>
        <Field label="Quantity">{(id) => <input id={id} type="number" min={1} value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} className="field-input num" />}</Field>
        <Field label="Purchasing timeline">
          {(id) => (
            <select id={id} value={timeline} onChange={(e) => setTimeline(e.target.value as PurchaseTimeline)} className="field-input">
              {TIMELINES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Decision-maker" optional hint="Name and role, if known">
          {(id) => <input id={id} value={decisionMaker} onChange={(e) => setDecisionMaker(e.target.value)} className="field-input" />}
        </Field>
        <Field label="Budget expectation" optional hint="Only if the buyer volunteered it">
          {(id) => <input id={id} value={budget} onChange={(e) => setBudget(e.target.value)} className="field-input" />}
        </Field>
        <Field label="Estimated value (USD)" optional hint="Your estimate. Shown as pipeline, never as revenue." className="sm:col-span-2">
          {(id) => <input id={id} type="number" min={0} value={estimate} onChange={(e) => setEstimate(e.target.value)} className="field-input num" />}
        </Field>
      </div>
      <div className="mt-5">
        <div className="mb-2 text-[13px] font-semibold">Missing information</div>
        <div className="flex flex-wrap gap-1.5">
          {MISSING_OPTIONS.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={missing.includes(m)}
              onClick={() => toggle(m)}
              className={cx('rounded-full border px-2.5 py-1 text-[12.5px]', missing.includes(m) ? 'border-warn bg-warn-soft font-semibold text-warn' : 'border-line-strong bg-surface text-fg-2')}
            >
              {m}
            </button>
          ))}
        </div>
      </div>
      <Field label="Qualification notes" className="mt-5">
        {(id) => <textarea id={id} value={notes} onChange={(e) => setNotes(e.target.value)} className="field-input" placeholder="Is there a real project, budget and need?" />}
      </Field>
      {status === 'Unqualified' && (
        <Notice tone="warn" className="mt-4">
          After saving, record the opportunity as Lost with reason “Not a qualified requirement” so it leaves the active pipeline.
        </Notice>
      )}
    </Drawer>
  );
};

/* ------------------------------- Technical ------------------------------- */

const CHECKS: Array<[keyof TechnicalChecklist, string, string]> = [
  ['siteTerrainReviewed', 'Site & ground conditions reviewed', 'Soil type, moisture, lift depth, access'],
  ['dutyCycleConfirmed', 'Duty cycle confirmed', 'Hours per day, project duration'],
  ['powertrainPreferenceConfirmed', 'Power / fuel preference confirmed', 'Petrol, diesel, electric start'],
  ['sparesAndServiceChecked', 'Spares & service discussed', 'Wear parts, service intervals, support location'],
];

const TechnicalDrawer: React.FC<{ opportunityId: string; onClose: () => void }> = ({ opportunityId, onClose }) => {
  const { state, actions } = useStore();
  const opp = state.opportunities.find((o) => o.id === opportunityId)!;
  const [checks, setChecks] = useState<TechnicalChecklist>(opp.technicalChecklist);
  const [notes, setNotes] = useState(opp.technicalAssessmentNotes);
  return (
    <Drawer
      open
      onClose={onClose}
      title="Technical assessment"
      subtitle={`${stripDemo(opp.equipmentName)} · ${opp.application}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              actions.saveTechnical(opportunityId, notes, checks);
              onClose();
            }}
          >
            Save assessment
          </Button>
        </>
      }
    >
      <div className="space-y-2">
        {CHECKS.map(([k, label, hint]) => (
          <label key={k} className={cx('flex cursor-pointer items-start gap-3 rounded-control border p-3', checks[k] ? 'border-pos/40 bg-pos-soft/50' : 'border-line bg-surface')}>
            <input type="checkbox" checked={checks[k]} onChange={(e) => setChecks((c) => ({ ...c, [k]: e.target.checked }))} className="mt-0.5 h-4 w-4 accent-[var(--color-pos)]" />
            <span>
              <span className="block text-[14px] font-semibold">{label}</span>
              <span className="block text-[12.5px] text-fg-3">{hint}</span>
            </span>
          </label>
        ))}
      </div>
      <Field label="Recommendation & notes" className="mt-5">
        {(id) => <textarea id={id} value={notes} onChange={(e) => setNotes(e.target.value)} className="field-input !min-h-[110px]" placeholder="Recommended configuration, accessories, risks" />}
      </Field>
      <p className="mt-3 text-[12px] text-fg-3">Working checklist — replace with Nhaka&apos;s approved technical assessment criteria.</p>
    </Drawer>
  );
};

/* ------------------------------- Quotations ------------------------------- */

const QuoteModal: React.FC<{ opportunityId: string; onClose: () => void }> = ({ opportunityId, onClose }) => {
  const { state, actions } = useStore();
  const opp = state.opportunities.find((o) => o.id === opportunityId)!;
  const [quoteRef, setRef] = useState('');
  const [unit, setUnit] = useState('');
  const [qty, setQty] = useState(opp.quantity);
  const [validUntil, setValid] = useState(addDays(today(state.referenceNowIso), 14));
  const [status, setStatus] = useState<'Draft' | 'Issued'>('Issued');
  // Nhaka's published special-order terms are pre-filled only when the buyer asked for a special order.
  const [notes, setNotes] = useState(opp.supplyPreference === 'Special Order' ? SPECIAL_ORDER_TERMS : '');
  const total = (Number(unit) || 0) * qty;
  return (
    <Modal
      open
      onClose={onClose}
      title="Record quotation"
      width={600}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!(Number(unit) > 0) || qty < 1}
            onClick={() => {
              actions.recordQuotation({ opportunityId, unitPriceUsd: Number(unit), quantity: qty, validUntil, status, notes, quoteRef: quoteRef || undefined, reviewStatus: status === 'Draft' ? 'Awaiting review' : 'Reviewed' });
              onClose();
            }}
          >
            {status === 'Draft' ? 'Save draft' : 'Record as issued'}
          </Button>
        </>
      }
    >
      <Notice tone="neutral" className="mb-4">
        Records a quotation prepared in Nhaka&apos;s usual quoting process. This system does not generate formal quotation documents, prices, tax or terms.
      </Notice>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Quotation reference" optional hint="Leave blank to auto-number">
          {(id) => <input id={id} value={quoteRef} onChange={(e) => setRef(e.target.value)} className="field-input font-mono" />}
        </Field>
        <Field label="Status">
          {(id) => (
            <select id={id} value={status} onChange={(e) => setStatus(e.target.value as 'Draft' | 'Issued')} className="field-input">
              <option value="Issued">Issued to buyer</option>
              <option value="Draft">Draft — awaiting internal review</option>
            </select>
          )}
        </Field>
        <Field label="Unit price (USD)">{(id) => <input id={id} type="number" min={0} value={unit} onChange={(e) => setUnit(e.target.value)} className="field-input num" />}</Field>
        <Field label="Quantity">{(id) => <input id={id} type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="field-input num" />}</Field>
        <Field label="Valid until">{(id) => <input id={id} type="date" value={validUntil} onChange={(e) => setValid(e.target.value)} className="field-input" />}</Field>
        <div className="flex flex-col justify-end">
          <div className="text-[12px] text-fg-3">Quotation value</div>
          <div className="num font-display text-[26px] font-bold">{usd(total)}</div>
        </div>
        <Field label="Notes" optional className="sm:col-span-2">
          {(id) => <textarea id={id} value={notes} onChange={(e) => setNotes(e.target.value)} className="field-input !min-h-[56px]" />}
        </Field>
      </div>
      {status === 'Issued' && <p className="mt-3 text-[12px] text-fg-3">A follow-up next action is set for 3 days after issue.</p>}
    </Modal>
  );
};

const QuoteResponseModal: React.FC<{ quotationId: string; onClose: () => void }> = ({ quotationId, onClose }) => {
  const { state, actions } = useStore();
  const q = state.quotations.find((x) => x.id === quotationId)!;
  const [status, setStatus] = useState<QuotationStatus>(q.status === 'Draft' ? 'Issued' : 'Accepted');
  const [response, setResponse] = useState('');
  const options: Array<{ s: QuotationStatus; label: string; tone: string }> =
    q.status === 'Draft'
      ? [{ s: 'Issued', label: 'Issue to buyer', tone: 'border-warn bg-warn-soft text-warn' }]
      : [
          { s: 'Accepted', label: 'Accepted', tone: 'border-pos bg-pos-soft text-pos' },
          { s: 'Revision Requested', label: 'Revision requested', tone: 'border-warn bg-warn-soft text-warn' },
          { s: 'Declined', label: 'Declined', tone: 'border-risk bg-risk-soft text-risk' },
          { s: 'Expired', label: 'Expired', tone: 'border-risk bg-risk-soft text-risk' },
        ];
  return (
    <Modal
      open
      onClose={onClose}
      title={q.status === 'Draft' ? `Issue ${q.quoteRef}` : `Buyer response to ${q.quoteRef}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              actions.updateQuotationStatus(quotationId, status, response);
              onClose();
            }}
          >
            Save
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-2">
        {options.map((o) => (
          <button
            key={o.s}
            type="button"
            onClick={() => setStatus(o.s)}
            className={cx('rounded-control border px-3 py-2.5 text-left text-[14px] font-semibold', status === o.s ? o.tone : 'border-line-strong bg-surface')}
          >
            {o.label}
          </button>
        ))}
      </div>
      {q.status !== 'Draft' && (
        <Field label="What did the buyer say?" optional className="mt-4">
          {(id) => <textarea id={id} value={response} onChange={(e) => setResponse(e.target.value)} className="field-input" />}
        </Field>
      )}
      {status === 'Accepted' && <p className="mt-3 text-[12.5px] text-fg-3">Acceptance is not yet a confirmed sale. Record the Won outcome with the confirmed value once the order is confirmed.</p>}
    </Modal>
  );
};

const ReviseModal: React.FC<{ quotationId: string; onClose: () => void }> = ({ quotationId, onClose }) => {
  const { state, actions } = useStore();
  const q = state.quotations.find((x) => x.id === quotationId)!;
  const [unit, setUnit] = useState(String(q.unitPriceUsd));
  const [qty, setQty] = useState(q.quantity);
  const [validUntil, setValid] = useState(addDays(today(state.referenceNowIso), 14));
  const [notes, setNotes] = useState('');
  return (
    <Modal
      open
      onClose={onClose}
      title={`Revise ${q.quoteRef} → v${q.version + 1}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!notes.trim()}
            onClick={() => {
              actions.reviseQuotation(quotationId, { unitPriceUsd: Number(unit), quantity: qty, validUntil, notes });
              onClose();
            }}
          >
            Issue v{q.version + 1}
          </Button>
        </>
      }
    >
      {q.customerResponse && (
        <Notice tone="warn" className="mb-4">
          Buyer asked: {q.customerResponse}
        </Notice>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Unit price (USD)">{(id) => <input id={id} type="number" value={unit} onChange={(e) => setUnit(e.target.value)} className="field-input num" />}</Field>
        <Field label="Quantity">{(id) => <input id={id} type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="field-input num" />}</Field>
        <Field label="Valid until">{(id) => <input id={id} type="date" value={validUntil} onChange={(e) => setValid(e.target.value)} className="field-input" />}</Field>
        <Field label="What changed?" className="sm:col-span-3">
          {(id) => <textarea id={id} value={notes} onChange={(e) => setNotes(e.target.value)} className="field-input" placeholder="e.g. Added 4 paving pads; payment terms referred to management" />}
        </Field>
      </div>
      <div className="mt-3 text-[13px] text-fg-2">
        New value <b className="num">{usd((Number(unit) || 0) * qty)}</b> · v{q.version} will be marked Superseded.
      </div>
    </Modal>
  );
};

/* ------------------------------- Outcome ------------------------------- */

const WON_REASONS: OutcomeCategory[] = ['Technical fit confirmed', 'Price / commercial terms', 'Availability / lead time', 'Support & spares confidence', 'Relationship / responsiveness', 'Other'];
const LOST_REASONS: OutcomeCategory[] = ['Price / commercial terms', 'Chose competitor', 'Availability / lead time', 'Funding deferred', 'Requirement cancelled', 'No response from buyer', 'Not a qualified requirement', 'Other'];

const FUTURE_REASONS = ['Waiting for tender or contract award', 'Waiting for funding or budget', 'Project starts later', 'Comparing suppliers, decision later', 'Other'];

const OutcomeModal: React.FC<{ opportunityId: string; initial?: 'Won' | 'Lost' | 'Future'; onClose: () => void }> = ({ opportunityId, initial, onClose }) => {
  const { state, actions } = useStore();
  const opp = state.opportunities.find((o) => o.id === opportunityId)!;
  const quote = openQuotationFor(state, opportunityId) ?? state.quotations.filter((q) => q.opportunityId === opportunityId && q.status === 'Accepted')[0];
  const [outcome, setOutcome] = useState<'Won' | 'Lost' | 'Future'>(initial ?? (opp.qualificationStatus === 'Unqualified' ? 'Lost' : 'Won'));
  const [futureReason, setFutureReason] = useState(FUTURE_REASONS[0]);
  const [revisit, setRevisit] = useState(addDays(today(state.referenceNowIso), 60));
  const [category, setCategory] = useState<OutcomeCategory>(opp.qualificationStatus === 'Unqualified' ? 'Not a qualified requirement' : 'Technical fit confirmed');
  const [reason, setReason] = useState('');
  const [value, setValue] = useState<string>(quote ? String(quote.totalValueUsd) : '');
  const reasons = outcome === 'Won' ? WON_REASONS : LOST_REASONS;
  const valid =
    outcome === 'Future'
      ? /^\d{4}-\d{2}-\d{2}$/.test(revisit) && revisit > today(state.referenceNowIso)
      : reason.trim() && (outcome === 'Lost' || Number(value) > 0);
  return (
    <Modal
      open
      onClose={onClose}
      title="Record outcome"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={outcome === 'Won' ? 'primary' : outcome === 'Future' ? 'dark' : 'danger'}
            disabled={!valid}
            onClick={() => {
              if (outcome === 'Future') actions.recordFuture(opportunityId, reason.trim() ? `${futureReason}: ${reason.trim()}` : futureReason, revisit);
              else actions.recordOutcome(opportunityId, outcome, reason, outcome === 'Won' ? Number(value) : undefined, category);
              onClose();
            }}
          >
            {outcome === 'Future' ? 'Move to future business' : `Record ${outcome}`}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-3 gap-2">
        {(['Won', 'Lost', 'Future'] as const).map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => {
              setOutcome(o);
              setCategory(o === 'Won' ? 'Technical fit confirmed' : 'Price / commercial terms');
            }}
            className={cx(
              'rounded-control border px-3 py-3 text-[15px] font-bold',
              outcome === o ? (o === 'Won' ? 'border-pos bg-pos-soft text-pos' : o === 'Lost' ? 'border-risk bg-risk-soft text-risk' : 'border-info bg-info-soft text-info') : 'border-line-strong'
            )}
          >
            {o === 'Future' ? 'Later' : o}
          </button>
        ))}
      </div>
      {outcome === 'Future' ? (
      <div className="mt-4 grid gap-4">
        <Field label="Why later">
          {(id) => (
            <select id={id} value={futureReason} onChange={(e) => setFutureReason(e.target.value)} className="field-input">
              {FUTURE_REASONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Revisit on" hint="A follow-up is created for this date. The opportunity leaves the active pipeline but is not counted as lost.">
          {(id) => <input id={id} type="date" value={revisit} onChange={(e) => setRevisit(e.target.value)} className="field-input" />}
        </Field>
        <Field label="Detail" optional>
          {(id) => <textarea id={id} value={reason} onChange={(e) => setReason(e.target.value)} className="field-input !min-h-[64px]" placeholder="What is the buyer waiting for?" />}
        </Field>
      </div>
      ) : (
      <div className="mt-4 grid gap-4">
        <Field label={outcome === 'Won' ? 'Main reason we won' : 'Main reason we lost'}>
          {(id) => (
            <select id={id} value={category} onChange={(e) => setCategory(e.target.value as OutcomeCategory)} className="field-input">
              {reasons.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Detail">
          {(id) => <textarea id={id} value={reason} onChange={(e) => setReason(e.target.value)} className="field-input !min-h-[64px]" placeholder="What made the difference? What would we do differently?" />}
        </Field>
        {outcome === 'Won' && (
          <Field label="Confirmed sales value (USD)" hint="The confirmed order value. This is the only figure reported as sales.">
            {(id) => <input id={id} type="number" min={0} value={value} onChange={(e) => setValue(e.target.value)} className="field-input num" />}
          </Field>
        )}
      </div>
      )}
      <p className="mt-3 text-[12px] text-fg-3">
        {outcome === 'Future' ? 'Open quotations are marked expired and open follow-ups closed; one revisit follow-up is added.' : 'Open quotations and follow-ups on this record will be closed.'}
      </p>
    </Modal>
  );
};

/* ------------------------------- Manual enquiry ------------------------------- */

const NewEnquiryDrawer: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { state, actions, openOpportunity } = useStore();
  const [f, setF] = useState({
    companyName: '',
    contactName: '',
    role: '',
    email: '',
    phone: '',
    city: '',
    application: '',
    quantity: 1,
    supplyPreference: 'Purchase' as SupplyPreference,
    requirements: '',
    equipmentId: state.equipment[0].id,
    purchaseTimeline: 'Not yet known' as PurchaseTimeline,
  });
  const [campaignId, setCampaignId] = useState<string>('');
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const valid = f.companyName && f.contactName && f.phone && f.city && f.application;
  return (
    <Drawer
      open
      onClose={onClose}
      width={620}
      title="Add enquiry received by phone, email or visit"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!valid}
            onClick={() => {
              const opp = actions.addManualEnquiry({ ...f, email: f.email || 'not-provided@unknown.invalid' }, campaignId || null);
              onClose();
              openOpportunity(opp.id);
            }}
          >
            Add enquiry
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Company">{(id) => <input id={id} value={f.companyName} onChange={(e) => set('companyName', e.target.value)} className="field-input" />}</Field>
        <Field label="Contact name">{(id) => <input id={id} value={f.contactName} onChange={(e) => set('contactName', e.target.value)} className="field-input" />}</Field>
        <Field label="Phone / WhatsApp">{(id) => <input id={id} value={f.phone} onChange={(e) => set('phone', e.target.value)} className="field-input" />}</Field>
        <Field label="Email" optional>{(id) => <input id={id} value={f.email} onChange={(e) => set('email', e.target.value)} className="field-input" />}</Field>
        <Field label="Equipment">
          {(id) => (
            <select id={id} value={f.equipmentId} onChange={(e) => set('equipmentId', e.target.value)} className="field-input">
              {state.equipment.map((e) => (
                <option key={e.id} value={e.id}>
                  {stripDemo(e.name)}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Quantity">{(id) => <input id={id} type="number" min={1} value={f.quantity} onChange={(e) => set('quantity', Number(e.target.value))} className="field-input num" />}</Field>
        <Field label="Application" className="sm:col-span-2">{(id) => <input id={id} value={f.application} onChange={(e) => set('application', e.target.value)} className="field-input" />}</Field>
        <Field label="Site location">{(id) => <input id={id} value={f.city} onChange={(e) => set('city', e.target.value)} className="field-input" />}</Field>
        <Field label="Supply">
          {(id) => (
            <select id={id} value={f.supplyPreference} onChange={(e) => set('supplyPreference', e.target.value as SupplyPreference)} className="field-input">
              <option>Purchase</option>
              <option value="Hire Enquiry">Hire</option>
              <option>Special Order</option>
            </select>
          )}
        </Field>
        <Field label="How did they hear about Nhaka?" className="sm:col-span-2" hint="Credit a campaign only if the buyer confirmed it.">
          {(id) => (
            <select id={id} value={campaignId} onChange={(e) => setCampaignId(e.target.value)} className="field-input">
              <option value="">Direct contact — no campaign</option>
              {state.campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {stripDemo(c.name)}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Requirements" optional className="sm:col-span-2">
          {(id) => <textarea id={id} value={f.requirements} onChange={(e) => set('requirements', e.target.value)} className="field-input" />}
        </Field>
      </div>
    </Drawer>
  );
};
