import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import dotenv from 'dotenv';
import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';
import {
  EMISSION_FACTORS,
  calculateLocalEmissions,
} from './src/shared/emissionFactors.ts';
import {
  DEMO_BUDGET,
  DEMO_PROFILE,
  createDemoActivities,
  evaluateAchievements,
  generateRuleBasedRecommendations,
} from './src/shared/demoData.ts';
import {
  buildSafeCsv,
  computeDashboardStats,
  computeReportSummary,
} from './src/shared/stats.ts';
import {
  computeEcoScore,
  computePointsBreakdown,
  evaluateChallenges,
  isBudgetBalanced,
} from './src/shared/scoring.ts';
import type {
  ActivityRecord,
  CarbonBudget,
  RecommendationEngine,
  RecommendationItem,
  UserProfile,
} from './src/shared/types.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY?.trim() || '';
const GROQ_API_KEY = process.env.GROQ_API_KEY?.trim() || '';
const GROQ_MODEL = process.env.GROQ_MODEL?.trim() || 'llama-3.1-8b-instant';
const CARBON_INTERFACE_API_KEY = process.env.CARBON_INTERFACE_API_KEY?.trim() || '';

const geminiClient = GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

// ---------------------------------------------------------------------------
// In-memory store (per-user records isolated by userId)
// ---------------------------------------------------------------------------

interface StoredUser {
  profile: UserProfile;
  passwordHash?: string; // scrypt "salt:hash"
  activities: ActivityRecord[];
  budget: CarbonBudget;
  recommendations: RecommendationItem[];
  recEngine: RecommendationEngine;
  completedRecIds: Set<string>;
  dismissedRecIds: Set<string>;
  joinedChallengeIds: Set<string>;
}

const usersById = new Map<string, StoredUser>();
const userIdByEmail = new Map<string, string>();
const revokedTokens = new Set<string>();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, iat: Date.now(), exp: Date.now() + 7 * 86_400_000 }),
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): string | null {
  if (!token || revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      uid?: string;
      exp?: number;
    };
    if (!parsed.uid || !parsed.exp || parsed.exp < Date.now()) return null;
    return parsed.uid;
  } catch {
    return null;
  }
}

function ensureDemoUser(): StoredUser {
  const existing = usersById.get(DEMO_PROFILE.id);
  if (existing) return existing;
  const activities = createDemoActivities(DEMO_PROFILE.id);
  const budget: CarbonBudget = {
    ...DEMO_BUDGET,
    categoryTargets: { ...DEMO_BUDGET.categoryTargets },
  };
  const user: StoredUser = {
    profile: { ...DEMO_PROFILE, notifications: { ...DEMO_PROFILE.notifications } },
    activities,
    budget,
    recommendations: generateRuleBasedRecommendations(activities, budget),
    recEngine: 'rule_based',
    completedRecIds: new Set<string>(),
    dismissedRecIds: new Set<string>(),
    joinedChallengeIds: new Set<string>([
      'ch-transport-10',
      'ch-electricity-10',
      'ch-plant-swaps',
      'ch-active-travel',
      'ch-budget-hold',
    ]),
  };
  usersById.set(DEMO_PROFILE.id, user);
  userIdByEmail.set(DEMO_PROFILE.email.toLowerCase(), DEMO_PROFILE.id);
  return user;
}

ensureDemoUser();

// ---------------------------------------------------------------------------
// Zod Validation Schemas
// ---------------------------------------------------------------------------

const SignupSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(6).max(128),
  displayName: z.string().trim().min(1).max(80),
  location: z.string().trim().max(120).optional().default(''),
  unitSystem: z.enum(['metric', 'imperial']).optional().default('metric'),
  primaryGoal: z.string().trim().max(240).optional().default('Reduce my monthly carbon footprint steadily.'),
});

const LoginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(128),
});

const ResetPasswordSchema = z.object({
  email: z.string().trim().email().max(160),
});

const ProfileUpdateSchema = z.object({
  displayName: z.string().trim().min(1).max(80).optional(),
  location: z.string().trim().max(120).optional(),
  unitSystem: z.enum(['metric', 'imperial']).optional(),
  primaryGoal: z.string().trim().max(240).optional(),
  onboarded: z.boolean().optional(),
  notifications: z
    .object({
      budgetAlerts: z.boolean(),
      weeklySummary: z.boolean(),
      streakReminders: z.boolean(),
      tipDigest: z.boolean(),
    })
    .optional(),
});

