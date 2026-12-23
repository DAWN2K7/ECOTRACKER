import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateLocalEmissions,
  normalizeQuantityToFactorUnit,
} from '../src/shared/emissionFactors.ts';
import {
  DEMO_BUDGET,
  createDemoActivities,
  evaluateAchievements,
  generateRuleBasedRecommendations,
} from '../src/shared/demoData.ts';
import {
  buildSafeCsv,
  computeDashboardStats,
  computeReportSummary,
} from '../src/shared/stats.ts';
import {
  computeEcoScore,
  computePointsBreakdown,
  evaluateChallenges,
  isBudgetBalanced,
  rebalanceCategoryTargets,
} from '../src/shared/scoring.ts';

describe('Emission calculations & unit conversion', () => {
  it('calculates gasoline car emissions in km', () => {
    const res = calculateLocalEmissions('transportation', 'car_petrol', 100, 'km');
    assert.equal(res.co2eKg, 17.1);
    assert.equal(res.normalizedUnit, 'km');
    assert.equal(res.factor.source, 'DEFRA 2024 Conversion Factors');
  });

  it('converts miles to km accurately before calculating emissions', () => {
    const km = normalizeQuantityToFactorUnit(10, 'mi', 'km');
    assert.ok(Math.abs(km - 16.0934) < 0.001);
    const res = calculateLocalEmissions('transportation', 'car_petrol', 10, 'mi');
    assert.equal(res.co2eKg, 2.75);
  });

  it('converts natural gas therms to kWh', () => {
    const kwh = normalizeQuantityToFactorUnit(1, 'therm', 'kWh');
    assert.ok(Math.abs(kwh - 29.3001) < 0.01);
    const res = calculateLocalEmissions('energy', 'natural_gas', 1, 'therm');
    assert.equal(res.co2eKg, 5.36);
  });

  it('converts pounds of beef to kg', () => {
    const res = calculateLocalEmissions('food', 'beef', 2, 'lb');
    assert.ok(res.co2eKg > 24 && res.co2eKg < 25);
  });

  it('returns zero emissions for bicycle/walking', () => {
    const res = calculateLocalEmissions('transportation', 'bike_walk', 25, 'km');
    assert.equal(res.co2eKg, 0);
  });

  it('throws on unknown emission factor subtype', () => {
    assert.throws(() => calculateLocalEmissions('food', 'unknown_item', 1, 'kg'));
  });
});

describe('Dashboard stats, budgets, and reports', () => {
  it('aggregates rolling stats and computes budget status', () => {
    const acts = createDemoActivities('test-user');
    const stats = computeDashboardStats(acts, { ...DEMO_BUDGET, monthlyTargetKg: 500 }, 30);
    assert.ok(stats.monthKg > 0);
    assert.equal(stats.budgetStatus, 'healthy');
    assert.equal(stats.trend.length, 30);

    const tightStats = computeDashboardStats(acts, { ...DEMO_BUDGET, monthlyTargetKg: 20 }, 30);
    assert.equal(tightStats.budgetStatus, 'exceeded');
  });

  it('validates and rebalances category budgets to match overall target', () => {
    const unbalanced = isBudgetBalanced({
      monthlyTargetKg: 260,
      categoryTargets: { transportation: 95, food: 99, energy: 70 },
    });
    assert.equal(unbalanced.balanced, false);
    assert.equal(unbalanced.sum, 264);
    assert.equal(unbalanced.diff, 4);

    const demoBalance = isBudgetBalanced(DEMO_BUDGET);
    assert.equal(demoBalance.balanced, true);
    assert.equal(demoBalance.sum, DEMO_BUDGET.monthlyTargetKg);

    const fixed = rebalanceCategoryTargets(260, { transportation: 95, food: 99, energy: 70 });
    assert.equal(fixed.transportation + fixed.food + fixed.energy, 260);
    assert.equal(isBudgetBalanced({ monthlyTargetKg: 260, categoryTargets: fixed }).balanced, true);
  });

  it('computes period-over-period reports filtered by category', () => {
    const acts = createDemoActivities('test-user');
    const end = new Date().toISOString().slice(0, 10);
    const startD = new Date();
    startD.setDate(startD.getDate() - 29);
    const start = startD.toISOString().slice(0, 10);

    const report = computeReportSummary(acts, start, end, 'transportation');
    assert.ok(report.activityCount > 0);
    assert.equal(report.byCategory.food, 0);
    assert.equal(report.byCategory.energy, 0);
    assert.equal(report.totalKg, report.byCategory.transportation);
  });
});

