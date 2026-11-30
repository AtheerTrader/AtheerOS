import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  BrainCircuit,
  CandlestickChart as ChartIcon,
  FileSpreadsheet,
  Globe,
  LogOut,
  Moon,
  Plug,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sun,
} from 'lucide-react';
import { apiFetch } from './lib/api';
import type { BrokerEnvironment, MarketQuote, WorkstationState } from './types/atheer';
import { AuthScreen } from './components/AuthScreen';
import { WorkstationView } from './components/WorkstationView';
import { MarketsView } from './components/MarketsView';
import { StrategiesView } from './components/StrategiesView';
import { RiskCenterView } from './components/RiskCenterView';
import { AiIntelligenceView } from './components/AiIntelligenceView';
import { OrdersAuditView } from './components/OrdersAuditView';
import { BrokerConnectionView } from './components/BrokerConnectionView';
import { DocsRepositoryView } from './components/DocsRepositoryView';

type WorkspaceTab =
  | 'workstation'
  | 'markets'
  | 'strategies'
  | 'risk'
  | 'ai'
  | 'orders'
  | 'broker'
  | 'docs';

const NAV_ITEMS: Array<{ id: WorkspaceTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'workstation', label: 'Trading Workstation', icon: ChartIcon },
  { id: 'markets', label: 'Markets & Watchlist', icon: Globe },
  { id: 'strategies', label: 'Strategies & Backtest', icon: Sliders },
  { id: 'risk', label: 'Risk Center', icon: ShieldCheck },
  { id: 'ai', label: 'AI Intelligence', icon: BrainCircuit },
  { id: 'orders', label: 'Orders & Audit', icon: FileSpreadsheet },
  { id: 'broker', label: 'Broker Connection', icon: Plug },
  { id: 'docs', label: 'Engineering Docs', icon: BookOpen },
];

