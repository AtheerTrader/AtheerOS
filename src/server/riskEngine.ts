import crypto from 'node:crypto';
import { Decimal } from 'decimal.js';
import {
  appendAuditEvent,
  appendNotification,
  db,
  getActiveLiveAuthorization,
  getPortfolioSnapshot,
  getRiskPolicy,
  getRiskScopeOverrides,
} from './db.ts';
import { capitalAdapter } from './capitalAdapter.ts';
import type {
  BrokerEnvironment,
  ConstraintTierEntry,
  EffectiveRiskProfile,
  LiveAuthorizationRecord,
  PortfolioSnapshot,
  RiskAssessmentResult,
  RiskCheckDetail,
  RiskConfigAuditRecord,
  RiskPolicy,
  RiskPolicyImpactAssessment,
  RiskPolicyInput,
  RiskPolicyProposal,
  RiskPolicyVersionRecord,
  RiskScopeOverride,
  TradingIntentInput,
} from './types.ts';

const REGULATORY_MAX_LEVERAGE: Record<string, number> = {
  FOREX: 30,
  INDICES: 20,
  PRECIOUS_METALS: 20,
  ENERGY: 10,
  COMMODITIES: 10,
};

const MATERIAL_POLICY_FIELDS: Array<keyof RiskPolicyInput> = [
  'allocatedCapital',
  'baseCurrency',
  'maxPermittedLeverage',
  'maxRiskPerTradePct',
  'maxDailyLossPct',
  'maxDrawdownPct',
  'maxMarginUtilizationPct',
  'maxInstrumentExposurePct',
  'maxConcurrentPositions',
  'minRewardRiskRatio',
  'dailyLossBasis',
  'drawdownScope',
  'breachAction',
];

export function getRegulatoryMaxLeverage(assetClass: string): number {
  return REGULATORY_MAX_LEVERAGE[assetClass.toUpperCase()] ?? 20;
}

export function floorToIncrement(value: number, increment: number): number {
  if (increment <= 0 || !Number.isFinite(value) || value <= 0) return 0;
  const v = new Decimal(value);
  const inc = new Decimal(increment);
  const steps = v.div(inc).floor();
  return steps.mul(inc).toDecimalPlaces(8).toNumber();
}

export function isDivisibleByIncrement(value: number, increment: number): boolean {
  if (increment <= 0 || !Number.isFinite(value) || value <= 0) return false;
  const v = new Decimal(value);
  const inc = new Decimal(increment);
  return v.mod(inc).isZero();
}

export function computeResetDayKey(timezone: string, resetHour: number, now = new Date()): string {
  try {
    const shifted = new Date(now.getTime() - resetHour * 3600_000);
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone || 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return fmt.format(shifted);
  } catch {
    const shifted = new Date(now.getTime() - resetHour * 3600_000);
    return shifted.toISOString().slice(0, 10);
  }
}

export function upsertPortfolioSnapshot(params: {
  accountId: string;
  environment: BrokerEnvironment;
  currency: string;
  equity: number;
  balance: number;
  unrealizedPnl: number;
  realizedPnlDelta?: number;
  externalCashflowDelta?: number;
  feesDelta?: number;
}): PortfolioSnapshot {
  const policy = getRiskPolicy(params.environment);
  const dayKey = computeResetDayKey(policy.dailyResetTimezone, policy.dailyResetHour);
  const nowIso = new Date().toISOString();
  const existing = getPortfolioSnapshot(params.accountId, params.environment);

  const equityDec = new Decimal(params.equity);
  const balanceDec = new Decimal(params.balance);
  const unrealizedDec = new Decimal(params.unrealizedPnl);

  let dayStartEquity = equityDec;
  let dayStartBalance = balanceDec;
  let netCashflow = new Decimal(params.externalCashflowDelta ?? 0);
  let realizedToday = new Decimal(params.realizedPnlDelta ?? 0);
  let feesToday = new Decimal(params.feesDelta ?? 0);
  let highWatermark = equityDec;

  if (existing) {
    const prevPeak = new Decimal(existing.highWatermarkEquity);
    const adjustedEquityForPeak = equityDec.minus(params.externalCashflowDelta ?? 0);
    highWatermark = Decimal.max(prevPeak, adjustedEquityForPeak);

    if (existing.dayKey === dayKey) {
      dayStartEquity = new Decimal(existing.dayStartEquity);
      dayStartBalance = new Decimal(existing.dayStartBalance);
      netCashflow = new Decimal(existing.netExternalCashflow).plus(params.externalCashflowDelta ?? 0);
      realizedToday = new Decimal(existing.realizedPnlToday).plus(params.realizedPnlDelta ?? 0);
      feesToday = new Decimal(existing.feesAndFinancingToday).plus(params.feesDelta ?? 0);
    }
  }

  const id = existing?.id || crypto.randomUUID();
  db.prepare(
    `INSERT INTO portfolio_snapshots (
      id, account_id, environment, currency, valuation_basis, day_key,
      day_start_equity, day_start_balance, net_external_cashflow,
      high_watermark_equity, current_equity, realized_pnl_today,
      unrealized_pnl, fees_and_financing_today, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(account_id, environment) DO UPDATE SET
      currency = excluded.currency,
      valuation_basis = excluded.valuation_basis,
      day_key = excluded.day_key,
      day_start_equity = excluded.day_start_equity,
      day_start_balance = excluded.day_start_balance,
      net_external_cashflow = excluded.net_external_cashflow,
      high_watermark_equity = excluded.high_watermark_equity,
      current_equity = excluded.current_equity,
      realized_pnl_today = excluded.realized_pnl_today,
      unrealized_pnl = excluded.unrealized_pnl,
      fees_and_financing_today = excluded.fees_and_financing_today,
      updated_at = excluded.updated_at`
  ).run(
    id,
    params.accountId,
    params.environment,
    params.currency,
    policy.dailyLossBasis,
    dayKey,
    dayStartEquity.toFixed(4),
    dayStartBalance.toFixed(4),
    netCashflow.toFixed(4),
    highWatermark.toFixed(4),
    equityDec.toFixed(4),
    realizedToday.toFixed(4),
    unrealizedDec.toFixed(4),
    feesToday.toFixed(4),
    nowIso
  );

  return getPortfolioSnapshot(params.accountId, params.environment)!;
}