describe('Eco Score, recommendations, challenges, achievements, and safe CSV export', () => {
  it('computes Eco Score safely for empty and populated histories', () => {
    const empty = computeEcoScore([], DEMO_BUDGET, 0);
    assert.equal(empty.hasData, false);
    assert.equal(empty.total, 0);
    assert.equal(empty.label, 'Getting Started');

    const acts = createDemoActivities('test-user');
    const scored = computeEcoScore(acts, DEMO_BUDGET, 2);
    assert.equal(scored.hasData, true);
    assert.ok(scored.total >= 0 && scored.total <= 100);
    assert.ok(scored.components.progress.score >= 6);
  });

  it('generates rule-based recommendations with steps and deduplicates excluded titles', () => {
    const acts = createDemoActivities('test-user');
    const first = generateRuleBasedRecommendations(acts, DEMO_BUDGET);
    assert.ok(first.length >= 2);
    assert.equal(first[0].source, 'rule_based');
    assert.ok(Array.isArray(first[0].steps) && first[0].steps.length > 0);

    const excluded = [first[0].title];
    const second = generateRuleBasedRecommendations(acts, DEMO_BUDGET, excluded);
    assert.ok(second.every((r) => r.title !== first[0].title));
  });

  it('evaluates achievement unlocks including new badges and points breakdown', () => {
    const acts = createDemoActivities('test-user');
    const completedRecs = ['rec-1', 'rec-2', 'rec-3'];
    const badges = evaluateAchievements(acts, DEMO_BUDGET, completedRecs);

    const greenBeginner = badges.find((b) => b.id === 'badge-green-beginner');
    const ecoChampion = badges.find((b) => b.id === 'badge-eco-champion');
    const energyGuardian = badges.find((b) => b.id === 'badge-energy-guardian');
    const foodHero = badges.find((b) => b.id === 'badge-sustainable-food-hero');
    const carbonSaver = badges.find((b) => b.id === 'badge-carbon-saver');
    const ecoMaster = badges.find((b) => b.id === 'badge-eco-master');

    assert.equal(greenBeginner?.unlocked, true);
    assert.equal(ecoChampion?.unlocked, true);
    assert.ok(energyGuardian);
    assert.ok(foodHero);
    assert.ok(carbonSaver);
    assert.ok(ecoMaster);

    const challenges = evaluateChallenges(acts, DEMO_BUDGET, ['ch-plant-swaps']);
    assert.equal(challenges.length, 5);
    assert.equal(challenges.find((c) => c.id === 'ch-plant-swaps')?.joined, true);
    assert.equal(challenges.find((c) => c.id === 'ch-active-travel')?.joined, false);

    const pts = computePointsBreakdown(acts, badges, completedRecs, challenges);
    assert.equal(pts.recommendationPoints, 75);
    assert.equal(
      pts.total,
      pts.badgePoints + pts.sustainableActivityPoints + pts.recommendationPoints + pts.challengePoints,
    );
  });

  it('neutralizes formula injection characters in CSV export', () => {
    const acts = createDemoActivities('test-user').slice(0, 1);
    acts[0].title = '=CMD|"/C calc"!A0';
    acts[0].notes = '+SUM(A1:A2)';
    const csv = buildSafeCsv(acts);
    assert.ok(csv.includes('"\'=CMD|""/C calc""!A0"'));
    assert.ok(csv.includes('"\'+SUM(A1:A2)"'));
  });
});
