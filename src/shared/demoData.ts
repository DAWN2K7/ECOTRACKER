import type {
  ActivityRecord,
  AchievementBadge,
  CarbonBudget,
  RecommendationItem,
  UserProfile,
} from './types.ts';
import { calculateLocalEmissions } from './emissionFactors.ts';
import { computeEcoScore } from './scoring.ts';

function daysAgo(n: number): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

export const DEMO_PROFILE: UserProfile = {
  id: 'demo-user',
  email: 'demo@ecotrack.app',
  displayName: 'Maya Lin',
  location: 'Seattle, WA',
  unitSystem: 'metric',
  primaryGoal: 'Cut monthly emissions below 240 kg CO₂e through transit and lower-carbon meals.',
  onboarded: true,
  isDemo: true,
  notifications: {
    budgetAlerts: true,
    weeklySummary: true,
    streakReminders: false,
    tipDigest: true,
  },
  createdAt: new Date(Date.now() - 45 * 86400_000).toISOString(),
  updatedAt: new Date().toISOString(),
};

// Always balanced: 95 + 95 + 70 === 260
export const DEMO_BUDGET: CarbonBudget = {
  userId: 'demo-user',
  monthlyTargetKg: 260,
  categoryTargets: {
    transportation: 95,
    food: 95,
    energy: 70,
  },
  alertThresholdPercent: 80,
  updatedAt: new Date().toISOString(),
};

interface SeedSpec {
  category: ActivityRecord['category'];
  subtype: string;
  title: string;
  quantity: number;
  unit: string;
  daysBack: number;
  notes?: string;
  vehicleOrFuel?: string;
}