export function resolveEffectiveRiskProfile(
  env: BrokerEnvironment,
  epic?: string | null,
  strategyId?: string | null
): EffectiveRiskProfile {
  const policy = getRiskPolicy(env);
  const overrides = getRiskScopeOverrides(env);
  const instRow = epic
    ? (db.prepare('SELECT * FROM instruments WHERE broker_epic = ?').get(epic) as
        | Record<string, unknown>
        | undefined)
    : undefined;

  const instOverride = epic
    ? overrides.find((o) => o.scopeType === 'INSTRUMENT' && o.scopeKey === epic && o.enabled)
    : undefined;
  const stratOverride = strategyId
    ? overrides.find((o) => o.scopeType === 'STRATEGY' && o.scopeKey === strategyId && o.enabled)
    : undefined;

  const brokerLev = instRow ? Number(instRow.leverage_factor) : null;
  const regLev = instRow ? getRegulatoryMaxLeverage(String(instRow.asset_class)) : null;

  const leverageBounds = [
    policy.maxPermittedLeverage,
    brokerLev,
    regLev,
    instOverride?.maxLeverage ?? null,
    stratOverride?.maxLeverage ?? null,
  ].filter((v): v is number => typeof v === 'number' && v > 0);

  const effectiveLeverageCeiling = Math.min(...leverageBounds);

  const riskBounds = [
    policy.maxRiskPerTradePct,
    instOverride?.maxRiskPerTradePct ?? null,
    stratOverride?.maxRiskPerTradePct ?? null,
  ].filter((v): v is number => typeof v === 'number' && v > 0);
  const effectiveRiskPerTradePct = Math.min(...riskBounds);

  const expBounds = [
    policy.maxInstrumentExposurePct,
    instOverride?.maxExposurePct ?? null,
    stratOverride?.maxExposurePct ?? null,
  ].filter((v): v is number => typeof v === 'number' && v > 0);
  const effectiveInstrumentExposurePct = Math.min(...expBounds);

  const ddBounds = [
    policy.maxDrawdownPct,
    instOverride?.maxDrawdownPct ?? null,
    stratOverride?.maxDrawdownPct ?? null,
  ].filter((v): v is number => typeof v === 'number' && v > 0);
  const effectiveDrawdownPct = Math.min(...ddBounds);

  const activeLiveAuth = env === 'LIVE' ? getActiveLiveAuthorization() : null;
  const liveValid =
    env === 'LIVE' &&
    policy.allowLiveExecution &&
    policy.liveAuthorizedByOwner &&
    Boolean(activeLiveAuth) &&
    activeLiveAuth!.configVersion === policy.configVersion &&
    activeLiveAuth!.policyVersion === policy.version;

  const tiers: ConstraintTierEntry[] = [
    {
      tier: 'OWNER_CONFIGURABLE',
      label: `Owner Policy (${env} Config v${policy.configVersion})`,
      maxLeverage: policy.maxPermittedLeverage,
      maxRiskPerTradePct: policy.maxRiskPerTradePct,
      maxMarginUtilizationPct: policy.maxMarginUtilizationPct,
      maxExposurePct: policy.maxInstrumentExposurePct,
      notes: `Capital: ${policy.allocatedCapital} ${policy.baseCurrency || '(Unconfigured)'}; Daily Loss: ${policy.maxDailyLossPct}%; Drawdown: ${policy.maxDrawdownPct}%`,
    },
    {
      tier: 'MANDATORY_PLATFORM_SAFETY',
      label: 'Mandatory Platform Safety Controls',
      maxLeverage: null,
      maxRiskPerTradePct: 5.0,
      maxMarginUtilizationPct: 85.0,
      maxExposurePct: 50.0,
      notes:
        'Stop-loss mandatory, R:R >= 1.0, explicit currency required, FX fail-closed, unresolved order exposure lock, Live disabled by default.',
    },
    {
      tier: 'BROKER_IMPOSED',
      label: instRow ? `Capital.com Broker Spec (${String(instRow.broker_epic)})` : 'Capital.com Broker Rules',
      maxLeverage: brokerLev,
      maxRiskPerTradePct: null,
      maxMarginUtilizationPct: null,
      maxExposurePct: null,
      notes: instRow
        ? `Min size ${String(instRow.minimum_size)}, step ${String(instRow.size_increment)}, min SL ${String(instRow.min_stop_distance_pct)}%, status ${String(instRow.market_status)}`
        : 'Instrument-specific broker leverage, step increment, min stop distance & market status.',
    },
    {
      tier: 'REGULATORY_RESTRICTION',
      label: instRow ? `CFD Regulatory Cap (${String(instRow.asset_class)})` : 'CFD Regulatory Caps',
      maxLeverage: regLev,
      maxRiskPerTradePct: null,
      maxMarginUtilizationPct: null,
      maxExposurePct: null,
      notes: 'Forex <= 1:30, Indices/Gold <= 1:20, Commodities/Energy <= 1:10 (cannot be overridden by owner config).',
    },
    {
      tier: 'OPERATIONAL_EMERGENCY',
      label: `Emergency Stop Level ${policy.emergencyStopLevel}`,
      maxLeverage: policy.emergencyStopLevel >= 2 ? 0 : null,
      maxRiskPerTradePct: policy.emergencyStopLevel >= 2 ? 0 : null,
      maxMarginUtilizationPct: null,
      maxExposurePct: null,
      notes:
        policy.emergencyStopLevel === 0
          ? 'Nominal (no operational suspension active).'
          : `Active Emergency Stop Level ${policy.emergencyStopLevel} restricts trading operations.`,
    },
  ];

  return {
    environment: env,
    epic: epic ?? null,
    strategyId: strategyId ?? null,
    allocatedCapital: policy.allocatedCapital,
    baseCurrency: policy.baseCurrency,
    effectiveLeverageCeiling,
    effectiveRiskPerTradePct,
    effectiveDailyLossPct: policy.maxDailyLossPct,
    effectiveDrawdownPct,
    effectiveMarginUtilizationPct: policy.maxMarginUtilizationPct,
    effectiveInstrumentExposurePct,
    effectiveConcurrentPositions: policy.maxConcurrentPositions,
    regulatoryMaxLeverage: regLev,
    brokerMaxLeverage: brokerLev,
    emergencyStopLevel: policy.emergencyStopLevel,
    liveExecutionAuthorized: liveValid,
    tiers,
  };
}

function resolveQuoteToAccountFxRate(
  quoteCurrency: string,
  accountCurrency: string,
  maxDataAgeMs: number
): { rate: Decimal | null; sourcePair: string | null; reason?: string } {
  const q = quoteCurrency.trim().toUpperCase();
  const a = accountCurrency.trim().toUpperCase();
  if (!q || !a) {
    return { rate: null, sourcePair: null, reason: 'Missing quote or account currency.' };
  }
  if (q === a) {
    return { rate: new Decimal(1), sourcePair: `${q}/${a} (1:1)` };
  }

  const directEpic = `${q}${a}`;
  const directQuote = capitalAdapter.getQuote(directEpic);
  if (directQuote && !directQuote.stale) {
    const ageMs = Date.now() - new Date(directQuote.receivedAt).getTime();
    if (ageMs <= maxDataAgeMs && directQuote.mid > 0) {
      return { rate: new Decimal(directQuote.mid), sourcePair: directEpic };
    }
  }

  const inverseEpic = `${a}${q}`;
  const inverseQuote = capitalAdapter.getQuote(inverseEpic);
  if (inverseQuote && !inverseQuote.stale) {
    const ageMs = Date.now() - new Date(inverseQuote.receivedAt).getTime();
    if (ageMs <= maxDataAgeMs && inverseQuote.mid > 0) {
      return {
        rate: new Decimal(1).div(new Decimal(inverseQuote.mid)),
        sourcePair: `1/${inverseEpic}`,
      };
    }
  }

  return {
    rate: null,
    sourcePair: null,
    reason: `No fresh FX conversion rate available for ${q}->${a}. Failing closed.`,
  };
}

function handleRiskLimitBreach(params: {
  env: BrokerEnvironment;
  accountId: string;
  policy: RiskPolicy;
  breachTypes: string[];
  dailyLossPct: Decimal;
  drawdownPct: Decimal;
  intentId: string;
}): void {
  const nowIso = new Date().toISOString();
  // Always pause automated strategies so no additional automated exposure can open
  db.prepare(`UPDATE strategies SET enabled = 0, updated_at = ?`).run(nowIso);

  let effectiveProtectiveNote = 'New risk-increasing orders blocked and automated strategies paused.';
  if (params.policy.breachAction === 'ACTIVATE_EMERGENCY_STOP') {
    const nextLevel = Math.max(params.policy.emergencyStopLevel, 2);
    db.prepare(
      `UPDATE risk_policies SET emergency_stop_level = ?, updated_at = ? WHERE environment = ?`
    ).run(nextLevel, nowIso, params.env);
    effectiveProtectiveNote = `Emergency Stop raised to Level ${nextLevel}; strategies paused and new orders blocked.`;
  } else if (
    params.policy.breachAction === 'REDUCE_EXPOSURE' ||
    params.policy.breachAction === 'CLOSE_POSITIONS'
  ) {
    const diag = capitalAdapter.getDiagnostics();
    if (!diag.connected || diag.environment !== params.env) {
      effectiveProtectiveNote = `${params.policy.breachAction} queued for MANUAL_REVIEW: broker disconnected; new orders blocked & strategies paused.`;
    } else {
      effectiveProtectiveNote = `${params.policy.breachAction} protective posture engaged (new orders blocked, strategies paused; close requests subject to broker liquidity & slippage).`;
    }
  }

  appendNotification({
    environment: params.env,
    severity: 'CRITICAL',
    category: 'RISK_LIMIT_BREACH',
    title: `Risk Breach (${params.breachTypes.join(', ')})`,
    message: effectiveProtectiveNote,
    metadata: {
      accountId: params.accountId,
      breachTypes: params.breachTypes,
      breachAction: params.policy.breachAction,
      dailyLossPct: params.dailyLossPct.toFixed(2),
      drawdownPct: params.drawdownPct.toFixed(2),
      configVersion: params.policy.configVersion,
      intentId: params.intentId,
    },
  });

  appendAuditEvent({
    actor: 'RISK_ENGINE',
    action: 'RISK_LIMIT_BREACHED',
    entityType: 'RISK_POLICY',
    entityId: params.policy.id,
    environment: params.env,
    correlationId: params.intentId,
    result: 'REJECTED',
    metadata: {
      breachTypes: params.breachTypes,
      breachAction: params.policy.breachAction,
      dailyLossPct: params.dailyLossPct.toFixed(4),
      drawdownPct: params.drawdownPct.toFixed(4),
      protectiveNote: effectiveProtectiveNote,
    },
  });
}

