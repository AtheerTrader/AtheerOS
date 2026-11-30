export type BrokerEnvironment = 'DEMO' | 'LIVE';
export type OrderSide = 'BUY' | 'SELL';
export type OrderType = 'MARKET' | 'LIMIT' | 'STOP';
export type EmergencyStopLevel = 0 | 1 | 2 | 3 | 4 | 5;
export type DailyLossBasis = 'START_OF_DAY_EQUITY' | 'ALLOCATED_CAPITAL';
export type DrawdownScope = 'ACCOUNT_WIDE' | 'STRATEGY_GROUP';
export type BreachAction =
  | 'BLOCK_NEW_ORDERS'
  | 'REDUCE_EXPOSURE'
  | 'CLOSE_POSITIONS'
  | 'ACTIVATE_EMERGENCY_STOP';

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

export interface RiskPolicyInput {
  allocatedCapital: number;
  baseCurrency: string;
  maxPermittedLeverage: number;
  maxRiskPerTradePct: number;
  maxDailyLossPct: number;
  maxDrawdownPct: number;
  maxMarginUtilizationPct: number;
  maxInstrumentExposurePct: number;
  maxConcurrentPositions: number;
  minRewardRiskRatio: number;
  maxSpreadPct: number;
  maxDataAgeMs: number;
  dailyLossBasis: DailyLossBasis;
  dailyResetTimezone: string;
  dailyResetHour: number;
  drawdownScope: DrawdownScope;
  breachAction: BreachAction;
  policyReviewRequired: boolean;
}

export interface RiskPolicy extends RiskPolicyInput {
  id: string;
  environment: BrokerEnvironment;
  version: string;
  configVersion: number;
  explicitOwnerAuthorizationRequired: boolean;
  allowLiveExecution: boolean;
  liveAuthorizedByOwner: boolean;
  emergencyStopLevel: EmergencyStopLevel;
  updatedAt: string;
}

export interface RiskScopeOverride {
  id: string;
  environment: BrokerEnvironment;
  scopeType: 'INSTRUMENT' | 'STRATEGY';
  scopeKey: string;
  maxRiskPerTradePct: number | null;
  maxLeverage: number | null;
  maxExposurePct: number | null;
  maxDrawdownPct: number | null;
  enabled: boolean;
  updatedAt: string;
}

export interface PortfolioSnapshot {
  id: string;
  accountId: string;
  environment: BrokerEnvironment;
  currency: string;
  valuationBasis: DailyLossBasis;
  dayKey: string;
  dayStartEquity: number;
  dayStartBalance: number;
  netExternalCashflow: number;
  highWatermarkEquity: number;
  currentEquity: number;
  realizedPnlToday: number;
  unrealizedPnl: number;
  feesAndFinancingToday: number;
  updatedAt: string;
}

export interface RiskPolicyImpactAssessment {
  openPositionsCount: number;
  pendingOrdersCount: number;
  currentMarginUtilizationPct: number;
  projectedBreachesOnCurrentExposure: string[];
  materialChangeDetected: boolean;
  invalidatesLiveAuthorization: boolean;
  warnings: string[];
}

export interface RiskPolicyProposal {
  id: string;
  environment: BrokerEnvironment;
  baseConfigVersion: number;
  proposedPolicy: RiskPolicyInput;
  impact: RiskPolicyImpactAssessment;
  reason: string;
  status: 'PENDING_CONFIRMATION' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED';
  sourceVersionId: string | null;
  createdAt: string;
  confirmedAt: string | null;
}

export interface RiskPolicyVersionRecord {
  id: string;
  environment: BrokerEnvironment;
  configVersion: number;
  policyVersion: string;
  policy: RiskPolicy;
  changeSummary: string;
  impact: RiskPolicyImpactAssessment | null;
  previousVersionId: string | null;
  approvedBy: string;
  approvalEventId: string;
  effectiveAt: string;
  createdAt: string;
}

export interface RiskConfigAuditRecord {
  id: string;
  environment: BrokerEnvironment;
  parameterId: string;
  previousValue: string;
  newValue: string;
  configurationVersion: number;
  riskPolicyVersion: string;
  authorizingOwnerId: string;
  approvalEventId: string;
  effectiveActivationTime: string;
  impactAssessmentJson: string;
  createdAt: string;
}

export interface LiveAuthorizationRecord {
  id: string;
  environment: 'LIVE';
  brokerAccountId: string;
  allocatedCapital: number;
  maxPermittedLeverage: number;
  maxDailyLossPct: number;
  maxDrawdownPct: number;
  policyVersion: string;
  configVersion: number;
  authorizedBy: string;
  status: 'ACTIVE' | 'REVOKED' | 'INVALIDATED_BY_CHANGE';
  invalidationReason: string | null;
  authorizedAt: string;
  revokedAt: string | null;
}

export interface ConstraintTierEntry {
  tier:
    | 'OWNER_CONFIGURABLE'
    | 'MANDATORY_PLATFORM_SAFETY'
    | 'BROKER_IMPOSED'
    | 'REGULATORY_RESTRICTION'
    | 'OPERATIONAL_EMERGENCY';
  label: string;
  maxLeverage: number | null;
  maxRiskPerTradePct: number | null;
  maxMarginUtilizationPct: number | null;
  maxExposurePct: number | null;
  notes: string;
}

export interface EffectiveRiskProfile {
  environment: BrokerEnvironment;
  epic: string | null;
  strategyId: string | null;
  allocatedCapital: number;
  baseCurrency: string;
  effectiveLeverageCeiling: number;
  effectiveRiskPerTradePct: number;
  effectiveDailyLossPct: number;
  effectiveDrawdownPct: number;
  effectiveMarginUtilizationPct: number;
  effectiveInstrumentExposurePct: number;
  effectiveConcurrentPositions: number;
  regulatoryMaxLeverage: number | null;
  brokerMaxLeverage: number | null;
  emergencyStopLevel: EmergencyStopLevel;
  liveExecutionAuthorized: boolean;
  tiers: ConstraintTierEntry[];
}

export interface NotificationRow {
  id: string;
  environment: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  category: string;
  title: string;
  message: string;
  metadata_json: string;
  read: number;
  created_at: string;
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
  configVersion: number;
  decision: 'APPROVED' | 'REJECTED';
  requestedSize: number;
  recommendedMaxSize: number;
  calculatedRiskAmount: number;
  calculatedRiskPct: number;
  rewardRiskRatio: number | null;
  projectedMarginUtilizationPct: number;
  effectiveLeverageCeiling: number;
  checks: RiskCheckDetail[];
  reasons: string[];
  breachDetected: boolean;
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
  policy_version?: string | null;
  config_version?: number | null;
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
  policies: Record<BrokerEnvironment, RiskPolicy>;
  effectiveProfile: EffectiveRiskProfile;
  policyVersions: Record<BrokerEnvironment, RiskPolicyVersionRecord[]>;
  configAuditTrail: Record<BrokerEnvironment, RiskConfigAuditRecord[]>;
  pendingProposals: RiskPolicyProposal[];
  scopeOverrides: Record<BrokerEnvironment, RiskScopeOverride[]>;
  activeLiveAuthorization: LiveAuthorizationRecord | null;
  portfolioSnapshots: PortfolioSnapshot[];
  notifications: NotificationRow[];
  connections: Array<Record<string, unknown>>;
  accounts: TradingAccountRow[];
  allAccounts: TradingAccountRow[];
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
