import React, { useState } from 'react';
import { X, ArrowRight, Loader2 } from 'lucide-react';
import { EcoLogo } from './EcoLogo.tsx';

export type AuthMode = 'signin' | 'signup' | 'reset';

interface AuthModalProps {
  open: boolean;
  initialMode: AuthMode;
  onClose: () => void;
  onEnterDemo: () => Promise<void>;
  onLogin: (email: string, password: string) => Promise<void>;
  onSignup: (payload: {
    email: string;
    password: string;
    displayName: string;
    location: string;
    unitSystem: 'metric' | 'imperial';
    primaryGoal: string;
  }) => Promise<void>;
  onResetPassword: (email: string) => Promise<string>;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  initialMode,
  onClose,
  onEnterDemo,
  onLogin,
  onSignup,
  onResetPassword,
}) => {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [location, setLocation] = useState('');
  const [unitSystem, setUnitSystem] = useState<'metric' | 'imperial'>('metric');
  const [primaryGoal, setPrimaryGoal] = useState(
    'Lower my monthly carbon footprint by 15% through smarter travel and meals.',
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setMode(initialMode);
      setStep(1);
      setError(null);
      setInfoMessage(null);
    }
  }, [open, initialMode]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (mode === 'signup' && step === 1) {
      if (!displayName.trim() || !email.trim() || password.length < 6) {
        setError('Enter your name, a valid email, and a password of at least 6 characters.');
        return;
      }
      setStep(2);
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await onLogin(email.trim(), password);
        onClose();
      } else if (mode === 'signup') {
        await onSignup({
          email: email.trim(),
          password,
          displayName: displayName.trim(),
          location: location.trim(),
          unitSystem,
          primaryGoal: primaryGoal.trim(),
        });
        onClose();
      } else {
        const msg = await onResetPassword(email.trim());
        setInfoMessage(msg);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoClick = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await onEnterDemo();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E4E8E0] bg-white p-6 shadow-xl dark:border-[#26332A] dark:bg-[#151E18]">
        <div className="flex items-center justify-between">
          <EcoLogo size="sm" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-[#58665C] hover:bg-[#EAF1EC] hover:text-[#1B241E] dark:text-[#98A99D] dark:hover:bg-[#1E2C23] dark:hover:text-[#EEF2ED] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <h2
          id="auth-modal-title"
          className="mt-5 font-display text-2xl font-bold tracking-tight text-[#1B241E] dark:text-[#EEF2ED]"
        >
          {mode === 'signin'
            ? 'Sign in to EcoTrack'
            : mode === 'signup'
              ? step === 1
                ? 'Create your account'
                : 'Personalize your workspace'
              : 'Reset your password'}
        </h2>
        <p className="mt-1.5 text-sm text-[#58665C] dark:text-[#98A99D]">
          {mode === 'signin'
            ? 'Resume your carbon logs, budget progress, and recommendations.'
            : mode === 'signup'
              ? step === 1
                ? 'Start tracking transportation, food, and household energy.'
                : 'Set your location, preferred units, and monthly goal.'
              : 'Enter the email associated with your account.'}
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-[#B42318]/30 bg-[#FEF3F2] px-3.5 py-2.5 text-sm text-[#7A271A] dark:border-[#F97066]/30 dark:bg-[#2A1614] dark:text-[#FDA29B]">
            {error}
          </div>
        )}

        {infoMessage && (
          <div className="mt-4 rounded-lg border border-[#1B5E3F]/30 bg-[#EAF1EC] px-3.5 py-2.5 text-sm text-[#1B5E3F] dark:border-[#3FA372]/30 dark:bg-[#1E2C23] dark:text-[#9BD8B8]">
            {infoMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'signup' && step === 2 ? (
            <>
              <div>
                <label className="block text-sm font-medium text-[#1B241E] dark:text-[#EEF2ED]">
                  Location (city or region)
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., Portland, OR"
                  className="mt-1.5 w-full rounded-lg border border-[#D5DFD7] bg-white px-3.5 py-2.5 text-sm text-[#1B241E] placeholder-[#8FA194] focus:border-[#1B5E3F] focus:outline-none dark:border-[#2C3B31] dark:bg-[#0E1410] dark:text-[#EEF2ED]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#1B241E] dark:text-[#EEF2ED]">
                  Preferred units
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2 rounded-lg bg-[#F6F7F4] p-1 dark:bg-[#0E1410]">
                  <button
                    type="button"
                    onClick={() => setUnitSystem('metric')}
                    className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                      unitSystem === 'metric'
                        ? 'bg-white text-[#1B241E] shadow-sm dark:bg-[#1E2C23] dark:text-[#EEF2ED]'
                        : 'text-[#58665C] hover:text-[#1B241E] dark:text-[#98A99D]'
                    }`}
                  >
                    Metric (km, kg, kWh)
                  </button>
                  <button
                    type="button"
                    onClick={() => setUnitSystem('imperial')}
                    className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                      unitSystem === 'imperial'
                        ? 'bg-white text-[#1B241E] shadow-sm dark:bg-[#1E2C23] dark:text-[#EEF2ED]'
                        : 'text-[#58665C] hover:text-[#1B241E] dark:text-[#98A99D]'
                    }`}
                  >
                    Imperial (mi, lb, kWh)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#1B241E] dark:text-[#EEF2ED]">
                  Sustainability goal
                </label>
                <textarea
                  rows={2}
                  value={primaryGoal}
                  onChange={(e) => setPrimaryGoal(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#D5DFD7] bg-white px-3.5 py-2 text-sm text-[#1B241E] focus:border-[#1B5E3F] focus:outline-none dark:border-[#2C3B31] dark:bg-[#0E1410] dark:text-[#EEF2ED]"
                />
              </div>
            </>
          ) : (
            <>
              {mode === 'signup' && (
                <div>
                  <label className="block text-sm font-medium text-[#1B241E] dark:text-[#EEF2ED]">
                    Full name
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Maya Lin"
                    className="mt-1.5 w-full rounded-lg border border-[#D5DFD7] bg-white px-3.5 py-2.5 text-sm text-[#1B241E] placeholder-[#8FA194] focus:border-[#1B5E3F] focus:outline-none dark:border-[#2C3B31] dark:bg-[#0E1410] dark:text-[#EEF2ED]"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-[#1B241E] dark:text-[#EEF2ED]">
                  Email address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5 w-full rounded-lg border border-[#D5DFD7] bg-white px-3.5 py-2.5 text-sm text-[#1B241E] placeholder-[#8FA194] focus:border-[#1B5E3F] focus:outline-none dark:border-[#2C3B31] dark:bg-[#0E1410] dark:text-[#EEF2ED]"
                />
              </div>

              {mode !== 'reset' && (
                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-sm font-medium text-[#1B241E] dark:text-[#EEF2ED]">
                      Password
                    </label>
                    {mode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('reset');
                          setError(null);
                          setInfoMessage(null);
                        }}
                        className="text-xs font-medium text-[#1B5E3F] hover:underline dark:text-[#3FA372]"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="mt-1.5 w-full rounded-lg border border-[#D5DFD7] bg-white px-3.5 py-2.5 text-sm text-[#1B241E] placeholder-[#8FA194] focus:border-[#1B5E3F] focus:outline-none dark:border-[#2C3B31] dark:bg-[#0E1410] dark:text-[#EEF2ED]"
                  />
                </div>
              )}
            </>
          )}

          <div className="flex items-center gap-2 pt-1">
            {mode === 'signup' && step === 2 && (
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-lg border border-[#D5DFD7] px-4 py-2.5 text-sm font-medium text-[#1B241E] hover:bg-[#F6F7F4] dark:border-[#2C3B31] dark:text-[#EEF2ED] dark:hover:bg-[#1E2C23] transition-colors"
              >
                Back
              </button>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#1B5E3F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#154B32] disabled:opacity-60 dark:bg-[#3FA372] dark:text-[#0E1410] dark:hover:bg-[#4FB583] transition-colors"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <span>
                    {mode === 'signin'
                      ? 'Sign In'
                      : mode === 'signup'
                        ? step === 1
                          ? 'Continue'
                          : 'Create Account'
                        : 'Send Reset Link'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </form>

        <div className="mt-5 border-t border-[#E4E8E0] pt-4 dark:border-[#26332A]">
          <button
            type="button"
            onClick={handleDemoClick}
            disabled={submitting}
            className="w-full rounded-lg border border-[#D5DFD7] bg-[#F6F7F4] px-4 py-2.5 text-sm font-semibold text-[#1B241E] hover:bg-[#EAF1EC] dark:border-[#2C3B31] dark:bg-[#0E1410] dark:text-[#EEF2ED] dark:hover:bg-[#1E2C23] transition-colors"
          >
            Open Demo Mode (Pre-loaded 60-day sample data)
          </button>
          <p className="mt-2.5 text-center text-xs text-[#58665C] dark:text-[#98A99D]">
            {mode === 'signin' ? (
              <>
                New to EcoTrack?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setStep(1);
                    setError(null);
                  }}
                  className="font-semibold text-[#1B5E3F] hover:underline dark:text-[#3FA372]"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setError(null);
                  }}
                  className="font-semibold text-[#1B5E3F] hover:underline dark:text-[#3FA372]"
                >
                  Sign in
                </button>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
};
