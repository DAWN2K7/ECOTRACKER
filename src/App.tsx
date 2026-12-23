import React, { useState } from 'react';
import {
  LayoutDashboard,
  ListPlus,
  Lightbulb,
  Target,
  Award,
  Flag,
  FileBarChart2,
  Settings,
  Menu,
  X,
  Plus,
  Sun,
  Moon,
  LogOut,
} from 'lucide-react';
import { EcoLogo } from './components/EcoLogo.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { AuthModal, type AuthMode } from './components/AuthModal.tsx';
import { ActivityModal } from './components/ActivityModal.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { ActivityTrackerView } from './components/ActivityTrackerView.tsx';
import { RecommendationsView } from './components/RecommendationsView.tsx';
import { BudgetView } from './components/BudgetView.tsx';
import { ChallengesView } from './components/ChallengesView.tsx';
import { AchievementsView } from './components/AchievementsView.tsx';
import { ReportsView } from './components/ReportsView.tsx';
import { SettingsView } from './components/SettingsView.tsx';
import { Toast, type ToastMessage } from './components/Toast.tsx';
import { useEcoTrackStore, type ActivityFormPayload } from './hooks/useEcoTrackStore.ts';
import type { ActivityRecord } from './shared/types.ts';

type AppTab =
  | 'dashboard'
  | 'tracker'
  | 'recommendations'
  | 'budgets'
  | 'challenges'
  | 'achievements'
  | 'reports'
  | 'settings';

