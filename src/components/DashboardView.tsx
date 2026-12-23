import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  Plus,
  TrendingDown,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  ArrowRight,
  Pencil,
  Trash2,
  Award,
  Flame,
  Flag,
} from 'lucide-react';
import type {
  AchievementBadge,
  ActivityRecord,
  DashboardStats,
  EcoScoreBreakdown,
  RecommendationEngine,
  RecommendationItem,
  SustainabilityChallenge,
} from '../shared/types.ts';

export const CATEGORY_COLORS = {
  transportation: '#1B5E3F',
  food: '#C4843E',
  energy: '#3B6E8C',
};

const CATEGORY_COLORS_DARK = {
  transportation: '#3FA372',
  food: '#E09F56',
  energy: '#5C9FC2',
};

const CATEGORY_LABELS: Record<string, string> = {
  transportation: 'Transportation',
  food: 'Food',
  energy: 'Household Energy',
  general: 'General',
};

interface DashboardViewProps {
  displayName: string;
  isDemo: boolean;
  theme: 'light' | 'dark';
  stats: DashboardStats;
  ecoScore: EcoScoreBreakdown;
  activities: ActivityRecord[];
  recommendations: RecommendationItem[];
  completedSavingsKg: number;
  achievements: AchievementBadge[];
  challenges: SustainabilityChallenge[];
  totalPoints: number;
  trendDays: number;
  recLoading: boolean;
  recEngine: RecommendationEngine;
  onTrendDaysChange: (days: number) => void;
  onOpenAdd: () => void;
  onEditActivity: (act: ActivityRecord) => void;
  onDeleteActivity: (act: ActivityRecord) => void;
  onRefreshRecs: () => void;
  onCompleteRec: (id: string) => void;
  onNavigate: (tab: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  displayName,
  isDemo,
  theme,
  stats,
  ecoScore,
  activities,
  recommendations,
  completedSavingsKg,
  achievements,
  challenges,
  totalPoints,
  trendDays,
  recLoading,
  recEngine,
  onTrendDaysChange,
  onOpenAdd,
  onEditActivity,
  onDeleteActivity,
  onRefreshRecs,
  onCompleteRec,
  onNavigate,
}) => {
  const colors = theme === 'dark' ? CATEGORY_COLORS_DARK : CATEGORY_COLORS;
  const gridStroke = theme === 'dark' ? '#26332A' : '#E4E8E0';
  const axisTick = theme === 'dark' ? '#98A99D' : '#58665C';

  const donutData = [
    { name: 'Transportation', key: 'transportation', value: stats.byCategoryMonth.transportation, color: colors.transportation },
    { name: 'Food', key: 'food', value: stats.byCategoryMonth.food, color: colors.food },
    { name: 'Energy', key: 'energy', value: stats.byCategoryMonth.energy, color: colors.energy },
  ].filter((d) => d.value > 0);

  const recentActivities = activities.slice(0, 6);
  const activeRecs = recommendations.filter((r) => r.status === 'active').slice(0, 3);
  const unlockedBadges = achievements.filter((b) => b.unlocked);

  const budgetTone =
    stats.budgetStatus === 'exceeded'
      ? { bar: 'bg-[#B42318] dark:bg-[#F97066]', text: 'text-[#B42318] dark:text-[#F97066]', label: 'Over monthly budget', Icon: AlertTriangle }
      : stats.budgetStatus === 'warning'
        ? { bar: 'bg-[#B54708] dark:bg-[#FDB022]', text: 'text-[#B54708] dark:text-[#FDB022]', label: 'Approaching budget limit', Icon: AlertTriangle }
        : { bar: 'bg-[#1B5E3F] dark:bg-[#3FA372]', text: 'text-[#1B5E3F] dark:text-[#3FA372]', label: 'On track', Icon: CheckCircle2 };

  const BudgetIcon = budgetTone.Icon;
  const progressWidth = Math.min(100, Math.max(0, stats.budgetConsumedPercent));

  const ecoRadius = 42;
  const ecoCircumference = 2 * Math.PI * ecoRadius;
  const ecoOffset = ecoCircumference * (1 - Math.min(100, Math.max(0, ecoScore.total)) / 100);
  const ecoStrokeColor =
    !ecoScore.hasData
      ? theme === 'dark'
        ? '#394A3E'
        : '#CBD5CE'
      : ecoScore.total >= 70
        ? theme === 'dark'
          ? '#3FA372'
          : '#1B5E3F'
        : ecoScore.total >= 50
          ? '#C4843E'
          : '#B42318';
  const completedChallenges = challenges.filter((c) => c.completed).length;
  const previewChallenges = challenges.slice(0, 3);
  const recEngineText =
    recEngine === 'gemini_ai'
      ? 'Powered by Gemini AI'
      : recEngine === 'groq_ai'
        ? 'Powered by Groq AI'
        : 'Rule-based pattern analysis';

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#1B241E] dark:text-[#EEF2ED] sm:text-3xl">
            Welcome back, {displayName.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-[#58665C] dark:text-[#98A99D]">
            Rolling 30-day footprint summary
            {isDemo ? ' · Sample demo data loaded (changes persist in this browser)' : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAdd}
          className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#1B5E3F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#154B32] dark:bg-[#3FA372] dark:text-[#0E1410] dark:hover:bg-[#4FB583] transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Quick Add Activity</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[#E4E8E0] bg-white p-5 dark:border-[#26332A] dark:bg-[#151E18]">
          <p className="text-xs font-medium text-[#58665C] dark:text-[#98A99D]">Last 30 Days</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums tracking-tight text-[#1B241E] dark:text-[#EEF2ED]">
            {stats.monthKg.toFixed(1)}
            <span className="ml-1.5 font-sans text-sm font-normal text-[#58665C] dark:text-[#98A99D]">kg CO₂e</span>
          </p>
          <div className="mt-2 flex items-center gap-1.5 text-xs">
            {stats.monthDeltaPercent !== null ? (
              stats.monthDeltaPercent <= 0 ? (
                <>
                  <TrendingDown className="h-3.5 w-3.5 text-[#1B5E3F] dark:text-[#3FA372]" />
                  <span className="font-medium text-[#1B5E3F] dark:text-[#3FA372] tabular-nums">
                    {Math.abs(stats.monthDeltaPercent)}% lower than prior 30 days
                  </span>
                </>
              ) : (
                <>
                  <TrendingUp className="h-3.5 w-3.5 text-[#B42318] dark:text-[#F97066]" />
                  <span className="font-medium text-[#B42318] dark:text-[#F97066] tabular-nums">
                    +{stats.monthDeltaPercent}% vs prior 30 days
                  </span>
                </>
              )
            ) : (
              <span className="text-[#58665C] dark:text-[#98A99D]">
                Avg {stats.dailyAverageMonthKg.toFixed(1)} kg/day
              </span>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4E8E0] bg-white p-5 dark:border-[#26332A] dark:bg-[#151E18]">
          <p className="text-xs font-medium text-[#58665C] dark:text-[#98A99D]">This Week (7 Days)</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums tracking-tight text-[#1B241E] dark:text-[#EEF2ED]">
            {stats.weekKg.toFixed(1)}
            <span className="ml-1.5 font-sans text-sm font-normal text-[#58665C] dark:text-[#98A99D]">kg CO₂e</span>
          </p>
          <p className="mt-2 text-xs text-[#58665C] dark:text-[#98A99D] tabular-nums">
            Today: {stats.todayKg.toFixed(1)} kg CO₂e
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E8E0] bg-white p-5 dark:border-[#26332A] dark:bg-[#151E18]">
          <p className="text-xs font-medium text-[#58665C] dark:text-[#98A99D]">Monthly Carbon Budget</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums tracking-tight text-[#1B241E] dark:text-[#EEF2ED]">
            {stats.budgetConsumedPercent.toFixed(0)}%
            <span className="ml-1.5 font-sans text-sm font-normal text-[#58665C] dark:text-[#98A99D]">
              of {stats.budget.monthlyTargetKg} kg
            </span>
          </p>
          <div className={`mt-2 flex items-center gap-1.5 text-xs font-medium ${budgetTone.text}`}>
            <BudgetIcon className="h-3.5 w-3.5 shrink-0" />
            <span>{budgetTone.label}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4E8E0] bg-white p-5 dark:border-[#26332A] dark:bg-[#151E18]">
          <p className="text-xs font-medium text-[#58665C] dark:text-[#98A99D]">Consistency & Points</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums tracking-tight text-[#1B241E] dark:text-[#EEF2ED]">
            {totalPoints}
            <span className="ml-1.5 font-sans text-sm font-normal text-[#58665C] dark:text-[#98A99D]">pts</span>
          </p>
          <div className="mt-2 flex items-center gap-3 text-xs text-[#58665C] dark:text-[#98A99D] tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Flame className="h-3.5 w-3.5 text-[#C4843E]" />
              {stats.streakDays}d streak
            </span>
            <span aria-hidden="true">·</span>
            <span>{unlockedBadges.length}/{achievements.length} badges</span>
          </div>
        </div>
      </div>

      {/* Eco Score Card */}
      <section className="rounded-2xl border border-[#E4E8E0] bg-white p-6 dark:border-[#26332A] dark:bg-[#151E18]">
        <div className="grid gap-6 md:grid-cols-12 md:items-center">
          <div className="flex items-center gap-5 md:col-span-4">
            <div className="relative h-28 w-28 shrink-0">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                <circle
                  cx="50"
                  cy="50"
                  r={ecoRadius}
                  fill="none"
                  stroke={theme === 'dark' ? '#1E2C23' : '#EAF1EC'}
                  strokeWidth="8"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={ecoRadius}
                  fill="none"
                  stroke={ecoStrokeColor}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ecoCircumference}
                  strokeDashoffset={ecoOffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-3xl font-bold tabular-nums text-[#1B241E] dark:text-[#EEF2ED]">
                  {ecoScore.hasData ? ecoScore.total : '—'}
                </span>
                <span className="text-[10px] font-medium uppercase tracking-wider text-[#58665C] dark:text-[#98A99D]">
                  / 100
                </span>
              </div>
            </div>

            <div className="min-w-0">
              <p className="text-xs font-medium text-[#58665C] dark:text-[#98A99D]">Eco Score</p>
              <h2 className="mt-0.5 font-display text-xl font-bold text-[#1B241E] dark:text-[#EEF2ED]">
                {ecoScore.label}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#58665C] dark:text-[#98A99D]">
                {ecoScore.hasData
                  ? 'Updated automatically from your footprint, budget adherence, sustainable mix, and progress.'
                  : 'Log your first activity to calculate your personal sustainability score.'}
              </p>
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2 md:col-span-8 md:border-l md:border-[#E4E8E0] md:pl-6 dark:md:border-[#26332A]">
            {([
              { label: 'Carbon footprint', data: ecoScore.components.footprint },
              { label: 'Budget adherence', data: ecoScore.components.budget },
              { label: 'Sustainable habits', data: ecoScore.components.habits },
              { label: 'Progress & actions', data: ecoScore.components.progress },
            ]).map((item) => {
              const pct = Math.min(100, Math.round((item.data.score / item.data.max) * 100));
              return (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1B241E] dark:text-[#EEF2ED]">
                      {item.label}
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-[#1B5E3F] dark:text-[#3FA372]">
                      {item.data.score}/{item.data.max}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EAF1EC] dark:bg-[#1E2C23]">
                    <div
                      className="h-full rounded-full bg-[#1B5E3F] transition-all duration-300 dark:bg-[#3FA372]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-[11px] leading-snug text-[#58665C] dark:text-[#98A99D]">
                    {item.data.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Charts Row */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Historical Emissions Trend Chart */}
        <section className="rounded-2xl border border-[#E4E8E0] bg-white p-6 dark:border-[#26332A] dark:bg-[#151E18] lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#1B241E] dark:text-[#EEF2ED]">
                Emissions trend
              </h2>
              <p className="text-xs text-[#58665C] dark:text-[#98A99D]">
                Daily estimated carbon footprint in kg CO₂e
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-[#F6F7F4] p-1 dark:bg-[#0E1410]">
              {[7, 30, 60].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onTrendDaysChange(d)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    trendDays === d
                      ? 'bg-white text-[#1B241E] shadow-sm dark:bg-[#1E2C23] dark:text-[#EEF2ED]'
                      : 'text-[#58665C] hover:text-[#1B241E] dark:text-[#98A99D]'
                  }`}
                >
                  {d} Days
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 h-[270px] w-full">
            {activities.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-[#D5DFD7] text-center dark:border-[#2C3B31]">
                <p className="text-sm font-medium text-[#1B241E] dark:text-[#EEF2ED]">
                  No activity data yet
                </p>
                <p className="mt-1 text-xs text-[#58665C] dark:text-[#98A99D]">
                  Log your first commute, meal, or utility reading to see your trend chart.
                </p>
                <button
                  type="button"
                  onClick={onOpenAdd}
                  className="mt-3 rounded-lg bg-[#1B5E3F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#154B32] dark:bg-[#3FA372] dark:text-[#0E1410]"
                >
                  Log First Activity
                </button>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.trend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="ecoAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={colors.transportation} stopOpacity={0.28} />
                      <stop offset="95%" stopColor={colors.transportation} stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: axisTick, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={22}
                  />
                  <YAxis
                    tick={{ fill: axisTick, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    unit=" kg"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme === 'dark' ? '#151E18' : '#FFFFFF',
                      borderColor: theme === 'dark' ? '#26332A' : '#E4E8E0',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: theme === 'dark' ? '#EEF2ED' : '#1B241E',
                    }}
                    formatter={(val: unknown) => [`${Number(val).toFixed(2)} kg CO₂e`, 'Total']}
                  />
                  <Area
                    type="monotone"
                    dataKey="total"
                    stroke={colors.transportation}
                    strokeWidth={2.25}
                    fillOpacity={1}
                    fill="url(#ecoAreaGrad)"
                    activeDot={{ r: 5 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* Category Donut Chart */}
        <section className="flex flex-col rounded-2xl border border-[#E4E8E0] bg-white p-6 dark:border-[#26332A] dark:bg-[#151E18] lg:col-span-4">
          <h2 className="font-display text-lg font-bold text-[#1B241E] dark:text-[#EEF2ED]">
            Category breakdown
          </h2>
          <p className="text-xs text-[#58665C] dark:text-[#98A99D]">Share of last 30 days</p>

          <div className="relative mt-3 h-[190px] w-full">
            {donutData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-[#58665C] dark:text-[#98A99D]">
                Waiting for logged entries
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donutData}
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                    stroke="none"
                  >
                    {donutData.map((entry) => (
                      <Cell key={entry.key} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme === 'dark' ? '#151E18' : '#FFFFFF',
                      borderColor: theme === 'dark' ? '#26332A' : '#E4E8E0',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: theme === 'dark' ? '#EEF2ED' : '#1B241E',
                    }}
                    formatter={(val: unknown) => [`${Number(val).toFixed(1)} kg CO₂e`, '']}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
            {donutData.length > 0 && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-lg font-semibold tabular-nums text-[#1B241E] dark:text-[#EEF2ED]">
                  {stats.monthKg.toFixed(0)}
                </span>
                <span className="text-[11px] text-[#58665C] dark:text-[#98A99D]">kg CO₂e</span>
              </div>
            )}
          </div>

          <div className="mt-4 space-y-2.5 border-t border-[#E4E8E0] pt-4 dark:border-[#26332A]">
            {(['transportation', 'food', 'energy'] as const).map((cat) => {
              const val = stats.byCategoryMonth[cat];
              const pct = stats.monthKg > 0 ? Math.round((val / stats.monthKg) * 100) : 0;
              return (
                <div key={cat} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 text-[#1B241E] dark:text-[#EEF2ED]">
                    <span
                      className="h-2.5 w-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: colors[cat] }}
                      aria-hidden="true"
                    />
                    {CATEGORY_LABELS[cat]}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-[#58665C] dark:text-[#98A99D]">
                    {val.toFixed(1)} kg · {pct}%
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Budget Progress Bar */}
      <section className="rounded-2xl border border-[#E4E8E0] bg-white p-6 dark:border-[#26332A] dark:bg-[#151E18]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1B241E] dark:text-[#EEF2ED]">
              Monthly carbon budget progress
            </h2>
            <p className="mt-0.5 text-sm text-[#58665C] dark:text-[#98A99D]">
              <span className="font-mono tabular-nums font-semibold text-[#1B241E] dark:text-[#EEF2ED]">
                {stats.monthKg.toFixed(1)} kg
              </span>{' '}
              used of{' '}
              <span className="font-mono tabular-nums font-semibold text-[#1B241E] dark:text-[#EEF2ED]">
                {stats.budget.monthlyTargetKg} kg CO₂e
              </span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {stats.budgetRemainingKg >= 0
                  ? `${stats.budgetRemainingKg.toFixed(1)} kg remaining`
                  : `${Math.abs(stats.budgetRemainingKg).toFixed(1)} kg over target`}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('budgets')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B5E3F] hover:underline dark:text-[#3FA372]"
          >
            Adjust budget
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-[#EAF1EC] dark:bg-[#1E2C23]">
          <div
            className={`h-full rounded-full transition-all duration-300 ${budgetTone.bar}`}
            style={{ width: `${progressWidth}%` }}
            role="progressbar"
            aria-valuenow={Math.round(stats.budgetConsumedPercent)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Monthly carbon budget consumed"
          />
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {(['transportation', 'food', 'energy'] as const).map((cat) => {
            const used = stats.byCategoryMonth[cat];
            const target = Math.max(1, stats.budget.categoryTargets[cat]);
            const pct = Math.round((used / target) * 100);
            return (
              <div key={cat} className="text-xs">
                <div className="flex items-center justify-between text-[#58665C] dark:text-[#98A99D]">
                  <span className="font-medium text-[#1B241E] dark:text-[#EEF2ED]">
                    {CATEGORY_LABELS[cat]}
                  </span>
                  <span className="font-mono tabular-nums">
                    {used.toFixed(1)} / {target} kg ({pct}%)
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EAF1EC] dark:bg-[#1E2C23]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, pct)}%`,
                      backgroundColor: pct > 100 ? '#B42318' : colors[cat],
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {!stats.budgetIsBalanced && (
          <p className="mt-4 flex items-center gap-1.5 text-xs font-medium text-[#B54708] dark:text-[#FDB022]">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>
              Category targets total {stats.budgetCategorySum} kg vs {stats.budget.monthlyTargetKg} kg overall target. Open Carbon Budget to rebalance.
            </span>
          </p>
        )}
      </section>

      {/* Monthly Challenges Compact Strip */}
      <section className="rounded-2xl border border-[#E4E8E0] bg-white p-6 dark:border-[#26332A] dark:bg-[#151E18]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Flag className="h-4 w-4 text-[#1B5E3F] dark:text-[#3FA372]" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#1B241E] dark:text-[#EEF2ED]">
                Monthly sustainability challenges
              </h2>
              <p className="text-xs text-[#58665C] dark:text-[#98A99D]">
                {completedChallenges} of {challenges.length} completed · Auto-updated from your logs
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('challenges')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B5E3F] hover:underline dark:text-[#3FA372]"
          >
            View challenges
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {previewChallenges.map((ch) => (
            <div
              key={ch.id}
              className="rounded-xl border border-[#E4E8E0] p-4 dark:border-[#26332A]"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className={ch.completed ? 'font-semibold text-[#1B5E3F] dark:text-[#3FA372]' : 'text-[#58665C] dark:text-[#98A99D]'}>
                  {ch.completed ? 'Completed' : `${ch.percent}% complete`}
                </span>
                <span className="font-mono font-semibold tabular-nums text-[#58665C] dark:text-[#98A99D]">
                  +{ch.rewardPoints} pts
                </span>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-[#1B241E] dark:text-[#EEF2ED]">
                {ch.title}
              </p>
              <p className="mt-1 text-xs text-[#58665C] dark:text-[#98A99D]">
                {ch.progressLabel}
              </p>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EAF1EC] dark:bg-[#1E2C23]">
                <div
                  className="h-full rounded-full bg-[#1B5E3F] transition-all duration-300 dark:bg-[#3FA372]"
                  style={{ width: `${Math.min(100, Math.max(0, ch.percent))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recommendations + Badges Split */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section className="rounded-2xl border border-[#E4E8E0] bg-white p-6 dark:border-[#26332A] dark:bg-[#151E18] lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#1B241E] dark:text-[#EEF2ED]">
                Personalized recommendations
              </h2>
              <p className="text-xs text-[#58665C] dark:text-[#98A99D]">
                {recEngineText}
                {completedSavingsKg > 0 ? ` · Est. ${completedSavingsKg.toFixed(1)} kg/mo saved` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={onRefreshRecs}
              disabled={recLoading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D5DFD7] px-3 py-1.5 text-xs font-semibold text-[#1B241E] hover:bg-[#EAF1EC] disabled:opacity-60 dark:border-[#2C3B31] dark:text-[#EEF2ED] dark:hover:bg-[#1E2C23] transition-colors"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${recLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          <div className="mt-4 divide-y divide-[#E4E8E0] dark:divide-[#26332A]">
            {activeRecs.length === 0 ? (
              <p className="py-6 text-sm text-[#58665C] dark:text-[#98A99D]">
                You've completed your current recommendations. Click Refresh to generate new ideas from your latest logs.
              </p>
            ) : (
              activeRecs.map((rec) => (
                <div key={rec.id} className="py-4 first:pt-2 last:pb-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#58665C] dark:text-[#98A99D]">
                    <span>
                      {rec.priority === 'high' ? 'High priority' : rec.priority === 'medium' ? 'Medium priority' : 'Low priority'}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {CATEGORY_LABELS[rec.category]}
                      {rec.estimatedSavingsKgPerMonth !== null && (
                        <>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums font-medium text-[#1B5E3F] dark:text-[#3FA372]">
                            Est. -{rec.estimatedSavingsKgPerMonth.toFixed(1)} kg/mo
                          </span>
                        </>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => onCompleteRec(rec.id)}
                      className="text-xs font-semibold text-[#1B5E3F] hover:underline dark:text-[#3FA372]"
                    >
                      Mark done
                    </button>
                  </div>
                  <h3 className="mt-1 font-display text-base font-semibold text-[#1B241E] dark:text-[#EEF2ED]">
                    {rec.title}
                  </h3>
                  <p className="mt-1 text-sm text-[#58665C] dark:text-[#98A99D]">{rec.action}</p>
                </div>
              ))
            )}
          </div>

          <div className="mt-3 border-t border-[#E4E8E0] pt-3 dark:border-[#26332A]">
            <button
              type="button"
              onClick={() => onNavigate('recommendations')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B5E3F] hover:underline dark:text-[#3FA372]"
            >
              View all recommendations
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>

        <section className="rounded-2xl border border-[#E4E8E0] bg-white p-6 dark:border-[#26332A] dark:bg-[#151E18] lg:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#1B241E] dark:text-[#EEF2ED]">
                Achievement badges
              </h2>
              <p className="text-xs text-[#58665C] dark:text-[#98A99D]">
                {unlockedBadges.length} of {achievements.length} unlocked · {totalPoints} pts
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('achievements')}
              className="text-xs font-semibold text-[#1B5E3F] hover:underline dark:text-[#3FA372]"
            >
              View all
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {achievements.slice(0, 4).map((badge) => {
              const pct = Math.min(100, Math.round((badge.progress / Math.max(1, badge.target)) * 100));
              return (
                <div
                  key={badge.id}
                  className="flex items-start gap-3 border-t border-[#E4E8E0] pt-3 first:border-t-0 first:pt-0 dark:border-[#26332A]"
                >
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      badge.unlocked
                        ? 'bg-[#EAF1EC] text-[#1B5E3F] dark:bg-[#1E2C23] dark:text-[#3FA372]'
                        : 'bg-[#F6F7F4] text-[#8FA194] dark:bg-[#0E1410] dark:text-[#58665C]'
                    }`}
                  >
                    <Award className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-[#1B241E] dark:text-[#EEF2ED]">
                        {badge.title}
                      </p>
                      <span className="font-mono text-xs tabular-nums text-[#58665C] dark:text-[#98A99D]">
                        {badge.unlocked ? `+${badge.points} pts` : `${badge.progress}/${badge.target}`}
                      </span>
                    </div>
                    <p className="text-xs text-[#58665C] dark:text-[#98A99D]">{badge.criteria}</p>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EAF1EC] dark:bg-[#1E2C23]">
                      <div
                        className={`h-full rounded-full ${
                          badge.unlocked
                            ? 'bg-[#1B5E3F] dark:bg-[#3FA372]'
                            : 'bg-[#8FA194] dark:bg-[#495B4E]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Recent Activities Table */}
      <section className="rounded-2xl border border-[#E4E8E0] bg-white dark:border-[#26332A] dark:bg-[#151E18]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E8E0] px-6 py-4 dark:border-[#26332A]">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1B241E] dark:text-[#EEF2ED]">
              Recent activities
            </h2>
            <p className="text-xs text-[#58665C] dark:text-[#98A99D]">
              Click edit to inspect or adjust factor assumptions
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('tracker')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B5E3F] hover:underline dark:text-[#3FA372]"
          >
            All activities
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {recentActivities.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-medium text-[#1B241E] dark:text-[#EEF2ED]">
              No activities logged yet
            </p>
            <p className="mt-1 text-xs text-[#58665C] dark:text-[#98A99D]">
              Add your first transportation, food, or household energy record to begin tracking.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E4E8E0] text-xs font-medium text-[#58665C] dark:border-[#26332A] dark:text-[#98A99D]">
                  <th className="px-6 py-3">Activity</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Quantity</th>
                  <th className="px-4 py-3 text-right">Est. CO₂e</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E8E0] dark:divide-[#26332A]">
                {recentActivities.map((act) => (
                  <tr
                    key={act.id}
                    className="hover:bg-[#F6F7F4]/70 dark:hover:bg-[#1E2C23]/50 transition-colors"
                  >
                    <td className="px-6 py-3.5">
                      <p className="font-medium text-[#1B241E] dark:text-[#EEF2ED]">{act.title}</p>
                      <p className="text-xs text-[#58665C] dark:text-[#98A99D]">
                        {act.calculation.source}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#58665C] dark:text-[#98A99D]">
                      {CATEGORY_LABELS[act.category]}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-[#58665C] dark:text-[#98A99D] whitespace-nowrap">
                      {act.date}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#1B241E] dark:text-[#EEF2ED] whitespace-nowrap">
                      {act.quantity} {act.unit}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold tabular-nums text-[#1B241E] dark:text-[#EEF2ED] whitespace-nowrap">
                      {act.co2eKg.toFixed(2)} kg
                    </td>
                    <td className="px-6 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onEditActivity(act)}
                        aria-label={`Edit ${act.title}`}
                        className="mr-1 rounded-md p-1.5 text-[#58665C] hover:bg-[#EAF1EC] hover:text-[#1B241E] dark:text-[#98A99D] dark:hover:bg-[#1E2C23] dark:hover:text-[#EEF2ED] transition-colors"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteActivity(act)}
                        aria-label={`Delete ${act.title}`}
                        className="rounded-md p-1.5 text-[#58665C] hover:bg-[#FEF3F2] hover:text-[#B42318] dark:text-[#98A99D] dark:hover:bg-[#2A1614] dark:hover:text-[#F97066] transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