export function evaluateTradingIntent(input: TradingIntentInput): RiskAssessmentResult {
  const policy = getRiskPolicy(input.environment);
  const effectiveProfile = resolveEffectiveRiskProfile(
    input.environment,
    input.epic,
    input.strategyId ?? null
  );
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 60_000).toISOString();
  const checks: RiskCheckDetail[] = [];
  const reasons: string[] = [];

  // Persist trading intent bound to active policy & config version
  const intentId = crypto.randomUUID();
  db.prepare(
    `INSERT INTO trading_intents (
      id, account_id, environment, epic, strategy_id, source,
      side, order_type, requested_size, entry_price, stop_loss, take_profit,
      policy_version, config_version, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    intentId,
    input.accountId,
    input.environment,
    input.epic,
    input.strategyId ?? null,
    input.source,
    input.side,
    input.orderType,
    String(input.requestedSize),
    input.entryPrice !== undefined ? String(input.entryPrice) : null,
    String(input.stopLoss),
    input.takeProfit !== undefined ? String(input.takeProfit) : null,
    policy.version,
    policy.configVersion,
    now.toISOString()
  );

  // 1. Emergency Stop Gate
  const emergencyBlocked =
    policy.emergencyStopLevel >= 2 ||
    (policy.emergencyStopLevel === 1 && input.source !== 'MANUAL');
  checks.push({
    rule: 'EMERGENCY_STOP_GATE',
    passed: !emergencyBlocked,
    actual: `Level ${policy.emergencyStopLevel}`,
    limit: 'Level 0 (Nominal)',
    message: emergencyBlocked
      ? `Trading blocked by Emergency Stop Level ${policy.emergencyStopLevel}.`
      : 'Emergency stop inactive.',
  });
  if (emergencyBlocked) {
    reasons.push(`Emergency stop Level ${policy.emergencyStopLevel} active.`);
  }

  // 2. Environment Isolation & Explicit Bound Live Authorization Gate
  if (input.environment === 'LIVE') {
    const activeLiveAuth = getActiveLiveAuthorization();
    const bindingMatches =
      Boolean(activeLiveAuth) &&
      activeLiveAuth!.brokerAccountId === input.accountId &&
      activeLiveAuth!.configVersion === policy.configVersion &&
      activeLiveAuth!.policyVersion === policy.version;
    const liveOk =
      policy.allowLiveExecution && policy.liveAuthorizedByOwner && bindingMatches;

    checks.push({
      rule: 'LIVE_TRADING_AUTHORIZATION',
      passed: liveOk,
      actual: liveOk
        ? `AUTHORIZED (v${policy.configVersion})`
        : policy.liveAuthorizedByOwner && !bindingMatches
        ? 'REVALIDATION_REQUIRED'
        : 'DISABLED',
      limit: 'Bound Owner Authorization Required',
      message: liveOk
        ? `Live trading explicitly authorized for account ${input.accountId} at config v${policy.configVersion}.`
        : 'Live trading is disabled or requires owner re-authorization after policy/account change.',
    });
    if (!liveOk) {
      reasons.push('Live execution is not explicitly authorized for the current account and config version.');
    }
  } else {
    checks.push({
      rule: 'ENVIRONMENT_ISOLATION',
      passed: true,
      actual: `DEMO (Config v${policy.configVersion})`,
      limit: 'DEMO',
      message: 'Demo execution environment isolated from Live capital.',
    });
  }

  // 3. Broker & Instrument Validation (Fail-Closed)
  const instrument = db
    .prepare('SELECT * FROM instruments WHERE broker_epic = ?')
    .get(input.epic) as Record<string, unknown> | undefined;

  if (!instrument) {
    checks.push({
      rule: 'INSTRUMENT_SPEC_VALIDITY',
      passed: false,
      actual: input.epic,
      limit: 'Registered Instrument',
      message: `Instrument ${input.epic} not found in catalog. Failing closed.`,
    });
    reasons.push(`Unknown instrument ${input.epic}.`);
  } else {
    const tradeable = String(instrument.market_status) === 'TRADEABLE';
    checks.push({
      rule: 'INSTRUMENT_TRADABLE',
      passed: tradeable,
      actual: String(instrument.market_status),
      limit: 'TRADEABLE',
      message: tradeable
        ? `${input.epic} market status is TRADEABLE.`
        : `Instrument ${input.epic} is currently ${instrument.market_status}.`,
    });
    if (!tradeable) reasons.push(`Market status is ${instrument.market_status}.`);
  }

  // Strategy-group or instrument-specific override disable gate
  if (input.strategyId) {
    const stratOverride = getRiskScopeOverrides(input.environment).find(
      (o) => o.scopeType === 'STRATEGY' && o.scopeKey === input.strategyId
    );
    if (stratOverride && !stratOverride.enabled) {
      checks.push({
        rule: 'STRATEGY_RISK_SCOPE_ENABLED',
        passed: false,
        actual: 'DISABLED',
        limit: 'ENABLED',
        message: `Strategy ${input.strategyId} is disabled in Risk Policy scope controls.`,
      });
      reasons.push(`Strategy ${input.strategyId} disabled by risk scope.`);
    }
  }

  // 4. Broker Connectivity & Account State
  const accountRow = db
    .prepare(
      `SELECT * FROM trading_accounts WHERE broker_account_id = ? AND environment = ?`
    )
    .get(input.accountId, input.environment) as Record<string, unknown> | undefined;

  const diag = capitalAdapter.getDiagnostics();
  const brokerConnected = diag.connected && diag.environment === input.environment;
  checks.push({
    rule: 'BROKER_CONNECTIVITY',
    passed: brokerConnected,
    actual: brokerConnected ? 'CONNECTED' : 'DISCONNECTED',
    limit: 'CONNECTED',
    message: brokerConnected
      ? `Capital.com ${input.environment} session active.`
      : `Capital.com ${input.environment} session disconnected. Fail-closed policy blocks submission.`,
  });
  if (!brokerConnected) {
    reasons.push(`Capital.com ${input.environment} broker connection is not active.`);
  }

  const equity = accountRow ? Number(accountRow.equity) : 0;
  const available = accountRow ? Number(accountRow.available) : 0;
  const usedMargin = accountRow ? Number(accountRow.used_margin) : 0;
  const balance = accountRow ? Number(accountRow.balance) : 0;
  const hasValidAccount = Boolean(accountRow) && equity > 0;

  checks.push({
    rule: 'ACCOUNT_STATE_VALIDITY',
    passed: hasValidAccount,
    actual: hasValidAccount ? `Equity ${equity.toFixed(2)}` : 'MISSING',
    limit: 'Equity > 0',
    message: hasValidAccount
      ? 'Account balance and margin state verified.'
      : 'Account equity/margin telemetry unavailable. Risk Engine fails closed.',
  });
  if (!hasValidAccount) {
    reasons.push('Missing or zero-equity account record.');
  }

  // 4b. Explicit Account Base Currency & Capital Allocation Gate
  const configuredCurrency = policy.baseCurrency.trim().toUpperCase();
  const accountCurrency = accountRow ? String(accountRow.currency).trim().toUpperCase() : '';
  const currencyExplicit =
    configuredCurrency.length === 3 &&
    (!accountRow || accountCurrency === configuredCurrency);

  checks.push({
    rule: 'ACCOUNT_CURRENCY_EXPLICIT',
    passed: currencyExplicit,
    actual: configuredCurrency
      ? `${configuredCurrency} (Account: ${accountCurrency || 'NONE'})`
      : 'UNCONFIGURED',
    limit: 'Explicit 3-Letter Base Currency Matching Account',
    message: currencyExplicit
      ? `Explicit base currency ${configuredCurrency} verified.`
      : configuredCurrency
      ? `Account currency (${accountCurrency}) does not match configured base currency (${configuredCurrency}).`
      : 'Base currency is unconfigured. Configure account base currency before trading.',
  });
  if (!currencyExplicit) {
    reasons.push('Account base currency is unconfigured or mismatched.');
  }

  const effectiveCapitalDec = Decimal.max(
    0,
    Decimal.min(new Decimal(policy.allocatedCapital), hasValidAccount ? new Decimal(equity) : new Decimal(0))
  );
  const capitalOk = policy.allocatedCapital > 0 && effectiveCapitalDec.gt(0);
  checks.push({
    rule: 'ALLOCATED_TRADING_CAPITAL',
    passed: capitalOk,
    actual: `${effectiveCapitalDec.toFixed(2)} ${configuredCurrency || ''}`.trim(),
    limit: `Allocated ${policy.allocatedCapital.toFixed(2)} ${configuredCurrency || ''}`.trim(),
    message: capitalOk
      ? `Effective trading capital bounded at ${effectiveCapitalDec.toFixed(2)} ${configuredCurrency}.`
      : 'Available trading capital is zero or unallocated.',
  });
  if (!capitalOk) {
    reasons.push('Available trading capital insufficient.');
  }

  // 4c. FX Conversion Normalization Gate (GAP-001)
  const quoteCurrency = instrument ? String(instrument.quote_currency).toUpperCase() : '';
  const fxRes =
    currencyExplicit && quoteCurrency
      ? resolveQuoteToAccountFxRate(quoteCurrency, configuredCurrency, policy.maxDataAgeMs)
      : { rate: null, sourcePair: null, reason: 'Currency context incomplete.' };

  if (instrument && currencyExplicit) {
    checks.push({
      rule: 'CURRENCY_CONVERSION_FX',
      passed: fxRes.rate !== null,
      actual: fxRes.rate ? `${fxRes.sourcePair} = ${fxRes.rate.toFixed(6)}` : 'CURRENCY_MISMATCH_BLOCKED',
      limit: `Fresh FX ${quoteCurrency}->${configuredCurrency}`,
      message: fxRes.rate
        ? `Currency conversion ${quoteCurrency}->${configuredCurrency} verified.`
        : fxRes.reason || 'Currency conversion unavailable (CURRENCY_MISMATCH_BLOCKED).',
    });
    if (!fxRes.rate) {
      reasons.push('CURRENCY_MISMATCH_BLOCKED');
    }
  }

  // 5. Unresolved Order & Unknown Position Exposure Lock (GAP-002)
  const unresolvedOrdersRow = db
    .prepare(
      `SELECT COUNT(*) AS cnt FROM orders
       WHERE account_id = ? AND environment = ? AND epic = ?
       AND status IN ('SUBMISSION_PENDING', 'SUBMITTED', 'SUBMISSION_UNKNOWN', 'RECONCILING')`
    )
    .get(input.accountId, input.environment, input.epic) as { cnt: number };
  const unknownPosRow = db
    .prepare(
      `SELECT COUNT(*) AS cnt FROM positions
       WHERE account_id = ? AND environment = ? AND epic = ?
       AND status IN ('OPENING_UNKNOWN', 'MODIFY_UNKNOWN', 'CLOSE_UNKNOWN', 'MANUAL_REVIEW')`
    )
    .get(input.accountId, input.environment, input.epic) as { cnt: number };

  const unresolvedCount = Number(unresolvedOrdersRow?.cnt ?? 0) + Number(unknownPosRow?.cnt ?? 0);
  const noUnresolvedExposure = unresolvedCount === 0;
  checks.push({
    rule: 'UNRESOLVED_ORDER_EXPOSURE',
    passed: noUnresolvedExposure,
    actual: `${unresolvedCount} unresolved`,
    limit: '0 unresolved orders/positions',
    message: noUnresolvedExposure
      ? 'No ambiguous/unresolved orders or positions on instrument.'
      : `Blocked: ${unresolvedCount} unresolved order/position state(s) on ${input.epic}. Run reconciliation first.`,
  });
  if (!noUnresolvedExposure) {
    reasons.push('UNRESOLVED_ORDER_EXPOSURE');
  }

  // 6. Market Data Freshness & Spread Gate
  const liveQuote = capitalAdapter.getQuote(input.epic);
  const referencePrice =
    input.entryPrice ??
    (liveQuote ? (input.side === 'BUY' ? liveQuote.ask : liveQuote.bid) : 0);

  if (liveQuote) {
    const ageMs = Date.now() - new Date(liveQuote.receivedAt).getTime();
    const fresh = !liveQuote.stale && ageMs <= policy.maxDataAgeMs;
    checks.push({
      rule: 'MARKET_DATA_FRESHNESS',
      passed: fresh,
      actual: liveQuote.stale ? 'STALE_DISCONNECTED' : `${ageMs} ms`,
      limit: `<= ${policy.maxDataAgeMs} ms`,
      message: fresh ? 'Quote is fresh.' : `Quote is stale (${ageMs} ms old).`,
    });
    if (!fresh) reasons.push('Market quote is stale.');

    const spreadOk = liveQuote.spreadPct <= policy.maxSpreadPct;
    checks.push({
      rule: 'MAX_SPREAD_LIMIT',
      passed: spreadOk,
      actual: `${liveQuote.spreadPct.toFixed(4)}%`,
      limit: `<= ${policy.maxSpreadPct}%`,
      message: spreadOk
        ? 'Bid/Ask spread within limit.'
        : `Spread ${liveQuote.spreadPct.toFixed(4)}% exceeds ${policy.maxSpreadPct}% limit.`,
    });
    if (!spreadOk) reasons.push('Spread exceeds policy maximum.');
  } else {
    checks.push({
      rule: 'MARKET_DATA_FRESHNESS',
      passed: false,
      actual: 'NO_LIVE_QUOTE',
      limit: `Age <= ${policy.maxDataAgeMs} ms`,
      message: 'No authenticated live quote available from Capital.com WebSocket.',
    });
    reasons.push('No live market quote received from Capital.com.');
  }

  // 7. Stop-Loss, Minimum Stop Distance & Reward/Risk Check
  let stopDistanceDec = new Decimal(0);
  let rewardRiskRatio: number | null = null;
  if (referencePrice > 0) {
    const refDec = new Decimal(referencePrice);
    const slDec = new Decimal(input.stopLoss);
    const validStopSide =
      input.side === 'BUY' ? slDec.gt(0) && slDec.lt(refDec) : slDec.gt(refDec);
    stopDistanceDec = refDec.minus(slDec).abs();

    checks.push({
      rule: 'STOP_LOSS_DIRECTION',
      passed: validStopSide && stopDistanceDec.gt(0),
      actual: `SL ${input.stopLoss} vs Entry ${referencePrice.toFixed(4)}`,
      limit: input.side === 'BUY' ? 'SL < Entry' : 'SL > Entry',
      message: validStopSide
        ? 'Stop-loss correctly positioned relative to entry.'
        : 'Stop-loss is missing or placed on the wrong side of entry price.',
    });
    if (!validStopSide || stopDistanceDec.lte(0)) {
      reasons.push('Invalid stop-loss placement.');
    }

    const minStopDistPct = instrument ? Number(instrument.min_stop_distance_pct) : 0;
    const actualStopDistPct = refDec.gt(0) ? stopDistanceDec.div(refDec).mul(100) : new Decimal(0);
    const minStopOk = actualStopDistPct.gte(new Decimal(minStopDistPct));
    checks.push({
      rule: 'MIN_STOP_DISTANCE',
      passed: minStopOk,
      actual: `${actualStopDistPct.toFixed(4)}%`,
      limit: `>= ${minStopDistPct.toFixed(4)}%`,
      message: minStopOk
        ? 'Stop distance satisfies broker minimum.'
        : `Stop distance ${actualStopDistPct.toFixed(4)}% is below broker minimum ${minStopDistPct}%.`,
    });
    if (!minStopOk) {
      reasons.push('Stop-loss distance below broker minimum.');
    }

    if (input.takeProfit !== undefined && input.takeProfit > 0 && stopDistanceDec.gt(0)) {
      const tpDec = new Decimal(input.takeProfit);
      const validTpSide = input.side === 'BUY' ? tpDec.gt(refDec) : tpDec.lt(refDec);
      const rewardDist = tpDec.minus(refDec).abs();
      const rrDec = validTpSide ? rewardDist.div(stopDistanceDec) : new Decimal(0);
      rewardRiskRatio = rrDec.toNumber();
      const rrOk = validTpSide && rrDec.gte(new Decimal(policy.minRewardRiskRatio));

      checks.push({
        rule: 'REWARD_TO_RISK_RATIO',
        passed: rrOk,
        actual: rrDec.toFixed(2),
        limit: `>= ${policy.minRewardRiskRatio.toFixed(2)}`,
        message: rrOk
          ? `Reward/Risk ratio ${rrDec.toFixed(2)} meets minimum.`
          : `Reward/Risk ratio ${rrDec.toFixed(2)} is below ${policy.minRewardRiskRatio.toFixed(2)}.`,
      });
      if (!rrOk) {
        reasons.push('Reward-to-risk ratio below policy minimum.');
      }
    }
  }

  // 8. Deterministic Decimal Position Sizing, Step Divisibility & Capital Risk Budget
  const minSize = instrument ? Number(instrument.minimum_size) : 0.1;
  const sizeIncrement = instrument ? Number(instrument.size_increment) : 0.1;
  const fxDec = fxRes.rate ?? new Decimal(1);

  const maxMonetaryRiskDec = effectiveCapitalDec.mul(
    new Decimal(effectiveProfile.effectiveRiskPerTradePct).div(100)
  );
  const stopRiskPerUnitDec = stopDistanceDec.mul(fxDec);
  const rawMaxSize = stopRiskPerUnitDec.gt(0)
    ? maxMonetaryRiskDec.div(stopRiskPerUnitDec).toNumber()
    : 0;
  const recommendedMaxSize = floorToIncrement(rawMaxSize, sizeIncrement);

  const reqSizeDec = new Decimal(input.requestedSize);
  const calculatedRiskDec = reqSizeDec.mul(stopRiskPerUnitDec);
  const calculatedRiskPctDec = effectiveCapitalDec.gt(0)
    ? calculatedRiskDec.div(effectiveCapitalDec).mul(100)
    : new Decimal(100);

  const sizeMinOk = reqSizeDec.gte(new Decimal(minSize));
  const stepValid = isDivisibleByIncrement(input.requestedSize, sizeIncrement);
  checks.push({
    rule: 'MINIMUM_DEAL_SIZE_AND_STEP',
    passed: sizeMinOk && stepValid,
    actual: `${input.requestedSize} (step ${sizeIncrement})`,
    limit: `>= ${minSize}, multiple of ${sizeIncrement}`,
    message:
      sizeMinOk && stepValid
        ? 'Requested size meets broker minimum and step increment.'
        : !sizeMinOk
        ? `Size ${input.requestedSize} is below broker minimum ${minSize}.`
        : `Size ${input.requestedSize} is not divisible by step increment ${sizeIncrement}.`,
  });
  if (!sizeMinOk) reasons.push(`Requested size below broker minimum (${minSize}).`);
  if (!stepValid) reasons.push(`Requested size invalid for step increment (${sizeIncrement}).`);

  const riskBudgetOk =
    capitalOk &&
    fxRes.rate !== null &&
    calculatedRiskPctDec.lte(new Decimal(effectiveProfile.effectiveRiskPerTradePct));
  checks.push({
    rule: 'MAX_RISK_PER_TRADE',
    passed: riskBudgetOk,
    actual: `${calculatedRiskPctDec.toFixed(2)}% (${calculatedRiskDec.toFixed(2)} ${configuredCurrency})`,
    limit: `<= ${effectiveProfile.effectiveRiskPerTradePct.toFixed(2)}% (${maxMonetaryRiskDec.toFixed(2)} ${configuredCurrency})`,
    message: riskBudgetOk
      ? 'Trade risk within per-trade budget.'
      : `Trade risk ${calculatedRiskPctDec.toFixed(2)}% exceeds ${effectiveProfile.effectiveRiskPerTradePct}% cap. Max allowed size: ${recommendedMaxSize}.`,
  });
  if (!riskBudgetOk) {
    reasons.push(
      `Risk per trade (${calculatedRiskPctDec.toFixed(2)}%) exceeds limit (${effectiveProfile.effectiveRiskPerTradePct}%).`
    );
  }

  // 9. Effective Leverage, Margin Utilization & Single-Instrument Exposure
  const estimatedNotionalAccountDec = reqSizeDec.mul(new Decimal(referencePrice)).mul(fxDec);
  const brokerMarginRateDec = instrument
    ? new Decimal(Number(instrument.margin_rate_pct)).div(100)
    : new Decimal(0.05);
  const effectiveCeilingMarginRateDec = new Decimal(1).div(
    new Decimal(effectiveProfile.effectiveLeverageCeiling)
  );
  const appliedMarginRateDec = Decimal.max(brokerMarginRateDec, effectiveCeilingMarginRateDec);
  const requiredMarginDec = estimatedNotionalAccountDec.mul(appliedMarginRateDec);

  const openPositionsRows = db
    .prepare(
      `SELECT epic, quantity, current_price, entry_price, status FROM positions
       WHERE account_id = ? AND environment = ?
       AND status IN ('OPEN', 'OPENING', 'MODIFYING', 'OPENING_UNKNOWN', 'MODIFY_UNKNOWN', 'CLOSE_UNKNOWN')`
    )
    .all(input.accountId, input.environment) as Array<{
    epic: string;
    quantity: string;
    current_price: string | null;
    entry_price: string;
    status: string;
  }>;

  const activePendingOrders = db
    .prepare(
      `SELECT COUNT(*) AS cnt FROM orders
       WHERE account_id = ? AND environment = ?
       AND status IN ('SUBMISSION_PENDING', 'SUBMITTED', 'SUBMISSION_UNKNOWN', 'RECONCILING', 'ACCEPTED')`
    )
    .get(input.accountId, input.environment) as { cnt: number };

  let existingEpicNotionalDec = new Decimal(0);
  let totalPortfolioNotionalDec = new Decimal(0);
  for (const p of openPositionsRows) {
    const px = Number(p.current_price ?? p.entry_price ?? 0);
    const posNotional = new Decimal(p.quantity).mul(new Decimal(px)).mul(fxDec);
    totalPortfolioNotionalDec = totalPortfolioNotionalDec.plus(posNotional);
    if (p.epic === input.epic) {
      existingEpicNotionalDec = existingEpicNotionalDec.plus(posNotional);
    }
  }

  const projectedPortfolioNotionalDec = totalPortfolioNotionalDec.plus(estimatedNotionalAccountDec);
  const projectedEffectiveLeverageDec = effectiveCapitalDec.gt(0)
    ? projectedPortfolioNotionalDec.div(effectiveCapitalDec)
    : new Decimal(999);
  const leverageOk =
    capitalOk &&
    projectedEffectiveLeverageDec.lte(new Decimal(effectiveProfile.effectiveLeverageCeiling));

  checks.push({
    rule: 'EFFECTIVE_LEVERAGE_CEILING',
    passed: leverageOk,
    actual: `1:${projectedEffectiveLeverageDec.toFixed(2)}`,
    limit: `<= 1:${effectiveProfile.effectiveLeverageCeiling} (Owner ${policy.maxPermittedLeverage} / Broker ${effectiveProfile.brokerMaxLeverage ?? 'N/A'} / Reg ${effectiveProfile.regulatoryMaxLeverage ?? 'N/A'})`,
    message: leverageOk
      ? 'Projected effective leverage within most-restrictive ceiling.'
      : `Projected leverage 1:${projectedEffectiveLeverageDec.toFixed(2)} exceeds effective ceiling 1:${effectiveProfile.effectiveLeverageCeiling}.`,
  });
  if (!leverageOk) {
    reasons.push('Projected effective leverage exceeds most restrictive owner/broker/regulatory limit.');
  }

  const projectedMarginUtilizationPctDec = effectiveCapitalDec.gt(0)
    ? new Decimal(usedMargin).plus(requiredMarginDec).div(effectiveCapitalDec).mul(100)
    : new Decimal(100);
  const marginOk =
    hasValidAccount &&
    requiredMarginDec.lte(new Decimal(available)) &&
    projectedMarginUtilizationPctDec.lte(new Decimal(effectiveProfile.effectiveMarginUtilizationPct));

  checks.push({
    rule: 'MARGIN_UTILIZATION_CAP',
    passed: marginOk,
    actual: `${projectedMarginUtilizationPctDec.toFixed(2)}% (Req ${requiredMarginDec.toFixed(2)} vs Avail ${available.toFixed(2)})`,
    limit: `<= ${effectiveProfile.effectiveMarginUtilizationPct.toFixed(2)}%`,
    message: marginOk
      ? 'Projected margin utilization within policy cap.'
      : `Projected margin utilization ${projectedMarginUtilizationPctDec.toFixed(2)}% exceeds cap or available margin.`,
  });
  if (!marginOk) reasons.push('Insufficient margin or margin utilization limit exceeded.');

  const projectedEpicNotionalDec = existingEpicNotionalDec.plus(estimatedNotionalAccountDec);
  const projectedEpicExposurePctDec = effectiveCapitalDec.gt(0)
    ? projectedEpicNotionalDec.div(effectiveCapitalDec).mul(100)
    : new Decimal(100);
  const exposureCapOk =
    capitalOk &&
    projectedEpicExposurePctDec.lte(new Decimal(effectiveProfile.effectiveInstrumentExposurePct));

  checks.push({
    rule: 'INSTRUMENT_EXPOSURE_CAP',
    passed: exposureCapOk,
    actual: `${projectedEpicExposurePctDec.toFixed(2)}%`,
    limit: `<= ${effectiveProfile.effectiveInstrumentExposurePct.toFixed(2)}%`,
    message: exposureCapOk
      ? `Cumulative ${input.epic} exposure within limit.`
      : `Cumulative ${input.epic} exposure ${projectedEpicExposurePctDec.toFixed(2)}% exceeds ${effectiveProfile.effectiveInstrumentExposurePct}% cap.`,
  });
  if (!exposureCapOk) reasons.push(`Instrument exposure cap exceeded for ${input.epic}.`);

  const openCount = openPositionsRows.length + Number(activePendingOrders?.cnt ?? 0);
  const concurrencyOk = openCount < effectiveProfile.effectiveConcurrentPositions;
  checks.push({
    rule: 'MAX_CONCURRENT_POSITIONS',
    passed: concurrencyOk,
    actual: `${openCount} active/pending`,
    limit: `< ${effectiveProfile.effectiveConcurrentPositions}`,
    message: concurrencyOk
      ? 'Concurrent position and pending order count within limit.'
      : `Maximum concurrent positions/orders (${effectiveProfile.effectiveConcurrentPositions}) reached.`,
  });
  if (!concurrencyOk) reasons.push('Maximum concurrent positions reached.');

  // 10. Explicit Daily Loss & Peak-to-Current Drawdown Check
  let snapshot = hasValidAccount
    ? getPortfolioSnapshot(input.accountId, input.environment)
    : null;
  if (hasValidAccount && !snapshot) {
    const uPnl = accountRow ? Number(accountRow.profit_loss ?? 0) : 0;
    snapshot = upsertPortfolioSnapshot({
      accountId: input.accountId,
      environment: input.environment,
      currency: accountCurrency || configuredCurrency || 'USD',
      equity,
      balance,
      unrealizedPnl: uPnl,
    });
  }

  let dailyLossPctDec = new Decimal(0);
  let drawdownPctDec = new Decimal(0);
  if (snapshot && hasValidAccount) {
    const refDailyDec =
      policy.dailyLossBasis === 'ALLOCATED_CAPITAL'
        ? new Decimal(policy.allocatedCapital)
        : new Decimal(snapshot.dayStartEquity);
    const netDailyLossDec = Decimal.max(
      0,
      refDailyDec
        .plus(new Decimal(snapshot.netExternalCashflow))
        .minus(new Decimal(equity))
        .plus(new Decimal(snapshot.feesAndFinancingToday))
    );
    dailyLossPctDec = refDailyDec.gt(0) ? netDailyLossDec.div(refDailyDec).mul(100) : new Decimal(0);

    const hwmDec = Decimal.max(new Decimal(snapshot.highWatermarkEquity), new Decimal(equity));
    drawdownPctDec = hwmDec.gt(0)
      ? hwmDec.minus(new Decimal(equity)).div(hwmDec).mul(100)
      : new Decimal(0);
  }

  const dailyLossOk = dailyLossPctDec.lt(new Decimal(effectiveProfile.effectiveDailyLossPct));
  checks.push({
    rule: 'MAX_DAILY_LOSS',
    passed: dailyLossOk,
    actual: `${dailyLossPctDec.toFixed(2)}% (${policy.dailyLossBasis} / ${policy.dailyResetTimezone})`,
    limit: `< ${effectiveProfile.effectiveDailyLossPct.toFixed(2)}%`,
    message: dailyLossOk
      ? 'Daily loss within owner-configured threshold.'
      : `Daily loss threshold (${effectiveProfile.effectiveDailyLossPct}%) breached.`,
  });
  if (!dailyLossOk) reasons.push('Daily loss limit breached.');

  const drawdownOk = drawdownPctDec.lt(new Decimal(effectiveProfile.effectiveDrawdownPct));
  checks.push({
    rule: 'MAX_DRAWDOWN',
    passed: drawdownOk,
    actual: `${drawdownPctDec.toFixed(2)}% (${policy.drawdownScope})`,
    limit: `< ${effectiveProfile.effectiveDrawdownPct.toFixed(2)}%`,
    message: drawdownOk
      ? 'Peak-to-current drawdown within owner-configured limit.'
      : `Maximum account drawdown (${effectiveProfile.effectiveDrawdownPct}%) breached.`,
  });
  if (!drawdownOk) reasons.push('Maximum drawdown limit breached.');

  const breachTypes: string[] = [];
  if (!dailyLossOk) breachTypes.push('MAX_DAILY_LOSS');
  if (!drawdownOk) breachTypes.push('MAX_DRAWDOWN');
  const breachDetected = breachTypes.length > 0;
  if (breachDetected) {
    handleRiskLimitBreach({
      env: input.environment,
      accountId: input.accountId,
      policy,
      breachTypes,
      dailyLossPct: dailyLossPctDec,
      drawdownPct: drawdownPctDec,
      intentId,
    });
  }

  const decision: 'APPROVED' | 'REJECTED' = reasons.length === 0 ? 'APPROVED' : 'REJECTED';
  const assessmentId = crypto.randomUUID();
  const createdAt = now.toISOString();

  db.prepare(
    `INSERT INTO risk_assessments (
      id, trading_intent_id, account_id, environment, policy_version, config_version, decision,
      requested_size, recommended_max_size, calculated_risk_amount, calculated_risk_pct,
      reward_risk_ratio, projected_margin_utilization_pct, checks_json, reasons_json,
      expires_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    assessmentId,
    intentId,
    input.accountId,
    input.environment,
    policy.version,
    policy.configVersion,
    decision,
    String(input.requestedSize),
    String(recommendedMaxSize),
    calculatedRiskDec.toFixed(2),
    calculatedRiskPctDec.toFixed(4),
    rewardRiskRatio !== null ? rewardRiskRatio.toFixed(4) : null,
    projectedMarginUtilizationPctDec.toFixed(4),
    JSON.stringify(checks),
    JSON.stringify(reasons),
    expiresAt,
    createdAt
  );

  appendAuditEvent({
    actor: input.source,
    action: decision === 'APPROVED' ? 'RISK_ASSESSMENT_APPROVED' : 'RISK_ASSESSMENT_REJECTED',
    entityType: 'RISK_ASSESSMENT',
    entityId: assessmentId,
    environment: input.environment,
    correlationId: intentId,
    result: decision === 'APPROVED' ? 'SUCCESS' : 'REJECTED',
    metadata: {
      epic: input.epic,
      side: input.side,
      requestedSize: input.requestedSize,
      recommendedMaxSize,
      configVersion: policy.configVersion,
      policyVersion: policy.version,
      effectiveLeverageCeiling: effectiveProfile.effectiveLeverageCeiling,
      reasons,
    },
  });

  return {
    id: assessmentId,
    tradingIntentId: intentId,
    accountId: input.accountId,
    environment: input.environment,
    policyVersion: policy.version,
    configVersion: policy.configVersion,
    decision,
    requestedSize: input.requestedSize,
    recommendedMaxSize,
    calculatedRiskAmount: Number(calculatedRiskDec.toFixed(2)),
    calculatedRiskPct: Number(calculatedRiskPctDec.toFixed(4)),
    rewardRiskRatio,
    projectedMarginUtilizationPct: Number(projectedMarginUtilizationPctDec.toFixed(4)),
    effectiveLeverageCeiling: effectiveProfile.effectiveLeverageCeiling,
    checks,
    reasons,
    breachDetected,
    expiresAt,
    createdAt,
  };
}

