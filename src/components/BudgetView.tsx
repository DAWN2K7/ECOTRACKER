import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Save, Scale } from 'lucide-react';
import { isBudgetBalanced, rebalanceCategoryTargets } from '../shared/scoring.ts';
import type { CarbonBudget, DashboardStats } from '../shared/types.ts';

interface BudgetViewProps {
  budget: CarbonBudget;
  stats: DashboardStats;
  onSave: (next: Omit<CarbonBudget, 'userId' | 'updatedAt'>) => Promise<void>;
}

function parseNonNegative(raw: string): number {
  if (raw.trim() === '') return 0;
  const num = Number(raw);
  return Number.isFinite(num) && num >= 0 ? Math.round(num * 100) / 100 : 0;
}

export const BudgetView: React.FC<BudgetViewProps> = ({ budget, stats, onSave }) => {
  const [monthlyTargetKg, setMonthlyTargetKg] = useState(budget.monthlyTargetKg);
  const [transTarget, setTransTarget] = useState(budget.categoryTargets.transportation);
  const [foodTarget, setFoodTarget] = useState(budget.categoryTargets.food);
  const [energyTarget, setEnergyTarget] = useState(budget.categoryTargets.energy);
  const [alertThresholdPercent, setAlertThresholdPercent] = useState(budget.alertThresholdPercent);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setMonthlyTargetKg(budget.monthlyTargetKg);
    setTransTarget(budget.categoryTargets.transportation);
    setFoodTarget(budget.categoryTargets.food);
    setEnergyTarget(budget.categoryTargets.energy);
    setAlertThresholdPercent(budget.alertThresholdPercent);
    setFormError(null);
  }, [budget]);

  const balance = isBudgetBalanced({
    monthlyTargetKg,
    categoryTargets: {
      transportation: transTarget,
      food: foodTarget,
      energy: energyTarget,
    },
  });

  const safeOverall = Math.max(1, Number(monthlyTargetKg) || 1);
  const pctUsed = Math.round((stats.monthKg / safeOverall) * 100);
  const remaining = Math.round((monthlyTargetKg - stats.monthKg) * 10) / 10;

  const isTargetInvalid = !Number.isFinite(monthlyTargetKg) || monthlyTargetKg < 20;
  const hasNegativeCategory = transTarget < 0 || foodTarget < 0 || energyTarget < 0;

  const statusTone =
    stats.monthKg > monthlyTargetKg
      ? {
          box: 'border-[#B42318]/40 bg-[#FEF3F2] text-[#7A271A] dark:border-[#F97066]/40 dark:bg-[#2A1614] dark:text-[#FDA29B]',
          bar: 'bg-[#B42318] dark:bg-[#F97066]',
          title: 'Monthly target exceeded',
          desc: `Your last 30 days of logged emissions exceed your target by ${Math.abs(remaining).toFixed(1)} kg CO₂e.`,
          Icon: AlertTriangle,
        }
      : pctUsed >= alertThresholdPercent
        ? {
            box: 'border-[#B54708]/40 bg-[#FFFAEB] text-[#7A2E0E] dark:border-[#FDB022]/40 dark:bg-[#2B2010] dark:text-[#FEC84B]',
            bar: 'bg-[#B54708] dark:bg-[#FDB022]',
            title: 'Approaching monthly budget limit',
            desc: `You have consumed ${pctUsed}% of your target, passing your ${alertThresholdPercent}% alert threshold.`,
            Icon: AlertTriangle,
          }
        : {
            box: 'border-[#1B5E3F]/30 bg-[#EAF1EC] text-[#1B5E3F] dark:border-[#3FA372]/30 dark:bg-[#1E2C23] dark:text-[#9BD8B8]',
            bar: 'bg-[#1B5E3F] dark:bg-[#3FA372]',
            title: 'Within monthly carbon budget',
            desc: `You have ${remaining.toFixed(1)} kg CO₂e remaining in your rolling 30-day target.`,
            Icon: CheckCircle2,
          };

  const StatusIcon = statusTone.Icon;

  const handleAutoBalance = () => {
    const nextOverall = Math.max(20, Math.round(Number(monthlyTargetKg) || 20));
    const rebalanced = rebalanceCategoryTargets(nextOverall, {
      transportation: transTarget,
      food: foodTarget,
      energy: energyTarget,
    });
    setMonthlyTargetKg(nextOverall);
    setTransTarget(rebalanced.transportation);
    setFoodTarget(rebalanced.food);
    setEnergyTarget(rebalanced.energy);
    setFormError(null);
  };

  const handleOverallChange = (raw: string) => {
    setMonthlyTargetKg(parseNonNegative(raw));
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (isTargetInvalid) {
      setFormError('Overall monthly target must be at least 20 kg CO₂e.');
      return;
    }

    if (hasNegativeCategory) {
      setFormError('Category allocations cannot be negative.');
      return;
    }

    if (!balance.balanced) {
      const relation = balance.diff > 0 ? 'exceed' : 'are below';
      setFormError(
        `Category allocations (${balance.sum} kg) ${relation} your overall target (${monthlyTargetKg} kg) by ${Math.abs(balance.diff)} kg. Adjust values or click Auto-balance to match.`,
      );
      return;
    }

    setSaving(true);
    try {
      await onSave({
        monthlyTargetKg,
        categoryTargets: {
          transportation: transTarget,
          food: foodTarget,
          energy: energyTarget,
        },
        alertThresholdPercent: Math.min(100, Math.max(50, Number(alertThresholdPercent))),
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save carbon budget.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#1B241E] dark:text-[#EEF2ED] sm:text-3xl">
          Carbon budget
        </h1>
        <p className="mt-1 text-sm text-[#58665C] dark:text-[#98A99D]">
          Set monthly targets across transportation, food, and household energy. Category allocations must add up to your overall target.
        </p>
      </div>

      {/* Alert Banner */}
      <div className={`flex items-start gap-3 rounded-2xl border p-5 ${statusTone.box}`}>
        <StatusIcon className="mt-0.5 h-5 w-5 shrink-0" />
        <div className="flex-1">
          <p className="font-display text-base font-bold">{statusTone.title}</p>
          <p className="mt-0.5 text-sm opacity-90">{statusTone.desc}</p>
        </div>
        <span className="font-mono text-2xl font-semibold tabular-nums whitespace-nowrap">
          {pctUsed}%
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Progress Breakdown */}
        <section className="space-y-5 rounded-2xl border border-[#E4E8E0] bg-white p-6 dark:border-[#26332A] dark:bg-[#151E18] lg:col-span-5">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1B241E] dark:text-[#EEF2ED]">
              Consumed vs. remaining
            </h2>
            <p className="mt-1 text-xs text-[#58665C] dark:text-[#98A99D]">
              Rolling 30-day window
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 border-y border-[#E4E8E0] py-4 dark:border-[#26332A]">
            <div>
              <p className="text-xs text-[#58665C] dark:text-[#98A99D]">Consumed</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#1B241E] dark:text-[#EEF2ED]">
                {stats.monthKg.toFixed(1)} kg
              </p>
            </div>
            <div>
              <p className="text-xs text-[#58665C] dark:text-[#98A99D]">
                {remaining >= 0 ? 'Remaining' : 'Over target'}
              </p>
              <p
                className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${
                  remaining >= 0
                    ? 'text-[#1B5E3F] dark:text-[#3FA372]'
                    : 'text-[#B42318] dark:text-[#F97066]'
                }`}
              >
                {Math.abs(remaining).toFixed(1)} kg
              </p>
            </div>
          </div>

          <div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-[#EAF1EC] dark:bg-[#1E2C23]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${statusTone.bar}`}
                style={{ width: `${Math.min(100, Math.max(0, pctUsed))}%` }}
              />
            </div>
            <div className="mt-2 flex justify-between text-xs text-[#58665C] dark:text-[#98A99D] tabular-nums">
              <span>0 kg</span>
              <span>Alert at {alertThresholdPercent}%</span>
              <span>{monthlyTargetKg} kg</span>
            </div>
          </div>

          <div className="space-y-4 pt-2">
            {(
              [
                { label: 'Transportation', used: stats.byCategoryMonth.transportation, target: transTarget, color: '#1B5E3F' },
                { label: 'Food', used: stats.byCategoryMonth.food, target: foodTarget, color: '#C4843E' },
                { label: 'Household Energy', used: stats.byCategoryMonth.energy, target: energyTarget, color: '#3B6E8C' },
              ] as const
            ).map((row) => {
              const p = row.target > 0 ? Math.round((row.used / row.target) * 100) : row.used > 0 ? 100 : 0;
              return (
                <div key={row.label}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-[#1B241E] dark:text-[#EEF2ED]">{row.label}</span>
                    <span className="font-mono text-xs tabular-nums text-[#58665C] dark:text-[#98A99D]">
                      {row.used.toFixed(1)} / {row.target} kg ({p}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EAF1EC] dark:bg-[#1E2C23]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(0, p))}%`,
                        backgroundColor: p > 100 ? '#B42318' : row.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Budget Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-5 rounded-2xl border border-[#E4E8E0] bg-white p-6 dark:border-[#26332A] dark:bg-[#151E18] lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#1B241E] dark:text-[#EEF2ED]">
              Update monthly targets
            </h2>
            <span
              className={`font-mono text-xs font-semibold tabular-nums ${
                balance.balanced
                  ? 'text-[#1B5E3F] dark:text-[#3FA372]'
                  : 'text-[#B54708] dark:text-[#FDB022]'
              }`}
            >
              Allocated: {balance.sum} / {monthlyTargetKg} kg
            </span>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1B241E] dark:text-[#EEF2ED]">
              Overall monthly target (kg CO₂e)
            </label>
            <input
              type="number"
              min={20}
              max={10000}
              step="any"
              required
              value={monthlyTargetKg}
              onChange={(e) => handleOverallChange(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#D5DFD7] bg-white px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#1B241E] focus:border-[#1B5E3F] focus:outline-none dark:border-[#2C3B31] dark:bg-[#0E1410] dark:text-[#EEF2ED]"
            />
            <p className="mt-1 text-xs text-[#58665C] dark:text-[#98A99D]">
              Reference: An active low-carbon lifestyle target is roughly 180–280 kg CO₂e per month.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#58665C] dark:text-[#98A99D]">
                Transportation (kg)
              </label>
              <input
                type="number"
                min={0}
                step="any"
                value={transTarget}
                onChange={(e) => {
                  setTransTarget(parseNonNegative(e.target.value));
                  setFormError(null);
                }}
                className="mt-1.5 w-full rounded-lg border border-[#D5DFD7] bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#1B241E] focus:border-[#1B5E3F] focus:outline-none dark:border-[#2C3B31] dark:bg-[#0E1410] dark:text-[#EEF2ED]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#58665C] dark:text-[#98A99D]">
                Food (kg)
              </label>
              <input
                type="number"
                min={0}
                step="any"
                value={foodTarget}
                onChange={(e) => {
                  setFoodTarget(parseNonNegative(e.target.value));
                  setFormError(null);
                }}
                className="mt-1.5 w-full rounded-lg border border-[#D5DFD7] bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#1B241E] focus:border-[#1B5E3F] focus:outline-none dark:border-[#2C3B31] dark:bg-[#0E1410] dark:text-[#EEF2ED]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#58665C] dark:text-[#98A99D]">
                Household Energy (kg)
              </label>
              <input
                type="number"
                min={0}
                step="any"
                value={energyTarget}
                onChange={(e) => {
                  setEnergyTarget(parseNonNegative(e.target.value));
                  setFormError(null);
                }}
                className="mt-1.5 w-full rounded-lg border border-[#D5DFD7] bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#1B241E] focus:border-[#1B5E3F] focus:outline-none dark:border-[#2C3B31] dark:bg-[#0E1410] dark:text-[#EEF2ED]"
              />
            </div>
          </div>

          {!balance.balanced && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#B54708]/35 bg-[#FFFAEB] p-3.5 text-xs text-[#7A2E0E] dark:border-[#FDB022]/35 dark:bg-[#2B2010] dark:text-[#FEC84B]"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Category allocations sum to{' '}
                  <strong className="font-mono tabular-nums">{balance.sum} kg</strong>, which{' '}
                  {balance.diff > 0 ? 'exceeds' : 'is below'} your{' '}
                  <strong className="font-mono tabular-nums">{monthlyTargetKg} kg</strong> target by{' '}
                  <strong className="font-mono tabular-nums">{Math.abs(balance.diff)} kg</strong>.
                </span>
              </div>
              <button
                type="button"
                onClick={handleAutoBalance}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#B54708]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#7A2E0E] hover:bg-[#FEF0C7] dark:border-[#FDB022]/40 dark:bg-[#1E180C] dark:text-[#FEC84B] dark:hover:bg-[#352915] transition-colors"
              >
                <Scale className="h-3.5 w-3.5" />
                <span>Auto-balance</span>
              </button>
            </div>
          )}

          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-[#B42318]/35 bg-[#FEF3F2] px-3.5 py-2.5 text-xs font-medium text-[#7A271A] dark:border-[#F97066]/35 dark:bg-[#2A1614] dark:text-[#FDA29B]"
            >
              {formError}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-[#1B241E] dark:text-[#EEF2ED]">
                Warning alert threshold
              </label>
              <span className="font-mono text-sm font-semibold tabular-nums text-[#1B5E3F] dark:text-[#3FA372]">
                {alertThresholdPercent}%
              </span>
            </div>
            <input
              type="range"
              min={50}
              max={100}
              step={5}
              value={alertThresholdPercent}
              onChange={(e) => setAlertThresholdPercent(Number(e.target.value))}
              className="mt-2 w-full accent-[#1B5E3F] dark:accent-[#3FA372]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E8E0] pt-4 dark:border-[#26332A]">
            <p className="text-xs text-[#58665C] dark:text-[#98A99D]">
              {balance.balanced
                ? 'Category allocations match your overall monthly target.'
                : 'Balance category targets before saving.'}
            </p>
            <button
              type="submit"
              disabled={saving || !balance.balanced || isTargetInvalid}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1B5E3F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#154B32] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#3FA372] dark:text-[#0E1410] dark:hover:bg-[#4FB583] transition-colors"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving...' : 'Save Budget'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
