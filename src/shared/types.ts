export type ActivityCategory = 'transportation' | 'food' | 'energy';

export type UnitSystem = 'metric' | 'imperial';

export interface EmissionFactor {
  id: string;
  category: ActivityCategory;
  subtype: string;
  label: string;
  unit: string;
  factorKgCo2ePerUnit: number;
  source: string;
  assumption: string;
  fuelOrVariant?: string;
  carbonInterfaceSupported?: boolean;
}

export interface ActivityCalculationMeta {
  factorId: string;
  factorValue: number;
  factorUnit: string;
  quantityNormalized: number;
  normalizedUnit: string;
  source: string;
  assumption: string;
  method: 'carbon_interface_api' | 'local_factor';
  calculatedAt: string;
}

export interface ActivityRecord {
  id: string;
  userId: string;
  category: ActivityCategory;
  subtype: string;
  title: string;
  quantity: number;
  unit: string;
  date: string; // YYYY-MM-DD
  notes?: string;
  vehicleOrFuel?: string;
  co2eKg: number;
  calculation: ActivityCalculationMeta;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CarbonBudget {
  userId: string;
  monthlyTargetKg: number;
  categoryTargets: {
    transportation: number;
    food: number;
    energy: number;
  };
  alertThresholdPercent: number; // e.g. 80
  updatedAt: string;
}

export interface NotificationPreferences {
  budgetAlerts: boolean;
  weeklySummary: boolean;
  streakReminders: boolean;
  tipDigest: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  location: string;
  unitSystem: UnitSystem;
  primaryGoal: string;
  onboarded: boolean;
  isDemo: boolean;
  notifications: NotificationPreferences;
  createdAt: string;
  updatedAt: string;
}

export type RecommendationPriority = 'high' | 'medium' | 'low';

export type RecommendationEngine = 'gemini_ai' | 'groq_ai' | 'rule_based';

export interface RecommendationItem {
  id: string;
  category: ActivityCategory | 'general';
  priority: RecommendationPriority;
  title: string;
  action: string;
  rationale: string;
  steps?: string[];
  estimatedSavingsKgPerMonth: number | null;
  source: RecommendationEngine;
  status: 'active' | 'completed' | 'dismissed';
  createdAt: string;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  criteria: string;
  points: number;
  progress: number;
  target: number;
  unlocked: boolean;
  unlockedAt?: string;
  category: 'consistency' | 'reduction' | 'milestone' | 'category';
}

export interface EcoScoreBreakdown {
  total: number; // 0-100
  label: 'Getting Started' | 'Needs Focus' | 'Progressing' | 'Strong' | 'Eco Leader';
  hasData: boolean;
  components: {
    footprint: { score: number; max: number; detail: string };
    budget: { score: number; max: number; detail: string };
    habits: { score: number; max: number; detail: string };
    progress: { score: number; max: number; detail: string };
  };
}

export interface SustainabilityChallenge {
  id: string;
  title: string;
  description: string;
  category: ActivityCategory | 'general';
  targetLabel: string;
  progressLabel: string;
  progress: number;
  target: number;
  percent: number;
  rewardPoints: number;
  completed: boolean;
  joined: boolean;
  autoTracked: boolean;
  periodLabel: string;
}

export interface PointsBreakdown {
  total: number;
  badgePoints: number;
  sustainableActivityPoints: number;
  recommendationPoints: number;
  challengePoints: number;
}

export interface DashboardStats {
  totalKg: number;
  todayKg: number;
  weekKg: number;
  monthKg: number;
  previousMonthKg: number;
  monthDeltaPercent: number | null;
  dailyAverageMonthKg: number;
  streakDays: number;
  activityCount: number;
  byCategory: {
    transportation: number;
    food: number;
    energy: number;
  };
  byCategoryMonth: {
    transportation: number;
    food: number;
    energy: number;
  };
  trend: Array<{
    date: string;
    label: string;
    transportation: number;
    food: number;
    energy: number;
    total: number;
  }>;
  budget: CarbonBudget;
  budgetCategorySum: number;
  budgetIsBalanced: boolean;
  budgetConsumedPercent: number;
  budgetRemainingKg: number;
  budgetStatus: 'healthy' | 'warning' | 'exceeded';
}

export interface ReportSummary {
  startDate: string;
  endDate: string;
  category: ActivityCategory | 'all';
  totalKg: number;
  previousPeriodKg: number;
  deltaPercent: number | null;
  activityCount: number;
  dailyAverageKg: number;
  byCategory: {
    transportation: number;
    food: number;
    energy: number;
  };
  activities: ActivityRecord[];
}
