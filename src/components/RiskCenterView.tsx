import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  GitCompare,
  History,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Trash2,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import type {
  BreachAction,
  BrokerEnvironment,
  DailyLossBasis,
  DrawdownScope,
  EffectiveRiskProfile,
  EmergencyStopLevel,
  RiskPolicyInput,
  RiskPolicyProposal,
  WorkstationState,
} from '../types/atheer';

interface RiskCenterViewProps {
  token: string;
  state: WorkstationState;
  onRefreshState: () => Promise<void>;
}

const EMERGENCY_LEVELS: Array<{ level: EmergencyStopLevel; label: string; desc: string }> = [
  { level: 0, label: 'Level 0 — Nominal', desc: 'All risk-approved trading operations permitted.' },
  { level: 1, label: 'Level 1 — Pause Strategies', desc: 'Stops automated strategy-generated intents.' },
  { level: 2, label: 'Level 2 — Block Submissions', desc: 'Disables all new manual and automated broker orders.' },
  { level: 3, label: 'Level 3 — Cancel Pending', desc: 'Blocks orders and cancels eligible working orders.' },
  { level: 4, label: 'Level 4 — Controlled Close', desc: 'Requests closure of open positions on Capital.com.' },
  { level: 5, label: 'Level 5 — Full Lockout', desc: 'Complete suspension requiring manual owner reset.' },
];

const CURRENCY_SUGGESTIONS = ['USD', 'EUR', 'GBP', 'AED', 'CHF', 'JPY'];

function policyToForm(p: WorkstationState['policy']): RiskPolicyInput {
  return {
    allocatedCapital: p.allocatedCapital,
    baseCurrency: p.baseCurrency,
    maxPermittedLeverage: p.maxPermittedLeverage,
    maxRiskPerTradePct: p.maxRiskPerTradePct,
    maxDailyLossPct: p.maxDailyLossPct,
    maxDrawdownPct: p.maxDrawdownPct,
    maxMarginUtilizationPct: p.maxMarginUtilizationPct,
    maxInstrumentExposurePct: p.maxInstrumentExposurePct,
    maxConcurrentPositions: p.maxConcurrentPositions,
    minRewardRiskRatio: p.minRewardRiskRatio,
    maxSpreadPct: p.maxSpreadPct,
    maxDataAgeMs: p.maxDataAgeMs,
    dailyLossBasis: p.dailyLossBasis,
    dailyResetTimezone: p.dailyResetTimezone,
    dailyResetHour: p.dailyResetHour,
    drawdownScope: p.drawdownScope,
    breachAction: p.breachAction,
    policyReviewRequired: p.policyReviewRequired,
  };
}