function assessProposalImpact(
  env: BrokerEnvironment,
  current: RiskPolicy,
  proposed: RiskPolicyInput
): RiskPolicyImpactAssessment {
  const openPositions = db
    .prepare(
      `SELECT epic, quantity, entry_price, current_price FROM positions
       WHERE environment = ? AND status IN ('OPEN', 'OPENING', 'MODIFYING', 'OPENING_UNKNOWN', 'MODIFY_UNKNOWN', 'CLOSE_UNKNOWN')`
    )
    .all(env) as Array<{
    epic: string;
    quantity: string;
    entry_price: string;
    current_price: string | null;
  }>;

  const pendingOrders = db
    .prepare(
      `SELECT COUNT(*) AS cnt FROM orders
       WHERE environment = ? AND status IN ('SUBMISSION_PENDING', 'SUBMITTED', 'SUBMISSION_UNKNOWN', 'RECONCILING', 'ACCEPTED')`
    )
    .get(env) as { cnt: number };

  const accRow = db
    .prepare(`SELECT equity, used_margin, currency FROM trading_accounts WHERE environment = ? ORDER BY preferred DESC LIMIT 1`)
    .get(env) as { equity: string; used_margin: string; currency: string } | undefined;

  const equity = accRow ? Number(accRow.equity) : 0;
  const usedMargin = accRow ? Number(accRow.used_margin) : 0;
  const effectiveCap = Math.min(proposed.allocatedCapital, equity > 0 ? equity : proposed.allocatedCapital);
  const currentMarginUtil =
    effectiveCap > 0 ? Number(((usedMargin / effectiveCap) * 100).toFixed(2)) : 0;

  const breaches: string[] = [];
  const warnings: string[] = [];

  if (openPositions.length > proposed.maxConcurrentPositions) {
    breaches.push(
      `Current open positions (${openPositions.length}) exceed proposed concurrency cap (${proposed.maxConcurrentPositions}).`
    );
  }
  if (currentMarginUtil > proposed.maxMarginUtilizationPct) {
    breaches.push(
      `Current margin utilization (${currentMarginUtil}%) exceeds proposed cap (${proposed.maxMarginUtilizationPct}%).`
    );
  }
  if (accRow && proposed.baseCurrency && accRow.currency.toUpperCase() !== proposed.baseCurrency.toUpperCase()) {
    warnings.push(
      `Configured currency (${proposed.baseCurrency}) differs from synced account currency (${accRow.currency}); Risk Engine will fail closed until matched.`
    );
  }
  if (proposed.maxPermittedLeverage > 30) {
    warnings.push(
      `Owner leverage 1:${proposed.maxPermittedLeverage} remains subject to stricter broker/regulatory instrument caps (e.g., 1:10–1:30).`
    );
  }

  let materialChange = false;
  for (const field of MATERIAL_POLICY_FIELDS) {
    if (String(current[field]) !== String(proposed[field])) {
      materialChange = true;
      break;
    }
  }

  const invalidatesLive = env === 'LIVE' && materialChange && current.liveAuthorizedByOwner;
  if (invalidatesLive) {
    warnings.push(
      'Material change to LIVE policy will revoke current Live Trading Authorization and require explicit Owner re-authorization.'
    );
  }

  return {
    openPositionsCount: openPositions.length,
    pendingOrdersCount: Number(pendingOrders?.cnt ?? 0),
    currentMarginUtilizationPct: currentMarginUtil,
    projectedBreachesOnCurrentExposure: breaches,
    materialChangeDetected: materialChange,
    invalidatesLiveAuthorization: invalidatesLive,
    warnings,
  };
}

