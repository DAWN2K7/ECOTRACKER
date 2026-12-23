import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEMO_BUDGET,
  DEMO_PROFILE,
  createDemoActivities,
  evaluateAchievements,
  generateRuleBasedRecommendations,
} from '../shared/demoData.ts';
import { calculateLocalEmissions } from '../shared/emissionFactors.ts';
import { computeDashboardStats } from '../shared/stats.ts';
import {
  computeEcoScore,
  computePointsBreakdown,
  evaluateChallenges,
  isBudgetBalanced,
  rebalanceCategoryTargets,
} from '../shared/scoring.ts';
import type {
  ActivityCategory,
  ActivityRecord,
  CarbonBudget,
  RecommendationEngine,
  RecommendationItem,
  UserProfile,
} from '../shared/types.ts';

const STORAGE_KEYS = {
  theme: 'ecotrack_theme_v1',
  workspace: 'ecotrack_demo_workspace_v2',
  legacyWorkspace: 'ecotrack_demo_workspace_v1',
};

interface PersistedWorkspace {
  profile: UserProfile;
  activities: ActivityRecord[];
  budget: CarbonBudget;
  recommendations: RecommendationItem[];
  recEngine: RecommendationEngine;
  completedRecIds: string[];
  dismissedRecIds: string[];
  joinedChallengeIds: string[];
}

export interface ActivityFormPayload {
  category: ActivityCategory;
  subtype: string;
  title: string;
  quantity: number;
  unit: string;
  date: string;
  notes?: string;
  vehicleOrFuel?: string;
}

export function loadInitialTheme(): 'light' | 'dark' {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEYS.theme);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage failures
  }
  return 'light';
}

function normalizeBudget(raw: CarbonBudget): CarbonBudget {
  const check = isBudgetBalanced(raw);
  if (check.balanced) return raw;
  return {
    ...raw,
    categoryTargets: rebalanceCategoryTargets(raw.monthlyTargetKg, raw.categoryTargets),
  };
}

function loadDemoWorkspace(): PersistedWorkspace {
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEYS.workspace) ??
      window.localStorage.getItem(STORAGE_KEYS.legacyWorkspace);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedWorkspace>;
      if (parsed && Array.isArray(parsed.activities) && parsed.budget && parsed.profile) {
        const budget = normalizeBudget(parsed.budget);
        const activities = parsed.activities;
        const recommendations =
          Array.isArray(parsed.recommendations) && parsed.recommendations.length > 0
            ? parsed.recommendations
            : generateRuleBasedRecommendations(activities, budget);
        return {
          profile: parsed.profile,
          activities,
          budget,
          recommendations,
          recEngine: parsed.recEngine ?? 'rule_based',
          completedRecIds: Array.isArray(parsed.completedRecIds) ? parsed.completedRecIds : [],
          dismissedRecIds: Array.isArray(parsed.dismissedRecIds) ? parsed.dismissedRecIds : [],
          joinedChallengeIds: Array.isArray(parsed.joinedChallengeIds)
            ? parsed.joinedChallengeIds
            : ['ch-transport-10', 'ch-electricity-10', 'ch-plant-swaps', 'ch-active-travel', 'ch-budget-hold'],
        };
      }
    }
  } catch {
    // ignore corrupt storage
  }
  const activities = createDemoActivities(DEMO_PROFILE.id);
  const budget: CarbonBudget = { ...DEMO_BUDGET, categoryTargets: { ...DEMO_BUDGET.categoryTargets } };
  return {
    profile: { ...DEMO_PROFILE, notifications: { ...DEMO_PROFILE.notifications } },
    activities,
    budget,
    recommendations: generateRuleBasedRecommendations(activities, budget),
    recEngine: 'rule_based',
    completedRecIds: [],
    dismissedRecIds: [],
    joinedChallengeIds: [
      'ch-transport-10',
      'ch-electricity-10',
      'ch-plant-swaps',
      'ch-active-travel',
      'ch-budget-hold',
    ],
  };
}

function saveDemoWorkspace(ws: PersistedWorkspace) {
  try {
    window.localStorage.setItem(STORAGE_KEYS.workspace, JSON.stringify(ws));
  } catch {
    // ignore quota/private mode errors
  }
}

