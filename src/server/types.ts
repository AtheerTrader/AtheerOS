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

export type DailyLossBasis = 'START_OF_DAY_EQUITY' | 'ALLOCATED_CAPITAL';
export type DrawdownScope = 'ACCOUNT_WIDE' | 'STRATEGY_GROUP';
export type BreachAction =
  | 'BLOCK_NEW_ORDERS'
  | 'REDUCE_EXPOSURE'
  | 'CLOSE_POSITIONS'
  | 'ACTIVATE_EMERGENCY_STOP';

export interface RiskPolicy {
  id: string;
  environment: BrokerEnvironment;
  version: string;
  configVersion: number;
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
  explicitOwnerAuthorizationRequired: boolean;
  allowLiveExecution: boolean;
  liveAuthorizedByOwner: boolean;
  emergencyStopLevel: EmergencyStopLevel;
  updatedAt: string;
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
