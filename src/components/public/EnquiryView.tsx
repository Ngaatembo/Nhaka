import React, { useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import { useStore } from '../../state/store';
import { PurchaseTimeline, SupplyPreference } from '../../domain/types';
import { EnquirySubmissionInput, validateEnquiryInput, ValidationErrors } from '../../domain/workflows';
import { DEMO_JOURNEY } from '../../domain/seedData';
import { SafeImage } from '../shared/SafeImage';
import { Button, DemoTag, Field, Notice, cx } from '../ui/primitives';
import { stripDemo } from '../../lib/format';

const TIMELINES: PurchaseTimeline[] = ['Immediately', 'Within 1 month', '1–3 months', '3–6 months', 'Over 6 months', 'Not yet known'];

export const EnquiryView: React.FC<{ equipmentId?: string; supplyPreference?: SupplyPreference }> = ({ equipmentId, supplyPreference }) => {
  const { state, actions, goPublic } = useStore();
  const [form, setForm] = useState<EnquirySubmissionInput>({
    companyName: '',
    contactName: '',
    role: '',
    email: '',
    phone: '',
    city: '',
    application: '',
    quantity: 1,
    supplyPreference: supplyPreference ?? 'Purchase',
    requirements: '',
    equipmentId: equipmentId ?? '',
    purchaseTimeline: 'Not yet known',
    budgetExpectation: '',
    privacyAcknowledged: false,
  });
  const [errors, setErrors] = useState<ValidationErrors>({});
  const started = useRef(false);
  const item = state.equipment.find((e) => e.id === form.equipmentId);
  const attr = state.activeAttribution;

  const markStarted = () => {
    if (started.current) return;
    started.current = true;
    actions.trackEvent({
      type: 'Enquiry Started',
      equipmentId: form.equipmentId || undefined,
      detail: `Started enquiry form${item ? ` for ${item.code}` : ''}`,
    });
  };

  const set = <K extends keyof EnquirySubmissionInput>(k: K, v: EnquirySubmissionInput[K]) => {
    markStarted();
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k as string]) setErrors((e) => ({ ...e, [k as string]: '' }));
  };

  const fillDemo = () => {
    markStarted();
    setForm((f) => ({
      ...f,
      companyName: DEMO_JOURNEY.company,
      contactName: DEMO_JOURNEY.contact,
      role: 'Plant & Procurement Manager',
      email: 't.mupfure@demo-contractor.invalid',
      phone: '+263 77 000 0101 (Demo)',
      city: 'Msasa, Harare',
      application: 'Industrial access road — crusher-run sub-base in 200 mm lifts, plus kerb-side block paving',
      quantity: 2,
      supplyPreference: 'Purchase',
      requirements: 'Two forward plate compactors. Need paving pads and a list of routine wear parts. Site starts mid-December.',
      equipmentId: f.equipmentId || DEMO_JOURNEY.equipmentId,
      purchaseTimeline: 'Within 1 month',
      privacyAcknowledged: true,
    }));
    setErrors({});
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateEnquiryInput(form);
    if (!form.privacyAcknowledged) errs.privacyAcknowledged = 'Please confirm you have read how we use your details.';
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = document.querySelector('[aria-invalid="true"]') as HTMLElement | null;
      first?.focus();
      return;
    }
    const opp = actions.submitEnquiry(form);
    goPublic({ page: 'confirmation', opportunityId: opp.id });
  };

  const arrival = useMemo(() => {
    if (attr.campaignId) return `${attr.source} campaign link`;
    if (attr.arrivalMode === 'Website Referral') return `link from ${attr.source}`;
    return 'direct visit';
  }, [attr]);

  const err = (k: string) => (errors[k] ? 'true' : undefined);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
      <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
        <form onSubmit={submit} noValidate className="min-w-0">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="eyebrow text-accent-strong">Structured enquiry</div>
              <h1 className="mt-2 text-[34px] font-bold leading-tight sm:text-[40px]">Tell us about the job</h1>
              <p className="mt-2 max-w-xl text-[15px] text-fg-2">
                A specialist reviews every enquiry against your site conditions before preparing a quotation. Clear details mean a faster, more accurate response.
              </p>
            </div>
            <Button size="sm" variant="ghost" onClick={fillDemo} icon={<Sparkles className="h-3.5 w-3.5" />}>
              Fill demo buyer
            </Button>
          </div>

          <fieldset className="mt-8 border-t border-line pt-6">
            <legend className="float-left mb-4 w-full text-[13px] font-bold">
              <span className="num mr-2 text-fg-3">01</span>Equipment
            </legend>
            <div className="clear-both grid gap-4 sm:grid-cols-[1fr_120px]">
              <Field label="Equipment" error={errors.equipmentId}>
                {(id) => (
                  <select id={id} aria-invalid={err('equipmentId')} value={form.equipmentId} onChange={(e) => set('equipmentId', e.target.value)} className="field-input">
                    <option value="">Select equipment…</option>
                    {state.equipment.map((e) => (
                      <option key={e.id} value={e.id}>
                        {stripDemo(e.name)} ({e.code})
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              <Field label="Quantity" error={errors.quantity}>
                {(id) => (
                  <input id={id} type="number" min={1} aria-invalid={err('quantity')} value={form.quantity} onChange={(e) => set('quantity', Number(e.target.value))} className="field-input num" />
                )}
              </Field>
            </div>
            <div className="mt-4">
              <div className="mb-1.5 text-[13px] font-semibold">Supply option</div>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Supply option">
                {(['Purchase', 'Hire Enquiry', 'Special Order'] as SupplyPreference[]).map((m) => {
                  const available = !item || item.supplyModes.includes(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      role="radio"
                      aria-checked={form.supplyPreference === m}
                      disabled={!available}
                      onClick={() => set('supplyPreference', m)}
                      className={cx(
                        'rounded-control border px-3.5 py-2 text-[14px] font-semibold transition-colors',
                        form.supplyPreference === m ? 'border-ink-900 bg-ink-900 text-white' : 'border-line-strong bg-surface hover:border-ink-400',
                        !available && 'opacity-40'
                      )}
                    >
                      {m === 'Hire Enquiry' ? 'Hire' : m}
                    </button>
                  );
                })}
              </div>
            </div>
          </fieldset>

          <fieldset className="mt-8 border-t border-line pt-6">
            <legend className="float-left mb-4 w-full text-[13px] font-bold">
              <span className="num mr-2 text-fg-3">02</span>Project & site
            </legend>
            <div className="clear-both grid gap-4 sm:grid-cols-2">
              <Field label="What will the equipment be used for?" error={errors.application} className="sm:col-span-2" hint="e.g. road sub-base in 200 mm lifts, sewer trench backfill in clay">
                {(id) => <input id={id} aria-invalid={err('application')} value={form.application} onChange={(e) => set('application', e.target.value)} className="field-input" />}
              </Field>
              <Field label="Site location" error={errors.city}>
                {(id) => <input id={id} aria-invalid={err('city')} value={form.city} onChange={(e) => set('city', e.target.value)} className="field-input" placeholder="Town or area" />}
              </Field>
              <Field label="When do you need to decide?">
                {(id) => (
                  <select id={id} value={form.purchaseTimeline} onChange={(e) => set('purchaseTimeline', e.target.value as PurchaseTimeline)} className="field-input">
                    {TIMELINES.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                )}
              </Field>
              <Field label="Technical requirements" optional className="sm:col-span-2" hint="Soil type, lift depth, trench width, fuel preference, accessories">
                {(id) => <textarea id={id} value={form.requirements} onChange={(e) => set('requirements', e.target.value)} className="field-input" />}
              </Field>
              <Field label="Budget expectation" optional hint="Only if you wish to share it" className="sm:col-span-2">
                {(id) => <input id={id} value={form.budgetExpectation} onChange={(e) => set('budgetExpectation', e.target.value)} className="field-input" />}
              </Field>
            </div>
          </fieldset>

          <fieldset className="mt-8 border-t border-line pt-6">
            <legend className="float-left mb-4 w-full text-[13px] font-bold">
              <span className="num mr-2 text-fg-3">03</span>Your details
            </legend>
            <div className="clear-both grid gap-4 sm:grid-cols-2">
              <Field label="Company or organisation" error={errors.companyName}>
                {(id) => <input id={id} aria-invalid={err('companyName')} value={form.companyName} onChange={(e) => set('companyName', e.target.value)} className="field-input" autoComplete="organization" />}
              </Field>
              <Field label="Full name" error={errors.contactName}>
                {(id) => <input id={id} aria-invalid={err('contactName')} value={form.contactName} onChange={(e) => set('contactName', e.target.value)} className="field-input" autoComplete="name" />}
              </Field>
              <Field label="Role" optional>
                {(id) => <input id={id} value={form.role} onChange={(e) => set('role', e.target.value)} className="field-input" autoComplete="organization-title" />}
              </Field>
              <Field label="Business email" error={errors.email}>
                {(id) => <input id={id} type="email" aria-invalid={err('email')} value={form.email} onChange={(e) => set('email', e.target.value)} className="field-input" autoComplete="email" />}
              </Field>
              <Field label="Phone / WhatsApp" error={errors.phone}>
                {(id) => <input id={id} type="tel" aria-invalid={err('phone')} value={form.phone} onChange={(e) => set('phone', e.target.value)} className="field-input" autoComplete="tel" />}
              </Field>
            </div>
          </fieldset>

          <div className="mt-8 rounded-panel border border-line bg-surface p-4">
            <label className="flex items-start gap-3 text-[13.5px] leading-relaxed">
              <input
                type="checkbox"
                checked={Boolean(form.privacyAcknowledged)}
                onChange={(e) => set('privacyAcknowledged', e.target.checked)}
                className="mt-1 h-4 w-4 accent-[var(--color-accent)]"
                aria-invalid={err('privacyAcknowledged')}
              />
              <span>
                I understand Nhaka will use these details to respond to this enquiry, and that the pages I viewed during this visit will be linked to it to help the specialist prepare.
                <span className="mt-1 flex items-center gap-1 text-[12px] text-fg-3">
                  <ShieldCheck className="h-3.5 w-3.5" /> Wording is a placeholder pending Nhaka&apos;s approved privacy notice.
                </span>
              </span>
            </label>
            {errors.privacyAcknowledged && <p className="mt-2 text-[12px] font-medium text-risk">{errors.privacyAcknowledged}</p>}
          </div>

          {Object.values(errors).some(Boolean) && (
            <Notice tone="risk" className="mt-4">
              Please complete the highlighted fields.
            </Notice>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button type="submit" variant="primary" size="lg">
              Send enquiry <ArrowRight className="h-4 w-4" />
            </Button>
            <span className="text-[12.5px] text-fg-3">A specialist normally responds within one working day (target, not a commitment).</span>
          </div>
        </form>

        <aside className="lg:sticky lg:top-32 lg:self-start">
          {item ? (
            <div className="overflow-hidden rounded-panel border border-line bg-surface">
              <SafeImage src={item.imageUrl} alt={stripDemo(item.name)} className="aspect-[16/10] w-full object-cover" />
              <div className="p-4">
                <div className="font-mono text-[11px] text-fg-3">{item.code}</div>
                <div className="mt-1 text-[16px] font-bold leading-snug">{stripDemo(item.name)}</div>
                <dl className="mt-3 space-y-1.5 text-[13px]">
                  {item.keyHighlights.slice(0, 3).map((h) => (
                    <div key={h.label} className="flex justify-between gap-3">
                      <dt className="text-fg-3">{h.label.replace(' (Demo)', '')}</dt>
                      <dd className="num font-semibold">{h.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          ) : (
            <div className="rounded-panel border border-dashed border-line-strong p-5 text-[13px] text-fg-3">Select equipment to see a summary.</div>
          )}
          <div className="mt-4 rounded-panel bg-paper-2 p-4 text-[12.5px] text-fg-2">
            <div className="font-semibold text-fg">What happens next</div>
            <ol className="mt-2 list-decimal space-y-1 pl-4">
              <li>A specialist is assigned and contacts you.</li>
              <li>We confirm site conditions and requirements.</li>
              <li>You receive a formal quotation.</li>
            </ol>
            <div className="mt-3 flex items-center gap-2 border-t border-line pt-3 text-fg-3">
              <DemoTag>Prototype</DemoTag> Recorded as {arrival}.
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export const ConfirmationView: React.FC<{ opportunityId: string }> = ({ opportunityId }) => {
  const { state, goPublic, openOpportunity } = useStore();
  const opp = state.opportunities.find((o) => o.id === opportunityId);
  if (!opp) return null;
  return (
    <div className="mx-auto max-w-3xl px-4 pt-14 sm:px-6">
      <CheckCircle2 className="h-10 w-10 text-pos" />
      <h1 className="mt-4 text-[36px] font-bold leading-tight">Enquiry received</h1>
      <p className="mt-2 text-[16px] text-fg-2">
        Thank you, {stripDemo(opp.contactName)}. Your reference is <b className="num font-mono">{opp.refCode}</b>.
      </p>
      <div className="mt-8 grid gap-0 overflow-hidden rounded-panel border border-line bg-surface sm:grid-cols-3">
        {[
          ['Equipment', `${opp.quantity} × ${stripDemo(opp.equipmentName)}`],
          ['Supply', opp.supplyPreference === 'Hire Enquiry' ? 'Hire' : opp.supplyPreference],
          ['Timeline', opp.purchaseTimeline ?? 'Not yet known'],
        ].map(([k, v]) => (
          <div key={k} className="border-b border-line p-4 sm:border-b-0 sm:border-r last:border-0">
            <div className="text-[12px] text-fg-3">{k}</div>
            <div className="mt-0.5 font-semibold">{v}</div>
          </div>
        ))}
      </div>
      <p className="mt-6 text-[14px] text-fg-2">A specialist will contact you to confirm your site requirements before preparing a quotation.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button onClick={() => goPublic({ page: 'construction' })}>Back to equipment</Button>
        <Button variant="dark" onClick={() => openOpportunity(opp.id)}>
          Prototype: see it in the Nhaka workspace <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};
