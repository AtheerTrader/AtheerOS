import React, { useState } from 'react';
import { Activity, Plug, Unplug } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { BrokerEnvironment, WorkstationState } from '../types/atheer';

interface BrokerConnectionViewProps {
  token: string;
  state: WorkstationState;
  onRefreshState: () => Promise<void>;
}

export const BrokerConnectionView: React.FC<BrokerConnectionViewProps> = ({
  token,
  state,
  onRefreshState,
}) => {
  const [env, setEnv] = useState<BrokerEnvironment>(state.environment);
  const [apiKey, setApiKey] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [serverTime, setServerTime] = useState<string | null>(null);

  const diag = state.diagnostics;
  const hasServerEnv = diag.hasEnvCredentials[env] || diag.hasSessionCredentials[env];

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatusMsg(null);
    try {
      const payload: Record<string, string> = { environment: env };
      if (apiKey.trim() && identifier.trim() && password.trim()) {
        payload.apiKey = apiKey.trim();
        payload.identifier = identifier.trim();
        payload.password = password.trim();
      }
      await apiFetch('/api/v1/broker/connect', token, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setApiKey('');
      setPassword('');
      await onRefreshState();
      setStatusMsg({
        type: 'ok',
        text: `Connected to Capital.com ${env} REST & WebSocket streams. Session tokens held in server memory.`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Capital.com connection failed.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDisconnect = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      await apiFetch('/api/v1/broker/disconnect', token, { method: 'POST' });
      await onRefreshState();
      setStatusMsg({ type: 'ok', text: 'Capital.com session disconnected cleanly.' });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Disconnect failed.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleCheckTime = async () => {
    setStatusMsg(null);
    try {
      const res = await apiFetch<{ serverTime: string }>('/api/v1/broker/time', token, {
        method: 'POST',
        body: JSON.stringify({ environment: env }),
      });
      setServerTime(res.serverTime);
      setStatusMsg({
        type: 'ok',
        text: `Capital.com ${env} server time verified: ${res.serverTime}`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Server time check failed.',
      });
    }
  };

  const handleSwitchAccount = async (accountId: string) => {
    setStatusMsg(null);
    try {
      await apiFetch('/api/v1/broker/switch-account', token, {
        method: 'POST',
        body: JSON.stringify({ accountId }),
      });
      await onRefreshState();
      setStatusMsg({ type: 'ok', text: `Switched active account to ${accountId} and restored WebSocket stream.` });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Account switch failed.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Connection Form */}
        <form
          onSubmit={handleConnect}
          className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Capital.com Broker Session
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                RSA-encrypted API password authentication · CST & security token kept strictly on server
              </p>
            </div>
            <button
              type="button"
              onClick={handleCheckTime}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Activity className="w-3.5 h-3.5" />
              Ping /time
            </button>
          </div>

          <div className="flex items-center gap-2 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg">
            {(['DEMO', 'LIVE'] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setEnv(item)}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  env === item
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {item === 'DEMO' ? 'Demo Environment' : 'Live Environment'}
              </button>
            ))}
          </div>

          {env === 'LIVE' && !state.policy.liveAuthorizedByOwner && (
            <div className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg px-3 py-2">
              Live trading is currently locked. Authorize Live Trading in the Risk Center before connecting to the Live endpoint.
            </div>
          )}

          {hasServerEnv && (
            <div className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-lg px-3 py-2">
              Server credentials detected for {env}. Leave fields blank to connect with configured server secrets, or enter new credentials to update the server session vault.
            </div>
          )}

          <div className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-500 mb-1">Capital.com API Key (X-CAP-API-KEY)</label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={hasServerEnv ? 'Configured on server (optional override)' : 'Enter Capital.com API key'}
                className="w-full px-3 py-2 font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Login Identifier (Email)</label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={hasServerEnv ? 'Configured on server (optional override)' : 'Capital.com login email'}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Custom API Key Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={hasServerEnv ? 'Configured on server (optional override)' : 'Capital.com API password'}
                className="w-full px-3 py-2 font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              />
            </div>
          </div>

          {statusMsg && (
            <div
              className={`text-xs px-3 py-2 rounded-lg border ${
                statusMsg.type === 'ok'
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300'
              }`}
            >
              {statusMsg.text}
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={busy}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 rounded-lg hover:bg-slate-800 dark:hover:bg-amber-400"
            >
              <Plug className="w-3.5 h-3.5" />
              {busy ? 'Authenticating...' : `Connect Capital.com ${env}`}
            </button>
            {diag.connected && (
              <button
                type="button"
                onClick={handleDisconnect}
                className="flex items-center gap-1.5 py-2.5 px-4 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Unplug className="w-3.5 h-3.5" />
                Disconnect
              </button>
            )}
          </div>
        </form>

        {/* Right: Diagnostics & Account Selector */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
              Broker Adapter Telemetry & Limits
            </h3>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <dt className="text-slate-500">REST Session</dt>
                <dd className="font-semibold mt-0.5">{diag.connected ? 'CONNECTED' : 'DISCONNECTED'}</dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <dt className="text-slate-500">WebSocket Stream</dt>
                <dd className="font-semibold mt-0.5">{diag.wsConnected ? 'STREAMING' : 'OFFLINE'}</dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <dt className="text-slate-500">Subscribed Epics</dt>
                <dd className="font-mono tabular-nums mt-0.5">
                  {diag.subscribedEpicsCount} / {diag.maxSubscriptions}
                </dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <dt className="text-slate-500">Demo Hourly Order Quota</dt>
                <dd className="font-mono tabular-nums mt-0.5">
                  {diag.demoHourlyOrderCount} / {diag.demoHourlyOrderLimit}
                </dd>
              </div>
            </dl>
            <div className="mt-3 text-[11px] font-mono text-slate-500 space-y-1">
              <div>REST Endpoint: {diag.restBaseUrl}</div>
              <div>WS Endpoint: {diag.wsEndpoint}</div>
              {serverTime && <div>Last Verified Broker Time: {serverTime}</div>}
              {diag.lastError && <div className="text-rose-500">Last Error: {diag.lastError}</div>}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
              Capital.com Accounts ({state.environment})
            </h4>
            {state.accounts.length === 0 ? (
              <div className="text-xs text-slate-500">
                No accounts synced for {state.environment} yet.
              </div>
            ) : (
              <div className="space-y-2">
                {state.accounts.map((acc) => {
                  const isCurrent = acc.broker_account_id === diag.currentAccountId;
                  return (
                    <div
                      key={acc.id}
                      className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {acc.account_name} ({acc.currency})
                        </div>
                        <div className="font-mono tabular-nums text-slate-500">
                          ID: {acc.broker_account_id} · Equity: {Number(acc.equity).toFixed(2)}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={isCurrent || !diag.connected}
                        onClick={() => handleSwitchAccount(acc.broker_account_id)}
                        className={`px-3 py-1 rounded text-xs font-medium ${
                          isCurrent
                            ? 'bg-emerald-600 text-white'
                            : 'border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {isCurrent ? 'Active' : 'Select'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
