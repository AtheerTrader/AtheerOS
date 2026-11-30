import React, { useState } from 'react';
import { Search } from 'lucide-react';
import type { WorkstationState } from '../types/atheer';

interface OrdersAuditViewProps {
  state: WorkstationState;
}

export const OrdersAuditView: React.FC<OrdersAuditViewProps> = ({ state }) => {
  const [subTab, setSubTab] = useState<'orders' | 'audit'>('orders');
  const [query, setQuery] = useState('');

  const filteredAudit = state.auditEvents.filter(
    (e) =>
      e.action.toLowerCase().includes(query.toLowerCase()) ||
      e.entity_type.toLowerCase().includes(query.toLowerCase()) ||
      e.actor.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg">
          <button
            onClick={() => setSubTab('orders')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${
              subTab === 'orders'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            OMS Orders ({state.orders.length})
          </button>
          <button
            onClick={() => setSubTab('audit')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${
              subTab === 'audit'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Append-Only Audit Ledger ({state.auditEvents.length})
          </button>
        </div>

        {subTab === 'audit' && (
          <div className="relative w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter audit actions..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
            />
          </div>
        )}
      </div>

      {subTab === 'orders' ? (
        state.orders.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
            No orders submitted in the {state.environment} environment.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="text-left py-2 font-medium">Timestamp</th>
                  <th className="text-left py-2 font-medium">Epic</th>
                  <th className="text-left py-2 font-medium">Side / Type</th>
                  <th className="text-right py-2 font-medium">Size</th>
                  <th className="text-right py-2 font-medium">SL / TP</th>
                  <th className="text-left py-2 font-medium">Status</th>
                  <th className="text-left py-2 font-medium">Deal Reference / ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {state.orders.map((ord) => (
                  <tr key={ord.id}>
                    <td className="py-2.5 font-mono tabular-nums text-slate-500">
                      {new Date(ord.submitted_at).toLocaleString()}
                    </td>
                    <td className="py-2.5 font-semibold">{ord.epic}</td>
                    <td className="py-2.5">
                      {ord.side} · {ord.order_type}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums">{ord.quantity}</td>
                    <td className="py-2.5 text-right font-mono tabular-nums">
                      {ord.stop_loss} / {ord.take_profit ?? '—'}
                    </td>
                    <td className="py-2.5 font-semibold">{ord.status}</td>
                    <td className="py-2.5 font-mono text-[11px] text-slate-500">
                      {ord.broker_deal_id || ord.broker_deal_reference || ord.rejection_reason || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="text-left py-2 font-medium">Timestamp</th>
                <th className="text-left py-2 font-medium">Actor</th>
                <th className="text-left py-2 font-medium">Action</th>
                <th className="text-left py-2 font-medium">Environment</th>
                <th className="text-left py-2 font-medium">Result</th>
                <th className="text-left py-2 font-medium">Metadata</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filteredAudit.map((ev) => (
                <tr key={ev.id}>
                  <td className="py-2 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                    {new Date(ev.created_at).toLocaleString()}
                  </td>
                  <td className="py-2 font-medium">{ev.actor}</td>
                  <td className="py-2 font-mono">{ev.action}</td>
                  <td className="py-2">{ev.environment}</td>
                  <td className="py-2 font-semibold">{ev.result}</td>
                  <td className="py-2 font-mono text-[11px] text-slate-500 max-w-md truncate">
                    {ev.metadata_json}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
