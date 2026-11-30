import crypto from 'node:crypto';
import { appendAuditEvent, db, getRiskPolicy } from './db.ts';
import { capitalAdapter } from './capitalAdapter.ts';
import type {
  RiskAssessmentResult,
  RiskCheckDetail,
  TradingIntentInput,
} from './types.ts';

function floorToIncrement(value: number, increment: number): number {
  if (increment <= 0) return value;
  const steps = Math.floor(value / increment + 1e-9);
  const rounded = steps * increment;
  return Number(rounded.toFixed(6));
}

export function evaluateTradingIntent(input: TradingIntentInput): RiskAssessmentResult {
  const policy = getRiskPolicy();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 60_000).toISOString();
  const checks: RiskCheckDetail[] = [];
  const reasons: string[] = [];

  // Persist trading intent
  const intentId = crypto.randomUUID();
  db.prepare(
    `INSERT INTO trading_intents (
      id, account_id, environment, epic, strategy_id, source,
      side, order_type, requested_size, entry_price, stop_loss, take_profit, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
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

  // 2. Live Trading Authorization Gate
  if (input.environment === 'LIVE') {
    const liveOk = policy.allowLiveExecution && policy.liveAuthorizedByOwner;
    checks.push({
      rule: 'LIVE_TRADING_AUTHORIZATION',
      passed: liveOk,
      actual: liveOk ? 'AUTHORIZED' : 'DISABLED',
      limit: 'Owner Authorization Required',
      message: liveOk
        ? 'Live trading explicitly authorized by owner.'
        : 'Live trading is disabled by default until explicit owner authorization.',
    });
    if (!liveOk) {
      reasons.push('Live execution is not authorized by the platform owner.');
    }
  } else {
    checks.push({
      rule: 'ENVIRONMENT_ISOLATION',
      passed: true,
      actual: 'DEMO',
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

  // 4. Account & Margin State (Fail-Closed if missing)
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

  // 5. Market Data Freshness & Spread Gate
  const liveQuote = capitalAdapter.getQuote(input.epic);
  const referencePrice =
    input.entryPrice ??
    (liveQuote ? (input.side === 'BUY' ? liveQuote.ask : liveQuote.bid) : 0);

  if (liveQuote) {
    const ageMs = Date.now() - new Date(liveQuote.receivedAt).getTime();
    const fresh = ageMs <= policy.maxDataAgeMs;
    checks.push({
      rule: 'MARKET_DATA_FRESHNESS',
      passed: fresh,
      actual: `${ageMs} ms`,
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

  // 6. Stop-Loss Directional Validity & Reward/Risk Check
  let stopDistance = 0;
  let rewardRiskRatio: number | null = null;
  if (referencePrice > 0) {
    const validStopSide =
      input.side === 'BUY'
        ? input.stopLoss > 0 && input.stopLoss < referencePrice
        : input.stopLoss > referencePrice;
    stopDistance = Math.abs(referencePrice - input.stopLoss);

    checks.push({
      rule: 'STOP_LOSS_DIRECTION',
      passed: validStopSide && stopDistance > 0,
      actual: `SL ${input.stopLoss} vs Entry ${referencePrice.toFixed(4)}`,
      limit: input.side === 'BUY' ? 'SL < Entry' : 'SL > Entry',
      message: validStopSide
        ? 'Stop-loss correctly positioned relative to entry.'
        : 'Stop-loss is missing or placed on the wrong side of entry price.',
    });
    if (!validStopSide || stopDistance <= 0) {
      reasons.push('Invalid stop-loss placement.');
    }

    if (input.takeProfit !== undefined && input.takeProfit > 0 && stopDistance > 0) {
      const validTpSide =
        input.side === 'BUY'
          ? input.takeProfit > referencePrice
          : input.takeProfit < referencePrice;
      const rewardDistance = Math.abs(input.takeProfit - referencePrice);
      rewardRiskRatio = validTpSide ? rewardDistance / stopDistance : 0;
      const rrOk = validTpSide && rewardRiskRatio >= policy.minRewardRiskRatio;

      checks.push({
        rule: 'REWARD_TO_RISK_RATIO',
        passed: rrOk,
        actual: rewardRiskRatio.toFixed(2),
        limit: `>= ${policy.minRewardRiskRatio.toFixed(2)}`,
        message: rrOk
          ? `Reward/Risk ratio ${rewardRiskRatio.toFixed(2)} meets minimum.`
          : `Reward/Risk ratio ${rewardRiskRatio.toFixed(2)} is below ${policy.minRewardRiskRatio.toFixed(2)}.`,
      });
      if (!rrOk) {
        reasons.push('Reward-to-risk ratio below policy minimum.');
      }
    }
  }

  // 7. Mathematical Position Sizing & Risk Budget Check: R = E * r, Q_allowed = floor((R / D) / dQ) * dQ
  const minSize = instrument ? Number(instrument.minimum_size) : 0.1;
  const sizeIncrement = instrument ? Number(instrument.size_increment) : 0.1;
  const marginRatePct = instrument ? Number(instrument.margin_rate_pct) : 5.0;

  const maxMonetaryRisk = equity * (policy.maxRiskPerTradePct / 100);
  const rawMaxSize = stopDistance > 0 ? maxMonetaryRisk / stopDistance : 0;
  const recommendedMaxSize = floorToIncrement(rawMaxSize, sizeIncrement);

  const calculatedRiskAmount = input.requestedSize * stopDistance;
  const calculatedRiskPct = equity > 0 ? (calculatedRiskAmount / equity) * 100 : 100;

  const sizeMinOk = input.requestedSize >= minSize;
  checks.push({
    rule: 'MINIMUM_DEAL_SIZE',
    passed: sizeMinOk,
    actual: String(input.requestedSize),
    limit: `>= ${minSize}`,
    message: sizeMinOk
      ? 'Requested size meets broker minimum.'
      : `Size ${input.requestedSize} is below broker minimum ${minSize}.`,
  });
  if (!sizeMinOk) reasons.push(`Requested size below broker minimum (${minSize}).`);

  const riskBudgetOk =
    hasValidAccount && calculatedRiskPct <= policy.maxRiskPerTradePct + 1e-6;
  checks.push({
    rule: 'MAX_RISK_PER_TRADE',
    passed: riskBudgetOk,
    actual: `${calculatedRiskPct.toFixed(2)}% ($${calculatedRiskAmount.toFixed(2)})`,
    limit: `<= ${policy.maxRiskPerTradePct.toFixed(2)}% ($${maxMonetaryRisk.toFixed(2)})`,
    message: riskBudgetOk
      ? 'Trade risk within per-trade budget.'
      : `Trade risk ${calculatedRiskPct.toFixed(2)}% exceeds ${policy.maxRiskPerTradePct}% cap. Max allowed size: ${recommendedMaxSize}.`,
  });
  if (!riskBudgetOk) {
    reasons.push(
      `Risk per trade (${calculatedRiskPct.toFixed(2)}%) exceeds limit (${policy.maxRiskPerTradePct}%).`
    );
  }

  // 8. Margin & Concurrent Positions Check
  const estimatedNotional = input.requestedSize * referencePrice;
  const requiredMargin = estimatedNotional * (marginRatePct / 100);
  const projectedMarginUtilizationPct =
    equity > 0 ? ((usedMargin + requiredMargin) / equity) * 100 : 100;
  const marginOk =
    hasValidAccount &&
    requiredMargin <= available &&
    projectedMarginUtilizationPct <= policy.maxMarginUtilizationPct;

  checks.push({
    rule: 'MARGIN_UTILIZATION_CAP',
    passed: marginOk,
    actual: `${projectedMarginUtilizationPct.toFixed(2)}%`,
    limit: `<= ${policy.maxMarginUtilizationPct.toFixed(2)}%`,
    message: marginOk
      ? 'Projected margin utilization within policy cap.'
      : `Projected margin utilization ${projectedMarginUtilizationPct.toFixed(2)}% exceeds limit or available margin.`,
  });
  if (!marginOk) reasons.push('Insufficient margin or margin utilization limit exceeded.');

  const openPosRow = db
    .prepare(
      `SELECT COUNT(*) AS cnt FROM positions WHERE account_id = ? AND environment = ? AND status IN ('OPEN', 'OPENING', 'MODIFYING')`
    )
    .get(input.accountId, input.environment) as { cnt: number };
  const openCount = Number(openPosRow?.cnt ?? 0);
  const concurrencyOk = openCount < policy.maxConcurrentPositions;
  checks.push({
    rule: 'MAX_CONCURRENT_POSITIONS',
    passed: concurrencyOk,
    actual: `${openCount} open`,
    limit: `< ${policy.maxConcurrentPositions}`,
    message: concurrencyOk
      ? 'Concurrent position count within limit.'
      : `Maximum concurrent positions (${policy.maxConcurrentPositions}) reached.`,
  });
  if (!concurrencyOk) reasons.push('Maximum concurrent positions reached.');

  // 9. Daily Loss & Drawdown Check
  const dailyLossPct = balance > 0 && equity < balance ? ((balance - equity) / balance) * 100 : 0;
  const dailyLossOk = dailyLossPct < policy.maxDailyLossPct;
  checks.push({
    rule: 'MAX_DAILY_LOSS',
    passed: dailyLossOk,
    actual: `${dailyLossPct.toFixed(2)}%`,
    limit: `< ${policy.maxDailyLossPct.toFixed(2)}%`,
    message: dailyLossOk
      ? 'Daily loss within permitted threshold.'
      : 'Daily loss threshold breached.',
  });
  if (!dailyLossOk) reasons.push('Daily loss limit breached.');

  const decision: 'APPROVED' | 'REJECTED' = reasons.length === 0 ? 'APPROVED' : 'REJECTED';
  const assessmentId = crypto.randomUUID();
  const createdAt = now.toISOString();

  db.prepare(
    `INSERT INTO risk_assessments (
      id, trading_intent_id, account_id, environment, policy_version, decision,
      requested_size, recommended_max_size, calculated_risk_amount, calculated_risk_pct,
      reward_risk_ratio, projected_margin_utilization_pct, checks_json, reasons_json,
      expires_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    assessmentId,
    intentId,
    input.accountId,
    input.environment,
    policy.version,
    decision,
    String(input.requestedSize),
    String(recommendedMaxSize),
    String(calculatedRiskAmount.toFixed(2)),
    String(calculatedRiskPct.toFixed(4)),
    rewardRiskRatio !== null ? String(rewardRiskRatio.toFixed(4)) : null,
    String(projectedMarginUtilizationPct.toFixed(4)),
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
      reasons,
    },
  });

  return {
    id: assessmentId,
    tradingIntentId: intentId,
    accountId: input.accountId,
    environment: input.environment,
    policyVersion: policy.version,
    decision,
    requestedSize: input.requestedSize,
    recommendedMaxSize,
    calculatedRiskAmount,
    calculatedRiskPct,
    rewardRiskRatio,
    projectedMarginUtilizationPct,
    checks,
    reasons,
    expiresAt,
    createdAt,
  };
}
