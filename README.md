# EcoTrack – Personal Carbon Footprint Tracker

EcoTrack helps individuals track, understand, and reduce their estimated carbon emissions across **transportation**, **food**, and **household energy**—with interactive charts, personalized recommendations, monthly carbon budgets, achievements, and CSV reports.

## Features

- **Landing Page**: Editorial sustainability hero, benchmark emission factors, capability overview, and transparent methodology section.
- **Authentication & Demo Mode**: Sign up with simple onboarding (location, units, goal), sign in, password reset, or instant **Demo Mode** pre-loaded with 60 days of clearly labeled sample activities.
- **Dashboard**: Rolling 30-day total, weekly and daily summaries, interactive Recharts emissions trend area chart (`7 / 30 / 60 days`), category donut chart, monthly budget meter with alerts, personalized recommendation cards, achievement badges, and recent activity table.
- **Activity Tracker**: Full add, edit, delete, search, filter, and sort across transportation, food, and household energy with live calculation preview and expandable factor source/assumptions audit rows.
- **AI Recommendations**: Integrates **Groq API** via `/api/recommendations/generate` when `GROQ_API_KEY` is set on the server, falling back cleanly to the built-in rule-based pattern analyzer.
- **Carbon Budget**: Configure monthly target (kg CO₂e), per-category allocations, and alert threshold warnings.
- **Achievements**: Earn points and unlock 9 progressive badges based on verified logged actions and streaks.
- **Reports & CSV Export**: Filter by date range and category, compare period-over-period changes, and download formula-safe CSV exports.
- **Light & Dark Themes**: Nature-inspired forest green, sage, off-white, and charcoal palette with full dual-theme contrast pairing.

## Environment Variables

Copy `.env.example` to `.env` if configuring external integrations:

- `GROQ_API_KEY` *(optional)*: Enables live personalized AI recommendations via Groq API.
- `GROQ_MODEL` *(optional)*: Defaults to `llama-3.1-8b-instant`.
- `CARBON_INTERFACE_API_KEY` *(optional)*: Enables live Carbon Interface API electricity estimates (local DEFRA/EPA/OWID/IPCC factors are always used as fallback).
- `SESSION_SECRET` *(optional)*: HMAC secret for signing in-memory session tokens (falls back to CSPRNG bytes).

All API keys remain strictly on the server and are never exposed to the browser bundle.

## Local Development

```bash
npm install
npm run dev      # Starts Express + Vite dev server on http://localhost:3000
npm test         # Runs emission, stats, recommendation, achievement, and CSV tests
npm run lint     # Type-checks with TypeScript
npm run build    # Builds production bundle into dist/
```

## Notes on Emission Factors

Local fallback factors are documented inside `src/shared/emissionFactors.ts` and sourced from DEFRA 2024, EPA eGRID 2024, Poore & Nemecek (2018) / Our World in Data, and IPCC AR6 lifecycle averages. Every logged activity stores its exact calculation details (`quantityNormalized`, `factorValue`, `source`, `assumption`, and `method`).
