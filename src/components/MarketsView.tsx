import React, { useState } from 'react';
import { Search, Check, Plus } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { WorkstationState } from '../types/atheer';

interface MarketsViewProps {
  token: string;
  state: WorkstationState;
  onSelectInstrumentForChart: (epic: string) => void;
  onRefreshState: () => Promise<void>;
}

export const MarketsView: React.FC<MarketsViewProps> = ({
  token,
  state,
  onSelectInstrumentForChart,
  onRefreshState,
}) => {
  const [filter, setFilter] = useState('');
  const [brokerSearch, setBrokerSearch] = useState('');
  const [brokerResults, setBrokerResults] = useState<Array<Record<string, unknown>>>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const subscribedCount = state.instruments.filter((i) => i.subscribed === 1).length;

  const filtered = state.instruments.filter(
    (i) =>
      i.symbol.toLowerCase().includes(filter.toLowerCase()) ||
      i.name.toLowerCase().includes(filter.toLowerCase()) ||
      i.broker_epic.toLowerCase().includes(filter.toLowerCase())
  );

  const handleToggleSub = async (epic: string, current: number) => {
    setError(null);
    try {
      await apiFetch('/api/v1/instruments/subscribe', token, {
        method: 'POST',
        body: JSON.stringify({ epic, subscribed: current === 0 }),
      });
      await onRefreshState();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Subscription update failed.');
    }
  };

  const handleBrokerSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brokerSearch.trim()) return;
    setSearching(true);
    setError(null);
    try {
      const res = await apiFetch<{ markets: Array<Record<string, unknown>> }>(
        `/api/v1/markets/search?q=${encodeURIComponent(brokerSearch.trim())}`,
        token
      );
      setBrokerResults(res.markets);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Capital.com market search failed.');
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Instrument Catalog & 40-Epic Stream Manager
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Capital.com WebSocket streaming enforces a maximum of 40 active Epics ({subscribedCount} / 40 subscribed).
            </p>
          </div>
          <div className="relative w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter catalog..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
            />
          </div>
        </div>

        {error && (
          <div className="mb-4 text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="text-left py-2.5 font-medium">Symbol</th>
                <th className="text-left py-2.5 font-medium">Capital.com Epic</th>
                <th className="text-left py-2.5 font-medium">Asset Class</th>
                <th className="text-right py-2.5 font-medium">Bid</th>
                <th className="text-right py-2.5 font-medium">Ask</th>
                <th className="text-right py-2.5 font-medium">Min Size</th>
                <th className="text-right py-2.5 font-medium">Margin Rate</th>
                <th className="text-right py-2.5 font-medium">WS Stream</th>
                <th className="text-right py-2.5 font-medium">Chart</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filtered.map((inst) => {
                const quote = state.quotes.find((q) => q.epic === inst.broker_epic);
                return (
                  <tr key={inst.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {inst.symbol}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {inst.name}
                      </div>
                    </td>
                    <td className="py-2.5 font-mono text-slate-700 dark:text-slate-300">
                      {inst.broker_epic}
                    </td>
                    <td className="py-2.5 text-slate-600 dark:text-slate-400">
                      {inst.asset_class}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums">
                      {quote ? quote.bid : '—'}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums">
                      {quote ? quote.ask : '—'}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums">
                      {inst.minimum_size}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums">
                      {inst.margin_rate_pct}%
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        onClick={() => handleToggleSub(inst.broker_epic, inst.subscribed)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium border ${
                          inst.subscribed
                            ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900'
                            : 'text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {inst.subscribed ? (
                          <>
                            <Check className="w-3 h-3" /> Subscribed
                          </>
                        ) : (
                          <>
                            <Plus className="w-3 h-3" /> Subscribe
                          </>
                        )}
                      </button>
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        onClick={() => onSelectInstrumentForChart(inst.broker_epic)}
                        className="px-2.5 py-1 text-xs font-medium text-amber-600 dark:text-amber-400 hover:underline"
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live Capital.com Market Discovery */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
          Live Capital.com Market Discovery
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Query GET /api/v1/markets on the active Capital.com session to inspect live Epics and trading constraints.
        </p>

        <form onSubmit={handleBrokerSearch} className="flex gap-2 mb-4">
          <input
            type="text"
            value={brokerSearch}
            onChange={(e) => setBrokerSearch(e.target.value)}
            placeholder="Search Capital.com Epics (e.g. Gold, Oil, EURUSD)..."
            className="flex-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
          />
          <button
            type="submit"
            disabled={searching}
            className="px-4 py-2 text-xs font-semibold bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 rounded-lg whitespace-nowrap shrink-0"
          >
            {searching ? 'Searching...' : 'Search Broker'}
          </button>
        </form>

        {brokerResults.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="text-left py-2 font-medium">Epic</th>
                  <th className="text-left py-2 font-medium">Instrument Name</th>
                  <th className="text-left py-2 font-medium">Type</th>
                  <th className="text-right py-2 font-medium">Bid</th>
                  <th className="text-right py-2 font-medium">Offer</th>
                  <th className="text-left py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {brokerResults.slice(0, 15).map((m, idx) => (
                  <tr key={String(m.epic || idx)}>
                    <td className="py-2 font-mono">{String(m.epic ?? '—')}</td>
                    <td className="py-2">{String(m.instrumentName ?? '—')}</td>
                    <td className="py-2">{String(m.instrumentType ?? '—')}</td>
                    <td className="py-2 text-right font-mono tabular-nums">
                      {m.bid !== undefined ? String(m.bid) : '—'}
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums">
                      {m.offer !== undefined ? String(m.offer) : '—'}
                    </td>
                    <td className="py-2">{String(m.marketStatus ?? '—')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