const NAV_ITEMS: Array<{ id: AppTab; label: string; Icon: React.ElementType }> = [
  { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { id: 'tracker', label: 'Activity Tracker', Icon: ListPlus },
  { id: 'recommendations', label: 'AI Advice', Icon: Lightbulb },
  { id: 'budgets', label: 'Carbon Budget', Icon: Target },
  { id: 'challenges', label: 'Challenges', Icon: Flag },
  { id: 'achievements', label: 'Achievements', Icon: Award },
  { id: 'reports', label: 'Reports', Icon: FileBarChart2 },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

export default function App() {
  const store = useEcoTrackStore();
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('signup');

  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<ActivityRecord | null>(null);

  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = (type: ToastMessage['type'], message: string) => {
    setToast({ id: `${Date.now()}`, type, message });
  };

  const openAuth = (mode: AuthMode) => {
    setAuthMode(mode);
    setAuthModalOpen(true);
  };

  const openAddActivity = () => {
    setEditingActivity(null);
    setActivityModalOpen(true);
  };

  const openEditActivity = (act: ActivityRecord) => {
    setEditingActivity(act);
    setActivityModalOpen(true);
  };

  const handleSaveActivity = async (payload: ActivityFormPayload, editingId?: string) => {
    if (editingId) {
      const updated = await store.updateActivity(editingId, payload);
      showToast('success', `Updated "${updated.title}" (${updated.co2eKg.toFixed(2)} kg CO₂e).`);
    } else {
      const created = await store.addActivity(payload);
      showToast('success', `Logged "${created.title}" (${created.co2eKg.toFixed(2)} kg CO₂e).`);
    }
  };

  const handleDeleteActivity = async (act: ActivityRecord) => {
    try {
      await store.deleteActivity(act.id);
      showToast('info', `Deleted "${act.title}".`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to delete activity.');
    }
  };

  const handleRefreshRecs = async () => {
    const { engine, warning } = await store.refreshRecommendations();
    if (warning) {
      showToast('info', warning);
      return;
    }
    showToast(
      'success',
      engine === 'gemini_ai'
        ? 'Refreshed recommendations with Gemini AI.'
        : engine === 'groq_ai'
          ? 'Refreshed recommendations with Groq AI.'
          : 'Updated rule-based recommendations from your activity patterns.',
    );
  };

  const handleExportCsv = async (rows: ActivityRecord[]) => {
    try {
      await store.exportCsv(rows);
      showToast('success', `Exported ${rows.length} activities to CSV.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to export CSV.');
    }
  };

  const handleSaveBudget = async (next: Parameters<typeof store.updateBudget>[0]) => {
    try {
      await store.updateBudget(next);
      showToast('success', 'Monthly carbon budget updated.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to save carbon budget.');
      throw err;
    }
  };

  const handleSaveProfile = async (patch: Parameters<typeof store.updateProfile>[0]) => {
    await store.updateProfile(patch);
    showToast('success', 'Profile and preferences saved.');
  };

  const handleResetDemo = () => {
    store.resetDemoData();
    showToast('info', 'Restored sample 60-day demo data.');
  };

  const handleNavigate = (tab: string) => {
    const found = NAV_ITEMS.find((n) => n.id === tab);
    if (found) {
      setActiveTab(found.id);
      setMobileMenuOpen(false);
    }
  };

  if (!store.sessionActive) {
    return (
      <>
        <LandingPage
          theme={store.theme}
          onToggleTheme={store.toggleTheme}
          onGetStarted={() => openAuth('signup')}
          onSignIn={() => openAuth('signin')}
          onExploreDemo={() => {
            store.enterDemoMode().then(() => {
              showToast('info', 'Demo mode active with sample 60-day data.');
            });
          }}
        />
        <AuthModal
          open={authModalOpen}
          initialMode={authMode}
          onClose={() => setAuthModalOpen(false)}
          onEnterDemo={async () => {
            await store.enterDemoMode();
            showToast('info', 'Demo mode active with sample 60-day data.');
          }}
          onLogin={async (email, password) => {
            await store.login(email, password);
            showToast('success', 'Signed in successfully.');
          }}
          onSignup={async (payload) => {
            await store.signup(payload);
            showToast('success', 'Account created. Log your first activity to get started.');
          }}
          onResetPassword={store.requestPasswordReset}
        />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center justify-between px-2 py-1.5">
          <EcoLogo size="md" />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-lg p-1 text-[#58665C] lg:hidden dark:text-[#98A99D]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            openAddActivity();
          }}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-[#1B5E3F] px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-[#154B32] dark:bg-[#3FA372] dark:text-[#0E1410] dark:hover:bg-[#4FB583] transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Log Activity</span>
        </button>

        <nav className="mt-6 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNavigate(id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#EAF1EC] text-[#1B5E3F] dark:bg-[#1E2C23] dark:text-[#3FA372]'
                    : 'text-[#58665C] hover:bg-[#F6F7F4] hover:text-[#1B241E] dark:text-[#98A99D] dark:hover:bg-[#1E2C23]/60 dark:hover:text-[#EEF2ED]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-[#E4E8E0] pt-4 dark:border-[#26332A]">
        <div className="px-2">
          <p className="truncate text-sm font-semibold text-[#1B241E] dark:text-[#EEF2ED]">
            {store.profile.displayName}
          </p>
          <p className="truncate text-xs text-[#58665C] dark:text-[#98A99D]">
            {store.profile.isDemo ? 'Demo mode' : store.profile.location || store.profile.email}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={store.toggleTheme}
            aria-label={store.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#D5DFD7] px-2.5 py-2 text-xs font-medium text-[#1B241E] hover:bg-[#EAF1EC] dark:border-[#2C3B31] dark:text-[#EEF2ED] dark:hover:bg-[#1E2C23] transition-colors"
          >
            {store.theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            <span>{store.theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
          <button
            type="button"
            onClick={() => store.logout()}
            aria-label="Sign out"
            className="flex items-center justify-center rounded-lg border border-[#D5DFD7] p-2 text-[#58665C] hover:bg-[#FEF3F2] hover:text-[#B42318] dark:border-[#2C3B31] dark:text-[#98A99D] dark:hover:bg-[#2A1614] dark:hover:text-[#F97066] transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F7F4] text-[#1B241E] dark:bg-[#0E1410] dark:text-[#EEF2ED] transition-colors duration-200">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 border-r border-[#E4E8E0] bg-white dark:border-[#26332A] dark:bg-[#151E18] lg:block">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-64 border-r border-[#E4E8E0] bg-white dark:border-[#26332A] dark:bg-[#151E18]">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="lg:pl-60">
        {/* Compact Top Header */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-[#E4E8E0] bg-[#F6F7F4]/95 px-4 backdrop-blur-sm dark:border-[#26332A] dark:bg-[#0E1410]/95 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="rounded-lg p-1.5 text-[#1B241E] hover:bg-[#EAF1EC] lg:hidden dark:text-[#EEF2ED] dark:hover:bg-[#1E2C23]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <p className="truncate text-sm text-[#58665C] dark:text-[#98A99D]">
              EcoTrack <span className="mx-1.5" aria-hidden="true">/</span>{' '}
              <span className="font-medium text-[#1B241E] dark:text-[#EEF2ED]">
                {currentNav.label}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="hidden text-xs text-[#58665C] dark:text-[#98A99D] sm:inline whitespace-nowrap">
              {store.profile.unitSystem === 'imperial' ? 'Imperial (mi, lb)' : 'Metric (km, kg)'}
            </span>
            <button
              type="button"
              onClick={openAddActivity}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D5DFD7] bg-white px-3 py-1.5 text-xs font-semibold text-[#1B241E] hover:bg-[#EAF1EC] dark:border-[#2C3B31] dark:bg-[#151E18] dark:text-[#EEF2ED] dark:hover:bg-[#1E2C23] transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {activeTab === 'dashboard' && (
            <DashboardView
              displayName={store.profile.displayName}
              isDemo={store.profile.isDemo}
              theme={store.theme}
              stats={store.stats}
              ecoScore={store.ecoScore}
              activities={store.activities}
              recommendations={store.recommendations}
              completedSavingsKg={store.completedSavingsKg}
              achievements={store.achievements}
              challenges={store.challenges}
              totalPoints={store.totalPoints}
              trendDays={store.trendDays}
              recLoading={store.recLoading}
              recEngine={store.recEngine}
              onTrendDaysChange={store.setTrendDays}
              onOpenAdd={openAddActivity}
              onEditActivity={openEditActivity}
              onDeleteActivity={handleDeleteActivity}
              onRefreshRecs={handleRefreshRecs}
              onCompleteRec={(id) => {
                store.markRecStatus(id, 'completed');
                showToast('success', 'Recommendation marked as completed (+25 pts).');
              }}
              onNavigate={handleNavigate}
            />
          )}

          {activeTab === 'tracker' && (
            <ActivityTrackerView
              activities={store.activities}
              onOpenAdd={openAddActivity}
              onEdit={openEditActivity}
              onDelete={handleDeleteActivity}
            />
          )}

          {activeTab === 'recommendations' && (
            <RecommendationsView
              recommendations={store.recommendations}
              engine={store.recEngine}
              geminiConfigured={store.serverCapabilities.geminiAiConfigured}
              groqConfigured={store.serverCapabilities.groqAiConfigured}
              completedSavingsKg={store.completedSavingsKg}
              warning={store.recWarning}
              retryAfterUntil={store.recRetryAfterUntil}
              loading={store.recLoading}
              onRefresh={handleRefreshRecs}
              onSetStatus={(id, status) => {
                store.markRecStatus(id, status);
                if (status === 'completed') {
                  showToast('success', 'Nice work! Action marked as completed (+25 pts).');
                }
              }}
            />
          )}

          {activeTab === 'budgets' && (
            <BudgetView
              budget={store.budget}
              stats={store.stats}
              onSave={handleSaveBudget}
            />
          )}

          {activeTab === 'challenges' && (
            <ChallengesView
              challenges={store.challenges}
              onToggleJoin={store.toggleChallenge}
              onNavigate={handleNavigate}
            />
          )}

          {activeTab === 'achievements' && (
            <AchievementsView
              badges={store.achievements}
              pointsBreakdown={store.pointsBreakdown}
              streakDays={store.stats.streakDays}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView
              activities={store.activities}
              theme={store.theme}
              onExportCsv={handleExportCsv}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              profile={store.profile}
              theme={store.theme}
              onToggleTheme={store.toggleTheme}
              onSaveProfile={handleSaveProfile}
              onResetDemoData={handleResetDemo}
              onLogout={async () => {
                await store.logout();
                setActiveTab('dashboard');
              }}
            />
          )}
        </main>
      </div>

      <ActivityModal
        open={activityModalOpen}
        editingActivity={editingActivity}
        unitSystem={store.profile.unitSystem}
        onClose={() => setActivityModalOpen(false)}
        onSave={handleSaveActivity}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
