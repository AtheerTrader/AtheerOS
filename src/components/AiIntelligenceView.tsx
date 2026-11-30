import React, { useState } from 'react';
import { BrainCircuit } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { WorkstationState } from '../types/atheer';

interface AiIntelligenceViewProps {
  token: string;
  state: WorkstationState;
  onRefreshState: () => Promise<void>;
}

export const AiIntelligenceView: React.FC<AiIntelligenceViewProps> = ({
  token,
  state,
  onRefreshState,
}) => {
  const [epic, setEpic] = useState('GOLD');
  const [useBenchmark, setUseBenchmark] = useState(!state.diagnostics.connected);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = async () => {
    setLoading(true);
    setError(null);
    try {
      await apiFetch('/api/v1/ai/analyze', token, {
        method: 'POST',
        body: JSON.stringify({
          epic,
          useBenchmarkWhenDisconnected: useBenchmark,
        }),
      });
      await onRefreshState();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI analysis request failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-start gap-3">
            <BrainCircuit className="w-5 h-5 text-amber-500 mt-0.5" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                AI Intelligence & Market Context Center
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Advisory-only market regime and scenario synthesis. AI has zero execution authority and cannot bypass the Risk Engine.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={epic}
              onChange={(e) => setEpic(e.target.value)}
              className="px-3 py-2 text-xs font-medium bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
            >
              {state.instruments.map((i) => (
                <option key={i.broker_epic} value={i.broker_epic}>
                  {i.symbol} ({i.broker_epic})
                </option>
              ))}
            </select>

            <button
              onClick={handleAnalyze}
              disabled={loading}
              className="px-4 py-2 text-xs font-semibold bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 rounded-lg hover:bg-slate-800 dark:hover:bg-amber-400 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {loading ? 'Analyzing Context...' : 'Run Scenario Analysis'}
            </button>
          </div>
        </div>

        {!state.diagnostics.connected && (
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 mb-4">
            <input
              type="checkbox"
              checked={useBenchmark}
              onChange={(e) => setUseBenchmark(e.target.checked)}
            />
            Use Offline Benchmark Series when Capital.com is disconnected (non-live testing)
          </label>
        )}

        {error && (
          <div className="mb-4 text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        {state.aiAnalyses.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
            No AI scenario analyses recorded for the {state.environment} environment yet.
          </div>
        ) : (
          <div className="space-y-4">
            {state.aiAnalyses.map((item) => {
              const scenarios = JSON.parse(item.scenarios_json) as Array<{
                title: string;
                condition: string;
                implication: string;
              }>;
              const warnings = JSON.parse(item.risk_warnings_json) as string[];
              return (
                <div
                  key={item.id}
                  className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
                      <span>{item.epic}</span>
                      <span aria-hidden="true">·</span>
                      <span>Regime: {item.regime}</span>
                      <span aria-hidden="true">·</span>
                      <span>Bias: {item.bias}</span>
                      <span aria-hidden="true">·</span>
                      <span>Confidence: {item.confidence_label}</span>
                    </div>
                    <div className="text-slate-500 dark:text-slate-400 font-mono">
                      Advisory Only · {item.model_name} · {new Date(item.created_at).toLocaleString()}
                    </div>
                  </div>

                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {item.summary}
                  </p>

                  {scenarios.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                      {scenarios.map((sc, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-1"
                        >
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            {sc.title}
                          </div>
                          <div className="text-slate-600 dark:text-slate-400">
                            Condition: {sc.condition}
                          </div>
                          <div className="text-slate-700 dark:text-slate-300">
                            Implication: {sc.implication}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {warnings.length > 0 && (
                    <div className="text-xs text-amber-700 dark:text-amber-400 pt-1">
                      Risk Warnings: {warnings.join(' · ')}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