export function proposeRiskPolicyChange(params: {
  environment: BrokerEnvironment;
  proposed: RiskPolicyInput;
  reason: string;
  sourceVersionId?: string | null;
}): RiskPolicyProposal {
  const current = getRiskPolicy(params.environment);
  const impact = assessProposalImpact(params.environment, current, params.proposed);
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  db.prepare(
    `INSERT INTO risk_policy_proposals (
      id, environment, base_config_version, proposed_json, impact_json,
      reason, status, source_version_id, created_at, confirmed_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'PENDING_CONFIRMATION', ?, ?, NULL)`
  ).run(
    id,
    params.environment,
    current.configVersion,
    JSON.stringify(params.proposed),
    JSON.stringify(impact),
    params.reason,
    params.sourceVersionId ?? null,
    createdAt
  );

  appendAuditEvent({
    actor: 'OWNER',
    action: 'RISK_POLICY_PROPOSAL_CREATED',
    entityType: 'RISK_POLICY_PROPOSAL',
    entityId: id,
    environment: params.environment,
    correlationId: id,
    result: 'INFO',
    metadata: {
      baseConfigVersion: current.configVersion,
      reason: params.reason,
      impact,
    },
  });

  return {
    id,
    environment: params.environment,
    baseConfigVersion: current.configVersion,
    proposedPolicy: params.proposed,
    impact,
    reason: params.reason,
    status: 'PENDING_CONFIRMATION',
    sourceVersionId: params.sourceVersionId ?? null,
    createdAt,
    confirmedAt: null,
  };
}