const DEMO_SPECS: SeedSpec[] = [
  { category: 'transportation', subtype: 'car_petrol', title: 'Morning commute to office', quantity: 24, unit: 'km', daysBack: 0, vehicleOrFuel: 'Sedan (Petrol)' },
  { category: 'food', subtype: 'plant_meal', title: 'Roasted squash & lentil bowl', quantity: 1, unit: 'serving', daysBack: 0 },
  { category: 'energy', subtype: 'electricity_grid', title: 'Daily home electricity', quantity: 11.4, unit: 'kWh', daysBack: 1, notes: 'Smart meter estimate' },
  { category: 'transportation', subtype: 'train', title: 'Light rail downtown trip', quantity: 18, unit: 'km', daysBack: 1, vehicleOrFuel: 'Electric Rail' },
  { category: 'food', subtype: 'poultry', title: 'Grilled chicken dinner prep', quantity: 0.45, unit: 'kg', daysBack: 2 },
  { category: 'transportation', subtype: 'bike_walk', title: 'Neighborhood bike errand', quantity: 9, unit: 'km', daysBack: 2, vehicleOrFuel: 'Bicycle' },
  { category: 'food', subtype: 'beef', title: 'Weekend steakhouse burger', quantity: 0.25, unit: 'kg', daysBack: 3, notes: 'Dining out' },
  { category: 'energy', subtype: 'natural_gas', title: 'Home heating (gas)', quantity: 18, unit: 'kWh', daysBack: 3 },
  { category: 'transportation', subtype: 'car_petrol', title: 'Grocery & gym round trip', quantity: 16, unit: 'km', daysBack: 4, vehicleOrFuel: 'Sedan (Petrol)' },
  { category: 'food', subtype: 'dairy', title: 'Artisan cheddar & yogurt', quantity: 0.35, unit: 'kg', daysBack: 4 },
  { category: 'energy', subtype: 'electricity_grid', title: 'Daily home electricity', quantity: 12.8, unit: 'kWh', daysBack: 5 },
  { category: 'transportation', subtype: 'bus', title: 'Metro bus commute', quantity: 22, unit: 'km', daysBack: 5, vehicleOrFuel: 'City Bus' },
  { category: 'food', subtype: 'fish', title: 'Wild salmon fillets', quantity: 0.4, unit: 'kg', daysBack: 6 },
  { category: 'transportation', subtype: 'car_petrol', title: 'Regional client visit', quantity: 58, unit: 'km', daysBack: 7, vehicleOrFuel: 'Sedan (Petrol)' },
  { category: 'energy', subtype: 'electricity_grid', title: 'Laundry & dishwasher day', quantity: 15.2, unit: 'kWh', daysBack: 8 },
  { category: 'food', subtype: 'plant_protein', title: 'Tofu stir-fry ingredients', quantity: 0.6, unit: 'kg', daysBack: 9 },
  { category: 'transportation', subtype: 'rideshare', title: 'Evening rideshare home', quantity: 14, unit: 'km', daysBack: 10, vehicleOrFuel: 'Rideshare Sedan' },
  { category: 'energy', subtype: 'natural_gas', title: 'Home heating (gas)', quantity: 22, unit: 'kWh', daysBack: 11 },
  { category: 'food', subtype: 'mixed_meal', title: 'Lunch bento box', quantity: 1, unit: 'serving', daysBack: 12 },
  { category: 'transportation', subtype: 'car_petrol', title: 'Weekend trailhead drive', quantity: 72, unit: 'km', daysBack: 14, vehicleOrFuel: 'Sedan (Petrol)' },
  { category: 'energy', subtype: 'electricity_grid', title: 'Mid-month home electricity', quantity: 28, unit: 'kWh', daysBack: 16 },
  { category: 'food', subtype: 'produce', title: 'Weekly farmers market haul', quantity: 3.5, unit: 'kg', daysBack: 18 },
  { category: 'transportation', subtype: 'train', title: 'Regional rail visit', quantity: 42, unit: 'km', daysBack: 20, vehicleOrFuel: 'Electric Rail' },
  { category: 'food', subtype: 'beef', title: 'Sunday chili batch', quantity: 0.5, unit: 'kg', daysBack: 22 },
  { category: 'energy', subtype: 'electricity_grid', title: 'Home electricity bill block', quantity: 42, unit: 'kWh', daysBack: 25 },
  // Previous month entries for period-over-period comparisons
  { category: 'transportation', subtype: 'car_petrol', title: 'Highway commute week', quantity: 135, unit: 'km', daysBack: 33, vehicleOrFuel: 'Sedan (Petrol)' },
  { category: 'food', subtype: 'beef', title: 'Family barbecue hosting', quantity: 0.9, unit: 'kg', daysBack: 35 },
  { category: 'energy', subtype: 'electricity_grid', title: 'Early heating cycle electricity', quantity: 84, unit: 'kWh', daysBack: 38 },
  { category: 'energy', subtype: 'natural_gas', title: 'Natural gas furnace usage', quantity: 76, unit: 'kWh', daysBack: 41 },
  { category: 'transportation', subtype: 'rideshare', title: 'Airport transfer rideshare', quantity: 48, unit: 'km', daysBack: 44, vehicleOrFuel: 'Rideshare SUV' },
  { category: 'food', subtype: 'dairy', title: 'Monthly dairy staples', quantity: 1.2, unit: 'kg', daysBack: 46 },
  { category: 'food', subtype: 'poultry', title: 'Batch meal prep chicken', quantity: 1.6, unit: 'kg', daysBack: 50 },
  { category: 'transportation', subtype: 'car_petrol', title: 'Road trip leg', quantity: 160, unit: 'km', daysBack: 52, vehicleOrFuel: 'Sedan (Petrol)' },
];

