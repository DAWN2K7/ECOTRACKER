import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw, CheckCircle2, RotateCcw, X, AlertTriangle, Check } from 'lucide-react';
import type {
  RecommendationEngine,
  RecommendationItem,
  RecommendationPriority,
} from '../shared/types.ts';

interface RecommendationsViewProps {
  recommendations: RecommendationItem[];
  engine: RecommendationEngine;
  geminiConfigured: boolean;
  groqConfigured: boolean;
  completedSavingsKg: number;
  warning: string | null;
  retryAfterUntil?: number | null;
  loading: boolean;
  onRefresh: () => void;
  onSetStatus: (id: string, status: 'completed' | 'dismissed' | 'active') => void;
}

const PRIORITY_ORDER: Record<RecommendationPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

function engineLabel(source: RecommendationEngine): string {
  if (source === 'gemini_ai') return 'Gemini AI';
  if (source === 'groq_ai') return 'Groq AI';
  return 'Rule-based';
}

export const RecommendationsView: React.FC<RecommendationsViewProps> = ({
  recommendations,
  engine,
  geminiConfigured,
  groqConfigured,
  completedSavingsKg,
  warning,
  retryAfterUntil = null,
  loading,
  onRefresh,
  onSetStatus,
}) => {
  const [filter, setFilter] = useState<'active' | 'completed' | 'dismissed' | 'all'>('active');
  const [cooldownSec, setCooldownSec] = useState(0);

  useEffect(() => {
    const update = () => {
      if (!retryAfterUntil) {
        setCooldownSec(0);
        return;
      }
      const left = Math.max(0, Math.ceil((retryAfterUntil - Date.now()) / 1000));
      setCooldownSec(left);
    };
    update();
    if (!retryAfterUntil || retryAfterUntil <= Date.now()) return;
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [retryAfterUntil]);

  const items = useMemo(() => {
    return recommendations
      .filter((r) => {
        if (filter === 'active') return r.status === 'active';
        if (filter === 'completed') return r.status === 'completed';
        if (filter === 'dismissed') return r.status === 'dismissed';
        return r.status !== 'dismissed';
      })
      .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);
  }, [recommendations, filter]);

  const dismissedCount = useMemo(
    () => recommendations.filter((r) => r.status === 'dismissed').length,
    [recommendations],
  );

  const totalPotentialSavings = useMemo(
    () =>
      recommendations
        .filter((r) => r.status === 'active' && r.estimatedSavingsKgPerMonth !== null)
        .reduce((sum, r) => sum + (r.estimatedSavingsKgPerMonth ?? 0), 0),
    [recommendations],
  );

  const headerSubtitle =
    engine === 'gemini_ai'
      ? 'Personalized with Gemini AI from your recorded transportation, food, and energy history.'
      : engine === 'groq_ai'
        ? 'Personalized with Groq AI from your recorded activity patterns.'
        : geminiConfigured || groqConfigured
          ? 'Rule-based fallback active. Click Refresh to generate new personalized AI recommendations.'
          : 'Using built-in rule-based pattern analyzer from your recorded activities.';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#1B241E] dark:text-[#EEF2ED] sm:text-3xl">
            AI recommendations
          </h1>
          <p className="mt-1 text-sm text-[#58665C] dark:text-[#98A99D]">
            {headerSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading || cooldownSec > 0}
          className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#1B5E3F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#154B32] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#3FA372] dark:text-[#0E1410] dark:hover:bg-[#4FB583] transition-colors"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>
            {loading
              ? 'Analyzing...'
              : cooldownSec > 0
                ? `Retry in ${cooldownSec}s`
                : 'Refresh Recommendations'}
          </span>
        </button>
      </div>

      {warning && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#B54708]/35 bg-[#FFFAEB] px-4 py-3 text-xs text-[#7A2E0E] dark:border-[#FDB022]/35 dark:bg-[#2B2010] dark:text-[#FEC84B]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{warning}</span>
        </div>
      )}

      {/* Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-[#E4E8E0] bg-white p-5 dark:border-[#26332A] dark:bg-[#151E18]">
        <div className="flex flex-wrap items-center gap-8">
          <div>
            <p className="text-xs font-medium text-[#58665C] dark:text-[#98A99D]">
              Active potential reduction
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#1B5E3F] dark:text-[#3FA372]">
              {totalPotentialSavings.toFixed(1)} kg CO₂e / mo
            </p>
          </div>
          <div className="border-l border-[#E4E8E0] pl-8 dark:border-[#26332A]">
            <p className="text-xs font-medium text-[#58665C] dark:text-[#98A99D]">
              Completed estimated savings
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#1B241E] dark:text-[#EEF2ED]">
              {completedSavingsKg.toFixed(1)} kg CO₂e / mo
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F6F7F4] p-1 dark:bg-[#0E1410]">
          {(
            [
              { id: 'active', label: 'Active' },
              { id: 'completed', label: 'Completed' },
              { id: 'all', label: 'All' },
              ...(dismissedCount > 0
                ? [{ id: 'dismissed', label: `Dismissed (${dismissedCount})` }]
                : []),
            ] as Array<{ id: 'active' | 'completed' | 'dismissed' | 'all'; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white text-[#1B241E] shadow-sm dark:bg-[#1E2C23] dark:text-[#EEF2ED]'
                  : 'text-[#58665C] hover:text-[#1B241E] dark:text-[#98A99D]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Recommendation Cards */}
      {items.length === 0 ? (
        <div className="rounded-2xl border border-[#E4E8E0] bg-white p-12 text-center dark:border-[#26332A] dark:bg-[#151E18]">
          <p className="font-display text-lg font-semibold text-[#1B241E] dark:text-[#EEF2ED]">
            No recommendations in this view
          </p>
          <p className="mt-1 text-sm text-[#58665C] dark:text-[#98A99D]">
            Refresh recommendations after logging new activities to generate fresh, non-repeating ideas.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((rec) => {
            const priorityText =
              rec.priority === 'high'
                ? 'High priority'
                : rec.priority === 'medium'
                  ? 'Medium priority'
                  : 'Low priority';
            const priorityColor =
              rec.priority === 'high'
                ? 'text-[#B42318] dark:text-[#F97066]'
                : rec.priority === 'medium'
                  ? 'text-[#B54708] dark:text-[#FDB022]'
                  : 'text-[#58665C] dark:text-[#98A99D]';

            return (
              <article
                key={rec.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-6 dark:bg-[#151E18] ${
                  rec.status === 'completed'
                    ? 'border-[#1B5E3F]/40 dark:border-[#3FA372]/40'
                    : 'border-[#E4E8E0] dark:border-[#26332A]'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-1.5 text-[#58665C] dark:text-[#98A99D]">
                      <span className={`font-semibold ${priorityColor}`}>{priorityText}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{rec.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{engineLabel(rec.source)}</span>
                    </span>
                    {rec.estimatedSavingsKgPerMonth !== null && (
                      <span className="font-mono font-semibold tabular-nums text-[#1B5E3F] dark:text-[#3FA372]">
                        -{rec.estimatedSavingsKgPerMonth.toFixed(1)} kg/mo
                      </span>
                    )}
                  </div>

                  <h2 className="mt-2.5 font-display text-lg font-bold text-[#1B241E] dark:text-[#EEF2ED]">
                    {rec.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#1B241E]/90 dark:text-[#EEF2ED]/90">
                    {rec.action}
                  </p>
                  <p className="mt-2.5 text-xs text-[#58665C] dark:text-[#98A99D]">
                    Why this matters: {rec.rationale}
                  </p>

                  {rec.steps && rec.steps.length > 0 && (
                    <ul className="mt-3.5 space-y-1.5 border-t border-[#E4E8E0] pt-3 dark:border-[#26332A]">
                      {rec.steps.map((step, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-xs text-[#58665C] dark:text-[#98A99D]"
                        >
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1B5E3F] dark:text-[#3FA372]" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E4E8E0] pt-4 dark:border-[#26332A]">
                  {rec.status === 'completed' ? (
                    <>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B5E3F] dark:text-[#3FA372]">
                        <CheckCircle2 className="h-4 w-4" />
                        Completed (+25 pts)
                      </span>
                      <button
                        type="button"
                        onClick={() => onSetStatus(rec.id, 'active')}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#58665C] hover:text-[#1B241E] dark:text-[#98A99D] dark:hover:text-[#EEF2ED]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Undo
                      </button>
                    </>
                  ) : rec.status === 'dismissed' ? (
                    <>
                      <span className="text-xs text-[#58665C] dark:text-[#98A99D]">
                        Dismissed
                      </span>
                      <button
                        type="button"
                        onClick={() => onSetStatus(rec.id, 'active')}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B5E3F] hover:underline dark:text-[#3FA372]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Restore
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onSetStatus(rec.id, 'completed')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#EAF1EC] px-3.5 py-2 text-xs font-semibold text-[#1B5E3F] hover:bg-[#D5DFD7] dark:bg-[#1E2C23] dark:text-[#3FA372] dark:hover:bg-[#263A2E] transition-colors"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Mark Completed
                      </button>
                      <button
                        type="button"
                        onClick={() => onSetStatus(rec.id, 'dismissed')}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#58665C] hover:text-[#1B241E] dark:text-[#98A99D] dark:hover:text-[#EEF2ED]"
                      >
                        <X className="h-3.5 w-3.5" />
                        Dismiss
                      </button>
                    </>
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