const ActivityInputSchema = z.object({
  category: z.enum(['transportation', 'food', 'energy']),
  subtype: z.string().trim().min(1).max(60),
  title: z.string().trim().min(1).max(120),
  quantity: z.number().finite().positive().max(1_000_000),
  unit: z.string().trim().min(1).max(24),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().trim().max(300).optional(),
  vehicleOrFuel: z.string().trim().max(80).optional(),
});

const CalculationRequestSchema = z.object({
  category: z.enum(['transportation', 'food', 'energy']),
  subtype: z.string().trim().min(1).max(60),
  quantity: z.number().finite().positive().max(1_000_000),
  unit: z.string().trim().min(1).max(24),
});

const BudgetUpdateSchema = z.object({
  monthlyTargetKg: z.number().finite().min(20).max(10_000),
  categoryTargets: z.object({
    transportation: z.number().finite().min(0).max(10_000),
    food: z.number().finite().min(0).max(10_000),
    energy: z.number().finite().min(0).max(10_000),
  }),
  alertThresholdPercent: z.number().finite().min(50).max(100).default(80),
});

const RecGenerateSchema = z.object({
  activities: z.array(z.any()).max(200).optional(),
  budget: z.any().optional(),
  excludeTitles: z.array(z.string().max(120)).max(40).optional(),
});

const RecStatusSchema = z.object({
  status: z.enum(['active', 'completed', 'dismissed']),
});

const ExportCsvSchema = z.object({
  activities: z.array(z.any()).max(1000).optional(),
});

// ---------------------------------------------------------------------------
// External API integrations (with clean fallbacks)
// ---------------------------------------------------------------------------

