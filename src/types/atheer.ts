export type BrokerEnvironment = 'DEMO' | 'LIVE';
export type OrderSide = 'BUY' | 'SELL';
export type OrderType = 'MARKET' | 'LIMIT' | 'STOP';
export type EmergencyStopLevel = 0 | 1 | 2 | 3 | 4 | 5;

export interface BrokerDiagnostics {
  environment: BrokerEnvironment;
  restBaseUrl: string;
  wsEndpoint: string;
  connected: boolean;
  wsConnected: boolean;
  hasEnvCredentials: { DEMO: boolean; LIVE: boolean };
  hasSessionCredentials: { DEMO: boolean; LIVE: boolean };
  currentAccountId: string | null;
  connectedAt: string | null;
  lastPingAt: string | null;
  subscribedEpicsCount: number;
  maxSubscriptions: number;
  demoHourlyOrderCount: number;
  demoHourlyOrderLimit: number;
  lastError: string | null;
}

export interface RiskPolicy {
  id: string;
  version: string;
  maxRiskPerTradePct: number;
  maxDailyLossPct: number;
  maxDrawdownPct: number;
  maxMarginUtilizationPct: number;
  maxInstrumentExposurePct: number;
  maxConcurrentPositions: number;
  minRewardRiskRatio: number;
  maxSpreadPct: number;
  maxDataAgeMs: number;
  allowLiveExecution: boolean;
  liveAuthorizedByOwner: boolean;
  emergencyStopLevel: EmergencyStopLevel;
  updatedAt: string;
}

export interface TradingAccountRow {
  id: string;
  broker_account_id: string;
  environment: BrokerEnvironment;
  account_name: string;
  currency: string;
  balance: string;
  available: string;
  equity: string;
  profit_loss: string;
  used_margin: string;
  preferred: number;
  last_synced_at: string;
}

export interface InstrumentRow {
  id: string;
  broker_code: string;
  broker_epic: string;
  symbol: string;
  name: string;
  asset_class: string;
  quote_currency: string;
  minimum_size: string;
  size_increment: string;
  leverage_factor: string;
  margin_rate_pct: string;
  min_stop_distance_pct: string;
  market_status: string;
  subscribed: number;
  updated_at: string;
}

export interface MarketQuote {
  epic: string;
  symbol: string;
  bid: number;
  ask: number;
  mid: number;
  spread: number;
  spreadPct: number;
  brokerTimestamp: string;
  receivedAt: string;
  source: 'CAPITAL_COM_WS' | 'CAPITAL_COM_REST';
  stale: boolean;
}

export interface Candle {
  timestamp: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface StrategyConfig {
  id: string;
  name: string;
  family: 'TREND_FOLLOWING' | 'BREAKOUT' | 'MEAN_REVERSION';
  version: string;
  epics: string[];
  timeframe: 'MINUTE_5' | 'MINUTE_15' | 'HOUR' | 'HOUR_4';
  enabled: boolean;
  mode: 'ADVISORY' | 'AUTO_DEMO';
  params: Record<string, number>;
  updatedAt: string;
}

export interface RiskCheckDetail {
  rule: string;
  passed: boolean;
  actual: string;
  limit: string;
  message: string;
}

export interface RiskAssessmentResult {
  id: string;
  tradingIntentId: string;
  accountId: string;
  environment: BrokerEnvironment;
  policyVersion: string;
  decision: 'APPROVED' | 'REJECTED';
  requestedSize: number;
  recommendedMaxSize: number;
  calculatedRiskAmount: number;
  calculatedRiskPct: number;
  rewardRiskRatio: number | null;
  projectedMarginUtilizationPct: number;
  checks: RiskCheckDetail[];
  reasons: string[];
  expiresAt: string;
  createdAt: string;
}

export interface OrderRow {
  id: string;
  client_order_id: string;
  trading_intent_id: string;
  risk_assessment_id: string;
  account_id: string;
  environment: BrokerEnvironment;
  epic: string;
  side: OrderSide;
  order_type: OrderType;
  quantity: string;
  requested_price: string | null;
  stop_loss: string;
  take_profit: string | null;
  status: string;
  broker_deal_reference: string | null;
  broker_deal_id: string | null;
  execution_price: string | null;
  rejection_reason: string | null;
  submitted_at: string;
  confirmed_at: string | null;
}

export interface PositionRow {
  id: string;
  account_id: string;
  environment: BrokerEnvironment;
  epic: string;
  broker_deal_id: string;
  side: OrderSide;
  quantity: string;
  entry_price: string;
  current_price: string | null;
  stop_loss: string | null;
  take_profit: string | null;
  unrealized_pnl: string;
  realized_pnl: string | null;
  status: string;
  opened_at: string;
  closed_at: string | null;
}

export interface AuditEventRow {
  id: string;
  actor: string;
  action: string;
  entity_type: string;
  entity_id: string;
  environment: string;
  correlation_id: string;
  result: string;
  metadata_json: string;
  created_at: string;
}

export interface AiAnalysisRow {
  id: string;
  epic: string;
  environment: string;
  regime: string;
  bias: string;
  confidence_label: string;
  summary: string;
  scenarios_json: string;
  risk_warnings_json: string;
  model_name: string;
  advisory_only: number;
  created_at: string;
}

export interface WorkstationState {
  environment: BrokerEnvironment;
  diagnostics: BrokerDiagnostics;
  policy: RiskPolicy;
  connections: Array<Record<string, unknown>>;
  accounts: TradingAccountRow[];
  instruments: InstrumentRow[];
  quotes: MarketQuote[];
  strategies: StrategyConfig[];
  orders: OrderRow[];
  positions: PositionRow[];
  riskAssessments: Array<Record<string, unknown>>;
  auditEvents: AuditEventRow[];
  aiAnalyses: AiAnalysisRow[];
}

export interface BacktestResult {
  strategyId: string;
  epic: string;
  dataSourceLabel: string;
  barsEvaluated: number;
  initialEquity: number;
  finalEquity: number;
  totalReturnPct: number;
  totalTrades: number;
  winRatePct: number;
  profitFactor: number;
  maxDrawdownPct: number;
  equityCurve: Array<{ time: string; equity: number }>;
  trades: Array<{
    entryTime: string;
    exitTime: string;
    side: OrderSide;
    entryPrice: number;
    exitPrice: number;
    size: number;
    pnl: number;
    exitReason: string;
  }>;
}