export function App() {
  const [authChecked, setAuthChecked] = useState(false);
  const [requiresBootstrap, setRequiresBootstrap] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [state, setState] = useState<WorkstationState | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('workstation');
  const [selectedEpic, setSelectedEpic] = useState('GOLD');
  const [darkMode, setDarkMode] = useState(true);
  const [bannerError, setBannerError] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [darkMode]);

  useEffect(() => {
    apiFetch<{ requiresBootstrap: boolean }>('/api/v1/auth/status', null)
      .then((res) => {
        setRequiresBootstrap(res.requiresBootstrap);
        setAuthChecked(true);
      })
      .catch(() => setAuthChecked(true));
  }, []);

  const refreshState = useCallback(async () => {
    if (!token) return;
    try {
      const data = await apiFetch<WorkstationState>('/api/v1/state', token);
      setState(data);
      setBannerError(null);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Failed to load state.');
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;
    refreshState();
    const timer = setInterval(refreshState, 15000);
    return () => clearInterval(timer);
  }, [token, refreshState]);

  // Authenticated real-time WebSocket stream for Capital.com quotes
  useEffect(() => {
    if (!token) return;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/stream?token=${encodeURIComponent(
      token
    )}`;
    const ws = new WebSocket(wsUrl);

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data) as {
          type?: string;
          quote?: MarketQuote;
          quotes?: MarketQuote[];
        };
        if (msg.type === 'quote' && msg.quote) {
          const incoming = msg.quote;
          setState((prev) => {
            if (!prev) return prev;
            const filtered = prev.quotes.filter((q) => q.epic !== incoming.epic);
            return { ...prev, quotes: [...filtered, incoming] };
          });
        } else if (msg.type === 'snapshot' && msg.quotes) {
          setState((prev) => (prev ? { ...prev, quotes: msg.quotes! } : prev));
        }
      } catch {
        // ignore malformed stream frame
      }
    };

    return () => {
      ws.close();
    };
  }, [token]);

  const handleSwitchEnvironment = async (targetEnv: BrokerEnvironment) => {
    if (!token) return;
    setBannerError(null);
    try {
      await apiFetch('/api/v1/broker/environment', token, {
        method: 'POST',
        body: JSON.stringify({ environment: targetEnv }),
      });
      await refreshState();
    } catch (err) {
      setBannerError(
        err instanceof Error ? err.message : 'Environment transition blocked.'
      );
    }
  };

  const handleQuickEmergencyStop = async () => {
    if (!token) return;
    try {
      await apiFetch('/api/v1/risk/emergency-stop', token, {
        method: 'POST',
        body: JSON.stringify({
          level: 2,
          reason: 'Quick Emergency Stop triggered from Top Bar',
        }),
      });
      await refreshState();
      setActiveTab('risk');
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Emergency stop failed.');
    }
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-xs text-slate-500">
        Initializing ATHEER Trading Pro...
      </div>
    );
  }

  if (!token) {
    return (
      <AuthScreen
        requiresBootstrap={requiresBootstrap}
        onAuthenticated={(newToken) => {
          setToken(newToken);
          setRequiresBootstrap(false);
        }}
      />
    );
  }

  const activeNav = NAV_ITEMS.find((n) => n.id === activeTab);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Strict 3-Zone Top Bar */}
      <header className="h-14 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 flex items-center justify-between gap-8 shrink-0">
        <span className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
          ATHEER Trading Pro
        </span>

        <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 truncate">
          <span>Workstation</span>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-slate-900 dark:text-slate-100">
            {activeNav?.label}
          </span>
        </div>

        <button
          type="button"
          onClick={handleQuickEmergencyStop}
          className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-rose-600 text-white rounded-lg hover:bg-rose-700 transition-colors whitespace-nowrap shrink-0"
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          Emergency Stop
        </button>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Sidebar Navigation (248px) */}
        <aside className="w-62 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between shrink-0">
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="w-full flex items-center justify-between px-3 py-2 text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
            >
              <span>{darkMode ? 'Light Appearance' : 'Dark Appearance'}</span>
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => {
                setToken(null);
                setState(null);
              }}
              className="w-full flex items-center justify-between px-3 py-2 text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
            >
              <span>Lock Session</span>
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-[1360px] mx-auto space-y-6">
            {/* Workspace Context Toolbar */}
            {state && (
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-3 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    Broker: <strong className="text-slate-900 dark:text-slate-100">Capital.com</strong>
                  </span>
                  <span aria-hidden="true" className="text-slate-400">·</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    Session:{' '}
                    <strong
                      className={
                        state.diagnostics.connected
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-700 dark:text-slate-300'
                      }
                    >
                      {state.diagnostics.connected ? 'CONNECTED' : 'DISCONNECTED'}
                    </strong>
                  </span>
                  <span aria-hidden="true" className="text-slate-400">·</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    Stream: {state.diagnostics.wsConnected ? 'Live Quotes Active' : 'Standby'}
                  </span>
                </div>

                {/* Demo / Live Environment Selector */}
                <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
                  {(['DEMO', 'LIVE'] as const).map((envOption) => (
                    <button
                      key={envOption}
                      onClick={() => handleSwitchEnvironment(envOption)}
                      className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        state.environment === envOption
                          ? envOption === 'LIVE'
                            ? 'bg-rose-600 text-white'
                            : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {envOption === 'DEMO' ? 'Demo Account' : 'Live Account'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {bannerError && (
              <div className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-xl px-4 py-3">
                {bannerError}
              </div>
            )}

            {!state ? (
              <div className="py-16 text-center text-xs text-slate-500">
                Loading workstation state...
              </div>
            ) : (
              <>
                {activeTab === 'workstation' && (
                  <WorkstationView
                    token={token}
                    state={state}
                    selectedEpic={selectedEpic}
                    onSelectEpic={setSelectedEpic}
                    onRefreshState={refreshState}
                    onNavigateTab={(t) => setActiveTab(t as WorkspaceTab)}
                    darkMode={darkMode}
                  />
                )}
                {activeTab === 'markets' && (
                  <MarketsView
                    token={token}
                    state={state}
                    onSelectInstrumentForChart={(epic) => {
                      setSelectedEpic(epic);
                      setActiveTab('workstation');
                    }}
                    onRefreshState={refreshState}
                  />
                )}
                {activeTab === 'strategies' && (
                  <StrategiesView
                    token={token}
                    state={state}
                    onRefreshState={refreshState}
                  />
                )}
                {activeTab === 'risk' && (
                  <RiskCenterView
                    token={token}
                    state={state}
                    onRefreshState={refreshState}
                  />
                )}
                {activeTab === 'ai' && (
                  <AiIntelligenceView
                    token={token}
                    state={state}
                    onRefreshState={refreshState}
                  />
                )}
                {activeTab === 'orders' && <OrdersAuditView state={state} />}
                {activeTab === 'broker' && (
                  <BrokerConnectionView
                    token={token}
                    state={state}
                    onRefreshState={refreshState}
                  />
                )}
                {activeTab === 'docs' && (
                  <DocsRepositoryView token={token} darkMode={darkMode} />
                )}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;
