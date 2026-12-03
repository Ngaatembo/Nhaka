import React, { useState } from 'react';
import { ArrowLeft, FileText, Printer, ScrollText } from 'lucide-react';
import { MESSAGE_TEMPLATES } from '../../domain/templates';
import { Button, Chip, Notice, PageHeader, Section, cx } from '../ui/primitives';
import { BrandLogo } from '../shared/BrandLogo';

type Line = string | { label: string; lines?: number; options?: string[] };

interface Resource {
  id: string;
  kind: 'Form' | 'Guide';
  title: string;
  purpose: string;
  sections: Array<{ heading: string; items: Line[] }>;
}

const RESOURCES: Resource[] = [
  {
    id: 'qual',
    kind: 'Form',
    title: 'Buyer qualification form',
    purpose: 'Capture what is needed to decide whether an enquiry is a real, serviceable requirement.',
    sections: [
      { heading: 'Buyer', items: [{ label: 'Organisation' }, { label: 'Contact name and role' }, { label: 'Phone / email' }, { label: 'Location of work (city / site)' }] },
      {
        heading: 'Requirement',
        items: [
          { label: 'Equipment requested' },
          { label: 'Quantity' },
          { label: 'Intended application', lines: 2 },
          { label: 'Supply preference', options: ['Purchase', 'Hire', 'Not sure'] },
          { label: 'Purchasing timeline', options: ['Immediate', 'Within 1 month', '1–3 months', '3+ months', 'Unknown'] },
          { label: 'Budget expectation (optional)' },
        ],
      },
      { heading: 'Decision', items: [{ label: 'Decision-maker (name / role)' }, { label: 'Technical requirements', lines: 3 }, { label: 'Missing information', lines: 2 }] },
      {
        heading: 'Result',
        items: [
          { label: 'Qualification result', options: ['Qualified', 'Not qualified', 'Needs more information'] },
          { label: 'Responsible owner' },
          { label: 'Next action and due date' },
        ],
      },
    ],
  },
  {
    id: 'tech',
    kind: 'Form',
    title: 'Technical assessment form',
    purpose: 'Confirm the recommended equipment suits the site and the work before a quotation is prepared.',
    sections: [
      {
        heading: 'Checks',
        items: [
          { label: 'Site and ground conditions reviewed', options: ['Yes', 'No', 'N/A'] },
          { label: 'Duty cycle / hours per day confirmed', options: ['Yes', 'No'] },
          { label: 'Power or fuel preference confirmed', options: ['Petrol', 'Diesel', 'Electric', 'Other'] },
          { label: 'Spares and service support checked', options: ['Yes', 'No'] },
        ],
      },
      { heading: 'Assessment', items: [{ label: 'Recommended model(s)' }, { label: 'Alternatives considered' }, { label: 'Notes and risks', lines: 4 }, { label: 'Assessed by / date' }] },
    ],
  },
  {
    id: 'quote',
    kind: 'Form',
    title: 'Quotation tracking sheet',
    purpose: 'Track a quotation prepared in Nhaka’s own process. This sheet does not set prices or terms.',
    sections: [
      {
        heading: 'Quotation',
        items: [
          { label: 'Quotation reference and version' },
          { label: 'Opportunity / buyer' },
          { label: 'Prepared by' },
          { label: 'Reviewed / approved by' },
          { label: 'Issue date' },
          { label: 'Valid until' },
          { label: 'Value and currency' },
        ],
      },
      {
        heading: 'Buyer response',
        items: [
          { label: 'Follow-up dates', lines: 2 },
          { label: 'Buyer response', options: ['Accepted', 'Declined', 'Revision requested', 'No response'] },
          { label: 'Revisions made', lines: 2 },
          { label: 'Final outcome' },
        ],
      },
    ],
  },
  {
    id: 'comms',
    kind: 'Form',
    title: 'Communication log',
    purpose: 'Record each conversation so anyone can see what was said and what happens next.',
    sections: [
      {
        heading: 'Entry (repeat per conversation)',
        items: [
          { label: 'Date and time' },
          { label: 'Staff member' },
          { label: 'Channel', options: ['Phone', 'WhatsApp', 'Email', 'Meeting', 'Site visit'] },
          { label: 'Contact' },
          { label: 'Summary', lines: 2 },
          { label: 'Buyer response', lines: 2 },
          { label: 'Outcome' },
          { label: 'Next action and follow-up date' },
        ],
      },
    ],
  },
  {
    id: 'fu',
    kind: 'Form',
    title: 'Follow-up schedule',
    purpose: 'A weekly list of buyer follow-ups by owner, checked at the sales meeting.',
    sections: [{ heading: 'Each follow-up', items: [{ label: 'Buyer / reference' }, { label: 'What to do' }, { label: 'Owner' }, { label: 'Due date' }, { label: 'Done on / result' }] }],
  },
  {
    id: 'wonlost',
    kind: 'Form',
    title: 'Won / lost review',
    purpose: 'Record why an opportunity closed so patterns become visible over time.',
    sections: [
      {
        heading: 'Outcome',
        items: [
          { label: 'Result', options: ['Won', 'Lost'] },
          { label: 'Confirmed sale value (if won)' },
          { label: 'Main reason', options: ['Price', 'Specification fit', 'Availability / lead time', 'Funding', 'Competitor', 'Relationship', 'Not a qualified requirement', 'Other'] },
          { label: 'What would we do differently?', lines: 3 },
        ],
      },
    ],
  },
  {
    id: 'brief',
    kind: 'Form',
    title: 'Campaign brief',
    purpose: 'Agree what a campaign is for and how it will be measured before money is spent.',
    sections: [
      {
        heading: 'Campaign',
        items: [
          { label: 'Name and owner' },
          { label: 'Target buyers' },
          { label: 'Equipment focus' },
          { label: 'Channel and UTM source / medium / campaign' },
          { label: 'Start and end dates' },
          { label: 'Budget and actual cost (record actual when known)' },
          { label: 'Success measure (qualified enquiries, confirmed sales)', lines: 2 },
        ],
      },
    ],
  },
  {
    id: 'g-new',
    kind: 'Guide',
    title: 'Handling a new enquiry',
    purpose: 'What to do from the moment an enquiry arrives until it is qualified.',
    sections: [
      {
        heading: 'Steps',
        items: [
          'Assign an owner the same working day. An enquiry without an owner is nobody’s job.',
          'Acknowledge the buyer within one working day by their preferred channel, and log it.',
          'Check what is missing: application, site, quantity, timeline, decision-maker.',
          'Request missing information in one message rather than several.',
          'Qualify: is this a real requirement Nhaka can serve? Record the result and the reason.',
          'Always leave a next action with a due date. If there is genuinely nothing to do, close the opportunity with a reason.',
        ],
      },
    ],
  },
  {
    id: 'g-quote',
    kind: 'Guide',
    title: 'Following up a quotation',
    purpose: 'Keep quotations moving to a decision before they expire.',
    sections: [
      {
        heading: 'Steps',
        items: [
          'Confirm receipt within two working days of issue.',
          'Ask whether the specification and supply option meet the requirement; offer a technical call.',
          'Check the timeline and who signs off. Record what you learn.',
          'If the buyer requests changes, record a revision request and issue a new version — never overwrite the old one.',
          'One week before expiry, contact the buyer about validity.',
          'Record the decision: accepted, declined (with reason), or expired.',
        ],
      },
    ],
  },
  {
    id: 'g-close',
    kind: 'Guide',
    title: 'Closing an opportunity',
    purpose: 'Record outcomes honestly so management sees what really happened.',
    sections: [
      {
        heading: 'Steps',
        items: [
          'Mark Won only when the buyer has confirmed the order. Record the confirmed value, not the quoted value.',
          'Mark Lost with a reason category and a short explanation.',
          'Close open follow-ups and tell the team if the buyer may return later.',
          'For losses, note what would have changed the outcome.',
        ],
      },
    ],
  },
];

