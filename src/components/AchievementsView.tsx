import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Flame } from 'lucide-react';
import type { AchievementBadge, PointsBreakdown } from '../shared/types.ts';

interface AchievementsViewProps {
  badges: AchievementBadge[];
  pointsBreakdown: PointsBreakdown;
  streakDays: number;
}

export const AchievementsView: React.FC<AchievementsViewProps> = ({
  badges,
  pointsBreakdown,
  streakDays,
}) => {
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'locked'>('all');

  const filtered = useMemo(() => {
    return badges.filter((b) => {
      if (filter === 'unlocked') return b.unlocked;
      if (filter === 'locked') return !b.unlocked;
      return true;
    });
  }, [badges, filter]);

  const unlockedCount = badges.filter((b) => b.unlocked).length;
  const maxBadgePoints = badges.reduce((sum, b) => sum + b.points, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#1B241E] dark:text-[#EEF2ED] sm:text-3xl">
          Achievements
        </h1>
        <p className="mt-1 text-sm text-[#58665C] dark:text-[#98A99D]">
          Earn points from unlocked badges, sustainable activities (+5 pts each), completed recommendations (+25 pts each), and monthly challenges.
        </p>
      </div>

      {/* Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E4E8E0] bg-white p-5 dark:border-[#26332A] dark:bg-[#151E18]">
          <p className="text-xs font-medium text-[#58665C] dark:text-[#98A99D]">Total points earned</p>
          <p className="mt-1.5 font-mono text-3xl font-semibold tabular-nums text-[#1B5E3F] dark:text-[#3FA372]">
            {pointsBreakdown.total}
            <span className="ml-1.5 font-sans text-xs font-normal text-[#58665C] dark:text-[#98A99D]">
              pts
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E8E0] bg-white p-5 dark:border-[#26332A] dark:bg-[#151E18]">
          <p className="text-xs font-medium text-[#58665C] dark:text-[#98A99D]">Badges unlocked</p>
          <p className="mt-1.5 font-mono text-3xl font-semibold tabular-nums text-[#1B241E] dark:text-[#EEF2ED]">
            {unlockedCount}
            <span className="ml-1.5 font-sans text-xs font-normal text-[#58665C] dark:text-[#98A99D]">
              of {badges.length}
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E8E0] bg-white p-5 dark:border-[#26332A] dark:bg-[#151E18]">
          <p className="text-xs font-medium text-[#58665C] dark:text-[#98A99D]">Active logging streak</p>
          <p className="mt-1.5 inline-flex items-baseline gap-2 font-mono text-3xl font-semibold tabular-nums text-[#1B241E] dark:text-[#EEF2ED]">
            <Flame className="h-6 w-6 self-center text-[#C4843E]" />
            {streakDays}
            <span className="font-sans text-xs font-normal text-[#58665C] dark:text-[#98A99D]">days</span>
          </p>
        </div>
      </div>

      {/* Points Breakdown */}
      <section className="rounded-2xl border border-[#E4E8E0] bg-white p-5 dark:border-[#26332A] dark:bg-[#151E18]">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="border-b border-[#E4E8E0] pb-3 sm:border-b-0 sm:pb-0 lg:border-r lg:pr-4 dark:border-[#26332A]">
            <p className="text-xs text-[#58665C] dark:text-[#98A99D]">Unlocked badges</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#1B241E] dark:text-[#EEF2ED]">
              {pointsBreakdown.badgePoints}
              <span className="ml-1 font-sans text-xs font-normal text-[#58665C] dark:text-[#98A99D]">
                / {maxBadgePoints}
              </span>
            </p>
          </div>
          <div className="border-b border-[#E4E8E0] pb-3 sm:border-b-0 sm:pb-0 lg:border-r lg:pr-4 dark:border-[#26332A]">
            <p className="text-xs text-[#58665C] dark:text-[#98A99D]">Sustainable activities</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#1B241E] dark:text-[#EEF2ED]">
              {pointsBreakdown.sustainableActivityPoints} pts
            </p>
          </div>
          <div className="border-b border-[#E4E8E0] pb-3 sm:border-b-0 sm:pb-0 lg:border-r lg:pr-4 dark:border-[#26332A]">
            <p className="text-xs text-[#58665C] dark:text-[#98A99D]">Completed recommendations</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#1B241E] dark:text-[#EEF2ED]">
              {pointsBreakdown.recommendationPoints} pts
            </p>
          </div>
          <div>
            <p className="text-xs text-[#58665C] dark:text-[#98A99D]">Completed challenges</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#1B241E] dark:text-[#EEF2ED]">
              {pointsBreakdown.challengePoints} pts
            </p>
          </div>
        </div>
      </section>


      {/* Filter */}
      <div className="inline-flex items-center gap-1 rounded-lg bg-white p-1 border border-[#E4E8E0] dark:border-[#26332A] dark:bg-[#151E18]">
        {(['all', 'unlocked', 'locked'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
              filter === tab
                ? 'bg-[#EAF1EC] text-[#1B5E3F] dark:bg-[#1E2C23] dark:text-[#3FA372]'
                : 'text-[#58665C] hover:text-[#1B241E] dark:text-[#98A99D]'
            }`}
          >
            {tab === 'locked' ? 'In progress' : tab}
          </button>
        ))}
      </div>

      {/* Badges Grid */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((badge) => {
          const pct = Math.min(100, Math.round((badge.progress / Math.max(1, badge.target)) * 100));
          return (
            <article
              key={badge.id}
              className={`rounded-2xl border p-5 transition-colors ${
                badge.unlocked
                  ? 'border-[#1B5E3F]/35 bg-white dark:border-[#3FA372]/35 dark:bg-[#151E18]'
                  : 'border-[#E4E8E0] bg-white/80 dark:border-[#26332A] dark:bg-[#151E18]/70'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                    badge.unlocked
                      ? 'bg-[#EAF1EC] text-[#1B5E3F] dark:bg-[#1E2C23] dark:text-[#3FA372]'
                      : 'bg-[#F6F7F4] text-[#8FA194] dark:bg-[#0E1410] dark:text-[#58665C]'
                  }`}
                >
                  <Award className="h-5 w-5" />
                </div>
                <span className="font-mono text-xs font-semibold tabular-nums text-[#58665C] dark:text-[#98A99D]">
                  +{badge.points} pts
                </span>
              </div>

              <h2 className="mt-4 font-display text-lg font-bold text-[#1B241E] dark:text-[#EEF2ED]">
                {badge.title}
              </h2>
              <p className="mt-1 text-sm text-[#58665C] dark:text-[#98A99D]">{badge.description}</p>

              <div className="mt-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#58665C] dark:text-[#98A99D]">{badge.criteria}</span>
                  {badge.unlocked ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#1B5E3F] dark:text-[#3FA372]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Unlocked
                    </span>
                  ) : (
                    <span className="font-mono tabular-nums text-[#1B241E] dark:text-[#EEF2ED]">
                      {badge.progress}/{badge.target}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EAF1EC] dark:bg-[#1E2C23]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      badge.unlocked
                        ? 'bg-[#1B5E3F] dark:bg-[#3FA372]'
                        : 'bg-[#8FA194] dark:bg-[#495B4E]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
