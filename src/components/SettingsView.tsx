import React, { useEffect, useState } from 'react';
import { Save, RotateCcw, Sun, Moon, LogOut } from 'lucide-react';
import type { UnitSystem, UserProfile } from '../shared/types.ts';

interface SettingsViewProps {
  profile: UserProfile;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSaveProfile: (patch: Partial<UserProfile>) => Promise<void>;
  onResetDemoData: () => void;
  onLogout: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  theme,
  onToggleTheme,
  onSaveProfile,
  onResetDemoData,
  onLogout,
}) => {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [location, setLocation] = useState(profile.location);
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(profile.unitSystem);
  const [primaryGoal, setPrimaryGoal] = useState(profile.primaryGoal);
  const [notifications, setNotifications] = useState(profile.notifications);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDisplayName(profile.displayName);
    setLocation(profile.location);
    setUnitSystem(profile.unitSystem);
    setPrimaryGoal(profile.primaryGoal);
    setNotifications(profile.notifications);
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProfile({
        displayName: displayName.trim() || profile.displayName,
        location: location.trim(),
        unitSystem,
        primaryGoal: primaryGoal.trim(),
        notifications,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#1B241E] dark:text-[#EEF2ED] sm:text-3xl">
          Profile & settings
        </h1>
        <p className="mt-1 text-sm text-[#58665C] dark:text-[#98A99D]">
          Manage your profile, measurement units, appearance, and notification preferences.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-[#E4E8E0] bg-white p-6 dark:border-[#26332A] dark:bg-[#151E18] lg:col-span-7"
        >
          <h2 className="font-display text-lg font-bold text-[#1B241E] dark:text-[#EEF2ED]">
            Account details
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-[#1B241E] dark:text-[#EEF2ED]">
                Display name
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#D5DFD7] bg-white px-3.5 py-2.5 text-sm text-[#1B241E] focus:border-[#1B5E3F] focus:outline-none dark:border-[#2C3B31] dark:bg-[#0E1410] dark:text-[#EEF2ED]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#1B241E] dark:text-[#EEF2ED]">
                Email
              </label>
              <input
                type="email"
                readOnly
                value={profile.email}
                className="mt-1.5 w-full cursor-not-allowed rounded-lg border border-[#E4E8E0] bg-[#F6F7F4] px-3.5 py-2.5 text-sm text-[#58665C] dark:border-[#26332A] dark:bg-[#0E1410]/60 dark:text-[#98A99D]"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-[#1B241E] dark:text-[#EEF2ED]">
                Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City, region"
                className="mt-1.5 w-full rounded-lg border border-[#D5DFD7] bg-white px-3.5 py-2.5 text-sm text-[#1B241E] focus:border-[#1B5E3F] focus:outline-none dark:border-[#2C3B31] dark:bg-[#0E1410] dark:text-[#EEF2ED]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#1B241E] dark:text-[#EEF2ED]">
                Preferred unit system
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-lg bg-[#F6F7F4] p-1 dark:bg-[#0E1410]">
                <button
                  type="button"
                  onClick={() => setUnitSystem('metric')}
                  className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                    unitSystem === 'metric'
                      ? 'bg-white text-[#1B241E] shadow-sm dark:bg-[#1E2C23] dark:text-[#EEF2ED]'
                      : 'text-[#58665C] dark:text-[#98A99D]'
                  }`}
                >
                  Metric (km, kg)
                </button>
                <button
                  type="button"
                  onClick={() => setUnitSystem('imperial')}
                  className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                    unitSystem === 'imperial'
                      ? 'bg-white text-[#1B241E] shadow-sm dark:bg-[#1E2C23] dark:text-[#EEF2ED]'
                      : 'text-[#58665C] dark:text-[#98A99D]'
                  }`}
                >
                  Imperial (mi, lb)
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1B241E] dark:text-[#EEF2ED]">
              Personal reduction goal
            </label>
            <textarea
              rows={2}
              value={primaryGoal}
              onChange={(e) => setPrimaryGoal(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#D5DFD7] bg-white px-3.5 py-2 text-sm text-[#1B241E] focus:border-[#1B5E3F] focus:outline-none dark:border-[#2C3B31] dark:bg-[#0E1410] dark:text-[#EEF2ED]"
            />
          </div>

          <div className="border-t border-[#E4E8E0] pt-4 dark:border-[#26332A]">
            <h3 className="text-sm font-semibold text-[#1B241E] dark:text-[#EEF2ED]">
              Notification preferences
            </h3>
            <div className="mt-3 space-y-2.5">
              {(
                [
                  { key: 'budgetAlerts', label: 'Carbon budget threshold alerts' },
                  { key: 'weeklySummary', label: 'Weekly emissions summary digest' },
                  { key: 'streakReminders', label: 'Daily logging streak reminders' },
                  { key: 'tipDigest', label: 'Personalized sustainability advice' },
                ] as const
              ).map((item) => (
                <label
                  key={item.key}
                  className="flex cursor-pointer items-center justify-between gap-4 text-sm text-[#1B241E] dark:text-[#EEF2ED]"
                >
                  <span>{item.label}</span>
                  <input
                    type="checkbox"
                    checked={notifications[item.key]}
                    onChange={(e) =>
                      setNotifications((prev) => ({
                        ...prev,
                        [item.key]: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded accent-[#1B5E3F] dark:accent-[#3FA372]"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end border-t border-[#E4E8E0] pt-4 dark:border-[#26332A]">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1B5E3F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#154B32] disabled:opacity-60 dark:bg-[#3FA372] dark:text-[#0E1410] dark:hover:bg-[#4FB583] transition-colors"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving...' : 'Save Preferences'}</span>
            </button>
          </div>
        </form>

        <div className="space-y-5 lg:col-span-5">
          <section className="rounded-2xl border border-[#E4E8E0] bg-white p-6 dark:border-[#26332A] dark:bg-[#151E18]">
            <h2 className="font-display text-lg font-bold text-[#1B241E] dark:text-[#EEF2ED]">
              Appearance
            </h2>
            <p className="mt-1 text-sm text-[#58665C] dark:text-[#98A99D]">
              Switch between light and dark surface themes.
            </p>
            <button
              type="button"
              onClick={onToggleTheme}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#D5DFD7] bg-[#F6F7F4] px-4 py-2.5 text-sm font-semibold text-[#1B241E] hover:bg-[#EAF1EC] dark:border-[#2C3B31] dark:bg-[#0E1410] dark:text-[#EEF2ED] dark:hover:bg-[#1E2C23] transition-colors"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              <span>Switch to {theme === 'dark' ? 'Light' : 'Dark'} Mode</span>
            </button>
          </section>

          <section className="rounded-2xl border border-[#E4E8E0] bg-white p-6 dark:border-[#26332A] dark:bg-[#151E18]">
            <h2 className="font-display text-lg font-bold text-[#1B241E] dark:text-[#EEF2ED]">
              Workspace actions
            </h2>
            <p className="mt-1 text-sm text-[#58665C] dark:text-[#98A99D]">
              {profile.isDemo
                ? 'You are exploring Demo Mode with local browser persistence.'
                : 'Signed into a session-scoped local EcoTrack workspace.'}
            </p>
            <div className="mt-4 space-y-2.5">
              {profile.isDemo && (
                <button
                  type="button"
                  onClick={onResetDemoData}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#D5DFD7] px-4 py-2.5 text-sm font-semibold text-[#1B241E] hover:bg-[#EAF1EC] dark:border-[#2C3B31] dark:text-[#EEF2ED] dark:hover:bg-[#1E2C23] transition-colors"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Reset Sample Demo Data</span>
                </button>
              )}
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#B42318]/30 px-4 py-2.5 text-sm font-semibold text-[#B42318] hover:bg-[#FEF3F2] dark:border-[#F97066]/30 dark:text-[#FDA29B] dark:hover:bg-[#2A1614] transition-colors"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