export function confirmRiskPolicyProposal(params: {
  proposalId: string;
  actor: string;
  confirmationNotes?: string;
}): {
  policy: RiskPolicy;
  versionRecord: RiskPolicyVersionRecord;
  liveAuthorizationInvalidated: boolean;
} {
  const row = db
    .prepare('SELECT * FROM risk_policy_proposals WHERE id = ?')
    .get(params.proposalId) as Record<string, unknown> | undefined;

  if (!row) {
    throw new Error('Risk policy proposal not found.');
  }
  if (String(row.status) !== 'PENDING_CONFIRMATION') {
    throw new Error(`Proposal is already ${row.status}.`);
  }

  const env = String(row.environment) as BrokerEnvironment;
  const current = getRiskPolicy(env);
  if (Number(row.base_config_version) !== current.configVersion) {
    db.prepare(`UPDATE risk_policy_proposals SET status = 'REJECTED' WHERE id = ?`).run(
      params.proposalId
    );
    throw new Error(
      `Stale proposal: policy updated from v${row.base_config_version} to v${current.configVersion}. Propose again.`
    );
  }

  const proposed = JSON.parse(String(row.proposed_json)) as RiskPolicyInput;
  const impact = JSON.parse(String(row.impact_json)) as RiskPolicyImpactAssessment;
  const nowIso = new Date().toISOString();
  const nextConfigVersion = current.configVersion + 1;
  const nextSemver = `1.${nextConfigVersion - 1}.0`;

  const prevVerRow = db
    .prepare('SELECT id FROM risk_policy_versions WHERE environment = ? AND config_version = ?')
    .get(env, current.configVersion) as { id: string } | undefined;

  // Material Live changes invalidate active Live Trading Authorization (Section 8)
  let liveInvalidated = false;
  let nextAllowLive = current.allowLiveExecution ? 1 : 0;
  let nextAuthOwner = current.liveAuthorizedByOwner ? 1 : 0;
  if (env === 'LIVE' && impact.invalidatesLiveAuthorization) {
    nextAllowLive = 0;
    nextAuthOwner = 0;
    liveInvalidated = true;
    db.prepare(
      `UPDATE live_authorizations
       SET status = 'INVALIDATED_BY_CHANGE', invalidation_reason = ?, revoked_at = ?
       WHERE environment = 'LIVE' AND status = 'ACTIVE'`
    ).run(
      `Material policy change to config v${nextConfigVersion}: ${String(row.reason)}`,
      nowIso
    );
  }

  // Note: Restoring a previous version NEVER silently reauthorizes Live trading (Section 9)
  if (row.source_version_id && env === 'LIVE') {
    nextAllowLive = 0;
    nextAuthOwner = 0;
  }

  db.prepare(
    `UPDATE risk_policies SET
      version = ?, config_version = ?, allocated_capital = ?, base_currency = ?,
      max_permitted_leverage = ?, max_risk_per_trade_pct = ?, max_daily_loss_pct = ?,
      max_drawdown_pct = ?, max_margin_utilization_pct = ?, max_instrument_exposure_pct = ?,
      max_concurrent_positions = ?, min_reward_risk_ratio = ?, max_spread_pct = ?,
      max_data_age_ms = ?, daily_loss_basis = ?, daily_reset_timezone = ?,
      daily_reset_hour = ?, drawdown_scope = ?, breach_action = ?,
      policy_review_required = ?, allow_live_execution = ?, live_authorized_by_owner = ?,
      updated_at = ?
    WHERE environment = ?`
  ).run(
    nextSemver,
    nextConfigVersion,
    proposed.allocatedCapital,
    proposed.baseCurrency.toUpperCase(),
    proposed.maxPermittedLeverage,
    proposed.maxRiskPerTradePct,
    proposed.maxDailyLossPct,
    proposed.maxDrawdownPct,
    proposed.maxMarginUtilizationPct,
    proposed.maxInstrumentExposurePct,
    proposed.maxConcurrentPositions,
    proposed.minRewardRiskRatio,
    proposed.maxSpreadPct,
    proposed.maxDataAgeMs,
    proposed.dailyLossBasis,
    proposed.dailyResetTimezone,
    proposed.dailyResetHour,
    proposed.drawdownScope,
    proposed.breachAction,
    proposed.policyReviewRequired ? 1 : 0,
    nextAllowLive,
    nextAuthOwner,
    nowIso,
    env
  );

  db.prepare(
    `UPDATE risk_policy_proposals SET status = 'CONFIRMED', confirmed_at = ? WHERE id = ?`
  ).run(nowIso, params.proposalId);

  const updatedPolicy = getRiskPolicy(env);
  const approvalAudit = appendAuditEvent({
    actor: params.actor,
    action: 'RISK_POLICY_CONFIRMED',
    entityType: 'RISK_POLICY',
    entityId: updatedPolicy.id,
    environment: env,
    correlationId: params.proposalId,
    result: 'SUCCESS',
    metadata: {
      configVersion: nextConfigVersion,
      policyVersion: nextSemver,
      reason: String(row.reason),
      confirmationNotes: params.confirmationNotes ?? '',
      liveInvalidated,
    },
  });

  const versionId = crypto.randomUUID();
  db.prepare(
    `INSERT INTO risk_policy_versions (
      id, environment, config_version, policy_version, policy_json,
      change_summary, impact_json, previous_version_id, approved_by,
      approval_event_id, effective_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    versionId,
    env,
    nextConfigVersion,
    nextSemver,
    JSON.stringify(updatedPolicy),
    String(row.reason),
    JSON.stringify(impact),
    prevVerRow?.id ?? null,
    params.actor,
    approvalAudit.id,
    nowIso,
    nowIso
  );

  // Record 10-field immutable field-level audit trail (Section 5)
  const trackedFields: Array<keyof RiskPolicyInput> = [
    'allocatedCapital',
    'baseCurrency',
    'maxPermittedLeverage',
    'maxRiskPerTradePct',
    'maxDailyLossPct',
    'maxDrawdownPct',
    'maxMarginUtilizationPct',
    'maxInstrumentExposurePct',
    'maxConcurrentPositions',
    'minRewardRiskRatio',
    'maxSpreadPct',
    'maxDataAgeMs',
    'dailyLossBasis',
    'dailyResetTimezone',
    'dailyResetHour',
    'drawdownScope',
    'breachAction',
    'policyReviewRequired',
  ];

  const insertConfigAudit = db.prepare(
    `INSERT INTO risk_config_audit_trail (
      id, environment, parameter_id, previous_value, new_value,
      configuration_version, risk_policy_version, authorizing_owner_id,
      approval_event_id, effective_activation_time, impact_assessment_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  for (const field of trackedFields) {
    const prevVal = String(current[field]);
    const nextVal = String(updatedPolicy[field]);
    if (prevVal !== nextVal) {
      insertConfigAudit.run(
        crypto.randomUUID(),
        env,
        field,
        prevVal,
        nextVal,
        nextConfigVersion,
        nextSemver,
        params.actor,
        approvalAudit.id,
        nowIso,
        JSON.stringify(impact),
        nowIso
      );
    }
  }

  return {
    policy: updatedPolicy,
    versionRecord: {
      id: versionId,
      environment: env,
      configVersion: nextConfigVersion,
      policyVersion: nextSemver,
      policy: updatedPolicy,
      changeSummary: String(row.reason),
      impact,
      previousVersionId: prevVerRow?.id ?? null,
      approvedBy: params.actor,
      approvalEventId: approvalAudit.id,
      effectiveAt: nowIso,
      createdAt: nowIso,
    },
    liveAuthorizationInvalidated: liveInvalidated,
  };
}

export function getRiskPolicyVersions(env: BrokerEnvironment): RiskPolicyVersionRecord[] {
  const rows = db
    .prepare(
      `SELECT * FROM risk_policy_versions WHERE environment = ? ORDER BY config_version DESC LIMIT 50`
    )
    .all(env) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: String(r.id),
    environment: String(r.environment) as BrokerEnvironment,
    configVersion: Number(r.config_version),
    policyVersion: String(r.policy_version),
    policy: JSON.parse(String(r.policy_json)) as RiskPolicy,
    changeSummary: String(r.change_summary),
    impact: r.impact_json ? (JSON.parse(String(r.impact_json)) as RiskPolicyImpactAssessment) : null,
    previousVersionId: r.previous_version_id ? String(r.previous_version_id) : null,
    approvedBy: String(r.approved_by),
    approvalEventId: String(r.approval_event_id),
    effectiveAt: String(r.effective_at),
    createdAt: String(r.created_at),
  }));
}