const Printable: React.FC<{ r: Resource; onBack: () => void }> = ({ r, onBack }) => (
  <div className="anim-rise">
    <div className="no-print mb-4 flex items-center justify-between gap-3">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-fg-2 hover:text-fg">
        <ArrowLeft className="h-4 w-4" /> All resources
      </button>
      <Button variant="dark" icon={<Printer className="h-4 w-4" />} onClick={() => window.print()}>
        Print
      </Button>
    </div>
    <article className="panel mx-auto max-w-[820px] p-8 print:border-0 print:shadow-none">
      <div className="mb-1 flex items-center justify-between border-b-2 border-ink-900 pb-3">
        <div className="min-w-0">
          <BrandLogo className="mb-3 h-12 w-auto" />
          <div className="eyebrow text-fg-3">Nhaka Construction Supplies · {r.kind === 'Form' ? 'Working form' : 'Working guide'}</div>
          <h1 className="mt-1 text-[26px] font-bold">{r.title}</h1>
        </div>
        <span className="rounded border border-warn/40 px-2 py-1 text-[10.5px] font-bold uppercase tracking-wide text-warn">Draft template</span>
      </div>
      <p className="mb-6 mt-3 text-[13px] text-fg-2">{r.purpose}</p>
      {r.sections.map((s) => (
        <section key={s.heading} className="mb-6 break-inside-avoid">
          <h2 className="mb-3 text-[13px] font-bold uppercase tracking-wide text-fg-2">{s.heading}</h2>
          {r.kind === 'Guide' ? (
            <ol className="list-decimal space-y-2 pl-5 text-[14px] leading-relaxed">
              {s.items.map((i, n) => (
                <li key={n}>{typeof i === 'string' ? i : i.label}</li>
              ))}
            </ol>
          ) : (
            <div className="space-y-3">
              {s.items.map((i, n) => {
                const it = typeof i === 'string' ? { label: i } : i;
                return (
                  <div key={n} className="text-[13px]">
                    <div className="font-semibold">{it.label}</div>
                    {it.options ? (
                      <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-fg-2">
                        {it.options.map((o) => (
                          <span key={o} className="inline-flex items-center gap-1.5">
                            <span className="inline-block h-3 w-3 rounded-[2px] border border-ink-400" /> {o}
                          </span>
                        ))}
                      </div>
                    ) : (
                      Array.from({ length: it.lines ?? 1 }).map((_, k) => <div key={k} className="mt-4 border-b border-dotted border-ink-300" />)
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ))}
      <footer className="mt-8 border-t border-line pt-3 text-[11px] text-fg-3">
        Working template prepared for the revenue-system prototype. Not an approved Nhaka document — review and adapt before use.
      </footer>
    </article>
  </div>
);

export const ResourcesView: React.FC = () => {
  const [openId, setOpenId] = useState<string | null>(null);
  const r = RESOURCES.find((x) => x.id === openId);
  if (r) return <Printable r={r} onBack={() => setOpenId(null)} />;
  const forms = RESOURCES.filter((x) => x.kind === 'Form');
  const guides = RESOURCES.filter((x) => x.kind === 'Guide');
  const Row: React.FC<{ x: Resource }> = ({ x }) => (
    <li>
      <button type="button" onClick={() => setOpenId(x.id)} className="flex w-full items-start gap-3 px-5 py-3.5 text-left hover:bg-paper">
        {x.kind === 'Form' ? <FileText className="mt-0.5 h-4 w-4 shrink-0 text-fg-3" /> : <ScrollText className="mt-0.5 h-4 w-4 shrink-0 text-fg-3" />}
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] font-semibold">{x.title}</span>
          <span className="block text-[12.5px] text-fg-3">{x.purpose}</span>
        </span>
        <span className="text-[12.5px] font-semibold text-accent-strong">Open</span>
      </button>
    </li>
  );
  return (
    <div className="anim-rise">
      <PageHeader eyebrow="Resources" title="Forms, guides and message templates" description="Practical working material for the sales team. Every item opens as a printable page." />
      <Notice tone="warn" className="mb-6">
        These are working templates prepared for this prototype. They are <b>not approved Nhaka documents</b> and must be reviewed by Nhaka management before use.
      </Notice>
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Working forms">
          <ul className="panel divide-y divide-line">
            {forms.map((x) => (
              <Row key={x.id} x={x} />
            ))}
          </ul>
        </Section>
        <div className="space-y-6">
          <Section title="Guides">
            <ul className="panel divide-y divide-line">
              {guides.map((x) => (
                <Row key={x.id} x={x} />
              ))}
            </ul>
          </Section>
          <Section title="Message templates" description="Also available when logging a communication. Copy, adapt and send from your usual phone or email.">
            <ul className="panel divide-y divide-line">
              {MESSAGE_TEMPLATES.map((t) => (
                <li key={t.id}>
                  <details className="group px-5 py-3">
                    <summary className="flex cursor-pointer list-none items-center gap-3">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] font-semibold">{t.title}</span>
                        <span className="block text-[12.5px] text-fg-3">{t.useWhen}</span>
                      </span>
                      {t.channels.map((c) => (
                        <Chip key={c} tone="neutral">
                          {c}
                        </Chip>
                      ))}
                    </summary>
                    <pre className={cx('mt-3 whitespace-pre-wrap rounded-control bg-paper p-3 font-sans text-[13px] leading-relaxed text-fg-2')}>
                      {t.subject ? `Subject: ${t.subject}\n\n` : ''}
                      {t.body}
                    </pre>
                  </details>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </div>
    </div>
  );
};
