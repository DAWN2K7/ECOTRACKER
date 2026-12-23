import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Lightbulb,
  Target,
  Award,
  Moon,
  Sun,
  Check,
  Leaf,
} from 'lucide-react';
import { EcoLogo } from './EcoLogo.tsx';

const HERO_IMG = '/src/assets/images/ecotrack_hero_canopy_1797931869306.jpg';
const MOBILITY_IMG = '/src/assets/images/ecotrack_mobility_scene_1797931868858.jpg';
const HOME_FOOD_IMG = '/src/assets/images/ecotrack_home_energy_1797931870097.jpg';

interface LandingPageProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onGetStarted: () => void;
  onSignIn: () => void;
  onExploreDemo: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  theme,
  onToggleTheme,
  onGetStarted,
  onSignIn,
  onExploreDemo,
}) => {
  const [heroErr, setHeroErr] = useState(false);
  const [mobErr, setMobErr] = useState(false);
  const [homeErr, setHomeErr] = useState(false);

  return (
    <div className="min-h-screen bg-[#F6F7F4] text-[#1B241E] dark:bg-[#0E1410] dark:text-[#EEF2ED] transition-colors duration-200">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[#E4E8E0] bg-[#F6F7F4]/95 backdrop-blur-sm dark:border-[#26332A] dark:bg-[#0E1410]/95">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-6 lg:px-8">
          <a href="#top" className="shrink-0 whitespace-nowrap" aria-label="EcoTrack home">
            <EcoLogo size="md" />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#58665C] dark:text-[#98A99D]">
            <a
              href="#features"
              className="whitespace-nowrap shrink-0 hover:text-[#1B241E] dark:hover:text-[#EEF2ED] transition-colors"
            >
              Features
            </a>
            <a
              href="#categories"
              className="whitespace-nowrap shrink-0 hover:text-[#1B241E] dark:hover:text-[#EEF2ED] transition-colors"
            >
              Categories
            </a>
            <a
              href="#methodology"
              className="whitespace-nowrap shrink-0 hover:text-[#1B241E] dark:hover:text-[#EEF2ED] transition-colors"
            >
              Methodology
            </a>
            <button
              type="button"
              onClick={onSignIn}
              className="whitespace-nowrap shrink-0 hover:text-[#1B241E] dark:hover:text-[#EEF2ED] transition-colors"
            >
              Sign In
            </button>
          </nav>

          <button
            type="button"
            onClick={onGetStarted}
            className="whitespace-nowrap shrink-0 rounded-lg bg-[#1B5E3F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#154B32] dark:bg-[#3FA372] dark:text-[#0E1410] dark:hover:bg-[#4FB583] transition-colors"
          >
            Get Started
          </button>
        </div>
      </header>

      <main id="top">
        {/* Hero Split */}
        <section className="mx-auto max-w-7xl px-6 pb-12 pt-10 lg:px-8 lg:pt-14">
          <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-center lg:col-span-5">
              <p className="text-sm font-medium text-[#1B5E3F] dark:text-[#3FA372]">
                Personal carbon tracking · Built on public emission factors
              </p>
              <h1
                className="mt-4 font-display text-[clamp(2.4rem,4.4vw,3.75rem)] font-bold leading-[1.06] tracking-tight text-[#1B241E] dark:text-[#EEF2ED]"
                style={{ textWrap: 'balance' }}
              >
                Track Your Carbon. Build Greener Habits.
              </h1>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-[#58665C] dark:text-[#98A99D]">
                EcoTrack turns everyday commutes, meals, and household energy bills into clear kg CO₂e estimates—paired with monthly carbon budgets, practical reduction advice, and steady habit milestones.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#1B5E3F] px-5 py-3 text-sm font-semibold text-white hover:bg-[#154B32] dark:bg-[#3FA372] dark:text-[#0E1410] dark:hover:bg-[#4FB583] transition-colors"
                >
                  <span>Get Started</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onExploreDemo}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#D5DFD7] bg-white px-5 py-3 text-sm font-semibold text-[#1B241E] hover:bg-[#EAF1EC] dark:border-[#2C3B31] dark:bg-[#151E18] dark:text-[#EEF2ED] dark:hover:bg-[#1E2C23] transition-colors"
                >
                  Try Demo Dashboard
                </button>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#58665C] dark:text-[#98A99D]">
                <span>No credit card</span>
                <span aria-hidden="true">·</span>
                <span>DEFRA & EPA factors</span>
                <span aria-hidden="true">·</span>
                <span>CSV export included</span>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative h-full min-h-[300px] overflow-hidden rounded-2xl border border-[#E4E8E0] bg-[#1E2C23] dark:border-[#26332A]">
                {!heroErr ? (
                  <img
                    src={HERO_IMG}
                    alt="Morning mist moving through an evergreen forest canopy beside a timber-and-glass sustainable cabin"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroErr(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full min-h-[340px] flex-col items-center justify-center bg-gradient-to-br from-[#1B5E3F] to-[#0E1410] p-8 text-center text-[#EEF2ED]">
                    <Leaf className="h-12 w-12 opacity-80" />
                    <p className="mt-3 font-display text-xl font-semibold">Calm, measurable sustainability</p>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-6 sm:p-8">
                  <div className="flex flex-wrap items-end justify-between gap-4 text-white">
                    <div>
                      <p className="text-xs font-medium text-white/80">Sample monthly target benchmark</p>
                      <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                        260.0 kg CO₂e
                      </p>
                    </div>
                    <p className="text-xs text-white/80">
                      Transportation · Food · Household Energy
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width Quantified Reference Strip */}
          <div className="mt-10 grid grid-cols-2 gap-6 border-y border-[#E4E8E0] py-7 dark:border-[#26332A] lg:grid-cols-4">
            <div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-[#1B241E] dark:text-[#EEF2ED]">
                0.171 kg
              </p>
              <p className="mt-1 text-sm text-[#58665C] dark:text-[#98A99D]">
                CO₂e per km · Gasoline car (DEFRA)
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-[#1B241E] dark:text-[#EEF2ED]">
                0.035 kg
              </p>
              <p className="mt-1 text-sm text-[#58665C] dark:text-[#98A99D]">
                CO₂e per km · Commuter electric rail
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-[#1B241E] dark:text-[#EEF2ED]">
                0.90 kg
              </p>
              <p className="mt-1 text-sm text-[#58665C] dark:text-[#98A99D]">
                CO₂e per plant-based home meal
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-[#1B241E] dark:text-[#EEF2ED]">
                0.386 kg
              </p>
              <p className="mt-1 text-sm text-[#58665C] dark:text-[#98A99D]">
                CO₂e per kWh · EPA grid average
              </p>
            </div>
          </div>
        </section>

        {/* Asymmetric Capabilities Bento Grid */}
        <section id="features" className="mx-auto max-w-7xl px-6 py-14 lg:px-8">
          <div className="max-w-2xl">
            <h2
              className="font-display text-3xl font-bold tracking-tight text-[#1B241E] dark:text-[#EEF2ED] sm:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              Everything you need to understand your footprint
            </h2>
            <p className="mt-3 text-base text-[#58665C] dark:text-[#98A99D]">
              Designed for daily clarity without noisy guesswork—every estimate shows the exact factor, source, and assumptions behind the number.
            </p>
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-12">
            <article className="flex flex-col justify-between rounded-2xl border border-[#E4E8E0] bg-white p-7 dark:border-[#26332A] dark:bg-[#151E18] lg:col-span-7">
              <div>
                <BarChart3 className="h-6 w-6 text-[#1B5E3F] dark:text-[#3FA372]" />
                <h3 className="mt-4 font-display text-xl font-bold text-[#1B241E] dark:text-[#EEF2ED]">
                  01. Transparent activity tracking
                </h3>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#58665C] dark:text-[#98A99D]">
                  Log trips, groceries, meals, electricity, and natural gas in seconds. Switch between metric and imperial units automatically while keeping each calculation audit-ready with its emission factor stored alongside the record.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#E4E8E0] pt-4 text-xs text-[#58665C] dark:border-[#26332A] dark:text-[#98A99D]">
                <span>Live calculation preview</span>
                <span aria-hidden="true">·</span>
                <span>Edit & delete anytime</span>
                <span aria-hidden="true">·</span>
                <span>One-click CSV export</span>
              </div>
            </article>

            <article className="flex flex-col justify-between rounded-2xl border border-[#E4E8E0] bg-white p-7 dark:border-[#26332A] dark:bg-[#151E18] lg:col-span-5">
              <div>
                <Lightbulb className="h-6 w-6 text-[#1B5E3F] dark:text-[#3FA372]" />
                <h3 className="mt-4 font-display text-xl font-bold text-[#1B241E] dark:text-[#EEF2ED]">
                  02. Personalized AI advice
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#58665C] dark:text-[#98A99D]">
                  EcoTrack analyzes your logged habits through Groq AI (with a built-in rule-based analyzer fallback) to suggest realistic swaps with estimated monthly kg CO₂e savings.
                </p>
              </div>
              <p className="mt-6 border-t border-[#E4E8E0] pt-4 text-xs text-[#58665C] dark:border-[#26332A] dark:text-[#98A99D]">
                Prioritized High · Medium · Low impact actions
              </p>
            </article>

            <article className="flex flex-col justify-between rounded-2xl border border-[#E4E8E0] bg-white p-7 dark:border-[#26332A] dark:bg-[#151E18] lg:col-span-5">
              <div>
                <Target className="h-6 w-6 text-[#1B5E3F] dark:text-[#3FA372]" />
                <h3 className="mt-4 font-display text-xl font-bold text-[#1B241E] dark:text-[#EEF2ED]">
                  03. Monthly carbon budgets
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#58665C] dark:text-[#98A99D]">
                  Set an overall monthly kg CO₂e ceiling plus category targets for transport, food, and energy. Receive clear pacing alerts as you approach or exceed your goal.
                </p>
              </div>
              <p className="mt-6 border-t border-[#E4E8E0] pt-4 text-xs text-[#58665C] dark:border-[#26332A] dark:text-[#98A99D]">
                Adjustable threshold warnings (50%–100%)
              </p>
            </article>

            <article className="flex flex-col justify-between rounded-2xl border border-[#E4E8E0] bg-white p-7 dark:border-[#26332A] dark:bg-[#151E18] lg:col-span-7">
              <div>
                <Award className="h-6 w-6 text-[#1B5E3F] dark:text-[#3FA372]" />
                <h3 className="mt-4 font-display text-xl font-bold text-[#1B241E] dark:text-[#EEF2ED]">
                  04. Verified habit achievements
                </h3>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#58665C] dark:text-[#98A99D]">
                  Earn points and unlock badges—First Log, Weekly Tracker, Carbon Reducer, Low-Carbon Commuter, and Budget Guardian—purely from verified logged actions and month-over-month progress.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#E4E8E0] pt-4 text-xs text-[#58665C] dark:border-[#26332A] dark:text-[#98A99D]">
                <span>9 progressive badges</span>
                <span aria-hidden="true">·</span>
                <span>Streak tracking</span>
                <span aria-hidden="true">·</span>
                <span>Action completion rewards</span>
              </div>
            </article>
          </div>
        </section>

        {/* Editorial Visual Category Split */}
        <section id="categories" className="mx-auto max-w-7xl px-6 py-12 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="overflow-hidden rounded-2xl border border-[#E4E8E0] bg-white dark:border-[#26332A] dark:bg-[#151E18]">
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#E4E8E0] dark:bg-[#1E2C23]">
                {!mobErr ? (
                  <img
                    src={MOBILITY_IMG}
                    alt="Commuter bicycle parked beside an electric light rail track on a tree-lined street"
                    referrerPolicy="no-referrer"
                    onError={() => setMobErr(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#EAF1EC] text-[#1B5E3F] dark:bg-[#1E2C23] dark:text-[#3FA372]">
                    <Leaf className="h-10 w-10" />
                  </div>
                )}
              </div>
              <div className="p-6">
                <p className="text-xs font-medium text-[#1B5E3F] dark:text-[#3FA372]">Transportation</p>
                <h3 className="mt-1.5 font-display text-xl font-bold text-[#1B241E] dark:text-[#EEF2ED]">
                  Compare every mode from bike to long-haul flight
                </h3>
                <p className="mt-2 text-sm text-[#58665C] dark:text-[#98A99D]">
                  Gasoline, diesel, hybrid, EV, bus, commuter rail, rideshare, cycling, and flights with radiative forcing clearly noted.
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#E4E8E0] bg-white dark:border-[#26332A] dark:bg-[#151E18]">
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#E4E8E0] dark:bg-[#1E2C23]">
                {!homeErr ? (
                  <img
                    src={HOME_FOOD_IMG}
                    alt="Sunlit sustainable kitchen table with seasonal vegetables and leafy greens under a skylight"
                    referrerPolicy="no-referrer"
                    onError={() => setHomeErr(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#EAF1EC] text-[#1B5E3F] dark:bg-[#1E2C23] dark:text-[#3FA372]">
                    <Leaf className="h-10 w-10" />
                  </div>
                )}
              </div>
              <div className="p-6">
                <p className="text-xs font-medium text-[#1B5E3F] dark:text-[#3FA372]">Food & Household Energy</p>
                <h3 className="mt-1.5 font-display text-xl font-bold text-[#1B241E] dark:text-[#EEF2ED]">
                  See the daily impact of meals and home utilities
                </h3>
                <p className="mt-2 text-sm text-[#58665C] dark:text-[#98A99D]">
                  Track protein choices, dairy, produce, grid or renewable electricity, natural gas, heating oil, and propane in your preferred units.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Methodology / Transparency Section */}
        <section id="methodology" className="mx-auto max-w-7xl px-6 py-14 lg:px-8">
          <div className="rounded-2xl border border-[#E4E8E0] bg-white p-8 dark:border-[#26332A] dark:bg-[#151E18] lg:p-10">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-6">
                <h2 className="font-display text-2xl font-bold tracking-tight text-[#1B241E] dark:text-[#EEF2ED] sm:text-3xl">
                  Grounded estimates, never black-box scores
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#58665C] dark:text-[#98A99D]">
                  Carbon Interface API is used automatically when configured on the server. Otherwise, EcoTrack calculates estimates locally using documented public emission factors and stores the full assumption inside each logged activity.
                </p>
              </div>
              <div className="grid gap-3 text-sm sm:grid-cols-2 lg:col-span-6">
                {[
                  'DEFRA 2024 UK Conversion Factors',
                  'EPA eGRID 2024 Electricity Intensity',
                  'Poore & Nemecek (2018) / OWID Food LCA',
                  'IPCC AR6 Lifecycle Benchmarks',
                ].map((source) => (
                  <div
                    key={source}
                    className="flex items-center gap-2.5 border-t border-[#E4E8E0] pt-3 text-[#1B241E] dark:border-[#26332A] dark:text-[#EEF2ED]"
                  >
                    <Check className="h-4 w-4 shrink-0 text-[#1B5E3F] dark:text-[#3FA372]" />
                    <span>{source}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E4E8E0] dark:border-[#26332A]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-8 lg:px-8">
          <div className="flex items-center gap-4">
            <EcoLogo size="sm" />
            <span className="text-xs text-[#58665C] dark:text-[#98A99D]">
              Personal carbon footprint estimates are informational and use public lifecycle averages.
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D5DFD7] px-3 py-1.5 text-xs font-medium text-[#1B241E] hover:bg-[#EAF1EC] dark:border-[#2C3B31] dark:text-[#EEF2ED] dark:hover:bg-[#1E2C23] transition-colors"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
            </button>
            <button
              type="button"
              onClick={onSignIn}
              className="text-xs font-medium text-[#58665C] hover:text-[#1B241E] dark:text-[#98A99D] dark:hover:text-[#EEF2ED]"
            >
              Sign In
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