export function createDemoActivities(userId = 'demo-user'): ActivityRecord[] {
  const now = new Date().toISOString();
  return DEMO_SPECS.map((spec, idx) => {
    const calc = calculateLocalEmissions(spec.category, spec.subtype, spec.quantity, spec.unit);
    const date = daysAgo(spec.daysBack);
    return {
      id: `demo-act-${idx + 1}`,
      userId,
      category: spec.category,
      subtype: spec.subtype,
      title: spec.title,
      quantity: spec.quantity,
      unit: spec.unit,
      date,
      notes: spec.notes,
      vehicleOrFuel: spec.vehicleOrFuel ?? calc.factor.fuelOrVariant,
      co2eKg: calc.co2eKg,
      calculation: {
        factorId: calc.factor.id,
        factorValue: calc.factor.factorKgCo2ePerUnit,
        factorUnit: calc.factor.unit,
        quantityNormalized: calc.quantityNormalized,
        normalizedUnit: calc.normalizedUnit,
        source: calc.factor.source,
        assumption: calc.factor.assumption,
        method: 'local_factor',
        calculatedAt: now,
      },
      isDemo: true,
      createdAt: `${date}T12:00:00.000Z`,
      updatedAt: `${date}T12:00:00.000Z`,
    };
  });
}

export function generateRuleBasedRecommendations(
  activities: ActivityRecord[],
  budget: CarbonBudget,
  excludeTitles: string[] = [],
): RecommendationItem[] {
  const now = new Date().toISOString();
  const excluded = new Set(excludeTitles.map((t) => t.toLowerCase().trim()));
  const last30 = new Date();
  last30.setDate(last30.getDate() - 30);
  const recent = activities.filter((a) => new Date(`${a.date}T00:00:00`) >= last30);

  const candidates: RecommendationItem[] = [];

  const petrolKm = recent
    .filter((a) => a.category === 'transportation' && (a.subtype === 'car_petrol' || a.subtype === 'rideshare'))
    .reduce((sum, a) => sum + a.calculation.quantityNormalized, 0);

  const petrolCo2 = recent
    .filter((a) => a.category === 'transportation' && (a.subtype === 'car_petrol' || a.subtype === 'rideshare'))
    .reduce((sum, a) => sum + a.co2eKg, 0);

  if (petrolKm >= 20) {
    const savings = Math.round(petrolCo2 * 0.4 * 10) / 10;
    candidates.push({
      id: 'rec-transit-swap',
      category: 'transportation',
      priority: 'high',
      title: 'Shift two weekly car trips to rail or bus',
      action: `You logged ${Math.round(petrolKm)} km in petrol cars or rideshares over the last 30 days. Moving ~40% of those trips to light rail (0.035 kg/km) or bus (0.089 kg/km) cuts transport emissions quickly.`,
      rationale: 'Gasoline driving accounts for the largest share of your flexible commuting footprint.',
      steps: [
        'Identify 1–2 repeatable weekly trips under 20 km near a transit line.',
        'Keep a transit card or mobile pass ready to cut friction on busy mornings.',
        'Combine errands into a single loop when driving is required.',
      ],
      estimatedSavingsKgPerMonth: savings > 0 ? savings : 10,
      source: 'rule_based',
      status: 'active',
      createdAt: now,
    });
  }

  const beefCo2 = recent
    .filter((a) => a.category === 'food' && (a.subtype === 'beef' || a.subtype === 'lamb'))
    .reduce((sum, a) => sum + a.co2eKg, 0);

  if (beefCo2 >= 5) {
    const savings = Math.round(beefCo2 * 0.72 * 10) / 10;
    candidates.push({
      id: 'rec-protein-shift',
      category: 'food',
      priority: 'high',
      title: 'Swap two beef meals for poultry or legumes',
      action: 'Replacing 500g of beef (27.0 kg CO₂e/kg) with tofu/beans (1.6 kg/kg) or poultry (6.1 kg/kg) trims over 10 kg CO₂e per swap without shrinking portion size.',
      rationale: 'Ruminant meats carry the highest per-kilogram lifecycle footprint in your logged food entries.',
      steps: [
        'Try lentil or black bean chili in place of half or all of the ground beef.',
        'Batch-prep spiced tofu or roasted chickpeas for quick weeknight bowls.',
        'Log each swap to advance your Sustainable Food Hero badge.',
      ],
      estimatedSavingsKgPerMonth: savings,
      source: 'rule_based',
      status: 'active',
      createdAt: now,
    });
  }

  const gridKwh = recent
    .filter((a) => a.category === 'energy' && a.subtype === 'electricity_grid')
    .reduce((sum, a) => sum + a.calculation.quantityNormalized, 0);

  const gridCo2 = recent
    .filter((a) => a.category === 'energy' && a.subtype === 'electricity_grid')
    .reduce((sum, a) => sum + a.co2eKg, 0);

  if (gridKwh >= 30) {
    const savings = Math.round(gridCo2 * 0.18 * 10) / 10;
    candidates.push({
      id: 'rec-grid-efficiency',
      category: 'energy',
      priority: 'medium',
      title: 'Trim peak-hour electricity load and switch to cold wash',
      action: `Your logged grid usage is ${Math.round(gridKwh)} kWh this month. Running laundry on cold, lowering water heater temp by 2°C, and unplugging standby electronics saves roughly 15–20%.`,
      rationale: 'Standard grid electricity (0.386 kg CO₂e/kWh) scales linearly with baseload appliances.',
      steps: [
        'Switch laundry cycles to cold water and air-dry heavy items when possible.',
        'Enable smart power strips for home office monitors and TVs overnight.',
        'Compare next week’s meter reading in the Reports tab.',
      ],
      estimatedSavingsKgPerMonth: savings > 0 ? savings : 6.5,
      source: 'rule_based',
      status: 'active',
      createdAt: now,
    });
  }

  const gasCo2 = recent
    .filter((a) => a.category === 'energy' && a.subtype === 'natural_gas')
    .reduce((sum, a) => sum + a.co2eKg, 0);

  if (gasCo2 >= 4) {
    candidates.push({
      id: 'rec-thermostat-setback',
      category: 'energy',
      priority: 'medium',
      title: 'Set a 2°C overnight heating setback',
      action: 'Lowering gas heating by 2°C for 8 hours overnight typically lowers residential heating fuel consumption by 10–12%.',
      rationale: 'Natural gas entries contribute steadily to your household energy baseline.',
      steps: [
        'Program your thermostat to drop 2°C one hour before bedtime.',
        'Seal drafty window frames or doors with simple weatherstripping.',
      ],
      estimatedSavingsKgPerMonth: Math.round(gasCo2 * 0.12 * 10) / 10,
      source: 'rule_based',
      status: 'active',
      createdAt: now,
    });
  }

  const totalRecent = recent.reduce((s, a) => s + a.co2eKg, 0);
  if (totalRecent > budget.monthlyTargetKg * 0.75) {
    candidates.push({
      id: 'rec-budget-review',
      category: 'general',
      priority: 'low',
      title: 'Review your highest-impact category weekly',
      action: `You are at ${Math.round((totalRecent / Math.max(1, budget.monthlyTargetKg)) * 100)}% of your ${budget.monthlyTargetKg} kg CO₂e monthly budget. Checking your top 3 activities each Sunday helps avoid end-of-month overages.`,
      rationale: 'Proactive mid-month pacing makes hitting monthly reduction goals easier.',
      steps: [
        'Open Activity Tracker and sort by highest CO₂e.',
        'Pick one recurring high-impact entry to trim next week.',
      ],
      estimatedSavingsKgPerMonth: null,
      source: 'rule_based',
      status: 'active',
      createdAt: now,
    });
  }

  const filtered = candidates.filter((c) => !excluded.has(c.title.toLowerCase().trim()));
  if (filtered.length > 0) return filtered;

  return [
    {
      id: 'rec-keep-logging',
      category: 'general',
      priority: 'low',
      title: 'Log a full week across all three categories',
      action: 'Record your daily commutes, meals, and electricity meter reading for 7 days so EcoTrack can pinpoint your biggest reduction opportunities.',
      rationale: 'More complete logs yield higher-confidence personalized savings estimates.',
      steps: [
        'Add one commute, one main meal, and one utility estimate each day.',
        'Refresh recommendations after 7 logged days for tailored AI insights.',
      ],
      estimatedSavingsKgPerMonth: null,
      source: 'rule_based',
      status: 'active',
      createdAt: now,
    },
  ];
}

