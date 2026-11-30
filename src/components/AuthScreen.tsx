import React, { useState } from 'react';
import { Lock, ShieldCheck, ArrowRight } from 'lucide-react';
import { apiFetch } from '../lib/api';

interface AuthScreenProps {
  requiresBootstrap: boolean;
  onAuthenticated: (token: string, expiresAt: string) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  requiresBootstrap,
  onAuthenticated,
}) => {
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (requiresBootstrap) {
      if (passcode.length < 6) {
        setError('Passcode must be at least 6 characters.');
        return;
      }
      if (passcode !== confirmPasscode) {
        setError('Passcodes do not match.');
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = requiresBootstrap ? '/api/v1/auth/claim' : '/api/v1/auth/login';
      const data = await apiFetch<{ token: string; expiresAt: string }>(endpoint, null, {
        method: 'POST',
        body: JSON.stringify({ passcode }),
      });
      onAuthenticated(data.token, data.expiresAt);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-6 py-12">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-slate-900 dark:bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-500">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              ATHEER Trading Pro
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Owner-Controlled Algorithmic CFD Workstation
            </p>
          </div>
        </div>

        <div className="mb-6 pb-6 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-1">
            {requiresBootstrap ? 'Initialize Owner Passcode' : 'Owner Authentication'}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {requiresBootstrap
              ? 'Set the private owner passcode for this workstation. It is hashed on the server and locks this setup step immediately.'
              : 'Enter your owner passcode to unlock broker sessions, risk controls, and order execution.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Owner Passcode
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                required
                placeholder={requiresBootstrap ? 'Minimum 6 characters' : 'Enter passcode'}
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
              />
            </div>
          </div>

          {requiresBootstrap && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Confirm Passcode
              </label>
              <input
                type="password"
                value={confirmPasscode}
                onChange={(e) => setConfirmPasscode(e.target.value)}
                required
                placeholder="Re-enter passcode"
                className="w-full px-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
              />
            </div>
          )}

          {error && (
            <div className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-sm font-semibold rounded-lg hover:bg-slate-800 dark:hover:bg-amber-400 transition-colors disabled:opacity-50"
          >
            <span>
              {loading
                ? 'Verifying...'
                : requiresBootstrap
                ? 'Claim Ownership & Enter'
                : 'Unlock Workstation'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <p className="mt-6 text-xs text-slate-500 dark:text-slate-400">
          Session tokens are stored exclusively in browser memory. Capital.com Live trading remains disabled until explicitly authorized.
        </p>
      </div>
    </div>
  );
};
