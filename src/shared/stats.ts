import type {
  ActivityCategory,
  ActivityRecord,
  CarbonBudget,
  DashboardStats,
  ReportSummary,
} from './types.ts';
import { computeStreakDays } from './demoData.ts';
import { isBudgetBalanced } from './scoring.ts';

function toIsoDate(d: Date): string {
  const copy = new Date(d);
  copy.setHours(12, 0, 0, 0);
  return copy.toISOString().slice(0, 10);
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function computeDashboardStats(
  activities: ActivityRecord[],
  budget: CarbonBudget,
  trendDays = 30,
): DashboardStats {
  const now = new Date();
  now.setHours(12, 0, 0, 0);
  const todayIso = toIsoDate(now);

  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - 6);
  const weekStartIso = toIsoDate(weekStart);

  const monthStart = new Date(now);
  monthStart.setDate(now.getDate() - 29);
  const monthStartIso = toIsoDate(monthStart);

  const prevMonthStart = new Date(now);
  prevMonthStart.setDate(now.getDate() - 59);
  const prevMonthStartIso = toIsoDate(prevMonthStart);

  const prevMonthEnd = new Date(now);
  prevMonthEnd.setDate(now.getDate() - 30);
  const prevMonthEndIso = toIsoDate(prevMonthEnd);

  let totalKg = 0;
  let todayKg = 0;
  let weekKg = 0;
  let monthKg = 0;
  let previousMonthKg = 0;

  const byCategory = { transportation: 0, food: 0, energy: 0 };
  const byCategoryMonth = { transportation: 0, food: 0, energy: 0 };

  for (const act of activities) {
    totalKg += act.co2eKg;
    byCategory[act.category] += act.co2eKg;

    if (act.date === todayIso) {
      todayKg += act.co2eKg;
    }
    if (act.date >= weekStartIso && act.date <= todayIso) {
      weekKg += act.co2eKg;
    }
    if (act.date >= monthStartIso && act.date <= todayIso) {
      monthKg += act.co2eKg;
      byCategoryMonth[act.category] += act.co2eKg;
    }
    if (act.date >= prevMonthStartIso && act.date <= prevMonthEndIso) {
      previousMonthKg += act.co2eKg;
    }
  }

  const monthDeltaPercent =
    previousMonthKg > 0
      ? round1(((monthKg - previousMonthKg) / previousMonthKg) * 100)
      : null;

  const safeDays = Math.max(7, Math.min(90, Math.floor(trendDays)));
  const trendMap = new Map<
    string,
    { date: string; label: string; transportation: number; food: number; energy: number; total: number }
  >();

  for (let i = safeDays - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const iso = toIsoDate(d);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    trendMap.set(iso, { date: iso, label, transportation: 0, food: 0, energy: 0, total: 0 });
  }

  for (const act of activities) {
    const bucket = trendMap.get(act.date);
    if (bucket) {
      bucket[act.category] = round1(bucket[act.category] + act.co2eKg);
      bucket.total = round1(bucket.total + act.co2eKg);
    }
  }

  const target = Math.max(1, budget.monthlyTargetKg);
  const budgetCheck = isBudgetBalanced(budget);
  const budgetConsumedPercent = round1((monthKg / target) * 100);
  const budgetRemainingKg = round1(target - monthKg);
  const budgetStatus: DashboardStats['budgetStatus'] =
    monthKg > target
      ? 'exceeded'
      : budgetConsumedPercent >= budget.alertThresholdPercent
        ? 'warning'
        : 'healthy';

  return {
    totalKg: round1(totalKg),
    todayKg: round1(todayKg),
    weekKg: round1(weekKg),
    monthKg: round1(monthKg),
    previousMonthKg: round1(previousMonthKg),
    monthDeltaPercent,
    dailyAverageMonthKg: round1(monthKg / 30),
    streakDays: computeStreakDays(activities),
    activityCount: activities.length,
    byCategory: {
      transportation: round1(byCategory.transportation),
      food: round1(byCategory.food),
      energy: round1(byCategory.energy),
    },
    byCategoryMonth: {
      transportation: round1(byCategoryMonth.transportation),
      food: round1(byCategoryMonth.food),
      energy: round1(byCategoryMonth.energy),
    },
    trend: Array.from(trendMap.values()),
    budget,
    budgetCategorySum: budgetCheck.sum,
    budgetIsBalanced: budgetCheck.balanced,
    budgetConsumedPercent,
    budgetRemainingKg,
    budgetStatus,
  };
}

