import React, { useState } from 'react';
import { Play, SlidersHorizontal } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { BacktestResult, WorkstationState } from '../types/atheer';

interface StrategiesViewProps {
  token: string;
  state: WorkstationState;
  onRefreshState: () => Promise<void>;
}

export const StrategiesView: React.FC<StrategiesViewProps> = ({
  token,
  state,
  onRefreshState,
}) => {
  const [selectedStrategyId, setSelectedStrategyId] = useState(
    state.strategies[0]?.id ?? 'strat-ema-adx-trend'
  );
  const [epic, setEpic] = useState('GOLD');
  const [initialEquity, setInitialEquity] = useState('10000');
  const [riskPct, setRiskPct] = useState('1.0');
  const [spreadPts, setSpreadPts] = useState('0.35');
  const [useBrokerHistory, setUseBrokerHistory] = useState(false);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<BacktestResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleToggleStrategy = async (id: string, enabled: boolean) => {
    setError(null);
    try {
      await apiFetch(`/api/v1/strategies/${encodeURIComponent(id)}`, token, {
        method: 'PUT',
        body: JSON.stringify({ enabled: !enabled }),
      });
      await onRefreshState();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update strategy.');
    }
  };

  const handleChangeMode = async (id: string, mode: 'ADVISORY' | 'AUTO_DEMO') => {
    setError(null);
    try {
      await apiFetch(`/api/v1/strategies/${encodeURIComponent(id)}`, token, {
        method: 'PUT',
        body: JSON.stringify({ mode }),
      });
      await onRefreshState();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update strategy mode.');
    }
  };

  const handleRunBacktest = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunning(true);
    setError(null);
    try {
      const data = await apiFetch<BacktestResult>('/api/v1/backtests/run', token, {
        method: 'POST',
        body: JSON.stringify({
          strategyId: selectedStrategyId,
          epic,
          initialEquity: Number(initialEquity) || 10000,
          riskPerTradePct: Number(riskPct) || 1.0,
          spreadPoints: Number(spreadPts) || 0.35,
          useBrokerHistory,
        }),
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Backtest execution failed.');
    } finally {
      setRunning(false);
    }
  };

  const renderEquitySvg = (curve: Array<{ time: string; equity: number }>) => {
    if (curve.length < 2) return null;
    const width = 680;
    const height = 160;
    const vals = curve.map((c) => c.equity);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const range = max - min || 1;
    const points = curve
      .map((c, idx) => {
        const x = (idx / (curve.length - 1)) * width;
        const y = height - ((c.equity - min) / range) * (height - 20) - 10;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

    return (
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-40 overflow-visible">
        <polyline
          fill="none"
          stroke="#f59e0b"
          strokeWidth="2"
          points={points}
        />
      </svg>
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Algorithmic Strategy Registry
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              All strategies generate structured TradingIntents evaluated by the Centralized Risk Engine.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {state.strategies.map((s) => (
            <div
              key={s.id}
              className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {s.name}
                    </h3>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {s.family} · v{s.version} · {s.timeframe}
                    </div>
                  </div>
                </div>

                <div className="text-xs text-slate-600 dark:text-slate-300 mt-3 space-y-1">
                  <div>
                    Instruments: <span className="font-mono">{s.epics.join(', ')}</span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {Object.entries(s.params)
                      .map(([k, v]) => `${k}=${v}`)
                      .join(' · ')}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <select
                  value={s.mode}
                  onChange={(e) =>
                    handleChangeMode(s.id, e.target.value as 'ADVISORY' | 'AUTO_DEMO')
                  }
                  className="px-2 py-1 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded"
                >
                  <option value="ADVISORY">Advisory Only</option>
                  <option value="AUTO_DEMO">Auto (Demo Only)</option>
                </select>

                <button
                  onClick={() => handleToggleStrategy(s.id, s.enabled)}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                    s.enabled
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {s.enabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Backtesting Lab */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-1">
          <SlidersHorizontal className="w-4 h-4 text-amber-500" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Historical Strategy Backtesting Engine
          </h3>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Evaluates deterministic entry/exit rules with transaction spread and per-trade risk sizing. Backtest results are historical simulations and do not guarantee future performance.
        </p>

        <form onSubmit={handleRunBacktest} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 mb-5">
          <div className="lg:col-span-2">
            <label className="block text-xs text-slate-500 mb-1">Strategy</label>
            <select
              value={selectedStrategyId}
              onChange={(e) => setSelectedStrategyId(e.target.value)}
              className="w-full px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
            >
              {state.strategies.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-500 mb-1">Instrument</label>
            <select
              value={epic}
              onChange={(e) => setEpic(e.target.value)}
              className="w-full px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
            >
              {state.instruments.map((i) => (
                <option key={i.broker_epic} value={i.broker_epic}>
                  {i.symbol} ({i.broker_epic})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-500 mb-1">Initial Equity ($)</label>
            <input
              type="number"
              value={initialEquity}
              onChange={(e) => setInitialEquity(e.target.value)}
              className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-500 mb-1">Risk / Trade (%)</label>
            <input
              type="number"
              step="0.1"
              value={riskPct}
              onChange={(e) => setRiskPct(e.target.value)}
              className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={running}
              className="w-full flex items-center justify-center gap-1.5 py-2 px-4 text-xs font-semibold bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 rounded-lg hover:bg-slate-800 dark:hover:bg-amber-400"
            >
              <Play className="w-3.5 h-3.5" />
              {running ? 'Running...' : 'Run Backtest'}
            </button>
          </div>
        </form>

        <div className="flex items-center gap-4 mb-5 text-xs">
          <label className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={useBrokerHistory}
              onChange={(e) => setUseBrokerHistory(e.target.checked)}
              disabled={!state.diagnostics.connected}
            />
            Use Capital.com Historical Prices (requires active broker session)
          </label>
          <div className="flex items-center gap-2 text-slate-500">
            <span>Spread Assumption (pts):</span>
            <input
              type="number"
              step="0.05"
              value={spreadPts}
              onChange={(e) => setSpreadPts(e.target.value)}
              className="w-20 px-2 py-1 text-xs font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded"
            />
          </div>
        </div>

        {result && (
          <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>
                Source: <strong className="text-slate-800 dark:text-slate-200">{result.dataSourceLabel}</strong> · {result.barsEvaluated} bars
              </span>
              <span className="font-mono tabular-nums">
                Final Equity: ${result.finalEquity.toLocaleString()}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] text-slate-500">Net Return</div>
                <div
                  className={`text-base font-semibold font-mono tabular-nums ${
                    result.totalReturnPct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {result.totalReturnPct >= 0 ? '+' : ''}
                  {result.totalReturnPct}%
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] text-slate-500">Total Trades</div>
                <div className="text-base font-semibold font-mono tabular-nums">
                  {result.totalTrades}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] text-slate-500">Win Rate</div>
                <div className="text-base font-semibold font-mono tabular-nums">
                  {result.winRatePct}%
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] text-slate-500">Profit Factor</div>
                <div className="text-base font-semibold font-mono tabular-nums">
                  {result.profitFactor}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] text-slate-500">Max Drawdown</div>
                <div className="text-base font-semibold font-mono tabular-nums text-rose-600 dark:text-rose-400">
                  -{result.maxDrawdownPct}%
                </div>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 mb-2">Simulated Equity Curve</div>
              {renderEquitySvg(result.equityCurve)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
