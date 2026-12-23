# EcoTrack – Personal Carbon Footprint Tracker

EcoTrack helps individuals track, understand, and reduce their estimated carbon emissions across **transportation**, **food**, and **household energy**—with interactive charts, personalized recommendations, monthly carbon budgets, achievements, and CSV reports.

## Features

- **Landing Page**: Editorial sustainability hero, benchmark emission factors, capability overview, and transparent methodology section.
- **Authentication & Demo Mode**: Sign up with simple onboarding (location, units, goal), sign in, password reset, or instant **Demo Mode** pre-loaded with 60 days of clearly labeled sample activities.
- **Dashboard**: Rolling 30-day total, weekly and daily summaries, interactive Recharts emissions trend area chart (`7 / 30 / 60 days`), category donut chart, monthly budget meter with alerts, personalized recommendation cards, achievement badges, and recent activity table.
- **Activity Tracker**: Full add, edit, delete, search, filter, and sort across transportation, food, and household energy with live calculation preview and expandable factor source/assumptions audit rows.
- **AI Recommendations**: Integrates **Gemini AI** (with **Groq API** and rule-based fallbacks) via `/api/recommendations/generate` with caching, deduplication, cooldown handling, practical action steps, and completed savings tracking.
- **Carbon Budget**: Configure monthly target (kg CO₂e), balanced per-category allocations with auto-balance validation, and alert threshold warnings.
- **Eco Score & Monthly Challenges**: Live 0–100 Eco Score breakdown and five auto-tracked rolling 30-day sustainability challenges.
- **Achievements**: Earn points across unlocked badges, sustainable activities, completed recommendations, and challenges.
- **Reports & CSV Export**: Filter by date range and category, compare period-over-period changes, and download formula-safe CSV exports.
- **Light & Dark Themes**: Nature-inspired forest green, sage, off-white, and charcoal palette with full dual-theme contrast pairing.

## Environment Variables

Copy `.env.example` to `.env` (or configure in Vercel Project Settings → Environment Variables):

- `GEMINI_API_KEY` *(recommended)*: Enables personalized AI recommendations via Gemini Interactions API.
- `GROQ_API_KEY` *(optional)*: Secondary AI provider fallback for recommendations.
- `GROQ_MODEL` *(optional)*: Defaults to `llama-3.1-8b-instant`.
- `CARBON_INTERFACE_API_KEY` *(optional)*: Enables live Carbon Interface API electricity estimates (local DEFRA/EPA/OWID/IPCC factors are always used as fallback).
- `SESSION_SECRET` *(recommended on Vercel)*: Stable random secret (16+ chars) for signing session tokens across serverless instances.

All API keys remain strictly on the server and are never exposed to the browser bundle.

## Deploying to Vercel

This project includes `vercel.json` and `api/index.ts` so Vercel routes `/api/*` requests to the Express backend automatically while serving the Vite frontend from `dist/`:

1. Push the updated code to your connected GitHub repository.
2. In Vercel Project Settings → Environment Variables, add `GEMINI_API_KEY` and `SESSION_SECRET` (and optional `GROQ_API_KEY` / `CARBON_INTERFACE_API_KEY`).
3. Redeploy on Vercel.

**Important persistence note:** Built-in custom user accounts are stored in server memory, which resets across Vercel serverless cold starts and separate function instances. Demo Mode persists locally in the browser. For permanent multi-device account persistence on Vercel, connect a persistent database (such as PostgreSQL/Neon or Firebase Auth + Firestore).

## Local Development

```bash
npm install
npm run dev      # Starts Express + Vite dev server on http://localhost:3000
npm test         # Runs emission, budget, Eco Score, challenge, and CSV tests
npm run lint     # Type-checks with TypeScript
npm run build    # Builds production bundle into dist/
```

## Notes on Emission Factors

Local fallback factors are documented inside `src/shared/emissionFactors.ts` and sourced from DEFRA 2024, EPA eGRID 2024, Poore & Nemecek (2018) / Our World in Data, and IPCC AR6 lifecycle averages. Every logged activity stores its exact calculation details (`quantityNormalized`, `factorValue`, `source`, `assumption`, and `method`).
