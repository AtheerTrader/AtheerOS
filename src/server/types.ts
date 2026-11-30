export type BrokerEnvironment = 'DEMO' | 'LIVE';

export type OrderSide = 'BUY' | 'SELL';
export type OrderType = 'MARKET' | 'LIMIT' | 'STOP';

export type OrderStatus =
  | 'CREATED'
  | 'RISK_PENDING'
  | 'RISK_REJECTED'
  | 'RISK_APPROVED'
  | 'SUBMISSION_PENDING'
  | 'SUBMITTED'
  | 'SUBMISSION_UNKNOWN'
  | 'ACCEPTED'
  | 'PARTIALLY_FILLED'
  | 'FILLED'
  | 'CANCELLED'
  | 'REJECTED'
  | 'RECONCILING'
  | 'MANUAL_REVIEW';

export type PositionStatus =
  | 'OPENING'
  | 'OPEN'
  | 'OPENING_UNKNOWN'
  | 'MODIFYING'
  | 'MODIFY_UNKNOWN'
  | 'CLOSING'
  | 'CLOSED'
  | 'CLOSE_UNKNOWN'
  | 'MANUAL_REVIEW';

export type EmergencyStopLevel = 0 | 1 | 2 | 3 | 4 | 5;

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

export interface InstrumentSpec {
  id: string;
  brokerCode: 'CAPITAL_COM';
  brokerEpic: string;
  symbol: string;
  name: string;
  assetClass: 'PRECIOUS_METALS' | 'ENERGY' | 'INDICES' | 'FOREX' | 'COMMODITIES';
  quoteCurrency: string;
  minimumSize: number;
  sizeIncrement: number;
  leverageFactor: number;
  marginRatePct: number;
  minStopDistancePct: number;
  marketStatus: 'TRADEABLE' | 'CLOSED' | 'EDITS_ONLY' | 'UNKNOWN';
  subscribed: boolean;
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

export interface TradingIntentInput {
  accountId: string;
  environment: BrokerEnvironment;
  epic: string;
  strategyId?: string | null;
  source: 'MANUAL' | 'STRATEGY' | 'AI_ASSISTED';
  side: OrderSide;
  orderType: OrderType;
  requestedSize: number;
  entryPrice?: number;
  stopLoss: number;
  takeProfit?: number;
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

export interface BrokerAccountSummary {
  accountId: string;
  accountName: string;
  accountType: string;
  currency: string;
  balance: number;
  deposit: number;
  profitLoss: number;
  available: number;
  equity: number;
  usedMargin: number;
  marginUtilizationPct: number;
  environment: BrokerEnvironment;
  preferred: boolean;
  lastSyncedAt: string;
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

export interface AuditEventRecord {
  id: string;
  actor: string;
  action: string;
  entityType: string;
  entityId: string;
  environment: BrokerEnvironment | 'SYSTEM';
  correlationId: string;
  result: 'SUCCESS' | 'REJECTED' | 'FAILURE' | 'INFO';
  metadata: Record<string, unknown>;
  createdAt: string;
}
