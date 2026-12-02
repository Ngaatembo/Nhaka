import React, { useState } from 'react';
import { ArrowUpRight, Mail, MessageCircle, Phone } from 'lucide-react';
import { useStore } from '../../state/store';
import { SafeImage } from '../shared/SafeImage';
import { Button, Notice } from '../ui/primitives';

export const ContactView: React.FC = () => {
  const { actions, goPublic } = useStore();
  const [picked, setPicked] = useState<string | null>(null);

  const choose = (channel: string) => {
    setPicked(channel);
    actions.trackEvent({ type: 'Contact Action', value: channel, detail: `Selected "${channel}" contact option` });
  };

  return (
    <div>
      <section className="grain relative overflow-hidden bg-ink-950 text-white">
        <div className="absolute inset-0">
          <SafeImage src="/src/assets/images/tech_assistance_workshop_1796237894427.jpg" alt="" className="h-full w-full object-cover opacity-40" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,#0a111d,rgba(10,17,29,.75))]" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="eyebrow text-[#f0a46b]">Technical help</div>
          <h1 className="mt-3 max-w-2xl text-[38px] font-extrabold leading-[1.02] sm:text-[52px]" style={{ fontStretch: '78%' }}>
            Not sure which machine fits your site?
          </h1>
          <p className="mt-4 max-w-xl text-[16px] text-ink-200">
            Tell a specialist about the soil, the depth of each layer and how many hours a day you will run it. They will recommend equipment before you request a quote.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_1fr]">
        <div>
          <h2 className="text-[24px] font-bold">Ways to reach us</h2>
          <div className="mt-4 divide-y divide-line rounded-panel border border-line bg-surface">
            {[
              { id: 'Phone', icon: <Phone className="h-5 w-5" />, label: 'Call technical help', sub: 'Talk through your site conditions' },
              { id: 'WhatsApp', icon: <MessageCircle className="h-5 w-5" />, label: 'Message on WhatsApp', sub: 'Send photos of the site or trench' },
              { id: 'Email', icon: <Mail className="h-5 w-5" />, label: 'Email a specialist', sub: 'Share drawings or a bill of quantities' },
            ].map((c) => (
              <button key={c.id} type="button" onClick={() => choose(c.id)} className="flex w-full items-center gap-4 p-4 text-left hover:bg-paper">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-paper-2 text-fg-2">{c.icon}</span>
                <span className="flex-1">
                  <span className="block font-semibold">{c.label}</span>
                  <span className="block text-[13px] text-fg-3">{c.sub}</span>
                </span>
              </button>
            ))}
          </div>
          {picked && (
            <Notice tone="info" className="mt-3">
              Prototype: no live {picked} channel is connected. Use the official{' '}
              <a href="https://nhaka.co.zw/contact-us/" target="_blank" rel="noreferrer" className="font-semibold underline">
                Nhaka contact page
              </a>{' '}
              for real enquiries. Your choice of contact method was recorded anonymously.
            </Notice>
          )}
        </div>
        <div className="rounded-panel border border-line bg-surface p-6">
          <h2 className="text-[20px] font-bold">Prefer to send details in writing?</h2>
          <p className="mt-2 text-[14px] text-fg-2">The structured enquiry form captures the information a specialist needs — application, site, quantity and timeline — so they can respond with a recommendation.</p>
          <Button variant="primary" className="mt-5" onClick={() => goPublic({ page: 'enquiry' })}>
            Start a structured enquiry
          </Button>
          <a href="https://nhaka.co.zw/faqs/" target="_blank" rel="noreferrer" className="mt-5 flex items-center gap-1 text-[13px] font-semibold text-fg-2 hover:text-fg">
            Official buyer FAQs on nhaka.co.zw <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </section>
    </div>
  );
};