export function getRiskConfigAuditTrail(env: BrokerEnvironment): RiskConfigAuditRecord[] {
  const rows = db
    .prepare(
      `SELECT * FROM risk_config_audit_trail WHERE environment = ? ORDER BY created_at DESC LIMIT 100`
    )
    .all(env) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    environment: String(r.environment) as BrokerEnvironment,
    parameterId: String(r.parameter_id),
    previousValue: String(r.previous_value),
    newValue: String(r.new_value),
    configurationVersion: Number(r.configuration_version),
    riskPolicyVersion: String(r.risk_policy_version),
    authorizingOwnerId: String(r.authorizing_owner_id),
    approvalEventId: String(r.approval_event_id),
    effectiveActivationTime: String(r.effective_activation_time),
    impactAssessmentJson: String(r.impact_assessment_json),
    createdAt: String(r.created_at),
  }));
}

export function compareRiskPolicyVersions(
  fromVersionId: string,
  toVersionId: string
): Array<{ field: string; fromValue: string; toValue: string }> {
  const fromRow = db
    .prepare('SELECT policy_json FROM risk_policy_versions WHERE id = ?')
    .get(fromVersionId) as { policy_json: string } | undefined;
  const toRow = db
    .prepare('SELECT policy_json FROM risk_policy_versions WHERE id = ?')
    .get(toVersionId) as { policy_json: string } | undefined;

  if (!fromRow || !toRow) {
    throw new Error('Version record not found for comparison.');
  }

  const fromPolicy = JSON.parse(fromRow.policy_json) as RiskPolicy;
  const toPolicy = JSON.parse(toRow.policy_json) as RiskPolicy;
  const fields: Array<keyof RiskPolicy> = [
    'allocatedCapital',
    'baseCurrency',
    'maxPermittedLeverage',
    'maxRiskPerTradePct',
    'maxDailyLossPct',
    'maxDrawdownPct',
    'maxMarginUtilizationPct',
    'maxInstrumentExposurePct',
    'maxConcurrentPositions',
    'minRewardRiskRatio',
    'maxSpreadPct',
    'maxDataAgeMs',
    'dailyLossBasis',
    'dailyResetTimezone',
    'dailyResetHour',
    'drawdownScope',
    'breachAction',
  ];

  const diffs: Array<{ field: string; fromValue: string; toValue: string }> = [];
  for (const f of fields) {
    if (String(fromPolicy[f]) !== String(toPolicy[f])) {
      diffs.push({
        field: f,
        fromValue: String(fromPolicy[f]),
        toValue: String(toPolicy[f]),
      });
    }
  }
  return diffs;
}

