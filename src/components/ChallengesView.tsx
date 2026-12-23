import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Flag,
  Car,
  Utensils,
  Zap,
  Target,
  ArrowRight,
  Circle,
} from 'lucide-react';
import type { ActivityCategory, SustainabilityChallenge } from '../shared/types.ts';

interface ChallengesViewProps {
  challenges: SustainabilityChallenge[];
  onToggleJoin: (id: string) => void;
  onNavigate: (tab: string) => void;
}

const CATEGORY_META: Record<
  ActivityCategory | 'general',
  { label: string; Icon: React.ElementType; barColor: string }
> = {
  transportation: {
    label: 'Transportation',
    Icon: Car,
    barColor: 'bg-[#1B5E3F] dark:bg-[#3FA372]',
  },
  food: {
    label: 'Food',
    Icon: Utensils,
    barColor: 'bg-[#C4843E] dark:bg-[#E09F56]',
  },
  energy: {
    label: 'Household Energy',
    Icon: Zap,
    barColor: 'bg-[#3B6E8C] dark:bg-[#5C9FC2]',
  },
  general: {
    label: 'Overall Footprint',
    Icon: Target,
    barColor: 'bg-[#1B5E3F] dark:bg-[#3FA372]',
  },
};

export const ChallengesView: React.FC<ChallengesViewProps> = ({
  challenges,
  onToggleJoin,
  onNavigate,
}) => {
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');

  const filtered = useMemo(() => {
    return challenges.filter((ch) => {
      if (filter === 'completed') return ch.completed;
      if (filter === 'active') return !ch.completed;
      return true;
    });
  }, [challenges, filter]);

  const completedCount = challenges.filter((c) => c.completed).length;
  const activeCount = challenges.filter((c) => c.joined && !c.completed).length;
  const earnedPoints = challenges
    .filter((c) => c.completed)
    .reduce((sum, c) => sum + c.rewardPoints, 0);
  const availablePoints = challenges.reduce((sum, c) => sum + c.rewardPoints, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#1B241E] dark:text-[#EEF2ED] sm:text-3xl">
            Monthly challenges
          </h1>
          <p className="mt-1 text-sm text-[#58665C] dark:text-[#98A99D]">
            Progress updates automatically from your logged transportation, food, and household energy activities.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('tracker')}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D5DFD7] bg-white px-4 py-2 text-xs font-semibold text-[#1B241E] hover:bg-[#EAF1EC] dark:border-[#2C3B31] dark:bg-[#151E18] dark:text-[#EEF2ED] dark:hover:bg-[#1E2C23] transition-colors"
        >
          <span>Log activity</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E4E8E0] bg-white p-5 dark:border-[#26332A] dark:bg-[#151E18]">
          <p className="text-xs font-medium text-[#58665C] dark:text-[#98A99D]">Completed</p>
          <p className="mt-1.5 font-mono text-3xl font-semibold tabular-nums text-[#1B5E3F] dark:text-[#3FA372]">
            {completedCount}
            <span className="ml-1.5 font-sans text-xs font-normal text-[#58665C] dark:text-[#98A99D]">
              of {challenges.length}
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E8E0] bg-white p-5 dark:border-[#26332A] dark:bg-[#151E18]">
          <p className="text-xs font-medium text-[#58665C] dark:text-[#98A99D]">Active challenges</p>
          <p className="mt-1.5 font-mono text-3xl font-semibold tabular-nums text-[#1B241E] dark:text-[#EEF2ED]">
            {activeCount}
            <span className="ml-1.5 font-sans text-xs font-normal text-[#58665C] dark:text-[#98A99D]">
              tracking now
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E8E0] bg-white p-5 dark:border-[#26332A] dark:bg-[#151E18]">
          <p className="text-xs font-medium text-[#58665C] dark:text-[#98A99D]">Challenge points earned</p>
          <p className="mt-1.5 font-mono text-3xl font-semibold tabular-nums text-[#1B241E] dark:text-[#EEF2ED]">
            {earnedPoints}
            <span className="ml-1.5 font-sans text-xs font-normal text-[#58665C] dark:text-[#98A99D]">
              / {availablePoints} pts
            </span>
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="inline-flex items-center gap-1 rounded-lg border border-[#E4E8E0] bg-white p-1 dark:border-[#26332A] dark:bg-[#151E18]">
        {([
          { id: 'all', label: 'All' },
          { id: 'active', label: 'In progress' },
          { id: 'completed', label: 'Completed' },
        ] as const).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              filter === tab.id
                ? 'bg-[#EAF1EC] text-[#1B5E3F] dark:bg-[#1E2C23] dark:text-[#3FA372]'
                : 'text-[#58665C] hover:text-[#1B241E] dark:text-[#98A99D]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Challenge Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E4E8E0] bg-white p-12 text-center dark:border-[#26332A] dark:bg-[#151E18]">
          <Flag className="mx-auto h-6 w-6 text-[#8FA194]" />
          <p className="mt-2 font-display text-lg font-semibold text-[#1B241E] dark:text-[#EEF2ED]">
            No challenges in this view
          </p>
          <p className="mt-1 text-sm text-[#58665C] dark:text-[#98A99D]">
            Switch filters or keep logging activities to make progress toward this month&apos;s goals.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((ch) => {
            const meta = CATEGORY_META[ch.category];
            const CategoryIcon = meta.Icon;
            return (
              <article
                key={ch.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-6 transition-colors dark:bg-[#151E18] ${
                  ch.completed
                    ? 'border-[#1B5E3F]/40 dark:border-[#3FA372]/40'
                    : 'border-[#E4E8E0] dark:border-[#26332A]'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-[#58665C] dark:text-[#98A99D]">
                      <CategoryIcon className="h-3.5 w-3.5" />
                      <span>{meta.label}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ch.periodLabel}</span>
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-[#1B5E3F] dark:text-[#3FA372]">
                      +{ch.rewardPoints} pts
                    </span>
                  </div>

                  <h2 className="mt-2.5 font-display text-lg font-bold text-[#1B241E] dark:text-[#EEF2ED]">
                    {ch.title}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#58665C] dark:text-[#98A99D]">
                    {ch.description}
                  </p>

                  <div className="mt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[#1B241E] dark:text-[#EEF2ED]">
                        {ch.progressLabel}
                      </span>
                      <span className="font-mono tabular-nums text-[#58665C] dark:text-[#98A99D]">
                        Target: {ch.targetLabel}
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#EAF1EC] dark:bg-[#1E2C23]">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          ch.completed ? 'bg-[#1B5E3F] dark:bg-[#3FA372]' : meta.barColor
                        }`}
                        style={{ width: `${Math.min(100, Math.max(0, ch.percent))}%` }}
                        role="progressbar"
                        aria-valuenow={ch.percent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${ch.title} progress`}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E4E8E0] pt-4 dark:border-[#26332A]">
                  <span className="text-xs text-[#58665C] dark:text-[#98A99D]">
                    {ch.completed ? (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#1B5E3F] dark:text-[#3FA372]">
                        <CheckCircle2 className="h-4 w-4" />
                        Completed ({ch.percent}%)
                      </span>
                    ) : (
                      <span className="font-mono tabular-nums">
                        {ch.percent}% complete · Auto-tracked
                      </span>
                    )}
                  </span>

                  {!ch.completed && (
                    <button
                      type="button"
                      onClick={() => onToggleJoin(ch.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        ch.joined
                          ? 'bg-[#EAF1EC] text-[#1B5E3F] hover:bg-[#D5DFD7] dark:bg-[#1E2C23] dark:text-[#3FA372] dark:hover:bg-[#263A2E]'
                          : 'border border-[#D5DFD7] text-[#58665C] hover:bg-[#F6F7F4] hover:text-[#1B241E] dark:border-[#2C3B31] dark:text-[#98A99D] dark:hover:bg-[#1E2C23]'
                      }`}
                    >
                      {ch.joined ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Tracking</span>
                        </>
                      ) : (
                        <>
                          <Circle className="h-3.5 w-3.5" />
                          <span>Join challenge</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
