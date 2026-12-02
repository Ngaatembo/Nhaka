import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Insight } from '../../domain/intelligence';
import { useStore } from '../../state/store';
import { Signal, Tone, cx } from '../ui/primitives';

const TONE: Record<Insight['tone'], { tone: Tone; label: string }> = {
  positive: { tone: 'pos', label: 'Working' },
  attention: { tone: 'warn', label: 'Attention' },
  risk: { tone: 'risk', label: 'Risk' },
  data_gap: { tone: 'neutral', label: 'Data gap' },
};

/** Plain-language findings derived from recorded data, each with a next step. */
export const InsightList: React.FC<{ insights: Insight[]; className?: string; limit?: number }> = ({ insights, className, limit }) => {
  const { goInternal, openOpportunity } = useStore();
  const list = limit ? insights.slice(0, limit) : insights;
  if (list.length === 0) return <p className="text-[13px] text-fg-3">No findings from the current records.</p>;
  return (
    <ul className={cx('divide-y divide-line', className)}>
      {list.map((i) => (
        <li key={i.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:gap-4">
          <div className="w-[96px] shrink-0">
            <Signal tone={TONE[i.tone].tone}>{TONE[i.tone].label}</Signal>
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[14px] font-semibold">{i.title}</div>
            <p className="mt-0.5 text-[13px] leading-relaxed text-fg-2">{i.detail}</p>
          </div>
          {i.action && (
            <button
              type="button"
              onClick={() =>
                i.action!.opportunityId
                  ? openOpportunity(i.action!.opportunityId)
                  : goInternal(i.action!.section, { marketingTab: i.action!.marketingTab, buyersTab: i.action!.buyersTab })
              }
              className="inline-flex shrink-0 items-center gap-1 self-start text-[13px] font-semibold text-accent-strong hover:underline"
            >
              {i.action.label} <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
};