export function proposeRestoreRiskPolicyVersion(params: {
  versionId: string;
  reason?: string;
}): RiskPolicyProposal {
  const row = db
    .prepare('SELECT * FROM risk_policy_versions WHERE id = ?')
    .get(params.versionId) as Record<string, unknown> | undefined;
  if (!row) {
    throw new Error('Historical configuration version not found.');
  }
  const historicalPolicy = JSON.parse(String(row.policy_json)) as RiskPolicy;
  const env = String(row.environment) as BrokerEnvironment;

  // Enforce safe restoration: never allow restoring unconfigured/unsafe invalid fields
  if (!historicalPolicy.baseCurrency || historicalPolicy.allocatedCapital <= 0) {
    throw new Error(
      'Cannot restore historical baseline without explicit valid baseCurrency and positive allocatedCapital.'
    );
  }

  return proposeRiskPolicyChange({
    environment: env,
    proposed: {
      allocatedCapital: historicalPolicy.allocatedCapital,
      baseCurrency: historicalPolicy.baseCurrency,
      maxPermittedLeverage: historicalPolicy.maxPermittedLeverage,
      maxRiskPerTradePct: historicalPolicy.maxRiskPerTradePct,
      maxDailyLossPct: historicalPolicy.maxDailyLossPct,
      maxDrawdownPct: historicalPolicy.maxDrawdownPct,
      maxMarginUtilizationPct: historicalPolicy.maxMarginUtilizationPct,
      maxInstrumentExposurePct: historicalPolicy.maxInstrumentExposurePct,
      maxConcurrentPositions: historicalPolicy.maxConcurrentPositions,
      minRewardRiskRatio: historicalPolicy.minRewardRiskRatio,
      maxSpreadPct: historicalPolicy.maxSpreadPct,
      maxDataAgeMs: historicalPolicy.maxDataAgeMs,
      dailyLossBasis: historicalPolicy.dailyLossBasis,
      dailyResetTimezone: historicalPolicy.dailyResetTimezone,
      dailyResetHour: historicalPolicy.dailyResetHour,
      drawdownScope: historicalPolicy.drawdownScope,
      breachAction: historicalPolicy.breachAction,
      policyReviewRequired: historicalPolicy.policyReviewRequired,
    },
    reason:
      params.reason ||
      `Restore configuration from v${row.config_version} (${row.policy_version}) — Live auth remains disabled`,
    sourceVersionId: params.versionId,
  });
}

export function upsertRiskScopeOverride(params: {
  environment: BrokerEnvironment;
  scopeType: 'INSTRUMENT' | 'STRATEGY';
  scopeKey: string;
  maxRiskPerTradePct: number | null;
  maxLeverage: number | null;
  maxExposurePct: number | null;
  maxDrawdownPct: number | null;
  enabled: boolean;
}): RiskScopeOverride {
  const nowIso = new Date().toISOString();
  const id = `ovr-${params.environment.toLowerCase()}-${params.scopeType.toLowerCase()}-${params.scopeKey}`;
  db.prepare(
    `INSERT INTO risk_scope_overrides (
      id, environment, scope_type, scope_key,
      max_risk_per_trade_pct, max_leverage, max_exposure_pct, max_drawdown_pct,
      enabled, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(environment, scope_type, scope_key) DO UPDATE SET
      max_risk_per_trade_pct = excluded.max_risk_per_trade_pct,
      max_leverage = excluded.max_leverage,
      max_exposure_pct = excluded.max_exposure_pct,
      max_drawdown_pct = excluded.max_drawdown_pct,
      enabled = excluded.enabled,
      updated_at = excluded.updated_at`
  ).run(
    id,
    params.environment,
    params.scopeType,
    params.scopeKey,
    params.maxRiskPerTradePct,
    params.maxLeverage,
    params.maxExposurePct,
    params.maxDrawdownPct,
    params.enabled ? 1 : 0,
    nowIso
  );

  appendAuditEvent({
    actor: 'OWNER',
    action: 'RISK_SCOPE_OVERRIDE_UPDATED',
    entityType: 'RISK_SCOPE_OVERRIDE',
    entityId: id,
    environment: params.environment,
    correlationId: crypto.randomUUID(),
    result: 'SUCCESS',
    metadata: params,
  });

  return {
    id,
    ...params,
    updatedAt: nowIso,
  };
}

export function setLiveTradingAuthorization(params: {
  authorize: boolean;
  confirmationPhrase?: string;
  brokerAccountId?: string;
  actor: string;
}): { policy: RiskPolicy; authorization: LiveAuthorizationRecord | null } {
  const livePolicy = getRiskPolicy('LIVE');
  const nowIso = new Date().toISOString();

  if (!params.authorize) {
    db.prepare(
      `UPDATE risk_policies SET allow_live_execution = 0, live_authorized_by_owner = 0, updated_at = ? WHERE environment = 'LIVE'`
    ).run(nowIso);
    db.prepare(
      `UPDATE live_authorizations SET status = 'REVOKED', revoked_at = ? WHERE environment = 'LIVE' AND status = 'ACTIVE'`
    ).run(nowIso);
    appendAuditEvent({
      actor: params.actor,
      action: 'LIVE_TRADING_REVOKED',
      entityType: 'RISK_POLICY',
      entityId: livePolicy.id,
      environment: 'LIVE',
      correlationId: crypto.randomUUID(),
      result: 'INFO',
      metadata: { configVersion: livePolicy.configVersion },
    });
    return { policy: getRiskPolicy('LIVE'), authorization: null };
  }

  if (params.confirmationPhrase !== 'AUTHORIZE LIVE CAPITAL') {
    throw new Error('CONFIRMATION_REQUIRED: Type exact confirmation phrase: AUTHORIZE LIVE CAPITAL');
  }
  if (!livePolicy.baseCurrency || livePolicy.baseCurrency.trim().length !== 3) {
    throw new Error('CURRENCY_REQUIRED: Configure explicit LIVE baseCurrency before authorizing Live trading.');
  }
  if (!params.brokerAccountId || !params.brokerAccountId.trim()) {
    throw new Error('ACCOUNT_REQUIRED: Select or specify a LIVE broker account ID for bound authorization.');
  }

  // Revoke any previous active record cleanly
  db.prepare(
    `UPDATE live_authorizations SET status = 'REVOKED', revoked_at = ? WHERE environment = 'LIVE' AND status = 'ACTIVE'`
  ).run(nowIso);

  const authId = crypto.randomUUID();
  db.prepare(
    `INSERT INTO live_authorizations (
      id, environment, broker_account_id, allocated_capital, max_permitted_leverage,
      max_daily_loss_pct, max_drawdown_pct, policy_version, config_version,
      confirmation_phrase, authorized_by, status, invalidation_reason, authorized_at, revoked_at
    ) VALUES (?, 'LIVE', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', NULL, ?, NULL)`
  ).run(
    authId,
    params.brokerAccountId.trim(),
    String(livePolicy.allocatedCapital),
    livePolicy.maxPermittedLeverage,
    String(livePolicy.maxDailyLossPct),
    String(livePolicy.maxDrawdownPct),
    livePolicy.version,
    livePolicy.configVersion,
    params.confirmationPhrase,
    params.actor,
    nowIso
  );

  db.prepare(
    `UPDATE risk_policies SET allow_live_execution = 1, live_authorized_by_owner = 1, updated_at = ? WHERE environment = 'LIVE'`
  ).run(nowIso);

  appendAuditEvent({
    actor: params.actor,
    action: 'LIVE_TRADING_AUTHORIZED',
    entityType: 'LIVE_AUTHORIZATION',
    entityId: authId,
    environment: 'LIVE',
    correlationId: authId,
    result: 'SUCCESS',
    metadata: {
      brokerAccountId: params.brokerAccountId.trim(),
      allocatedCapital: livePolicy.allocatedCapital,
      baseCurrency: livePolicy.baseCurrency,
      maxPermittedLeverage: livePolicy.maxPermittedLeverage,
      maxDailyLossPct: livePolicy.maxDailyLossPct,
      maxDrawdownPct: livePolicy.maxDrawdownPct,
      policyVersion: livePolicy.version,
      configVersion: livePolicy.configVersion,
    },
  });

  return {
    policy: getRiskPolicy('LIVE'),
    authorization: getActiveLiveAuthorization(),
  };
}
