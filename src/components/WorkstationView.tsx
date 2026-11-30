import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import type {
  Candle,
  OrderSide,
  OrderType,
  RiskAssessmentResult,
  WorkstationState,
} from '../types/atheer';
import { CandlestickChart } from './CandlestickChart';

interface WorkstationViewProps {
  token: string;
  state: WorkstationState;
  selectedEpic: string;
  onSelectEpic: (epic: string) => void;
  onRefreshState: () => Promise<void>;
  onNavigateTab: (tab: string) => void;
  darkMode: boolean;
}

export const WorkstationView: React.FC<WorkstationViewProps> = ({
  token,
  state,
  selectedEpic,
  onSelectEpic,
  onRefreshState,
  onNavigateTab,
  darkMode,
}) => {
  const [resolution, setResolution] = useState<'MINUTE_5' | 'MINUTE_15' | 'HOUR' | 'HOUR_4'>('HOUR');
  const [chartMode, setChartMode] = useState<'broker' | 'sandbox'>('broker');
  const [candles, setCandles] = useState<Candle[]>([]);
  const [dataSource, setDataSource] = useState<string>('DISCONNECTED');
  const [ema20, setEma20] = useState<(number | null)[]>([]);
  const [ema50, setEma50] = useState<(number | null)[]>([]);
  const [regime, setRegime] = useState<{
    regime: string;
    rsi14: number | null;
    adx14: number | null;
    atr14: number | null;
  } | null>(null);
  const [chartLoading, setChartLoading] = useState(false);

  // Order ticket state
  const [side, setSide] = useState<OrderSide>('BUY');
  const [orderType, setOrderType] = useState<OrderType>('MARKET');
  const [requestedSize, setRequestedSize] = useState('0.1');
  const [entryPrice, setEntryPrice] = useState('');
  const [stopLoss, setStopLoss] = useState('');
  const [takeProfit, setTakeProfit] = useState('');
  const [assessment, setAssessment] = useState<RiskAssessmentResult | null>(null);
  const [ticketMsg, setTicketMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const activeAccount = state.accounts[0] ?? null;
  const activeQuote = state.quotes.find((q) => q.epic === selectedEpic) ?? null;
  const selectedInstrument = state.instruments.find((i) => i.broker_epic === selectedEpic);

  useEffect(() => {
    let active = true;
    async function loadCandles() {
      setChartLoading(true);
      try {
        const res = await apiFetch<{
          dataSource: string;
          candles: Candle[];
          indicators: {
            ema20: (number | null)[];
            ema50: (number | null)[];
          } | null;
          regime: {
            regime: string;
            rsi14: number | null;
            adx14: number | null;
            atr14: number | null;
          } | null;
        }>(
          `/api/v1/market-data/candles?epic=${encodeURIComponent(
            selectedEpic
          )}&resolution=${resolution}&mode=${chartMode}`,
          token
        );
        if (!active) return;
        setCandles(res.candles);
        setDataSource(res.dataSource);
        setEma20(res.indicators?.ema20 ?? []);
        setEma50(res.indicators?.ema50 ?? []);
        setRegime(res.regime);
      } catch {
        if (active) setDataSource('ERROR');
      } finally {
        if (active) setChartLoading(false);
      }
    }
    loadCandles();
    return () => {
      active = false;
    };
  }, [selectedEpic, resolution, chartMode, state.diagnostics.connected, token]);

  const handleEvaluateRisk = async () => {
    setTicketMsg(null);
    setAssessment(null);
    const sizeNum = Number(requestedSize);
    const slNum = Number(stopLoss);
    const tpNum = takeProfit ? Number(takeProfit) : undefined;
    const entryNum = entryPrice ? Number(entryPrice) : undefined;

    if (!Number.isFinite(sizeNum) || sizeNum <= 0) {
      setTicketMsg({ type: 'err', text: 'Enter a valid positive deal size.' });
      return;
    }
    if (!Number.isFinite(slNum) || slNum <= 0) {
      setTicketMsg({ type: 'err', text: 'A protective stop-loss price is mandatory.' });
      return;
    }

    try {
      const result = await apiFetch<RiskAssessmentResult>('/api/v1/risk/evaluate', token, {
        method: 'POST',
        body: JSON.stringify({
          accountId: activeAccount?.broker_account_id || 'UNCONNECTED',
          epic: selectedEpic,
          source: 'MANUAL',
          side,
          orderType,
          requestedSize: sizeNum,
          entryPrice: entryNum,
          stopLoss: slNum,
          takeProfit: tpNum,
        }),
      });
      setAssessment(result);
    } catch (err) {
      setTicketMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Risk evaluation failed.',
      });
    }
  };

  const handleSubmitOrder = async () => {
    if (!assessment || assessment.decision !== 'APPROVED') return;
    setSubmitting(true);
    setTicketMsg(null);
    try {
      const idempotencyKey = crypto.randomUUID();
      const res = await apiFetch<{
        orderId: string;
        status: string;
        brokerDealReference: string | null;
        brokerDealId: string | null;
        rejectionReason: string | null;
      }>('/api/v1/orders', token, {
        method: 'POST',
        body: JSON.stringify({
          tradingIntentId: assessment.tradingIntentId,
          riskAssessmentId: assessment.id,
          idempotencyKey,
        }),
      });

      if (res.status === 'FILLED' || res.status === 'ACCEPTED') {
        setTicketMsg({
          type: 'ok',
          text: `Order ${res.status} · Deal ID: ${res.brokerDealId || res.brokerDealReference}`,
        });
        setAssessment(null);
      } else {
        setTicketMsg({
          type: 'err',
          text: `Order ${res.status}: ${res.rejectionReason || 'Check OMS log for reconciliation.'}`,
        });
      }
      await onRefreshState();
    } catch (err) {
      setTicketMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Order submission failed.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleClosePosition = async (dealId: string) => {
    try {
      await apiFetch(`/api/v1/positions/${encodeURIComponent(dealId)}/close`, token, {
        method: 'POST',
      });
      await onRefreshState();
    } catch (err) {
      setTicketMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Close position failed.',
      });
    }
  };

  const handleReconcile = async () => {
    try {
      await apiFetch('/api/v1/reconciliation/run', token, { method: 'POST' });
      await onRefreshState();
    } catch (err) {
      setTicketMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Reconciliation failed.',
      });
    }
  };

  const openPositions = state.positions.filter((p) => p.status === 'OPEN');

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Account Equity</div>
          <div className="text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {activeAccount
              ? `${activeAccount.currency} ${Number(activeAccount.equity).toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`
              : 'Not Synced'}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {activeAccount ? activeAccount.account_name : 'Connect Capital.com'}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Available Funds</div>
          <div className="text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {activeAccount
              ? `${activeAccount.currency} ${Number(activeAccount.available).toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`
              : '—'}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
            Used Margin: {activeAccount ? Number(activeAccount.used_margin).toFixed(2) : '0.00'}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Unrealized P&L</div>
          <div
            className={`text-xl font-semibold font-mono tabular-nums ${
              activeAccount && Number(activeAccount.profit_loss) >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {activeAccount
              ? `${Number(activeAccount.profit_loss) >= 0 ? '+' : ''}${Number(
                  activeAccount.profit_loss
                ).toFixed(2)}`
              : '0.00'}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {openPositions.length} open positions
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
            Allocated Capital & Risk
          </div>
          <div className="text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {state.policy.baseCurrency
              ? `${state.policy.baseCurrency} ${state.policy.allocatedCapital.toLocaleString()} · ${state.policy.maxRiskPerTradePct.toFixed(1)}%`
              : `${state.policy.allocatedCapital} (Currency Unset)`}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
            Eff. Lev 1:{state.effectiveProfile?.effectiveLeverageCeiling ?? state.policy.maxPermittedLeverage} · v{state.policy.configVersion}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Safety Boundary</div>
          <div
            className={`text-base font-semibold ${
              state.policy.emergencyStopLevel === 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {state.policy.emergencyStopLevel === 0
              ? 'Nominal (Level 0)'
              : `Halted (Level ${state.policy.emergencyStopLevel})`}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Live Auth: {state.policy.liveAuthorizedByOwner ? 'Owner Approved' : 'Disabled'}
          </div>
        </div>
      </div>

      {/* Main Split: Chart + Order Ticket */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Chart & Market Context */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-4">
              <select
                value={selectedEpic}
                onChange={(e) => {
                  onSelectEpic(e.target.value);
                  setAssessment(null);
                }}
                className="px-3 py-1.5 text-sm font-semibold bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
              >
                {state.instruments.map((inst) => (
                  <option key={inst.broker_epic} value={inst.broker_epic}>
                    {inst.symbol} — {inst.name} ({inst.broker_epic})
                  </option>
                ))}
              </select>

              {activeQuote ? (
                <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                  <span className="text-slate-500 dark:text-slate-400">
                    Bid <strong className="text-slate-900 dark:text-slate-100">{activeQuote.bid}</strong>
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    Ask <strong className="text-slate-900 dark:text-slate-100">{activeQuote.ask}</strong>
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    Spread {activeQuote.spreadPct.toFixed(3)}%
                  </span>
                </div>
              ) : (
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Live quote stream inactive
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg">
                {(['MINUTE_5', 'MINUTE_15', 'HOUR', 'HOUR_4'] as const).map((tf) => (
                  <button
                    key={tf}
                    onClick={() => setResolution(tf)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      resolution === tf
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {tf === 'MINUTE_5' ? '5m' : tf === 'MINUTE_15' ? '15m' : tf === 'HOUR' ? '1H' : '4H'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Honest Data Source Disclosure */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3 text-xs">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
              <span>Data Source:</span>
              <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
                {dataSource === 'CAPITAL_COM_HISTORICAL'
                  ? 'Capital.com Authenticated Historical OHLC'
                  : dataSource === 'BENCHMARK_SANDBOX'
                  ? 'Offline Benchmark Series (Non-Live Sandbox)'
                  : 'Disconnected — Connect Capital.com'}
              </span>
              {regime && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Regime: {regime.regime}</span>
                  {regime.rsi14 !== null && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">RSI14 {regime.rsi14.toFixed(1)}</span>
                    </>
                  )}
                  {regime.atr14 !== null && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">ATR14 {regime.atr14.toFixed(2)}</span>
                    </>
                  )}
                </>
              )}
            </div>

            {!state.diagnostics.connected && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    setChartMode(chartMode === 'broker' ? 'sandbox' : 'broker')
                  }
                  className="px-2.5 py-1 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  {chartMode === 'sandbox'
                    ? 'Hide Sandbox Chart'
                    : 'Preview Indicator Sandbox'}
                </button>
              </div>
            )}
          </div>

          {chartLoading ? (
            <div className="h-[360px] flex items-center justify-center text-sm text-slate-500">
              Loading historical market series...
            </div>
          ) : candles.length > 0 ? (
            <CandlestickChart
              candles={candles}
              ema20={ema20}
              ema50={ema50}
              stopLoss={stopLoss ? Number(stopLoss) : null}
              takeProfit={takeProfit ? Number(takeProfit) : null}
              darkMode={darkMode}
            />
          ) : (
            <div className="h-[360px] flex flex-col items-center justify-center text-center px-6 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200 mb-1">
                Awaiting Capital.com Market Data Connection
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mb-4">
                ATHEER never displays fabricated prices as live broker quotes. Connect your Capital.com Demo account to stream live prices and historical candles, or preview indicator math in the labeled Benchmark Sandbox.
              </p>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => onNavigateTab('broker')}
                  className="px-4 py-2 text-xs font-semibold bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 rounded-lg hover:bg-slate-800 dark:hover:bg-amber-400 whitespace-nowrap shrink-0"
                >
                  Connect Capital.com
                </button>
                <button
                  onClick={() => setChartMode('sandbox')}
                  className="px-4 py-2 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  Load Benchmark Sandbox
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Unified Risk-Gated Order Ticket */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Unified Order Ticket
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Mandatory Risk Engine authorization before submission
              </p>
            </div>
            <span className="text-xs font-mono font-semibold text-amber-600 dark:text-amber-400">
              {state.environment}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 mb-4">
            <button
              type="button"
              onClick={() => {
                setSide('BUY');
                setAssessment(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                side === 'BUY'
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-transparent text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              Buy / Long
            </button>
            <button
              type="button"
              onClick={() => {
                setSide('SELL');
                setAssessment(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                side === 'SELL'
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-transparent text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              <TrendingDown className="w-3.5 h-3.5" />
              Sell / Short
            </button>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Order Type
                </label>
                <select
                  value={orderType}
                  onChange={(e) => {
                    setOrderType(e.target.value as OrderType);
                    setAssessment(null);
                  }}
                  className="w-full px-2.5 py-2 text-xs font-medium bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
                >
                  <option value="MARKET">Market</option>
                  <option value="LIMIT">Limit</option>
                  <option value="STOP">Stop</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Size (Min {selectedInstrument?.minimum_size ?? '0.1'})
                </label>
                <input
                  type="number"
                  step={selectedInstrument?.size_increment ?? '0.1'}
                  value={requestedSize}
                  onChange={(e) => {
                    setRequestedSize(e.target.value);
                    setAssessment(null);
                  }}
                  className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
                />
              </div>
            </div>

            {orderType !== 'MARKET' && (
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Limit / Stop Entry Level
                </label>
                <input
                  type="number"
                  step="any"
                  value={entryPrice}
                  onChange={(e) => {
                    setEntryPrice(e.target.value);
                    setAssessment(null);
                  }}
                  placeholder="Target trigger price"
                  className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Stop-Loss (Required)
                </label>
                <input
                  type="number"
                  step="any"
                  value={stopLoss}
                  onChange={(e) => {
                    setStopLoss(e.target.value);
                    setAssessment(null);
                  }}
                  placeholder="Protective SL"
                  className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Take-Profit (Optional)
                </label>
                <input
                  type="number"
                  step="any"
                  value={takeProfit}
                  onChange={(e) => {
                    setTakeProfit(e.target.value);
                    setAssessment(null);
                  }}
                  placeholder="Target TP"
                  className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleEvaluateRisk}
              className="w-full py-2 px-4 text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg transition-colors"
            >
              Evaluate via Risk Engine
            </button>

            {assessment && (
              <div
                className={`p-3 rounded-lg border text-xs space-y-2 ${
                  assessment.decision === 'APPROVED'
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900'
                    : 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900'
                }`}
              >
                <div className="flex items-center justify-between font-semibold">
                  <span className="flex items-center gap-1.5">
                    {assessment.decision === 'APPROVED' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                    )}
                    Risk Decision: {assessment.decision} (v{assessment.configVersion})
                  </span>
                  <span className="font-mono tabular-nums">
                    Max: {assessment.recommendedMaxSize} · 1:{assessment.effectiveLeverageCeiling}
                  </span>
                </div>
                <div className="space-y-1 max-h-36 overflow-y-auto">
                  {assessment.checks.map((c) => (
                    <div
                      key={c.rule}
                      className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300"
                    >
                      <span className={c.passed ? '' : 'text-rose-600 dark:text-rose-400 font-medium'}>
                        {c.rule}
                      </span>
                      <span className="font-mono tabular-nums">{c.actual}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={!assessment || assessment.decision !== 'APPROVED' || submitting}
              onClick={handleSubmitOrder}
              className="w-full py-2.5 px-4 text-xs font-semibold bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 rounded-lg hover:bg-slate-800 dark:hover:bg-amber-400 disabled:opacity-40 transition-colors"
            >
              {submitting
                ? 'Submitting to Capital.com...'
                : `Submit ${state.environment} Order`}
            </button>

            {ticketMsg && (
              <div
                className={`text-xs px-3 py-2 rounded-lg border ${
                  ticketMsg.type === 'ok'
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300'
                }`}
              >
                {ticketMsg.text}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Open Positions & Broker Reconciliation */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Open Positions ({state.environment})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Synchronized with Capital.com deal identifiers
            </p>
          </div>
          <button
            onClick={handleReconcile}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reconcile with Broker
          </button>
        </div>

        {openPositions.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
            No open positions in the {state.environment} environment.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="text-left py-2 font-medium">Instrument</th>
                  <th className="text-left py-2 font-medium">Side</th>
                  <th className="text-right py-2 font-medium">Size</th>
                  <th className="text-right py-2 font-medium">Entry</th>
                  <th className="text-right py-2 font-medium">Current</th>
                  <th className="text-right py-2 font-medium">Stop-Loss</th>
                  <th className="text-right py-2 font-medium">Take-Profit</th>
                  <th className="text-right py-2 font-medium">Unrealized P&L</th>
                  <th className="text-right py-2 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {openPositions.map((pos) => (
                  <tr key={pos.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 font-medium text-slate-900 dark:text-slate-100">
                      {pos.epic}
                    </td>
                    <td
                      className={`py-2.5 font-semibold ${
                        pos.side === 'BUY'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {pos.side}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums">{pos.quantity}</td>
                    <td className="py-2.5 text-right font-mono tabular-nums">{pos.entry_price}</td>
                    <td className="py-2.5 text-right font-mono tabular-nums">
                      {pos.current_price ?? '—'}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums">
                      {pos.stop_loss ?? '—'}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums">
                      {pos.take_profit ?? '—'}
                    </td>
                    <td
                      className={`py-2.5 text-right font-mono tabular-nums font-medium ${
                        Number(pos.unrealized_pnl) >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {Number(pos.unrealized_pnl).toFixed(2)}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        onClick={() => handleClosePosition(pos.broker_deal_id)}
                        className="px-2.5 py-1 text-xs font-medium text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900 rounded hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        Close
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {state.policy.emergencyStopLevel > 0 && (
        <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900">
          <div className="flex items-center gap-3 text-xs text-rose-700 dark:text-rose-300">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <span>
              Emergency Stop Level {state.policy.emergencyStopLevel} is currently active. New strategy or order submissions are suspended.
            </span>
          </div>
          <button
            onClick={() => onNavigateTab('risk')}
            className="px-3 py-1.5 text-xs font-semibold bg-rose-600 text-white rounded-lg whitespace-nowrap shrink-0"
          >
            Manage in Risk Center
          </button>
        </div>
      )}
    </div>
  );
};