export const RiskCenterView: React.FC<RiskCenterViewProps> = ({
  token,
  state,
  onRefreshState,
}) => {
  const [editEnv, setEditEnv] = useState<BrokerEnvironment>(state.environment);
  const activeEnvPolicy = state.policies?.[editEnv] ?? state.policy;
  const [policyForm, setPolicyForm] = useState<RiskPolicyInput>(() => policyToForm(activeEnvPolicy));
  const [changeReason, setChangeReason] = useState('Owner capital & risk policy update');

  const [pendingProposal, setPendingProposal] = useState<RiskPolicyProposal | null>(null);
  const [confirmationNotes, setConfirmationNotes] = useState('');

  // 5-tier hierarchy preview
  const [previewEpic, setPreviewEpic] = useState<string>('GOLD');
  const [previewStrategy, setPreviewStrategy] = useState<string>('');
  const [effectivePreview, setEffectivePreview] = useState<EffectiveRiskProfile>(
    state.effectiveProfile
  );

  // Scope override form
  const [ovrScopeType, setOvrScopeType] = useState<'INSTRUMENT' | 'STRATEGY'>('INSTRUMENT');
  const [ovrScopeKey, setOvrScopeKey] = useState<string>('GOLD');
  const [ovrMaxRisk, setOvrMaxRisk] = useState<string>('0.75');
  const [ovrMaxLeverage, setOvrMaxLeverage] = useState<string>('15');
  const [ovrMaxExposure, setOvrMaxExposure] = useState<string>('');
  const [ovrMaxDrawdown, setOvrMaxDrawdown] = useState<string>('');
  const [ovrEnabled, setOvrEnabled] = useState<boolean>(true);

  // Version comparison
  const envVersions = state.policyVersions?.[editEnv] ?? [];
  const envAuditTrail = state.configAuditTrail?.[editEnv] ?? [];
  const envOverrides = state.scopeOverrides?.[editEnv] ?? [];
  const [compareFromId, setCompareFromId] = useState<string>('');
  const [compareToId, setCompareToId] = useState<string>('');
  const [compareDiffs, setCompareDiffs] = useState<
    Array<{ field: string; fromValue: string; toValue: string }> | null
  >(null);

  // Emergency stop & Live auth
  const [stopReason, setStopReason] = useState('Owner safety intervention');
  const [livePhrase, setLivePhrase] = useState('');
  const liveAccounts = (state.allAccounts || []).filter((a) => a.environment === 'LIVE');
  const [liveBrokerAccountId, setLiveBrokerAccountId] = useState<string>(
    liveAccounts[0]?.broker_account_id ||
      state.activeLiveAuthorization?.brokerAccountId ||
      ''
  );

  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Sync form when switching DEMO/LIVE editor tab or after state refresh
  useEffect(() => {
    const p = state.policies?.[editEnv] ?? state.policy;
    setPolicyForm(policyToForm(p));
    const serverPending = (state.pendingProposals || []).find(
      (pr) => pr.environment === editEnv && pr.status === 'PENDING_CONFIRMATION'
    );
    setPendingProposal(serverPending ?? null);
  }, [editEnv, state.policies, state.policy, state.pendingProposals]);

  // Fetch effective 5-tier risk profile when preview instrument/strategy changes
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ environment: editEnv });
    if (previewEpic) params.set('epic', previewEpic);
    if (previewStrategy) params.set('strategyId', previewStrategy);
    apiFetch<EffectiveRiskProfile>(`/api/v1/risk/effective?${params.toString()}`, token)
      .then((res) => {
        if (active) setEffectivePreview(res);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [editEnv, previewEpic, previewStrategy, state.policies, state.scopeOverrides, token]);

  const handleProposePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMsg(null);
    try {
      const proposal = await apiFetch<RiskPolicyProposal>('/api/v1/risk/policy/propose', token, {
        method: 'POST',
        body: JSON.stringify({
          environment: editEnv,
          reason: changeReason || 'Owner risk policy update',
          policy: policyForm,
        }),
      });
      setPendingProposal(proposal);
      await onRefreshState();
      setMsg({
        type: 'ok',
        text: `Impact assessment ready for ${editEnv} configuration. Review and confirm below to activate.`,
      });
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Policy validation failed.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmProposal = async () => {
    if (!pendingProposal) return;
    setSubmitting(true);
    setMsg(null);
    try {
      const res = await apiFetch<{
        policy: WorkstationState['policy'];
        liveAuthorizationInvalidated: boolean;
      }>('/api/v1/risk/policy/confirm', token, {
        method: 'POST',
        body: JSON.stringify({
          proposalId: pendingProposal.id,
          confirmationNotes: confirmationNotes || undefined,
        }),
      });
      setPendingProposal(null);
      setConfirmationNotes('');
      await onRefreshState();
      setMsg({
        type: 'ok',
        text: res.liveAuthorizationInvalidated
          ? `${editEnv} policy activated at Config v${res.policy.configVersion}. Active Live authorization was invalidated and requires owner re-authorization.`
          : `${editEnv} policy activated at Config v${res.policy.configVersion} (${res.policy.version}).`,
      });
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to confirm risk policy.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelProposal = async () => {
    if (!pendingProposal) return;
    try {
      await apiFetch('/api/v1/risk/policy/cancel', token, {
        method: 'POST',
        body: JSON.stringify({ proposalId: pendingProposal.id }),
      });
      setPendingProposal(null);
      await onRefreshState();
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to cancel proposal.',
      });
    }
  };

  const handleSaveOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      await apiFetch('/api/v1/risk/overrides', token, {
        method: 'PUT',
        body: JSON.stringify({
          environment: editEnv,
          scopeType: ovrScopeType,
          scopeKey: ovrScopeKey,
          maxRiskPerTradePct: ovrMaxRisk ? Number(ovrMaxRisk) : null,
          maxLeverage: ovrMaxLeverage ? Number(ovrMaxLeverage) : null,
          maxExposurePct: ovrMaxExposure ? Number(ovrMaxExposure) : null,
          maxDrawdownPct: ovrMaxDrawdown ? Number(ovrMaxDrawdown) : null,
          enabled: ovrEnabled,
        }),
      });
      await onRefreshState();
      setMsg({ type: 'ok', text: `Saved ${ovrScopeType} risk override for ${ovrScopeKey} (${editEnv}).` });
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save override.',
      });
    }
  };

  const handleDeleteOverride = async (id: string) => {
    try {
      await apiFetch(`/api/v1/risk/overrides/${encodeURIComponent(id)}`, token, {
        method: 'DELETE',
      });
      await onRefreshState();
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to delete override.',
      });
    }
  };

  const handleCompareVersions = async () => {
    if (!compareFromId || !compareToId) return;
    setMsg(null);
    try {
      const res = await apiFetch<{
        diffs: Array<{ field: string; fromValue: string; toValue: string }>;
      }>(
        `/api/v1/risk/versions/compare?fromVersionId=${encodeURIComponent(
          compareFromId
        )}&toVersionId=${encodeURIComponent(compareToId)}`,
        token
      );
      setCompareDiffs(res.diffs);
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Version comparison failed.',
      });
    }
  };

  const handleProposeRestore = async (versionId: string) => {
    setMsg(null);
    try {
      const proposal = await apiFetch<RiskPolicyProposal>(
        `/api/v1/risk/versions/${encodeURIComponent(versionId)}/restore`,
        token,
        {
          method: 'POST',
          body: JSON.stringify({}),
        }
      );
      setPendingProposal(proposal);
      await onRefreshState();
      setMsg({
        type: 'ok',
        text: 'Restoration proposal prepared. Review impact and confirm activation above.',
      });
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Cannot restore historical version.',
      });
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
          body: JSON.stringify({
            environment: editEnv,
            level,
            reason: stopReason || 'Owner command',
          }),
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
        body: JSON.stringify({
          authorize,
          confirmationPhrase: livePhrase,
          brokerAccountId: liveBrokerAccountId,
        }),
      });
      setLivePhrase('');
      await onRefreshState();
      setMsg({
        type: 'ok',
        text: authorize
          ? `Live trading authorization bound to account ${liveBrokerAccountId}.`
          : 'Live trading authorization revoked.',
      });
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Live authorization update failed.',
      });
    }
  };

  const livePolicy = state.policies?.LIVE ?? state.policy;
  const liveBoundValid =
    livePolicy.allowLiveExecution &&
    livePolicy.liveAuthorizedByOwner &&
    Boolean(state.activeLiveAuthorization) &&
    state.activeLiveAuthorization!.configVersion === livePolicy.configVersion;

  return (
    <div className="space-y-6">
      {/* Isolated Environment Policy Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
        <div>
          <h1 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Owner Capital, Leverage & Risk Governance
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Demo and Live configurations are strictly isolated. Active workstation environment: {state.environment}.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg">
          {(['DEMO', 'LIVE'] as const).map((envOpt) => (
            <button
              key={envOpt}
              type="button"
              onClick={() => {
                setEditEnv(envOpt);
                setCompareDiffs(null);
              }}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                editEnv === envOpt
                  ? envOpt === 'LIVE'
                    ? 'bg-rose-600 text-white'
                    : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {envOpt} Policy (v{state.policies?.[envOpt]?.configVersion ?? 1})
            </button>
          ))}
        </div>
      </div>

      {/* Explicit Base Currency Warning if Unconfigured */}
      {!activeEnvPolicy.baseCurrency && (
        <div className="flex items-start gap-3 px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">{editEnv} base currency is unconfigured.</span>{' '}
            ATHEER never assumes a currency silently. Specify a 3-letter ISO currency code (e.g., USD, EUR, GBP) matching your Capital.com {editEnv} account before executing orders.
          </div>
        </div>
      )}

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

      {/* Pending Confirmation Panel (7-Step Governance) */}
      {pendingProposal && (
        <div className="bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Pending Policy Review & Confirmation ({pendingProposal.environment})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Base Config v{pendingProposal.baseConfigVersion} · Reason: {pendingProposal.reason}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCancelProposal}
                className="px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmProposal}
                className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Confirm & Activate Policy
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-slate-500 dark:text-slate-400">Proposed Capital</div>
              <div className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                {pendingProposal.proposedPolicy.allocatedCapital} {pendingProposal.proposedPolicy.baseCurrency}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-slate-500 dark:text-slate-400">Leverage / Daily Loss / DD</div>
              <div className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                1:{pendingProposal.proposedPolicy.maxPermittedLeverage} · {pendingProposal.proposedPolicy.maxDailyLossPct}% · {pendingProposal.proposedPolicy.maxDrawdownPct}%
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-slate-500 dark:text-slate-400">Active Exposure</div>
              <div className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                {pendingProposal.impact.openPositionsCount} pos · {pendingProposal.impact.pendingOrdersCount} orders
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-slate-500 dark:text-slate-400">Current Margin Util</div>
              <div className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                {pendingProposal.impact.currentMarginUtilizationPct.toFixed(2)}%
              </div>
            </div>
          </div>

          {(pendingProposal.impact.projectedBreachesOnCurrentExposure.length > 0 ||
            pendingProposal.impact.warnings.length > 0) && (
            <div className="space-y-1.5 text-xs">
              {pendingProposal.impact.projectedBreachesOnCurrentExposure.map((b, i) => (
                <div
                  key={`b-${i}`}
                  className="px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300"
                >
                  Exposure Breach Warning: {b}
                </div>
              ))}
              {pendingProposal.impact.warnings.map((w, i) => (
                <div
                  key={`w-${i}`}
                  className="px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300"
                >
                  {w}
                </div>
              ))}
            </div>
          )}

          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Confirmation Notes (Optional)
            </label>
            <input
              type="text"
              value={confirmationNotes}
              onChange={(e) => setConfirmationNotes(e.target.value)}
              placeholder="Audit confirmation note"
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
            />
          </div>
        </div>
      )}

      {/* Main Policy Form + Emergency Stop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleProposePolicy}
          className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {editEnv} Capital, Leverage & Risk Configuration (Config v{activeEnvPolicy.configVersion} · {activeEnvPolicy.version})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Changes undergo validation, exposure impact assessment, explicit confirmation, and immutable versioning.
              </p>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 rounded-lg hover:bg-slate-800 dark:hover:bg-amber-400 whitespace-nowrap shrink-0"
            >
              <Sliders className="w-3.5 h-3.5" />
              {submitting ? 'Validating...' : 'Review Impact & Propose'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">
                Trading Capital (Default 100)
              </label>
              <input
                type="number"
                step="any"
                min="0.01"
                value={policyForm.allocatedCapital}
                onChange={(e) =>
                  setPolicyForm({ ...policyForm, allocatedCapital: Number(e.target.value) })
                }
                className="w-full px-3 py-2 font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">
                Account Base Currency (ISO-4217)
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  maxLength={3}
                  list="atheer-currency-options"
                  placeholder="USD"
                  value={policyForm.baseCurrency}
                  onChange={(e) =>
                    setPolicyForm({ ...policyForm, baseCurrency: e.target.value.toUpperCase() })
                  }
                  className="w-full px-3 py-2 font-mono uppercase bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
                />
                <datalist id="atheer-currency-options">
                  {CURRENCY_SUGGESTIONS.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
            </div>

            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">
                Max Permitted Leverage (1:N)
              </label>
              <input
                type="number"
                step="1"
                min="1"
                max="500"
                value={policyForm.maxPermittedLeverage}
                onChange={(e) =>
                  setPolicyForm({
                    ...policyForm,
                    maxPermittedLeverage: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">
                Max Daily Loss (%)
              </label>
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
              <label className="block text-slate-500 dark:text-slate-400 mb-1">
                Max Account Drawdown (%)
              </label>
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
              <label className="block text-slate-500 dark:text-slate-400 mb-1">
                Max Risk / Trade (%)
              </label>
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
              <label className="block text-slate-500 dark:text-slate-400 mb-1">
                Max Margin Utilization (%)
              </label>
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
              <label className="block text-slate-500 dark:text-slate-400 mb-1">
                Max Instrument Exposure (%)
              </label>
              <input
                type="number"
                step="5"
                value={policyForm.maxInstrumentExposurePct}
                onChange={(e) =>
                  setPolicyForm({
                    ...policyForm,
                    maxInstrumentExposurePct: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">
                Max Concurrent Positions
              </label>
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
              <label className="block text-slate-500 dark:text-slate-400 mb-1">
                Min Reward / Risk Ratio
              </label>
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
              <label className="block text-slate-500 dark:text-slate-400 mb-1">
                Max Spread (%)
              </label>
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
              <label className="block text-slate-500 dark:text-slate-400 mb-1">
                Max Quote Staleness (ms)
              </label>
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

            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">
                Daily Loss Basis
              </label>
              <select
                value={policyForm.dailyLossBasis}
                onChange={(e) =>
                  setPolicyForm({
                    ...policyForm,
                    dailyLossBasis: e.target.value as DailyLossBasis,
                  })
                }
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              >
                <option value="START_OF_DAY_EQUITY">Start-of-Day Equity</option>
                <option value="ALLOCATED_CAPITAL">Allocated Capital</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">
                Reset Timezone & Hour (0–23)
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={policyForm.dailyResetTimezone}
                  onChange={(e) =>
                    setPolicyForm({ ...policyForm, dailyResetTimezone: e.target.value })
                  }
                  className="flex-1 px-2.5 py-2 font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
                />
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={policyForm.dailyResetHour}
                  onChange={(e) =>
                    setPolicyForm({ ...policyForm, dailyResetHour: Number(e.target.value) })
                  }
                  className="w-16 px-2 py-2 font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">
                Limit Breach Action
              </label>
              <select
                value={policyForm.breachAction}
                onChange={(e) =>
                  setPolicyForm({
                    ...policyForm,
                    breachAction: e.target.value as BreachAction,
                  })
                }
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              >
                <option value="BLOCK_NEW_ORDERS">Block New Orders + Pause Strategies</option>
                <option value="REDUCE_EXPOSURE">Reduce Exposure</option>
                <option value="CLOSE_POSITIONS">Close Positions (Liquidity Permitting)</option>
                <option value="ACTIVATE_EMERGENCY_STOP">Activate Emergency Stop L2</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">
                Drawdown Scope
              </label>
              <select
                value={policyForm.drawdownScope}
                onChange={(e) =>
                  setPolicyForm({
                    ...policyForm,
                    drawdownScope: e.target.value as DrawdownScope,
                  })
                }
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              >
                <option value="ACCOUNT_WIDE">Account-Wide (High-Watermark)</option>
                <option value="STRATEGY_GROUP">Strategy Group</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-slate-500 dark:text-slate-400 mb-1">
                Change Reason (Recorded in Audit Ledger)
              </label>
              <input
                type="text"
                value={changeReason}
                onChange={(e) => setChangeReason(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
            <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={policyForm.policyReviewRequired}
                onChange={(e) =>
                  setPolicyForm({ ...policyForm, policyReviewRequired: e.target.checked })
                }
              />
              Require Risk Policy Review & Explicit Confirmation before activating changes
            </label>
            <span className="text-slate-500 dark:text-slate-400">
              Explicit Owner Live Authorization: Mandatory
            </span>
          </div>
        </form>

        {/* Right: 5-Level Emergency Stop */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <ShieldAlert className="w-4 h-4 text-rose-500" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Emergency Stop Console ({editEnv})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Active Level: {activeEnvPolicy.emergencyStopLevel}
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Audit Reason
            </label>
            <input
              type="text"
              value={stopReason}
              onChange={(e) => setStopReason(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
            />
          </div>

          <div className="space-y-2">
            {EMERGENCY_LEVELS.map((item) => {
              const active = activeEnvPolicy.emergencyStopLevel === item.level;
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

      {/* 5-Tier Effective Constraint Hierarchy & Scope Overrides */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                5-Tier Effective Constraint Hierarchy ({editEnv})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Most restrictive limit across Owner, Mandatory Safety, Broker, Regulatory, and Emergency tiers always governs execution.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <select
                value={previewEpic}
                onChange={(e) => setPreviewEpic(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              >
                {state.instruments.map((i) => (
                  <option key={i.broker_epic} value={i.broker_epic}>
                    {i.symbol} ({i.broker_epic})
                  </option>
                ))}
              </select>
              <select
                value={previewStrategy}
                onChange={(e) => setPreviewStrategy(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              >
                <option value="">All / Manual</option>
                {state.strategies.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-slate-500 dark:text-slate-400">Effective Leverage</div>
              <div className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                1:{effectivePreview.effectiveLeverageCeiling}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-slate-500 dark:text-slate-400">Effective Risk / Trade</div>
              <div className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                {effectivePreview.effectiveRiskPerTradePct.toFixed(2)}%
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-slate-500 dark:text-slate-400">Effective Exposure Cap</div>
              <div className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                {effectivePreview.effectiveInstrumentExposurePct.toFixed(1)}%
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-slate-500 dark:text-slate-400">Effective Drawdown</div>
              <div className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                {effectivePreview.effectiveDrawdownPct.toFixed(1)}%
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="text-left py-2 font-medium">Constraint Tier</th>
                  <th className="text-right py-2 font-medium">Max Lev</th>
                  <th className="text-right py-2 font-medium">Max Risk</th>
                  <th className="text-left py-2 pl-4 font-medium">Enforcement Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {effectivePreview.tiers.map((t) => (
                  <tr key={t.tier}>
                    <td className="py-2 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {t.label}
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums">
                      {t.maxLeverage !== null ? `1:${t.maxLeverage}` : '—'}
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums">
                      {t.maxRiskPerTradePct !== null ? `${t.maxRiskPerTradePct}%` : '—'}
                    </td>
                    <td className="py-2 pl-4 text-slate-500 dark:text-slate-400">{t.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Instrument & Strategy Risk Overrides */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="pb-3 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Instrument & Strategy Overrides ({editEnv})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Overrides can only tighten risk/leverage or disable a strategy scope.
            </p>
          </div>

          <form onSubmit={handleSaveOverride} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <select
                value={ovrScopeType}
                onChange={(e) => {
                  const next = e.target.value as 'INSTRUMENT' | 'STRATEGY';
                  setOvrScopeType(next);
                  setOvrScopeKey(
                    next === 'INSTRUMENT'
                      ? state.instruments[0]?.broker_epic || 'GOLD'
                      : state.strategies[0]?.id || 'strat-ema-adx-trend'
                  );
                }}
                className="px-2.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              >
                <option value="INSTRUMENT">Instrument</option>
                <option value="STRATEGY">Strategy</option>
              </select>

              <select
                value={ovrScopeKey}
                onChange={(e) => setOvrScopeKey(e.target.value)}
                className="px-2.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              >
                {ovrScopeType === 'INSTRUMENT'
                  ? state.instruments.map((i) => (
                      <option key={i.broker_epic} value={i.broker_epic}>
                        {i.broker_epic} ({i.symbol})
                      </option>
                    ))
                  : state.strategies.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
              </select>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <input
                type="number"
                step="0.1"
                placeholder="Risk %"
                value={ovrMaxRisk}
                onChange={(e) => setOvrMaxRisk(e.target.value)}
                className="px-2.5 py-1.5 font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              />
              <input
                type="number"
                step="1"
                placeholder="Max Lev"
                value={ovrMaxLeverage}
                onChange={(e) => setOvrMaxLeverage(e.target.value)}
                className="px-2.5 py-1.5 font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              />
              <input
                type="number"
                step="1"
                placeholder="Exp %"
                value={ovrMaxExposure}
                onChange={(e) => setOvrMaxExposure(e.target.value)}
                className="px-2.5 py-1.5 font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              />
              <input
                type="number"
                step="0.5"
                placeholder="DD %"
                value={ovrMaxDrawdown}
                onChange={(e) => setOvrMaxDrawdown(e.target.value)}
                className="px-2.5 py-1.5 font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              />
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={ovrEnabled}
                  onChange={(e) => setOvrEnabled(e.target.checked)}
                />
                Scope Enabled
              </label>
              <button
                type="submit"
                className="px-3 py-1.5 font-semibold bg-slate-900 dark:bg-slate-800 text-white rounded-lg hover:bg-slate-800 dark:hover:bg-slate-700"
              >
                Save Override
              </button>
            </div>
          </form>

          <div className="space-y-2 max-h-48 overflow-y-auto">
            {envOverrides.length === 0 ? (
              <div className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
                No overrides configured for {editEnv}.
              </div>
            ) : (
              envOverrides.map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      {o.scopeType}: {o.scopeKey} {!o.enabled && '(DISABLED)'}
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      Risk: {o.maxRiskPerTradePct ?? '—'}% · Lev: {o.maxLeverage ? `1:${o.maxLeverage}` : '—'} · Exp: {o.maxExposurePct ?? '—'}%
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteOverride(o.id)}
                    aria-label={`Delete override ${o.scopeKey}`}
                    className="p-1.5 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Immutable Version History, Diff Comparison & Safe Restore */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-slate-500" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Configuration Version History ({editEnv})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Compare historical snapshots or initiate a confirmation-gated restore.
                </p>
              </div>
            </div>

            {envVersions.length >= 2 && (
              <div className="flex items-center gap-1.5 text-xs">
                <select
                  value={compareFromId}
                  onChange={(e) => setCompareFromId(e.target.value)}
                  className="px-2 py-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded"
                >
                  <option value="">From...</option>
                  {envVersions.map((v) => (
                    <option key={v.id} value={v.id}>
                      v{v.configVersion} ({v.policyVersion})
                    </option>
                  ))}
                </select>
                <select
                  value={compareToId}
                  onChange={(e) => setCompareToId(e.target.value)}
                  className="px-2 py-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded"
                >
                  <option value="">To...</option>
                  {envVersions.map((v) => (
                    <option key={v.id} value={v.id}>
                      v{v.configVersion} ({v.policyVersion})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleCompareVersions}
                  className="flex items-center gap-1 px-2.5 py-1 font-medium border border-slate-200 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <GitCompare className="w-3.5 h-3.5" />
                  Compare
                </button>
              </div>
            )}
          </div>

          {compareDiffs && (
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
              <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
                Version Comparison Diff ({compareDiffs.length} changed field{compareDiffs.length === 1 ? '' : 's'})
              </div>
              {compareDiffs.length === 0 ? (
                <div className="text-slate-500">No parameter differences between selected versions.</div>
              ) : (
                compareDiffs.map((d) => (
                  <div key={d.field} className="flex items-center justify-between font-mono tabular-nums">
                    <span className="text-slate-600 dark:text-slate-300">{d.field}</span>
                    <span>
                      <span className="text-rose-600 dark:text-rose-400">{d.fromValue || '(empty)'}</span>
                      {' -> '}
                      <span className="text-emerald-600 dark:text-emerald-400">{d.toValue || '(empty)'}</span>
                    </span>
                  </div>
                ))
              )}
            </div>
          )}

          <div className="overflow-x-auto max-h-64 overflow-y-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="text-left py-2 font-medium">Version</th>
                  <th className="text-left py-2 font-medium">Summary</th>
                  <th className="text-right py-2 font-medium">Capital / Lev / Loss</th>
                  <th className="text-right py-2 font-medium">Restore</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {envVersions.map((v) => (
                  <tr key={v.id}>
                    <td className="py-2 font-mono tabular-nums font-semibold whitespace-nowrap">
                      v{v.configVersion} ({v.policyVersion})
                    </td>
                    <td className="py-2 pr-3 text-slate-600 dark:text-slate-300">
                      <div>{v.changeSummary}</div>
                      <div className="text-[11px] text-slate-400">
                        {v.approvedBy} · {new Date(v.effectiveAt).toLocaleString()}
                      </div>
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums whitespace-nowrap">
                      {v.policy.allocatedCapital} {v.policy.baseCurrency || '—'} · 1:{v.policy.maxPermittedLeverage} · {v.policy.maxDailyLossPct}%
                    </td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        onClick={() => handleProposeRestore(v.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium border border-slate-200 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Restore
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 10-Field Configuration Audit Trail */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="pb-3 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Parameter Audit Ledger ({editEnv})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Immutable field-level changes linked to approval event and version.
            </p>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
            {envAuditTrail.length === 0 ? (
              <div className="text-slate-500 dark:text-slate-400 py-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
                No parameter changes recorded yet for {editEnv}.
              </div>
            ) : (
              envAuditTrail.map((a) => (
                <div
                  key={a.id}
                  className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between font-medium">
                    <span className="text-slate-900 dark:text-slate-100">{a.parameterId}</span>
                    <span className="font-mono text-[11px] text-slate-500">
                      v{a.configurationVersion} ({a.riskPolicyVersion})
                    </span>
                  </div>
                  <div className="font-mono tabular-nums mt-0.5">
                    <span className="text-rose-600 dark:text-rose-400">{a.previousValue || '(empty)'}</span>
                    {' -> '}
                    <span className="text-emerald-600 dark:text-emerald-400">{a.newValue}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {a.authorizingOwnerId} · {new Date(a.effectiveActivationTime).toLocaleString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Owner Live Trading Authorization Gate (Gate G10) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck
              className={`w-5 h-5 mt-0.5 ${
                liveBoundValid ? 'text-amber-500' : 'text-slate-400'
              }`}
            />
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Live Real-Capital Trading Authorization (Gate G10)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl mt-0.5">
                Live execution is disabled by default and bound to the exact Live account, capital ({livePolicy.allocatedCapital} {livePolicy.baseCurrency || 'UNCONFIGURED'}), leverage (1:{livePolicy.maxPermittedLeverage}), daily loss ({livePolicy.maxDailyLossPct}%), drawdown ({livePolicy.maxDrawdownPct}%), and Config v{livePolicy.configVersion}. Any material Live policy change invalidates authorization.
              </p>
              {state.activeLiveAuthorization && (
                <div className="mt-2 text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                  Active Bound Grant: Account {state.activeLiveAuthorization.brokerAccountId} · Config v{state.activeLiveAuthorization.configVersion} · Authorized {new Date(state.activeLiveAuthorization.authorizedAt).toLocaleString()}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {liveBoundValid ? (
              <button
                type="button"
                onClick={() => handleLiveAuth(false)}
                className="px-4 py-2 text-xs font-semibold bg-rose-600 text-white rounded-lg hover:bg-rose-700"
              >
                Revoke Live Authorization
              </button>
            ) : (
              <>
                {liveAccounts.length > 0 ? (
                  <select
                    value={liveBrokerAccountId}
                    onChange={(e) => setLiveBrokerAccountId(e.target.value)}
                    className="px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
                  >
                    <option value="">Select LIVE Account...</option>
                    {liveAccounts.map((acc) => (
                      <option key={acc.broker_account_id} value={acc.broker_account_id}>
                        {acc.account_name} ({acc.broker_account_id} · {acc.currency})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={liveBrokerAccountId}
                    onChange={(e) => setLiveBrokerAccountId(e.target.value)}
                    placeholder="LIVE Broker Account ID"
                    className="w-44 px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
                  />
                )}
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
