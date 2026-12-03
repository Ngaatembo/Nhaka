import React from 'react';
import { RotateCcw } from 'lucide-react';
import { useStore } from '../../state/store';
import { isFollowUpOverdue } from '../../domain/intelligence';
import { Avatar, Button, DemoTag, Notice, PageHeader, Section } from '../ui/primitives';
import { stripDemo, usd } from '../../lib/format';

export const TeamView: React.FC = () => {
  const { state, actions, desk } = useStore();
  const today = state.referenceNowIso.slice(0, 10);
  return (
    <div className="anim-rise">
      <PageHeader
        eyebrow={
          <span className="flex items-center gap-2">
            Team & settings <DemoTag>Fictional staff</DemoTag>
          </span>
        }
        title="Team workload"
        description="Who owns what, and how much follow-up each person is carrying."
      />
      <Section title="Staff">
        <div className="panel overflow-x-auto">
          <table className="dtable">
            <thead>
              <tr>
                <th>Name</th>
                <th>Role</th>
                <th>Territory</th>
                <th className="!text-right">Active opportunities</th>
                <th className="!text-right">Needing attention</th>
                <th className="!text-right">Open follow-ups</th>
                <th className="!text-right">Overdue</th>
                <th className="!text-right">Confirmed sales</th>
              </tr>
            </thead>
            <tbody>
              {state.staff.map((s) => {
                const mine = desk.filter((d) => d.opportunity.ownerId === s.id);
                const fu = state.followUps.filter((f) => f.assigneeId === s.id && !f.completed);
                const overdue = fu.filter((f) => isFollowUpOverdue(f.dueDate, f.completed, today)).length;
                const sales = state.opportunities.filter((o) => o.ownerId === s.id && o.stage === 'Won').reduce((a, o) => a + (o.recordedSalesValueUsd ?? 0), 0);
                return (
                  <tr key={s.id}>
                    <td>
                      <span className="flex items-center gap-2 font-semibold">
                        <Avatar name={s.name} size={26} /> {stripDemo(s.name)}
                      </span>
                    </td>
                    <td className="text-[13px]">{s.role}</td>
                    <td className="text-[13px] text-fg-2">{s.territory}</td>
                    <td className="num text-right">{mine.length}</td>
                    <td className="num text-right">{mine.filter((d) => d.flags.some((f) => f.severity !== 'info')).length}</td>
                    <td className="num text-right">{fu.length}</td>
                    <td className={overdue ? 'num text-right font-semibold text-risk' : 'num text-right'}>{overdue}</td>
                    <td className="num text-right">{sales ? usd(sales) : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Section title="About this prototype">
          <div className="panel space-y-2 p-5 text-[13.5px] leading-relaxed text-fg-2">
            <p>All companies, people, enquiries, quotations, values and buyer activity are fictional and exist only in this browser.</p>
            <p>
              Data is stored in this browser’s local storage. There is no server, login, or connection to phone, WhatsApp, email or advertising platforms. Staff switching
              (“Working as”) is a demonstration convenience, not authentication.
            </p>
            <p>
              Demo clock: <span className="num font-semibold text-fg">{state.referenceNowIso.slice(0, 16).replace('T', ' ')} UTC</span>
            </p>
          </div>
        </Section>
        <Section title="Reset demonstration">
          <div className="panel p-5">
            <p className="mb-4 text-[13.5px] text-fg-2">Restores every record to the starting fictional data and removes anything recorded in this browser, including the demo buyer journey.</p>
            <Notice tone="warn" className="mb-4">
              This cannot be undone.
            </Notice>
            <Button
              variant="danger"
              icon={<RotateCcw className="h-4 w-4" />}
              onClick={() => {
                if (window.confirm('Reset all demonstration data?')) actions.resetDemo();
              }}
            >
              Reset demo data
            </Button>
          </div>
        </Section>
      </div>
    </div>
  );
};