async function calculateWithCarbonInterfaceOrFallback(
  category: 'transportation' | 'food' | 'energy',
  subtype: string,
  quantity: number,
  unit: string,
) {
  const local = calculateLocalEmissions(category, subtype, quantity, unit);

  if (!CARBON_INTERFACE_API_KEY || !local.factor.carbonInterfaceSupported) {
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
  }

  try {
    let payload: Record<string, unknown> | null = null;
    if (category === 'energy' && subtype === 'electricity_grid') {
      payload = {
        type: 'electricity',
        electricity_unit: 'kwh',
        electricity_value: local.quantityNormalized,
        country: 'us',
      };
    }

    if (payload) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const response = await fetch('https://www.carboninterface.com/api/v1/estimates', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${CARBON_INTERFACE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (response.ok) {
        const json = (await response.json()) as {
          data?: { attributes?: { carbon_kg?: number } };
        };
        const apiKg = json?.data?.attributes?.carbon_kg;
        if (typeof apiKg === 'number' && Number.isFinite(apiKg) && apiKg >= 0) {
          return {
            co2eKg: Math.round(apiKg * 100) / 100,
            factorId: local.factor.id,
            factorValue: Math.round((apiKg / Math.max(0.001, local.quantityNormalized)) * 1000) / 1000,
            factorUnit: local.factor.unit,
            quantityNormalized: local.quantityNormalized,
            normalizedUnit: local.normalizedUnit,
            source: 'Carbon Interface API',
            assumption: 'Live API estimate using national grid electricity intensity.',
            method: 'carbon_interface_api' as const,
            calculatedAt: new Date().toISOString(),
          };
        }
      }
    }
  } catch {
    // Graceful fallback to documented local factors
  }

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
}

function buildRecommendationContext(
  activities: ActivityRecord[],
  budget: CarbonBudget,
  excludeTitles: string[],
) {
  const summary = computeDashboardStats(activities, budget, 30);
  const ecoScore = computeEcoScore(activities, budget, 0);

  const bySubtype = new Map<string, { category: string; count: number; totalQty: number; unit: string; co2eKg: number }>();
  for (const act of activities.slice(0, 60)) {
    const key = `${act.category}:${act.subtype}`;
    const prev = bySubtype.get(key) ?? {
      category: act.category,
      count: 0,
      totalQty: 0,
      unit: act.calculation.normalizedUnit,
      co2eKg: 0,
    };
    prev.count += 1;
    prev.totalQty = Math.round((prev.totalQty + act.calculation.quantityNormalized) * 10) / 10;
    prev.co2eKg = Math.round((prev.co2eKg + act.co2eKg) * 10) / 10;
    bySubtype.set(key, prev);
  }

  return {
    ecoScore: ecoScore.total,
    monthKg: summary.monthKg,
    previousMonthKg: summary.previousMonthKg,
    monthlyTargetKg: budget.monthlyTargetKg,
    categoryTargets: budget.categoryTargets,
    byCategoryMonth: summary.byCategoryMonth,
    activityPatterns: Array.from(bySubtype.entries()).map(([key, v]) => ({ key, ...v })),
    avoidRepeatingTitles: excludeTitles.slice(0, 20),
  };
}

function normalizeAiRecommendations(
  parsed: Array<Record<string, unknown>>,
  engine: 'gemini_ai' | 'groq_ai',
  excludeTitles: string[],
): RecommendationItem[] {
  const validCategories = new Set(['transportation', 'food', 'energy', 'general']);
  const validPriorities = new Set(['high', 'medium', 'low']);
  const seen = new Set(excludeTitles.map((t) => t.toLowerCase().trim()));
  const now = new Date().toISOString();

  const out: RecommendationItem[] = [];
  for (let idx = 0; idx < parsed.length && out.length < 4; idx++) {
    const item = parsed[idx];
    const title = String(item.title ?? '').trim().slice(0, 80);
    if (!title) continue;
    const normTitle = title.toLowerCase();
    if (seen.has(normTitle)) continue;
    seen.add(normTitle);

    const stepsRaw = Array.isArray(item.steps) ? item.steps : [];
    const steps = stepsRaw
      .map((s) => String(s ?? '').trim().slice(0, 140))
      .filter(Boolean)
      .slice(0, 4);

    out.push({
      id: `${engine}-${Date.now()}-${idx}-${crypto.randomBytes(2).toString('hex')}`,
      category: validCategories.has(String(item.category))
        ? (item.category as RecommendationItem['category'])
        : 'general',
      priority: validPriorities.has(String(item.priority))
        ? (item.priority as RecommendationItem['priority'])
        : 'medium',
      title,
      action: String(item.action ?? '').trim().slice(0, 360),
      rationale: String(item.rationale ?? 'Grounded in your logged EcoTrack activities.').trim().slice(0, 220),
      steps: steps.length > 0 ? steps : undefined,
      estimatedSavingsKgPerMonth:
        typeof item.estimatedSavingsKgPerMonth === 'number' &&
        Number.isFinite(item.estimatedSavingsKgPerMonth) &&
        item.estimatedSavingsKgPerMonth >= 0 &&
        item.estimatedSavingsKgPerMonth <= 500
          ? Math.round(item.estimatedSavingsKgPerMonth * 10) / 10
          : null,
      source: engine,
      status: 'active',
      createdAt: now,
    });
  }
  return out;
}

const GEMINI_REC_MODELS = ['gemini-helium', 'gemini-3.5-flash-lite'] as const;
const REC_CACHE_TTL_MS = 120_000;
const MAX_REC_CACHE_ENTRIES = 100;

interface RecGenerationResult {
  items: RecommendationItem[];
  engine: RecommendationEngine;
  warning?: string;
  retryAfterSeconds?: number;
}

const geminiCooldownUntil = new Map<string, number>();
const recCache = new Map<string, { expiresAt: number; result: RecGenerationResult }>();
const recInFlight = new Map<string, Promise<RecGenerationResult>>();

function isRateLimitError(err: unknown): boolean {
  const anyErr = err as { status?: number; code?: number; message?: string } | null;
  if (anyErr?.status === 429 || anyErr?.code === 429) return true;
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return /\b429\b|rate.?limit|resource.?exhausted|quota/i.test(msg);
}

function parseRetryAfterSeconds(err: unknown): number {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const match = msg.match(/retry\s+in\s+(\d+(?:\.\d+)?)\s*s/i);
  if (match) {
    return Math.min(120, Math.max(5, Math.ceil(Number(match[1]))));
  }
  return 30;
}

function getGeminiRemainingCooldownSeconds(model: string): number {
  const until = geminiCooldownUntil.get(model) ?? 0;
  const remainingMs = until - Date.now();
  return remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0;
}

function setRecCacheEntry(key: string, result: RecGenerationResult) {
  if (recCache.size >= MAX_REC_CACHE_ENTRIES) {
    const oldestKey = recCache.keys().next().value;
    if (oldestKey) recCache.delete(oldestKey);
  }
  recCache.set(key, { expiresAt: Date.now() + REC_CACHE_TTL_MS, result });
}

async function generateRecommendationsWithAI(
  activities: ActivityRecord[],
  budget: CarbonBudget,
  excludeTitles: string[] = [],
): Promise<RecGenerationResult> {
  const fallbackItems = generateRuleBasedRecommendations(activities, budget, excludeTitles);

  if (activities.length === 0) {
    return { items: fallbackItems, engine: 'rule_based' };
  }

  const contextData = buildRecommendationContext(activities, budget, excludeTitles);
  const cacheKey = crypto
    .createHash('sha256')
    .update(JSON.stringify(contextData))
    .digest('hex');

  const cached = recCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.result;
  }

  const existingInFlight = recInFlight.get(cacheKey);
  if (existingInFlight) {
    return existingInFlight;
  }

  const run = async (): Promise<RecGenerationResult> => {
    const userPrompt = [
      'Analyze this EcoTrack user carbon footprint summary (all emissions in kg CO2e) and produce 4 distinct, practical, personalized sustainability recommendations.',
      'Reference specific numbers from the user data (such as exact km, kWh, food types, or budget overages).',
      'NEVER repeat or paraphrase titles listed in avoidRepeatingTitles.',
      'Keep estimatedSavingsKgPerMonth realistic and grounded in the user data (null if not defensible).',
      `User Data:\n${JSON.stringify(contextData)}`,
    ].join('\n\n');

    let rateLimitedRetrySec: number | undefined;
    let sawRateLimit = false;

    // 1. Primary AI: Gemini Interactions API (server-side GEMINI_API_KEY)
    if (geminiClient) {
      for (const model of GEMINI_REC_MODELS) {
        const cooldownSec = getGeminiRemainingCooldownSeconds(model);
        if (cooldownSec > 0) {
          sawRateLimit = true;
          rateLimitedRetrySec =
            rateLimitedRetrySec === undefined
              ? cooldownSec
              : Math.min(rateLimitedRetrySec, cooldownSec);
          continue;
        }

        try {
          const interaction = await geminiClient.interactions.create({
            model,
            store: false,
            stream: false,
            system_instruction:
              'You are an evidence-based sustainability advisor inside EcoTrack. Return concise, practical, non-repetitive carbon reduction actions backed by the user data. Avoid generic fluff and exaggerated savings.',
            ...(model === 'gemini-helium'
              ? { generation_config: { thinking_level: 'low' as const } }
              : {}),
            input: userPrompt,
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    category: { type: 'string', description: 'transportation, food, energy, or general' },
                    priority: { type: 'string', description: 'high, medium, or low' },
                    title: { type: 'string', description: 'Clear action title, max 65 characters' },
                    action: { type: 'string', description: '1-2 sentence explanation referencing user activity data' },
                    rationale: { type: 'string', description: 'Short reason why this matters' },
                    steps: {
                      type: 'array',
                      items: { type: 'string' },
                      description: '2-3 concise, concrete practical steps',
                    },
                    estimatedSavingsKgPerMonth: {
                      type: 'number',
                      description: 'Realistic monthly kg CO2e reduction estimate',
                    },
                  },
                  required: ['category', 'priority', 'title', 'action', 'rationale', 'steps'],
                },
              },
            },
          });
          const raw = interaction.output_text?.trim() || '[]';
          const parsed = JSON.parse(raw) as Array<Record<string, unknown>>;
          if (Array.isArray(parsed) && parsed.length > 0) {
            const mapped = normalizeAiRecommendations(parsed, 'gemini_ai', excludeTitles);
            if (mapped.length > 0) {
              const result: RecGenerationResult = { items: mapped, engine: 'gemini_ai' };
              setRecCacheEntry(cacheKey, result);
              return result;
            }
          }
        } catch (err) {
          if (isRateLimitError(err)) {
            const retrySec = parseRetryAfterSeconds(err);
            geminiCooldownUntil.set(model, Date.now() + retrySec * 1000);
            sawRateLimit = true;
            rateLimitedRetrySec =
              rateLimitedRetrySec === undefined
                ? retrySec
                : Math.min(rateLimitedRetrySec, retrySec);
            console.warn(
              `Gemini model ${model} rate-limited; cooling down for ${retrySec}s and using fallback.`,
            );
            continue;
          }
          console.warn(
            `Gemini recommendation generation (${model}) unavailable:`,
            err instanceof Error ? err.message : err,
          );
        }
      }
    }

    // 2. Secondary AI: Groq API (if GROQ_API_KEY configured)
    if (GROQ_API_KEY) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${GROQ_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: GROQ_MODEL,
            temperature: 0.35,
            max_tokens: 900,
            messages: [
              {
                role: 'system',
                content:
                  'Return ONLY a valid JSON array with no markdown fences. Each object must have category, priority, title, action, rationale, steps (array of 2-3 strings), and estimatedSavingsKgPerMonth (number or null).',
              },
              { role: 'user', content: userPrompt },
            ],
          }),
          signal: controller.signal,
        });
        clearTimeout(timeout);

        if (res.ok) {
          const data = (await res.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const raw = data?.choices?.[0]?.message?.content?.trim() ?? '';
          const cleaned = raw.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
          const parsed = JSON.parse(cleaned) as Array<Record<string, unknown>>;
          if (Array.isArray(parsed) && parsed.length > 0) {
            const mapped = normalizeAiRecommendations(parsed, 'groq_ai', excludeTitles);
            if (mapped.length > 0) {
              const result: RecGenerationResult = { items: mapped, engine: 'groq_ai' };
              setRecCacheEntry(cacheKey, result);
              return result;
            }
          }
        }
      } catch (err) {
        console.warn('Groq recommendation generation unavailable:', err instanceof Error ? err.message : err);
      }
    }

    // 3. Fallback: rule-based analyzer (not cached so next request after cooldown retries AI)
    if (sawRateLimit && rateLimitedRetrySec !== undefined) {
      return {
        items: fallbackItems,
        engine: 'rule_based',
        retryAfterSeconds: rateLimitedRetrySec,
        warning: `Gemini AI reached its free-tier rate limit (5 requests/min). Showing rule-based recommendations — you can retry in ~${rateLimitedRetrySec}s.`,
      };
    }

    return {
      items: fallbackItems,
      engine: 'rule_based',
      warning: geminiClient || GROQ_API_KEY
        ? 'Live AI service was temporarily unreachable; showing rule-based analysis.'
        : undefined,
    };
  };

  const promise = run().finally(() => {
    recInFlight.delete(cacheKey);
  });
  recInFlight.set(cacheKey, promise);
  return promise;
}