export function computeStreakDays(activities: ActivityRecord[]): number {
  if (activities.length === 0) return 0;
  const uniqueDates = Array.from(new Set(activities.map((a) => a.date))).sort().reverse();
  const today = new Date();
  today.setHours(12, 0, 0, 0);

  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    if (uniqueDates.includes(iso)) {
      streak++;
    } else if (i === 0) {
      continue;
    } else {
      break;
    }
  }
  return streak;
}

export function evaluateAchievements(
  activities: ActivityRecord[],
  budget: CarbonBudget,
  completedRecIds: string[],
): AchievementBadge[] {
  const uniqueDays = new Set(activities.map((a) => a.date)).size;
  const streak = computeStreakDays(activities);

  const now = new Date();
  now.setHours(12, 0, 0, 0);
  const startOf30 = new Date(now);
  startOf30.setDate(now.getDate() - 29);
  const startOf60 = new Date(now);
  startOf60.setDate(now.getDate() - 59);
  const endOfPrev30 = new Date(now);
  endOfPrev30.setDate(now.getDate() - 30);

  const start30Iso = startOf30.toISOString().slice(0, 10);
  const start60Iso = startOf60.toISOString().slice(0, 10);
  const prevEndIso = endOfPrev30.toISOString().slice(0, 10);

  const recent30 = activities.filter((a) => a.date >= start30Iso);
  const current30Kg = recent30.reduce((sum, a) => sum + a.co2eKg, 0);
  const prev30Kg = activities
    .filter((a) => a.date >= start60Iso && a.date <= prevEndIso)
    .reduce((sum, a) => sum + a.co2eKg, 0);

  const energyMonthKg = recent30
    .filter((a) => a.category === 'energy')
    .reduce((sum, a) => sum + a.co2eKg, 0);
  const renewableCount = activities.filter((a) => a.subtype === 'electricity_renewable').length;

  const bikeWalkCount = activities.filter(
    (a) => a.subtype === 'bike_walk' || a.subtype === 'train' || a.subtype === 'bus' || a.subtype === 'car_ev',
  ).length;
  const plantCount = activities.filter(
    (a) => a.subtype === 'plant_meal' || a.subtype === 'plant_protein' || a.subtype === 'produce',
  ).length;
  const categoriesUsed = new Set(activities.map((a) => a.category)).size;
  const reducedMonthly = prev30Kg > 0 && current30Kg < prev30Kg;
  const withinBudget = recent30.length >= 5 && current30Kg <= budget.monthlyTargetKg;
  const energyGuardianUnlocked =
    renewableCount >= 1 ||
    (recent30.some((a) => a.category === 'energy') && energyMonthKg <= budget.categoryTargets.energy);

  const ecoScore = computeEcoScore(activities, budget, completedRecIds.length);
  const latestDate = activities[0]?.createdAt ?? new Date().toISOString();

  const coreBadges: AchievementBadge[] = [
    {
      id: 'badge-green-beginner',
      title: 'Green Beginner',
      description: 'Took your first step by logging a carbon-tracked activity in EcoTrack.',
      criteria: 'Log 1 activity',
      points: 50,
      progress: Math.min(activities.length, 1),
      target: 1,
      unlocked: activities.length >= 1,
      unlockedAt: activities.length >= 1 ? latestDate : undefined,
      category: 'milestone',
    },
    {
      id: 'badge-all-categories',
      title: 'Full Footprint',
      description: 'Tracked activities across transportation, food, and household energy.',
      criteria: 'Log all 3 categories',
      points: 100,
      progress: categoriesUsed,
      target: 3,
      unlocked: categoriesUsed >= 3,
      unlockedAt: categoriesUsed >= 3 ? latestDate : undefined,
      category: 'category',
    },
    {
      id: 'badge-weekly-tracker',
      title: 'Weekly Tracker',
      description: 'Built consistent tracking habits over at least 7 distinct days.',
      criteria: 'Log on 7 separate days',
      points: 140,
      progress: Math.min(uniqueDays, 7),
      target: 7,
      unlocked: uniqueDays >= 7,
      unlockedAt: uniqueDays >= 7 ? latestDate : undefined,
      category: 'consistency',
    },
    {
      id: 'badge-carbon-saver',
      title: 'Carbon Saver',
      description: 'Lowered your 30-day estimated emissions compared to the prior 30-day period or stayed under budget.',
      criteria: 'Lower 30-day CO₂e vs prior period',
      points: 180,
      progress: reducedMonthly ? 1 : 0,
      target: 1,
      unlocked: reducedMonthly,
      unlockedAt: reducedMonthly ? latestDate : undefined,
      category: 'reduction',
    },
    {
      id: 'badge-energy-guardian',
      title: 'Energy Guardian',
      description: 'Kept household energy within your monthly category target or logged renewable electricity.',
      criteria: 'Log renewables or stay under energy budget',
      points: 150,
      progress: energyGuardianUnlocked ? 1 : 0,
      target: 1,
      unlocked: energyGuardianUnlocked,
      unlockedAt: energyGuardianUnlocked ? latestDate : undefined,
      category: 'category',
    },
    {
      id: 'badge-sustainable-food-hero',
      title: 'Sustainable Food Hero',
      description: 'Logged 5 plant-based meals, legumes, or seasonal produce entries.',
      criteria: 'Log 5 plant-forward food entries',
      points: 150,
      progress: Math.min(plantCount, 5),
      target: 5,
      unlocked: plantCount >= 5,
      unlockedAt: plantCount >= 5 ? latestDate : undefined,
      category: 'category',
    },
    {
      id: 'badge-low-carbon-commuter',
      title: 'Low-Carbon Commuter',
      description: 'Logged 5 zero-emission, EV, or public transit journeys.',
      criteria: 'Log 5 bike, walk, EV, rail, or bus trips',
      points: 130,
      progress: Math.min(bikeWalkCount, 5),
      target: 5,
      unlocked: bikeWalkCount >= 5,
      unlockedAt: bikeWalkCount >= 5 ? latestDate : undefined,
      category: 'category',
    },
    {
      id: 'badge-eco-champion',
      title: 'Eco Champion',
      description: 'Turned insights into action by completing 3 personalized recommendations.',
      criteria: 'Complete 3 recommendations',
      points: 200,
      progress: Math.min(completedRecIds.length, 3),
      target: 3,
      unlocked: completedRecIds.length >= 3,
      unlockedAt: completedRecIds.length >= 3 ? latestDate : undefined,
      category: 'reduction',
    },
    {
      id: 'badge-budget-guardian',
      title: 'Budget Guardian',
      description: 'Kept rolling 30-day emissions inside your overall monthly target.',
      criteria: 'Within monthly budget with 5+ logs',
      points: 160,
      progress: withinBudget ? 1 : 0,
      target: 1,
      unlocked: withinBudget,
      unlockedAt: withinBudget ? latestDate : undefined,
      category: 'reduction',
    },
  ];

  const coreUnlocked = coreBadges.filter((b) => b.unlocked).length;
  const masterUnlocked = coreUnlocked >= 6 && ecoScore.total >= 75;

  coreBadges.push({
    id: 'badge-eco-master',
    title: 'Eco Master',
    description: 'Achieve an Eco Score of 75+ and unlock at least 6 sustainability badges.',
    criteria: `Eco Score 75+ (${ecoScore.total}) & 6 badges (${coreUnlocked}/6)`,
    points: 300,
    progress: Math.min(coreUnlocked, 6) + (ecoScore.total >= 75 ? 1 : 0),
    target: 7,
    unlocked: masterUnlocked,
    unlockedAt: masterUnlocked ? latestDate : undefined,
    category: 'milestone',
  });

  // Also keep streak visible through streak criteria note
  if (streak >= 5) {
    const weekly = coreBadges.find((b) => b.id === 'badge-weekly-tracker');
    if (weekly && !weekly.unlocked) {
      weekly.description = `Built consistent habits (${streak}-day current streak).`;
    }
  }

  return coreBadges;
}