export function useEcoTrackStore() {
  const [theme, setTheme] = useState<'light' | 'dark'>(loadInitialTheme);
  // Session token kept strictly in JS memory (never written to localStorage)
  const tokenRef = useRef<string | null>(null);

  const [sessionActive, setSessionActive] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [recLoading, setRecLoading] = useState<boolean>(false);
  const [recWarning, setRecWarning] = useState<string | null>(null);
  const [recRetryAfterUntil, setRecRetryAfterUntil] = useState<number | null>(null);
  const [serverCapabilities, setServerCapabilities] = useState<{
    geminiAiConfigured: boolean;
    groqAiConfigured: boolean;
    carbonInterfaceConfigured: boolean;
  }>({ geminiAiConfigured: false, groqAiConfigured: false, carbonInterfaceConfigured: false });

  const initialWs = useMemo(() => loadDemoWorkspace(), []);
  const [profile, setProfile] = useState<UserProfile>(initialWs.profile);
  const [activities, setActivities] = useState<ActivityRecord[]>(initialWs.activities);
  const [budget, setBudget] = useState<CarbonBudget>(initialWs.budget);
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>(initialWs.recommendations);
  const [recEngine, setRecEngine] = useState<RecommendationEngine>(initialWs.recEngine);
  const [completedRecIds, setCompletedRecIds] = useState<string[]>(initialWs.completedRecIds);
  const [dismissedRecIds, setDismissedRecIds] = useState<string[]>(initialWs.dismissedRecIds);
  const [joinedChallengeIds, setJoinedChallengeIds] = useState<string[]>(initialWs.joinedChallengeIds);
  const [trendDays, setTrendDays] = useState<number>(30);

  // Sync Tailwind dark class
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Fetch server capabilities on boot
  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.integrations) return;
        setServerCapabilities({
          geminiAiConfigured: Boolean(data.integrations.geminiAiConfigured),
          groqAiConfigured: Boolean(data.integrations.groqAiConfigured),
          carbonInterfaceConfigured: Boolean(data.integrations.carbonInterfaceConfigured),
        });
      })
      .catch(() => {
        // graceful offline fallback
      });
    return () => {
      active = false;
    };
  }, []);

  // Persist demo workspace records locally whenever they change
  useEffect(() => {
    if (!profile.isDemo) return;
    saveDemoWorkspace({
      profile,
      activities,
      budget,
      recommendations,
      recEngine,
      completedRecIds,
      dismissedRecIds,
      joinedChallengeIds,
    });
  }, [
    profile,
    activities,
    budget,
    recommendations,
    recEngine,
    completedRecIds,
    dismissedRecIds,
    joinedChallengeIds,
  ]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const authHeaders = useCallback((): Record<string, string> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (tokenRef.current) {
      headers.Authorization = `Bearer ${tokenRef.current}`;
    }
    return headers;
  }, []);

  // Enter Demo Mode instantly
  const enterDemoMode = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/demo', { method: 'POST' });
      if (res.ok) {
        const data = (await res.json()) as { token: string; user: UserProfile };
        tokenRef.current = data.token;
      }
    } catch {
      // Local demo still works cleanly even if backend unreachable
    } finally {
      const ws = loadDemoWorkspace();
      setProfile(ws.profile);
      setActivities(ws.activities);
      setBudget(ws.budget);
      setRecommendations(ws.recommendations);
      setRecEngine(ws.recEngine);
      setCompletedRecIds(ws.completedRecIds);
      setDismissedRecIds(ws.dismissedRecIds);
      setJoinedChallengeIds(ws.joinedChallengeIds);
      setRecWarning(null);
      setSessionActive(true);
      setIsLoading(false);
    }
  }, []);

  const readJsonSafe = async (res: Response): Promise<Record<string, any>> => {
    const text = await res.text();
    if (!text) return {};
    try {
      return JSON.parse(text) as Record<string, any>;
    } catch {
      return {
        error:
          res.status >= 400
            ? `Authentication API returned an unexpected response (${res.status}). Check that /api routes are deployed correctly.`
            : 'Unexpected non-JSON response from server.',
      };
    }
  };

  const signup = useCallback(
    async (payload: {
      email: string;
      password: string;
      displayName: string;
      location: string;
      unitSystem: 'metric' | 'imperial';
      primaryGoal: string;
    }) => {
      setIsLoading(true);
      try {
        const res = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await readJsonSafe(res);
        if (!res.ok || !data.token || !data.user) {
          throw new Error(data.error || 'Unable to create account.');
        }
        tokenRef.current = data.token;
        const freshBudget: CarbonBudget = {
          userId: data.user.id,
          monthlyTargetKg: 250,
          categoryTargets: { transportation: 95, food: 90, energy: 65 },
          alertThresholdPercent: 80,
          updatedAt: new Date().toISOString(),
        };
        setProfile(data.user);
        setActivities([]);
        setBudget(freshBudget);
        setCompletedRecIds([]);
        setDismissedRecIds([]);
        setJoinedChallengeIds([
          'ch-transport-10',
          'ch-electricity-10',
          'ch-plant-swaps',
          'ch-active-travel',
          'ch-budget-hold',
        ]);
        setRecommendations(generateRuleBasedRecommendations([], freshBudget));
        setRecEngine('rule_based');
        setRecWarning(null);
        setSessionActive(true);
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const login = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await readJsonSafe(res);
      if (!res.ok || !data.token || !data.user) {
        throw new Error(data.error || 'Invalid email or password.');
      }
      tokenRef.current = data.token;
      setProfile(data.user);

      const authH = { Authorization: `Bearer ${data.token}` };
      const [actRes, budRes, recRes, chalRes] = await Promise.all([
        fetch('/api/activities', { headers: authH }),
        fetch('/api/budgets', { headers: authH }),
        fetch('/api/recommendations', { headers: authH }),
        fetch('/api/challenges', { headers: authH }),
      ]);
      const actJson = actRes.ok ? await actRes.json() : { activities: [] };
      const budJson = budRes.ok ? await budRes.json() : { budget: DEMO_BUDGET };
      const recJson = recRes.ok ? await recRes.json() : null;
      const chalJson = chalRes.ok ? await chalRes.json() : null;

      const loadedBudget = normalizeBudget(budJson.budget ?? DEMO_BUDGET);
      const loadedActs: ActivityRecord[] = actJson.activities ?? [];

      setActivities(loadedActs);
      setBudget(loadedBudget);
      setRecommendations(
        recJson?.recommendations?.length
          ? recJson.recommendations
          : generateRuleBasedRecommendations(loadedActs, loadedBudget),
      );
      setRecEngine(recJson?.engine ?? 'rule_based');
      setCompletedRecIds(recJson?.completedRecIds ?? []);
      setDismissedRecIds(recJson?.dismissedRecIds ?? []);
      setJoinedChallengeIds(
        chalJson?.joinedChallengeIds ?? [
          'ch-transport-10',
          'ch-electricity-10',
          'ch-plant-swaps',
          'ch-active-travel',
          'ch-budget-hold',
        ],
      );
      setRecWarning(null);
      setSessionActive(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      if (tokenRef.current) {
        await fetch('/api/auth/logout', { method: 'POST', headers: authHeaders() });
      }
    } catch {
      // ignore network error on logout
    }
    tokenRef.current = null;
    setSessionActive(false);
  }, [authHeaders]);

  const requestPasswordReset = useCallback(async (email: string): Promise<string> => {
    const res = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not process reset request.');
    return data.message as string;
  }, []);

  const calculatePreview = useCallback(async (payload: {
    category: ActivityCategory;
    subtype: string;
    quantity: number;
    unit: string;
  }) => {
    try {
      const res = await fetch('/api/emissions/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        return await res.json();
      }
    } catch {
      // fallback to local calculation
    }
    const local = calculateLocalEmissions(payload.category, payload.subtype, payload.quantity, payload.unit);
    return {
      co2eKg: local.co2eKg,
      factorId: local.factor.id,
      factorValue: local.factor.factorKgCo2ePerUnit,
      factorUnit: local.factor.unit,
      quantityNormalized: local.quantityNormalized,
      normalizedUnit: local.normalizedUnit,
      source: local.factor.source,
      assumption: local.factor.assumption,
      method: 'local_factor' as const,
      calculatedAt: new Date().toISOString(),
    };
  }, []);

  const addActivity = useCallback(
    async (payload: ActivityFormPayload): Promise<ActivityRecord> => {
      const calc = await calculatePreview({
        category: payload.category,
        subtype: payload.subtype,
        quantity: payload.quantity,
        unit: payload.unit,
      });

      const now = new Date().toISOString();
      let record: ActivityRecord = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        userId: profile.id,
        category: payload.category,
        subtype: payload.subtype,
        title: payload.title.trim(),
        quantity: payload.quantity,
        unit: payload.unit,
        date: payload.date,
        notes: payload.notes?.trim() || undefined,
        vehicleOrFuel: payload.vehicleOrFuel?.trim() || undefined,
        co2eKg: calc.co2eKg,
        calculation: {
          factorId: calc.factorId,
          factorValue: calc.factorValue,
          factorUnit: calc.factorUnit,
          quantityNormalized: calc.quantityNormalized,
          normalizedUnit: calc.normalizedUnit,
          source: calc.source,
          assumption: calc.assumption,
          method: calc.method,
          calculatedAt: calc.calculatedAt,
        },
        createdAt: now,
        updatedAt: now,
      };

      if (tokenRef.current && !profile.isDemo) {
        const res = await fetch('/api/activities', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not save activity.');
        record = data.activity;
      }

      setActivities((prev) => [record, ...prev].sort((a, b) => b.date.localeCompare(a.date)));
      return record;
    },
    [authHeaders, calculatePreview, profile.id, profile.isDemo],
  );

  const updateActivity = useCallback(
    async (id: string, payload: ActivityFormPayload): Promise<ActivityRecord> => {
      const calc = await calculatePreview({
        category: payload.category,
        subtype: payload.subtype,
        quantity: payload.quantity,
        unit: payload.unit,
      });

      let updated: ActivityRecord | null = null;
      if (tokenRef.current && !profile.isDemo) {
        const res = await fetch(`/api/activities/${id}`, {
          method: 'PUT',
          headers: authHeaders(),
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not update activity.');
        updated = data.activity;
      }

      setActivities((prev) => {
        const next = prev.map((a) => {
          if (a.id !== id) return a;
          if (updated) return updated;
          updated = {
            ...a,
            ...payload,
            title: payload.title.trim(),
            notes: payload.notes?.trim() || undefined,
            vehicleOrFuel: payload.vehicleOrFuel?.trim() || undefined,
            co2eKg: calc.co2eKg,
            calculation: {
              factorId: calc.factorId,
              factorValue: calc.factorValue,
              factorUnit: calc.factorUnit,
              quantityNormalized: calc.quantityNormalized,
              normalizedUnit: calc.normalizedUnit,
              source: calc.source,
              assumption: calc.assumption,
              method: calc.method,
              calculatedAt: calc.calculatedAt,
            },
            updatedAt: new Date().toISOString(),
          };
          return updated;
        });
        return next.sort((a, b) => b.date.localeCompare(a.date));
      });

      if (!updated) throw new Error('Activity not found.');
      return updated;
    },
    [authHeaders, calculatePreview, profile.isDemo],
  );

  const deleteActivity = useCallback(
    async (id: string) => {
      if (tokenRef.current && !profile.isDemo) {
        const res = await fetch(`/api/activities/${id}`, {
          method: 'DELETE',
          headers: authHeaders(),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || 'Could not delete activity.');
        }
      }
      setActivities((prev) => prev.filter((a) => a.id !== id));
    },
    [authHeaders, profile.isDemo],
  );

  const updateBudget = useCallback(
    async (nextBudget: Omit<CarbonBudget, 'userId' | 'updatedAt'>) => {
      const check = isBudgetBalanced(nextBudget);
      if (!check.balanced) {
        throw new Error(
          `Category allocations (${check.sum} kg) must equal your overall monthly target (${nextBudget.monthlyTargetKg} kg).`,
        );
      }

      const merged: CarbonBudget = {
        ...nextBudget,
        userId: profile.id,
        updatedAt: new Date().toISOString(),
      };
      if (tokenRef.current && !profile.isDemo) {
        const res = await fetch('/api/budgets', {
          method: 'PUT',
          headers: authHeaders(),
          body: JSON.stringify(nextBudget),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Unable to update carbon budget.');
      }
      setBudget(merged);
    },
    [authHeaders, profile.id, profile.isDemo],
  );

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      const merged: UserProfile = {
        ...profile,
        ...patch,
        notifications: patch.notifications ?? profile.notifications,
        updatedAt: new Date().toISOString(),
      };
      if (tokenRef.current && !profile.isDemo) {
        const res = await fetch('/api/profile', {
          method: 'PUT',
          headers: authHeaders(),
          body: JSON.stringify(patch),
        });
        if (!res.ok) throw new Error('Unable to update profile.');
      }
      setProfile(merged);
    },
    [authHeaders, profile],
  );

  const refreshRecommendations = useCallback(async (): Promise<{
    engine: RecommendationEngine;
    warning?: string;
  }> => {
    setRecLoading(true);
    setRecWarning(null);
    const excludeTitles = recommendations
      .filter((r) => completedRecIds.includes(r.id) || dismissedRecIds.includes(r.id))
      .map((r) => r.title);

    try {
      const res = await fetch('/api/recommendations/generate', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          activities: activities.slice(0, 80),
          budget,
          excludeTitles,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          recommendations: RecommendationItem[];
          engine: RecommendationEngine;
          warning?: string;
          retryAfterSeconds?: number;
        };
        // Preserve completed recommendations so realized savings & badge progress remain accurate
        setRecommendations((prev) => {
          const completed = prev.filter((r) => completedRecIds.includes(r.id));
          const completedTitles = new Set(completed.map((c) => c.title.toLowerCase().trim()));
          const fresh = data.recommendations.filter(
            (r) => !completedTitles.has(r.title.toLowerCase().trim()),
          );
          return [...completed, ...fresh];
        });
        setRecEngine(data.engine);
        setRecWarning(data.warning ?? null);
        if (typeof data.retryAfterSeconds === 'number' && data.retryAfterSeconds > 0) {
          setRecRetryAfterUntil(Date.now() + data.retryAfterSeconds * 1000);
        } else {
          setRecRetryAfterUntil(null);
        }
        return { engine: data.engine, warning: data.warning };
      }
    } catch {
      // fall through to local rule engine
    } finally {
      setRecLoading(false);
    }
    const fallback = generateRuleBasedRecommendations(activities, budget, excludeTitles);
    setRecommendations((prev) => {
      const completed = prev.filter((r) => completedRecIds.includes(r.id));
      const completedTitles = new Set(completed.map((c) => c.title.toLowerCase().trim()));
      const fresh = fallback.filter((r) => !completedTitles.has(r.title.toLowerCase().trim()));
      return [...completed, ...fresh];
    });
    setRecEngine('rule_based');
    return { engine: 'rule_based' };
  }, [activities, authHeaders, budget, completedRecIds, dismissedRecIds, recommendations]);

  const markRecStatus = useCallback(
    (id: string, status: 'completed' | 'dismissed' | 'active') => {
      if (status === 'completed') {
        setCompletedRecIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
        setDismissedRecIds((prev) => prev.filter((x) => x !== id));
      } else if (status === 'dismissed') {
        setDismissedRecIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
        setCompletedRecIds((prev) => prev.filter((x) => x !== id));
      } else {
        setCompletedRecIds((prev) => prev.filter((x) => x !== id));
        setDismissedRecIds((prev) => prev.filter((x) => x !== id));
      }

      if (tokenRef.current && !profile.isDemo) {
        fetch(`/api/recommendations/${encodeURIComponent(id)}/status`, {
          method: 'PATCH',
          headers: authHeaders(),
          body: JSON.stringify({ status }),
        }).catch(() => {
          // keep local state responsive
        });
      }
    },
    [authHeaders, profile.isDemo],
  );

  const toggleChallenge = useCallback(
    (id: string) => {
      setJoinedChallengeIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
      );
      if (tokenRef.current && !profile.isDemo) {
        fetch(`/api/challenges/${encodeURIComponent(id)}/toggle`, {
          method: 'POST',
          headers: authHeaders(),
        }).catch(() => {
          // keep local state responsive
        });
      }
    },
    [authHeaders, profile.isDemo],
  );

  const resetDemoData = useCallback(() => {
    const freshActs = createDemoActivities(DEMO_PROFILE.id);
    const freshBudget: CarbonBudget = {
      ...DEMO_BUDGET,
      categoryTargets: { ...DEMO_BUDGET.categoryTargets },
      updatedAt: new Date().toISOString(),
    };
    const freshProfile: UserProfile = {
      ...DEMO_PROFILE,
      notifications: { ...DEMO_PROFILE.notifications },
      updatedAt: new Date().toISOString(),
    };
    setProfile(freshProfile);
    setActivities(freshActs);
    setBudget(freshBudget);
    setCompletedRecIds([]);
    setDismissedRecIds([]);
    setJoinedChallengeIds([
      'ch-transport-10',
      'ch-electricity-10',
      'ch-plant-swaps',
      'ch-active-travel',
      'ch-budget-hold',
    ]);
    setRecommendations(generateRuleBasedRecommendations(freshActs, freshBudget));
    setRecEngine('rule_based');
    setRecWarning(null);
    setRecRetryAfterUntil(null);
  }, []);

  const exportCsv = useCallback(async (rows: ActivityRecord[]) => {
    const res = await fetch('/api/reports/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activities: rows }),
    });
    if (!res.ok) throw new Error('Failed to generate CSV export.');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ecotrack-emissions-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }, []);

  const stats = useMemo(
    () => computeDashboardStats(activities, budget, trendDays),
    [activities, budget, trendDays],
  );

  const hydratedRecommendations = useMemo(
    () =>
      recommendations.map((rec) => ({
        ...rec,
        status: completedRecIds.includes(rec.id)
          ? ('completed' as const)
          : dismissedRecIds.includes(rec.id)
            ? ('dismissed' as const)
            : ('active' as const),
      })),
    [recommendations, completedRecIds, dismissedRecIds],
  );

  const completedSavingsKg = useMemo(
    () =>
      hydratedRecommendations
        .filter((r) => r.status === 'completed' && r.estimatedSavingsKgPerMonth !== null)
        .reduce((sum, r) => sum + (r.estimatedSavingsKgPerMonth ?? 0), 0),
    [hydratedRecommendations],
  );

  const ecoScore = useMemo(
    () => computeEcoScore(activities, budget, completedRecIds.length),
    [activities, budget, completedRecIds.length],
  );

  const achievements = useMemo(
    () => evaluateAchievements(activities, budget, completedRecIds),
    [activities, budget, completedRecIds],
  );

  const challenges = useMemo(
    () => evaluateChallenges(activities, budget, joinedChallengeIds),
    [activities, budget, joinedChallengeIds],
  );

  const pointsBreakdown = useMemo(
    () => computePointsBreakdown(activities, achievements, completedRecIds, challenges),
    [activities, achievements, completedRecIds, challenges],
  );

  return {
    theme,
    toggleTheme,
    sessionActive,
    isLoading,
    recLoading,
    recEngine,
    recWarning,
    recRetryAfterUntil,
    serverCapabilities,
    profile,
    activities,
    budget,
    stats,
    ecoScore,
    recommendations: hydratedRecommendations,
    completedSavingsKg,
    achievements,
    challenges,
    pointsBreakdown,
    totalPoints: pointsBreakdown.total,
    trendDays,
    setTrendDays,
    enterDemoMode,
    signup,
    login,
    logout,
    requestPasswordReset,
    calculatePreview,
    addActivity,
    updateActivity,
    deleteActivity,
    updateBudget,
    updateProfile,
    refreshRecommendations,
    markRecStatus,
    toggleChallenge,
    resetDemoData,
    exportCsv,
  };
}