// ---------------------------------------------------------------------------
// Auth middleware
// ---------------------------------------------------------------------------

interface AuthedRequest extends Request {
  user?: StoredUser;
  authToken?: string;
}

function getOptionalUser(req: AuthedRequest): StoredUser | undefined {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const uid = verifyToken(token);
  if (!uid) return undefined;
  return usersById.get(uid);
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const uid = verifyToken(token);
  if (!uid) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const user = usersById.get(uid);
  if (!user) {
    res.status(401).json({ error: 'Session user not found.' });
    return;
  }
  req.user = user;
  req.authToken = token;
  next();
}

function hydrateUserRecommendations(user: StoredUser): RecommendationItem[] {
  return user.recommendations.map((r) => ({
    ...r,
    status: user.completedRecIds.has(r.id)
      ? 'completed'
      : user.dismissedRecIds.has(r.id)
        ? 'dismissed'
        : 'active',
  }));
}

// ---------------------------------------------------------------------------
// Express App
// ---------------------------------------------------------------------------

export function createExpressApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Health & capabilities
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      mode: 'demo_local',
      integrations: {
        geminiAiConfigured: Boolean(geminiClient),
        groqAiConfigured: Boolean(GROQ_API_KEY),
        carbonInterfaceConfigured: Boolean(CARBON_INTERFACE_API_KEY),
        firebaseConfigured: false,
      },
    });
  });

  // Emission factors catalog
  app.get('/api/emission-factors', (_req, res) => {
    res.json({ factors: EMISSION_FACTORS });
  });

  // Emission calculation endpoint
  app.post('/api/emissions/calculate', async (req, res) => {
    const parsed = CalculationRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid calculation input.', details: parsed.error.flatten() });
      return;
    }
    try {
      const result = await calculateWithCarbonInterfaceOrFallback(
        parsed.data.category,
        parsed.data.subtype,
        parsed.data.quantity,
        parsed.data.unit,
      );
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to calculate emissions.' });
    }
  });

  // Auth routes
  app.post('/api/auth/demo', (_req, res) => {
    const demo = ensureDemoUser();
    const token = signToken(demo.profile.id);
    res.json({ token, user: demo.profile });
  });

  app.post('/api/auth/signup', (req, res) => {
    const parsed = SignupSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please check your registration details.', details: parsed.error.flatten() });
      return;
    }
    const emailLower = parsed.data.email.toLowerCase();
    if (userIdByEmail.has(emailLower)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    const id = `user-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const profile: UserProfile = {
      id,
      email: parsed.data.email,
      displayName: parsed.data.displayName,
      location: parsed.data.location,
      unitSystem: parsed.data.unitSystem,
      primaryGoal: parsed.data.primaryGoal,
      onboarded: Boolean(parsed.data.location),
      isDemo: false,
      notifications: {
        budgetAlerts: true,
        weeklySummary: true,
        streakReminders: true,
        tipDigest: true,
      },
      createdAt: now,
      updatedAt: now,
    };
    const budget: CarbonBudget = {
      userId: id,
      monthlyTargetKg: 250,
      categoryTargets: { transportation: 95, food: 90, energy: 65 }, // 95+90+65=250
      alertThresholdPercent: 80,
      updatedAt: now,
    };
    const user: StoredUser = {
      profile,
      passwordHash: hashPassword(parsed.data.password),
      activities: [],
      budget,
      recommendations: generateRuleBasedRecommendations([], budget),
      recEngine: 'rule_based',
      completedRecIds: new Set<string>(),
      dismissedRecIds: new Set<string>(),
      joinedChallengeIds: new Set<string>([
        'ch-transport-10',
        'ch-electricity-10',
        'ch-plant-swaps',
        'ch-active-travel',
        'ch-budget-hold',
      ]),
    };
    usersById.set(id, user);
    userIdByEmail.set(emailLower, id);

    const token = signToken(id);
    res.status(201).json({ token, user: profile });
  });

  app.post('/api/auth/login', (req, res) => {
    const parsed = LoginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid email and password are required.' });
      return;
    }
    const emailLower = parsed.data.email.toLowerCase();
    const uid = userIdByEmail.get(emailLower);
    if (!uid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const user = usersById.get(uid);
    if (!user || !user.passwordHash || !verifyPassword(parsed.data.password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const token = signToken(uid);
    res.json({ token, user: user.profile });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    const parsed = ResetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    res.json({
      message: 'If an account matches that email, password reset instructions have been queued.',
    });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
    if (req.authToken) {
      revokedTokens.add(req.authToken);
    }
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: req.user!.profile });
  });

  // Profile
  app.get('/api/profile', requireAuth, (req: AuthedRequest, res) => {
    res.json({ profile: req.user!.profile });
  });

  app.put('/api/profile', requireAuth, (req: AuthedRequest, res) => {
    const parsed = ProfileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid profile update.', details: parsed.error.flatten() });
      return;
    }
    const user = req.user!;
    user.profile = {
      ...user.profile,
      ...parsed.data,
      notifications: parsed.data.notifications ?? user.profile.notifications,
      updatedAt: new Date().toISOString(),
    };
    res.json({ profile: user.profile });
  });

  // Activities CRUD
  app.get('/api/activities', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const sorted = user.activities.slice().sort((a, b) => b.date.localeCompare(a.date));
    res.json({ activities: sorted });
  });

  app.post('/api/activities', requireAuth, async (req: AuthedRequest, res) => {
    const parsed = ActivityInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please check the activity details.', details: parsed.error.flatten() });
      return;
    }
    try {
      const calc = await calculateWithCarbonInterfaceOrFallback(
        parsed.data.category,
        parsed.data.subtype,
        parsed.data.quantity,
        parsed.data.unit,
      );
      const now = new Date().toISOString();
      const record: ActivityRecord = {
        id: `act-${crypto.randomUUID()}`,
        userId: req.user!.profile.id,
        category: parsed.data.category,
        subtype: parsed.data.subtype,
        title: parsed.data.title,
        quantity: parsed.data.quantity,
        unit: parsed.data.unit,
        date: parsed.data.date,
        notes: parsed.data.notes,
        vehicleOrFuel: parsed.data.vehicleOrFuel,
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
      req.user!.activities.unshift(record);
      res.status(201).json({ activity: record });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to save activity.' });
    }
  });

  app.put('/api/activities/:id', requireAuth, async (req: AuthedRequest, res) => {
    const parsed = ActivityInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid activity update.', details: parsed.error.flatten() });
      return;
    }
    const idx = req.user!.activities.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Activity not found.' });
      return;
    }
    const existing = req.user!.activities[idx];
    if (existing.userId !== req.user!.profile.id) {
      res.status(403).json({ error: 'Forbidden.' });
      return;
    }
    try {
      const calc = await calculateWithCarbonInterfaceOrFallback(
        parsed.data.category,
        parsed.data.subtype,
        parsed.data.quantity,
        parsed.data.unit,
      );
      const updated: ActivityRecord = {
        ...existing,
        category: parsed.data.category,
        subtype: parsed.data.subtype,
        title: parsed.data.title,
        quantity: parsed.data.quantity,
        unit: parsed.data.unit,
        date: parsed.data.date,
        notes: parsed.data.notes,
        vehicleOrFuel: parsed.data.vehicleOrFuel,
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
      req.user!.activities[idx] = updated;
      res.json({ activity: updated });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to update activity.' });
    }
  });

  app.delete('/api/activities/:id', requireAuth, (req: AuthedRequest, res) => {
    const idx = req.user!.activities.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Activity not found.' });
      return;
    }
    req.user!.activities.splice(idx, 1);
    res.json({ ok: true });
  });

  // Dashboard Stats
  app.get('/api/dashboard/stats', requireAuth, (req: AuthedRequest, res) => {
    const days = Number(req.query.days ?? 30);
    const stats = computeDashboardStats(req.user!.activities, req.user!.budget, Number.isFinite(days) ? days : 30);
    res.json({ stats });
  });

  // Eco Score
  app.get('/api/eco-score', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const ecoScore = computeEcoScore(user.activities, user.budget, user.completedRecIds.size);
    res.json({ ecoScore });
  });

  // Carbon Budgets (strict balance validation)
  app.get('/api/budgets', requireAuth, (req: AuthedRequest, res) => {
    res.json({ budget: req.user!.budget });
  });

  app.put('/api/budgets', requireAuth, (req: AuthedRequest, res) => {
    const parsed = BudgetUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid budget values.', details: parsed.error.flatten() });
      return;
    }
    const check = isBudgetBalanced(parsed.data);
    if (!check.balanced) {
      res.status(400).json({
        error: `Category allocations (${check.sum} kg) must equal your overall monthly target (${parsed.data.monthlyTargetKg} kg).`,
      });
      return;
    }
    req.user!.budget = {
      userId: req.user!.profile.id,
      monthlyTargetKg: parsed.data.monthlyTargetKg,
      categoryTargets: parsed.data.categoryTargets,
      alertThresholdPercent: parsed.data.alertThresholdPercent,
      updatedAt: new Date().toISOString(),
    };
    res.json({ budget: req.user!.budget });
  });

  // AI Recommendations (Gemini Interactions API -> Groq API -> Rule-Based)
  app.get('/api/recommendations', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    res.json({
      recommendations: hydrateUserRecommendations(user),
      engine: user.recEngine,
      completedRecIds: Array.from(user.completedRecIds),
      dismissedRecIds: Array.from(user.dismissedRecIds),
    });
  });

  app.post('/api/recommendations/generate', async (req: AuthedRequest, res) => {
    const parsed = RecGenerateSchema.safeParse(req.body ?? {});
    const authedUser = getOptionalUser(req);

    const activities = Array.isArray(parsed.data?.activities) && parsed.data.activities.length > 0
      ? (parsed.data.activities as ActivityRecord[])
      : authedUser?.activities ?? [];

    const budget =
      parsed.data?.budget && typeof parsed.data.budget === 'object'
        ? (parsed.data.budget as CarbonBudget)
        : authedUser?.budget ?? DEMO_BUDGET;

    const excludeTitles = parsed.data?.excludeTitles ??
      (authedUser
        ? authedUser.recommendations
            .filter((r) => authedUser.completedRecIds.has(r.id) || authedUser.dismissedRecIds.has(r.id))
            .map((r) => r.title)
        : []);

    const result = await generateRecommendationsWithAI(activities, budget, excludeTitles);

    // Keep completed recommendations intact and persist per authenticated user
    if (authedUser) {
      const preserved = authedUser.recommendations.filter(
        (r) => authedUser.completedRecIds.has(r.id),
      );
      const preservedTitles = new Set(preserved.map((p) => p.title.toLowerCase().trim()));
      const freshUnique = result.items.filter((i) => !preservedTitles.has(i.title.toLowerCase().trim()));
      authedUser.recommendations = [...preserved, ...freshUnique];
      authedUser.recEngine = result.engine;
    }

    res.json({
      recommendations: result.items,
      engine: result.engine,
      warning: result.warning,
      retryAfterSeconds: result.retryAfterSeconds,
    });
  });

  app.patch('/api/recommendations/:id/status', requireAuth, (req: AuthedRequest, res) => {
    const parsed = RecStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid recommendation status.' });
      return;
    }
    const user = req.user!;
    const id = String(req.params.id);
    if (parsed.data.status === 'completed') {
      user.completedRecIds.add(id);
      user.dismissedRecIds.delete(id);
    } else if (parsed.data.status === 'dismissed') {
      user.dismissedRecIds.add(id);
      user.completedRecIds.delete(id);
    } else {
      user.completedRecIds.delete(id);
      user.dismissedRecIds.delete(id);
    }
    res.json({
      ok: true,
      completedRecIds: Array.from(user.completedRecIds),
      dismissedRecIds: Array.from(user.dismissedRecIds),
    });
  });

  // Monthly Sustainability Challenges
  app.get('/api/challenges', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const challenges = evaluateChallenges(
      user.activities,
      user.budget,
      Array.from(user.joinedChallengeIds),
    );
    res.json({ challenges, joinedChallengeIds: Array.from(user.joinedChallengeIds) });
  });

  app.post('/api/challenges/:id/toggle', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const id = String(req.params.id);
    if (user.joinedChallengeIds.has(id)) {
      user.joinedChallengeIds.delete(id);
    } else {
      user.joinedChallengeIds.add(id);
    }
    res.json({ joinedChallengeIds: Array.from(user.joinedChallengeIds) });
  });

  // Achievements & unified points
  app.get('/api/achievements', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const completedList = Array.from(user.completedRecIds);
    const badges = evaluateAchievements(user.activities, user.budget, completedList);
    const challenges = evaluateChallenges(
      user.activities,
      user.budget,
      Array.from(user.joinedChallengeIds),
    );
    const points = computePointsBreakdown(user.activities, badges, completedList, challenges);
    res.json({ badges, totalPoints: points.total, pointsBreakdown: points });
  });

  // Reports & CSV export
  app.get('/api/reports', requireAuth, (req: AuthedRequest, res) => {
    const endDate = typeof req.query.endDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.endDate)
      ? req.query.endDate
      : new Date().toISOString().slice(0, 10);
    const startDefault = new Date();
    startDefault.setDate(startDefault.getDate() - 29);
    const startDate = typeof req.query.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.startDate)
      ? req.query.startDate
      : startDefault.toISOString().slice(0, 10);
    const catRaw = String(req.query.category ?? 'all');
    const category =
      catRaw === 'transportation' || catRaw === 'food' || catRaw === 'energy' ? catRaw : 'all';

    const report = computeReportSummary(req.user!.activities, startDate, endDate, category);
    res.json({ report });
  });

  app.post('/api/reports/export', (req, res) => {
    const parsed = ExportCsvSchema.safeParse(req.body ?? {});
    const activities = Array.isArray(parsed.data?.activities)
      ? (parsed.data.activities as ActivityRecord[])
      : [];
    const csv = buildSafeCsv(activities);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="ecotrack-emissions.csv"');
    res.send(csv);
  });

  return app;
}

export const app = createExpressApp();
export default app;

async function startStandaloneServer() {
  // Serve Vite dev middleware in development, static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EcoTrack server running at http://localhost:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startStandaloneServer().catch((err) => {
    console.error('Failed to start EcoTrack server:', err);
    process.exit(1);
  });
}