export function computeReportSummary(
  activities: ActivityRecord[],
  startDate: string,
  endDate: string,
  category: ActivityCategory | 'all' = 'all',
): ReportSummary {
  const safeStart = startDate <= endDate ? startDate : endDate;
  const safeEnd = startDate <= endDate ? endDate : startDate;
  const start = new Date(`${safeStart}T00:00:00`);
  const end = new Date(`${safeEnd}T23:59:59`);
  const spanDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000));

  const prevEnd = new Date(start);
  prevEnd.setDate(start.getDate() - 1);
  const prevStart = new Date(prevEnd);
  prevStart.setDate(prevEnd.getDate() - (spanDays - 1));

  const prevStartIso = toIsoDate(prevStart);
  const prevEndIso = toIsoDate(prevEnd);

  const filtered = activities
    .filter((a) => {
      const inRange = a.date >= safeStart && a.date <= safeEnd;
      const inCat = category === 'all' || a.category === category;
      return inRange && inCat;
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  const previousPeriodKg = activities
    .filter((a) => {
      const inRange = a.date >= prevStartIso && a.date <= prevEndIso;
      const inCat = category === 'all' || a.category === category;
      return inRange && inCat;
    })
    .reduce((sum, a) => sum + a.co2eKg, 0);

  const byCategory = { transportation: 0, food: 0, energy: 0 };
  let totalKg = 0;

  for (const act of filtered) {
    totalKg += act.co2eKg;
    byCategory[act.category] += act.co2eKg;
  }

  const deltaPercent =
    previousPeriodKg > 0 ? round1(((totalKg - previousPeriodKg) / previousPeriodKg) * 100) : null;

  return {
    startDate: safeStart,
    endDate: safeEnd,
    category,
    totalKg: round1(totalKg),
    previousPeriodKg: round1(previousPeriodKg),
    deltaPercent,
    activityCount: filtered.length,
    dailyAverageKg: round1(totalKg / spanDays),
    byCategory: {
      transportation: round1(byCategory.transportation),
      food: round1(byCategory.food),
      energy: round1(byCategory.energy),
    },
    activities: filtered,
  };
}

/**
 * Safely escapes CSV cells and neutralizes formula injection characters
 * (=, +, -, @, tab, CR) so exported spreadsheets cannot execute formulas.
 */
export function buildSafeCsv(activities: ActivityRecord[]): string {
  const escapeCell = (raw: string | number | undefined): string => {
    const str = String(raw ?? '');
    const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
    const escaped = neutralized.replace(/"/g, '""');
    return `"${escaped}"`;
  };

  const headers = [
    'Date',
    'Category',
    'Type',
    'Title',
    'Quantity',
    'Unit',
    'Estimated CO2e (kg)',
    'Emission Factor',
    'Factor Unit',
    'Factor Source',
    'Calculation Method',
    'Notes',
  ];

  const rows = activities
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((a) => [
      escapeCell(a.date),
      escapeCell(a.category),
      escapeCell(a.subtype),
      escapeCell(a.title),
      escapeCell(a.quantity),
      escapeCell(a.unit),
      escapeCell(a.co2eKg.toFixed(2)),
      escapeCell(a.calculation.factorValue),
      escapeCell(`kg CO2e/${a.calculation.factorUnit}`),
      escapeCell(a.calculation.source),
      escapeCell(a.calculation.method === 'carbon_interface_api' ? 'Carbon Interface API' : 'Local Emission Factor'),
      escapeCell(a.notes ?? ''),
    ]);

  return [headers.map(escapeCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
}
