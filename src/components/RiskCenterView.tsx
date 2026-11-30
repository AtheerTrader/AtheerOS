import React, { useState } from 'react';
import { ShieldAlert, ShieldCheck, Save } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { EmergencyStopLevel, WorkstationState } from '../types/atheer';

interface RiskCenterViewProps {
  token: string;
  state: WorkstationState;
  onRefreshState: () => Promise<void>;
}

const EMERGENCY_LEVELS: Array<{ level: EmergencyStopLevel; label: string; desc: string }> = [
  { level: 0, label: 'Level 0 — Nominal', desc: 'All risk-approved trading operations permitted.' },
  { level: 1, label: 'Level 1 — Pause Strategies', desc: 'Stops automated strategy-generated intents.' },
  { level: 2, label: 'Level 2 — Block Submissions', desc: 'Disables all new manual and automated broker orders.' },
  { level: 3, label: 'Level 3 — Cancel Pending', desc: 'Blocks orders and cancels eligible pending orders.' },
  { level: 4, label: 'Level 4 — Controlled Close', desc: 'Requests closure of open positions on Capital.com.' },
  { level: 5, label: 'Level 5 — Full Lockout', desc: 'Complete suspension requiring manual owner reset.' },
];

export const RiskCenterView: React.FC<RiskCenterViewProps> = ({
  token,
  state,
  onRefreshState,
}) => {
  const [policyForm, setPolicyForm] = useState({
    maxRiskPerTradePct: state.policy.maxRiskPerTradePct,
    maxDailyLossPct: state.policy.maxDailyLossPct,
    maxDrawdownPct: state.policy.maxDrawdownPct,
    maxMarginUtilizationPct: state.policy.maxMarginUtilizationPct,
    maxInstrumentExposurePct: state.policy.maxInstrumentExposurePct,
    maxConcurrentPositions: state.policy.maxConcurrentPositions,
    minRewardRiskRatio: state.policy.minRewardRiskRatio,
    maxSpreadPct: state.policy.maxSpreadPct,
    maxDataAgeMs: state.policy.maxDataAgeMs,
  });

  const [stopReason, setStopReason] = useState('Owner safety intervention');
  const [livePhrase, setLivePhrase] = useState('');
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSavePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      await apiFetch('/api/v1/risk/policy', token, {
        method: 'PUT',
        body: JSON.stringify(policyForm),
      });
      await onRefreshState();
      setMsg({ type: 'ok', text: 'Risk policy updated and logged to audit ledger.' });
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to update risk policy.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleEmergencyStop = async (level: EmergencyStopLevel) => {
    setMsg(null);
    try {
      const res = await apiFetch<{ actionsExecuted: string[] }>(
        '/api/v1/risk/emergency-stop',
        token,
        {
          method: 'POST',
          body: JSON.stringify({ level, reason: stopReason || 'Owner command' }),
        }
      );
      await onRefreshState();
      setMsg({ type: 'ok', text: res.actionsExecuted.join(' ') });
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Emergency stop update failed.',
      });
    }
  };

  const handleLiveAuth = async (authorize: boolean) => {
    setMsg(null);
    try {
      await apiFetch('/api/v1/risk/authorize-live', token, {
        method: 'POST',
        body: JSON.stringify({ authorize, confirmationPhrase: livePhrase }),
      });
      setLivePhrase('');
      await onRefreshState();
      setMsg({
        type: 'ok',
        text: authorize
          ? 'Live trading authorization granted by owner.'
          : 'Live trading authorization revoked.',
      });
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Live authorization update failed.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {msg && (
        <div
          className={`text-xs px-4 py-3 rounded-xl border ${
            msg.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300'
          }`}
        >
          {msg.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Risk Policy Limits */}
        <form
          onSubmit={handleSavePolicy}
          className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Centralized Risk Policy (v{state.policy.version})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Deterministic fail-closed bounds enforced on every manual and automated order.
              </p>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 rounded-lg"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save Policy'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-slate-500 mb-1">Max Risk / Trade (%)</label>
              <input
                type="number"
                step="0.1"
                value={policyForm.maxRiskPerTradePct}
                onChange={(e) =>
                  setPolicyForm({ ...policyForm, maxRiskPerTradePct: Number(e.target.value) })
                }
                className="w-full px-3 py-2 font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Max Daily Loss (%)</label>
              <input
                type="number"
                step="0.5"
                value={policyForm.maxDailyLossPct}
                onChange={(e) =>
                  setPolicyForm({ ...policyForm, maxDailyLossPct: Number(e.target.value) })
                }
                className="w-full px-3 py-2 font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Max Drawdown (%)</label>
              <input
                type="number"
                step="0.5"
                value={policyForm.maxDrawdownPct}
                onChange={(e) =>
                  setPolicyForm({ ...policyForm, maxDrawdownPct: Number(e.target.value) })
                }
                className="w-full px-3 py-2 font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Max Margin Utilization (%)</label>
              <input
                type="number"
                step="1"
                value={policyForm.maxMarginUtilizationPct}
                onChange={(e) =>
                  setPolicyForm({
                    ...policyForm,
                    maxMarginUtilizationPct: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Min Reward/Risk Ratio</label>
              <input
                type="number"
                step="0.1"
                value={policyForm.minRewardRiskRatio}
                onChange={(e) =>
                  setPolicyForm({ ...policyForm, minRewardRiskRatio: Number(e.target.value) })
                }
                className="w-full px-3 py-2 font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Max Concurrent Positions</label>
              <input
                type="number"
                step="1"
                value={policyForm.maxConcurrentPositions}
                onChange={(e) =>
                  setPolicyForm({
                    ...policyForm,
                    maxConcurrentPositions: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Max Spread (%)</label>
              <input
                type="number"
                step="0.01"
                value={policyForm.maxSpreadPct}
                onChange={(e) =>
                  setPolicyForm({ ...policyForm, maxSpreadPct: Number(e.target.value) })
                }
                className="w-full px-3 py-2 font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Max Quote Staleness (ms)</label>
              <input
                type="number"
                step="1000"
                value={policyForm.maxDataAgeMs}
                onChange={(e) =>
                  setPolicyForm({ ...policyForm, maxDataAgeMs: Number(e.target.value) })
                }
                className="w-full px-3 py-2 font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              />
            </div>
          </div>
        </form>

        {/* Right: 5-Level Emergency Stop */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <ShieldAlert className="w-4 h-4 text-rose-500" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Emergency Stop Console
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Active Level: {state.policy.emergencyStopLevel}
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-500 mb-1">Audit Reason</label>
            <input
              type="text"
              value={stopReason}
              onChange={(e) => setStopReason(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
            />
          </div>

          <div className="space-y-2">
            {EMERGENCY_LEVELS.map((item) => {
              const active = state.policy.emergencyStopLevel === item.level;
              return (
                <button
                  key={item.level}
                  type="button"
                  onClick={() => handleEmergencyStop(item.level)}
                  className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                    active
                      ? item.level === 0
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-700'
                        : 'bg-rose-50 dark:bg-rose-950/30 border-rose-400 dark:border-rose-700'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    {item.label}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {item.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Owner Live Trading Authorization Gate (Gate G10) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck
              className={`w-5 h-5 mt-0.5 ${
                state.policy.liveAuthorizedByOwner
                  ? 'text-amber-500'
                  : 'text-slate-400'
              }`}
            />
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Live Real-Capital Trading Authorization (Gate G10)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl mt-0.5">
                Live execution is disabled by default. Only authorize Live trading after Demo lifecycle acceptance, risk limit verification, and Capital.com Live account readiness.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {state.policy.liveAuthorizedByOwner ? (
              <button
                type="button"
                onClick={() => handleLiveAuth(false)}
                className="px-4 py-2 text-xs font-semibold bg-rose-600 text-white rounded-lg hover:bg-rose-700"
              >
                Revoke Live Authorization
              </button>
            ) : (
              <>
                <input
                  type="text"
                  value={livePhrase}
                  onChange={(e) => setLivePhrase(e.target.value)}
                  placeholder="Type: AUTHORIZE LIVE CAPITAL"
                  className="w-56 px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => handleLiveAuth(true)}
                  className="px-4 py-2 text-xs font-semibold bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 whitespace-nowrap shrink-0"
                >
                  Authorize Live
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
