import type {
  ActivityRecord,
  CarbonBudget,
  EcoScoreBreakdown,
  PointsBreakdown,
  SustainabilityChallenge,
  AchievementBadge,
} from './types.ts';

function toIsoDate(d: Date): string {
  const copy = new Date(d);
  copy.setHours(12, 0, 0, 0);
  return copy.toISOString().slice(0, 10);
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function isBudgetBalanced(budget: Pick<CarbonBudget, 'monthlyTargetKg' | 'categoryTargets'>): {
  sum: number;
  diff: number;
  balanced: boolean;
} {
  const t = Number(budget.categoryTargets.transportation) || 0;
  const f = Number(budget.categoryTargets.food) || 0;
  const e = Number(budget.categoryTargets.energy) || 0;
  const sum = Math.round((t + f + e) * 100) / 100;
  const overall = Math.round((Number(budget.monthlyTargetKg) || 0) * 100) / 100;
  const diff = Math.round((sum - overall) * 100) / 100;
  return {
    sum,
    diff,
    balanced: Math.abs(diff) < 0.01,
  };
}

/**
 * Rebalances category targets proportionally so their sum equals monthlyTargetKg exactly.
 */
export function rebalanceCategoryTargets(
  monthlyTargetKg: number,
  current: CarbonBudget['categoryTargets'],
): CarbonBudget['categoryTargets'] {
  const target = Math.max(20, Math.round(Number(monthlyTargetKg) || 20));
  const rawSum =
    Math.max(0, Number(current.transportation) || 0) +
    Math.max(0, Number(current.food) || 0) +
    Math.max(0, Number(current.energy) || 0);

  if (rawSum <= 0) {
    const t = Math.round(target * 0.36);
    const f = Math.round(target * 0.36);
    return { transportation: t, food: f, energy: Math.max(0, target - t - f) };
  }

  const t = Math.round((Math.max(0, current.transportation) / rawSum) * target);
  const f = Math.round((Math.max(0, current.food) / rawSum) * target);
  const e = Math.max(0, target - t - f);

  // If rounding caused negative or overflow on energy, clamp safely
  if (t + f > target) {
    const adjustedF = Math.max(0, target - t);
    return { transportation: t, food: adjustedF, energy: 0 };
  }
  return { transportation: t, food: f, energy: e };
}

export function isSustainableActivity(act: ActivityRecord): boolean {
  return (
    act.subtype === 'bike_walk' ||
    act.subtype === 'train' ||
    act.subtype === 'bus' ||
    act.subtype === 'car_ev' ||
    act.subtype === 'plant_meal' ||
    act.subtype === 'plant_protein' ||
    act.subtype === 'produce' ||
    act.subtype === 'electricity_renewable'
  );
}

/**
 * Computes a transparent 0-100 Eco Score from four measurable pillars:
 * - Carbon footprint intensity vs 300 kg/month reference (0-30 pts)
 * - Monthly budget adherence (0-30 pts)
 * - Sustainable activity mix (0-20 pts)
 * - Reduction trend & completed actions (0-20 pts)
 */
export function computeEcoScore(
  activities: ActivityRecord[],
  budget: CarbonBudget,
  completedRecCount: number,
): EcoScoreBreakdown {
  if (activities.length === 0) {
    return {
      total: 0,
      label: 'Getting Started',
      hasData: false,
      components: {
        footprint: { score: 0, max: 30, detail: 'Log activities to compare against a 300 kg/mo baseline.' },
        budget: { score: 0, max: 30, detail: 'Measures how closely your emissions fit your monthly budget.' },
        habits: { score: 0, max: 20, detail: 'Rewards transit, cycling, plant-forward food, and renewables.' },
        progress: { score: 0, max: 20, detail: 'Tracks month-over-month drops and completed recommendations.' },
      },
    };
  }

  const now = new Date();
  now.setHours(12, 0, 0, 0);
  const todayIso = toIsoDate(now);
  const monthStart = new Date(now);
  monthStart.setDate(now.getDate() - 29);
  const monthStartIso = toIsoDate(monthStart);

  const prevStart = new Date(now);
  prevStart.setDate(now.getDate() - 59);
  const prevStartIso = toIsoDate(prevStart);
  const prevEnd = new Date(now);
  prevEnd.setDate(now.getDate() - 30);
  const prevEndIso = toIsoDate(prevEnd);

  const recent = activities.filter((a) => a.date >= monthStartIso && a.date <= todayIso);
  const prev = activities.filter((a) => a.date >= prevStartIso && a.date <= prevEndIso);

  const monthKg = recent.reduce((sum, a) => sum + a.co2eKg, 0);
  const prevMonthKg = prev.reduce((sum, a) => sum + a.co2eKg, 0);

  // 1. Footprint pillar (0-30): <=120 kg => 30 pts, 300 kg => 15 pts, >=480 kg => 0 pts
  const footprintRatio = Math.max(0, Math.min(1, (480 - monthKg) / 360));
  const footprintScore = Math.round(footprintRatio * 30);

  // 2. Budget pillar (0-30): <=75% => 30 pts, 100% => 20 pts, >=150% => 0 pts
  const target = Math.max(1, budget.monthlyTargetKg);
  const budgetPct = (monthKg / target) * 100;
  let budgetScore = 0;
  if (budgetPct <= 75) {
    budgetScore = 30;
  } else if (budgetPct <= 100) {
    budgetScore = Math.round(30 - ((budgetPct - 75) / 25) * 10);
  } else {
    budgetScore = Math.max(0, Math.round(20 - ((budgetPct - 100) / 50) * 20));
  }

  // 3. Sustainable activity mix (0-20)
  const sustainableCount = recent.filter(isSustainableActivity).length;
  const sustainableShare = recent.length > 0 ? sustainableCount / recent.length : 0;
  const habitsScore = Math.min(20, Math.round(sustainableShare * 32));

  // 4. Reduction progress & actions (0-20)
  let trendScore = 4; // small neutral base once user has logged activity
  let progressDetail = 'Log a full prior month to unlock trend scoring.';
  if (prevMonthKg > 0) {
    const pctChange = ((monthKg - prevMonthKg) / prevMonthKg) * 100;
    if (pctChange <= -15) {
      trendScore = 14;
      progressDetail = `${Math.abs(round1(pctChange))}% reduction vs prior 30 days.`;
    } else if (pctChange < 0) {
      trendScore = Math.round(7 + (Math.abs(pctChange) / 15) * 7);
      progressDetail = `${Math.abs(round1(pctChange))}% lower than prior 30 days.`;
    } else if (pctChange <= 5) {
      trendScore = 6;
      progressDetail = 'Holding steady near prior 30-day emissions.';
    } else {
      trendScore = 2;
      progressDetail = `+${round1(pctChange)}% higher than prior 30 days.`;
    }
  }
  const actionBonus = Math.min(6, completedRecCount * 3);
  const progressScore = Math.min(20, trendScore + actionBonus);

  const total = Math.max(0, Math.min(100, footprintScore + budgetScore + habitsScore + progressScore));
  const label: EcoScoreBreakdown['label'] =
    total >= 85
      ? 'Eco Leader'
      : total >= 70
        ? 'Strong'
        : total >= 50
          ? 'Progressing'
          : 'Needs Focus';

  return {
    total,
    label,
    hasData: true,
    components: {
      footprint: {
        score: footprintScore,
        max: 30,
        detail: `${round1(monthKg)} kg CO₂e logged vs 300 kg/mo benchmark.`,
      },
      budget: {
        score: budgetScore,
        max: 30,
        detail: `${round1(budgetPct)}% of your ${target} kg monthly target used.`,
      },
      habits: {
        score: habitsScore,
        max: 20,
        detail: `${sustainableCount} of ${recent.length} recent logs are low-carbon choices.`,
      },
      progress: {
        score: progressScore,
        max: 20,
        detail:
          completedRecCount > 0
            ? `${progressDetail} +${actionBonus} pts from ${completedRecCount} completed tip${completedRecCount === 1 ? '' : 's'}.`
            : progressDetail,
      },
    },
  };
}

/**
 * Computes monthly sustainability challenges dynamically from actual recorded activities.
 */
export function evaluateChallenges(
  activities: ActivityRecord[],
  budget: CarbonBudget,
  joinedChallengeIds: string[],
): SustainabilityChallenge[] {
  const now = new Date();
  now.setHours(12, 0, 0, 0);
  const todayIso = toIsoDate(now);
  const monthStart = new Date(now);
  monthStart.setDate(now.getDate() - 29);
  const monthStartIso = toIsoDate(monthStart);

  const prevStart = new Date(now);
  prevStart.setDate(now.getDate() - 59);
  const prevStartIso = toIsoDate(prevStart);
  const prevEnd = new Date(now);
  prevEnd.setDate(now.getDate() - 30);
  const prevEndIso = toIsoDate(prevEnd);

  const recent = activities.filter((a) => a.date >= monthStartIso && a.date <= todayIso);
  const prev = activities.filter((a) => a.date >= prevStartIso && a.date <= prevEndIso);

  const periodLabel = 'Rolling 30 days';
  const joinedSet = new Set(joinedChallengeIds);

  // 1. Reduce transportation emissions by 10%
  const transNow = recent.filter((a) => a.category === 'transportation').reduce((s, a) => s + a.co2eKg, 0);
  const transPrev = prev.filter((a) => a.category === 'transportation').reduce((s, a) => s + a.co2eKg, 0);
  const transTargetKg = transPrev > 0 ? round1(transPrev * 0.9) : 0;
  const transReductionPct = transPrev > 0 ? round1(((transPrev - transNow) / transPrev) * 100) : 0;
  const transCompleted = transPrev > 0 && transNow <= transTargetKg;

  // 2. Save 10% household electricity
  const elecNow = recent
    .filter((a) => a.category === 'energy' && a.subtype === 'electricity_grid')
    .reduce((s, a) => s + a.calculation.quantityNormalized, 0);
  const elecPrev = prev
    .filter((a) => a.category === 'energy' && a.subtype === 'electricity_grid')
    .reduce((s, a) => s + a.calculation.quantityNormalized, 0);
  const elecReductionPct = elecPrev > 0 ? round1(((elecPrev - elecNow) / elecPrev) * 100) : 0;
  const elecCompleted = elecPrev > 0 && elecNow <= elecPrev * 0.9;

  // 3. Replace two meat meals with low-carbon alternatives
  const plantSwaps = recent.filter(
    (a) => a.category === 'food' && (a.subtype === 'plant_meal' || a.subtype === 'plant_protein'),
  ).length;
  const plantCompleted = plantSwaps >= 2;

  // 4. Walk or cycle for short-distance travel (target: 15 km or 2 trips)
  const activeKm = recent
    .filter((a) => a.subtype === 'bike_walk')
    .reduce((s, a) => s + a.calculation.quantityNormalized, 0);
  const activeCompleted = activeKm >= 15;

  // 5. Stay inside monthly carbon budget (with >=5 logs)
  const monthTotalKg = recent.reduce((s, a) => s + a.co2eKg, 0);
  const budgetOk = recent.length >= 5 && monthTotalKg <= budget.monthlyTargetKg;

  return [
    {
      id: 'ch-transport-10',
      title: 'Reduce transportation emissions by 10%',
      description: 'Keep your 30-day transport CO₂e at least 10% below your prior 30-day period by combining errands or shifting trips to rail/bus.',
      category: 'transportation',
      targetLabel: transPrev > 0 ? `≤ ${transTargetKg.toFixed(1)} kg CO₂e` : 'Log prior month baseline',
      progressLabel:
        transPrev > 0
          ? `${transReductionPct > 0 ? `${transReductionPct}% lower` : `${Math.abs(transReductionPct)}% higher`} (${round1(transNow)} vs ${round1(transPrev)} kg)`
          : `${round1(transNow)} kg logged this month`,
      progress: transPrev > 0 ? Math.max(0, Math.min(10, Math.round(transReductionPct))) : 0,
      target: 10,
      percent: transPrev > 0 ? Math.max(0, Math.min(100, Math.round((transReductionPct / 10) * 100))) : 0,
      rewardPoints: 150,
      completed: transCompleted,
      joined: joinedSet.has('ch-transport-10') || transCompleted,
      autoTracked: true,
      periodLabel,
    },
    {
      id: 'ch-electricity-10',
      title: 'Save 10% household electricity',
      description: 'Trim grid electricity consumption by 10% compared to the prior 30-day window using cold washes, shorter standby loads, and LED lighting.',
      category: 'energy',
      targetLabel: elecPrev > 0 ? `≤ ${round1(elecPrev * 0.9)} kWh` : 'Log prior month baseline',
      progressLabel:
        elecPrev > 0
          ? `${elecReductionPct > 0 ? `${elecReductionPct}% saved` : `${Math.abs(elecReductionPct)}% higher`} (${round1(elecNow)} vs ${round1(elecPrev)} kWh)`
          : `${round1(elecNow)} kWh logged this month`,
      progress: elecPrev > 0 ? Math.max(0, Math.min(10, Math.round(elecReductionPct))) : 0,
      target: 10,
      percent: elecPrev > 0 ? Math.max(0, Math.min(100, Math.round((elecReductionPct / 10) * 100))) : 0,
      rewardPoints: 140,
      completed: elecCompleted,
      joined: joinedSet.has('ch-electricity-10') || elecCompleted,
      autoTracked: true,
      periodLabel,
    },
    {
      id: 'ch-plant-swaps',
      title: 'Replace two meat meals with low-carbon alternatives',
      description: 'Log at least 2 plant-based meals or tofu/legume protein entries over the last 30 days.',
      category: 'food',
      targetLabel: '2 plant-based logs',
      progressLabel: `${plantSwaps} of 2 meals logged`,
      progress: Math.min(plantSwaps, 2),
      target: 2,
      percent: Math.min(100, Math.round((plantSwaps / 2) * 100)),
      rewardPoints: 100,
      completed: plantCompleted,
      joined: joinedSet.has('ch-plant-swaps') || plantCompleted,
      autoTracked: true,
      periodLabel,
    },
    {
      id: 'ch-active-travel',
      title: 'Walk or cycle for short-distance travel',
      description: 'Cover at least 15 km by bicycle or walking for errands and short commutes in the past 30 days.',
      category: 'transportation',
      targetLabel: '15 km active travel',
      progressLabel: `${round1(activeKm)} of 15 km`,
      progress: Math.min(15, round1(activeKm)),
      target: 15,
      percent: Math.min(100, Math.round((activeKm / 15) * 100)),
      rewardPoints: 120,
      completed: activeCompleted,
      joined: joinedSet.has('ch-active-travel') || activeCompleted,
      autoTracked: true,
      periodLabel,
    },
    {
      id: 'ch-budget-hold',
      title: 'Stay inside your monthly carbon budget',
      description: 'Keep your rolling 30-day emissions within your configured monthly carbon target with at least 5 logged entries.',
      category: 'general',
      targetLabel: `≤ ${budget.monthlyTargetKg} kg CO₂e`,
      progressLabel: `${round1(monthTotalKg)} of ${budget.monthlyTargetKg} kg used (${recent.length} logs)`,
      progress: budgetOk ? 1 : 0,
      target: 1,
      percent: budgetOk
        ? 100
        : recent.length < 5
          ? Math.round((recent.length / 5) * 60)
          : Math.max(0, Math.min(95, Math.round((budget.monthlyTargetKg / Math.max(1, monthTotalKg)) * 90))),
      rewardPoints: 160,
      completed: budgetOk,
      joined: joinedSet.has('ch-budget-hold') || budgetOk,
      autoTracked: true,
      periodLabel,
    },
  ];
}

export function computePointsBreakdown(
  activities: ActivityRecord[],
  badges: AchievementBadge[],
  completedRecIds: string[],
  challenges: SustainabilityChallenge[],
): PointsBreakdown {
  const badgePoints = badges.filter((b) => b.unlocked).reduce((s, b) => s + b.points, 0);
  const sustainableActivityPoints = activities.filter(isSustainableActivity).length * 5;
  const recommendationPoints = completedRecIds.length * 25;
  const challengePoints = challenges.filter((c) => c.completed).reduce((s, c) => s + c.rewardPoints, 0);

  return {
    total: badgePoints + sustainableActivityPoints + recommendationPoints + challengePoints,
    badgePoints,
    sustainableActivityPoints,
    recommendationPoints,
    challengePoints,
  };
}
