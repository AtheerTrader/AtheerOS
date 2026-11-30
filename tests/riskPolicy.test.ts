import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import crypto from 'node:crypto';

// Isolate all automated tests to an in-memory SQLite database
process.env.ATHEER_DB_PATH = ':memory:';

const dbMod = await import('../src/server/db.ts');
const riskMod = await import('../src/server/riskEngine.ts');
const gatewayMod = await import('../src/server/executionGateway.ts');
const adapterMod = await import('../src/server/capitalAdapter.ts');

const { db, initDatabase, getRiskPolicy, getActiveLiveAuthorization, getPortfolioSnapshot } = dbMod;
const {
  evaluateTradingIntent,
  resolveEffectiveRiskProfile,
  proposeRiskPolicyChange,
  confirmRiskPolicyProposal,
  getRiskPolicyVersions,
  getRiskConfigAuditTrail,
  compareRiskPolicyVersions,
  proposeRestoreRiskPolicyVersion,
  upsertRiskScopeOverride,
  upsertPortfolioSnapshot,
  setLiveTradingAuthorization,
} = riskMod;
const { executeApprovedOrder } = gatewayMod;
const { capitalAdapter } = adapterMod;

function seedTestAccount(params: {
  accountId: string;
  environment: 'DEMO' | 'LIVE';
  currency: string;
  balance: number;
  equity: number;
  available: number;
  usedMargin?: number;
}) {
  const now = new Date().toISOString();
  db.prepare(
    `INSERT OR REPLACE INTO trading_accounts (
      id, broker_account_id, environment, account_name, currency,
      balance, available, equity, profit_loss, used_margin, preferred, last_synced_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
  ).run(
    `${params.environment.toLowerCase()}-${params.accountId}`,
    params.accountId,
    params.environment,
    `Test ${params.environment} Account`,
    params.currency,
    String(params.balance),
    String(params.available),
    String(params.equity),
    String(params.equity - params.balance),
    String(params.usedMargin ?? 0),
    now
  );
}

function mockBrokerConnected(env: 'DEMO' | 'LIVE', accountId: string, quotes: Record<string, { bid: number; ask: number }>) {
  vi.spyOn(capitalAdapter, 'getDiagnostics').mockReturnValue({
    environment: env,
    restBaseUrl: 'https://demo-api-capital.backend-capital.com',
    wsEndpoint: 'wss://api-streaming-capital.backend-capital.com/connect',
    connected: true,
    wsConnected: true,
    hasEnvCredentials: { DEMO: false, LIVE: false },
    hasSessionCredentials: { DEMO: true, LIVE: false },
    currentAccountId: accountId,
    connectedAt: new Date().toISOString(),
    lastPingAt: new Date().toISOString(),
    subscribedEpicsCount: Object.keys(quotes).length,
    maxSubscriptions: 40,
    demoHourlyOrderCount: 0,
    demoHourlyOrderLimit: 1000,
    lastError: null,
  });

  vi.spyOn(capitalAdapter, 'getQuote').mockImplementation((epic: string) => {
    const q = quotes[epic];
    if (!q) return null;
    const mid = (q.bid + q.ask) / 2;
    const spread = Math.max(0, q.ask - q.bid);
    return {
      epic,
      symbol: epic,
      bid: q.bid,
      ask: q.ask,
      mid,
      spread,
      spreadPct: mid > 0 ? (spread / mid) * 100 : 0,
      brokerTimestamp: new Date().toISOString(),
      receivedAt: new Date().toISOString(),
      source: 'CAPITAL_COM_WS',
      stale: false,
    };
  });
}

function baseDemoPolicyInput(overrides: Partial<Parameters<typeof proposeRiskPolicyChange>[0]['proposed']> = {}) {
  return {
    allocatedCapital: 10000,
    baseCurrency: 'USD',
    maxPermittedLeverage: 200,
    maxRiskPerTradePct: 1.0,
    maxDailyLossPct: 10.0,
    maxDrawdownPct: 10.0,
    maxMarginUtilizationPct: 50.0,
    maxInstrumentExposurePct: 100.0,
    maxConcurrentPositions: 4,
    minRewardRiskRatio: 1.5,
    maxSpreadPct: 0.5,
    maxDataAgeMs: 15000,
    dailyLossBasis: 'START_OF_DAY_EQUITY' as const,
    dailyResetTimezone: 'UTC',
    dailyResetHour: 0,
    drawdownScope: 'ACCOUNT_WIDE' as const,
    breachAction: 'BLOCK_NEW_ORDERS' as const,
    policyReviewRequired: true,
    ...overrides,
  };
}

describe('ATHEER Trading Pro — Owner-Configurable Capital, Leverage & Risk Governance', () => {
  beforeAll(() => {
    initDatabase();
  });

  beforeEach(() => {
    vi.restoreAllMocks();
    // Reset tables cleanly between tests while preserving initial v1 policy invariants when needed
    db.exec(`
      DELETE FROM orders;
      DELETE FROM risk_assessments;
      DELETE FROM trading_intents;
      DELETE FROM positions;
      DELETE FROM portfolio_snapshots;
      DELETE FROM trading_accounts;
      DELETE FROM risk_scope_overrides;
      DELETE FROM risk_policy_proposals;
      DELETE FROM risk_config_audit_trail;
      DELETE FROM risk_policy_versions;
      DELETE FROM live_authorizations;
      DELETE FROM notifications;
      DELETE FROM risk_policies;
    `);
    initDatabase();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('Criterion 2 & 9: initializes isolated DEMO & LIVE defaults (100 capital, 1:200 lev, 10% daily/DD, explicit currency unset, live disabled)', () => {
    const demo = getRiskPolicy('DEMO');
    const live = getRiskPolicy('LIVE');

    expect(demo.allocatedCapital).toBe(100);
    expect(demo.maxPermittedLeverage).toBe(200);
    expect(demo.maxDailyLossPct).toBe(10);
    expect(demo.maxDrawdownPct).toBe(10);
    expect(demo.baseCurrency).toBe('');
    expect(demo.policyReviewRequired).toBe(true);
    expect(demo.explicitOwnerAuthorizationRequired).toBe(true);
    expect(demo.allowLiveExecution).toBe(false);
    expect(demo.liveAuthorizedByOwner).toBe(false);

    expect(live.allocatedCapital).toBe(100);
    expect(live.maxPermittedLeverage).toBe(200);
    expect(live.maxDailyLossPct).toBe(10);
    expect(live.maxDrawdownPct).toBe(10);
    expect(live.baseCurrency).toBe('');
    expect(live.allowLiveExecution).toBe(false);
    expect(live.liveAuthorizedByOwner).toBe(false);

    // Mutating DEMO must never mutate LIVE
    const prop = proposeRiskPolicyChange({
      environment: 'DEMO',
      proposed: baseDemoPolicyInput({ allocatedCapital: 5000, maxPermittedLeverage: 50 }),
      reason: 'Configure DEMO test budget',
    });
    confirmRiskPolicyProposal({ proposalId: prop.id, actor: 'OWNER' });

    expect(getRiskPolicy('DEMO').allocatedCapital).toBe(5000);
    expect(getRiskPolicy('LIVE').allocatedCapital).toBe(100);
    expect(getRiskPolicy('LIVE').maxPermittedLeverage).toBe(200);
    expect(getRiskPolicy('LIVE').baseCurrency).toBe('');
  });

  it('Criterion 4: requires explicit base currency matching account and enforces fail-closed FX conversion', () => {
    seedTestAccount({
      accountId: 'DEMO-USD-1',
      environment: 'DEMO',
      currency: 'USD',
      balance: 10000,
      equity: 10000,
      available: 10000,
    });
    mockBrokerConnected('DEMO', 'DEMO-USD-1', { GOLD: { bid: 2600, ask: 2601 } });

    // 1. Default policy has baseCurrency === '' -> must fail closed
    const unconfiguredRes = evaluateTradingIntent({
      accountId: 'DEMO-USD-1',
      environment: 'DEMO',
      epic: 'GOLD',
      source: 'MANUAL',
      side: 'BUY',
      orderType: 'MARKET',
      requestedSize: 0.1,
      stopLoss: 2580,
      takeProfit: 2640,
    });
    expect(unconfiguredRes.decision).toBe('REJECTED');
    expect(unconfiguredRes.checks.find((c) => c.rule === 'ACCOUNT_CURRENCY_EXPLICIT')?.passed).toBe(false);

    // 2. Configure EUR base currency against a EUR account, but omit EURUSD FX rate -> CURRENCY_MISMATCH_BLOCKED
    seedTestAccount({
      accountId: 'DEMO-EUR-1',
      environment: 'DEMO',
      currency: 'EUR',
      balance: 10000,
      equity: 10000,
      available: 10000,
    });
    const eurProp = proposeRiskPolicyChange({
      environment: 'DEMO',
      proposed: baseDemoPolicyInput({ baseCurrency: 'EUR' }),
      reason: 'Set EUR account currency',
    });
    confirmRiskPolicyProposal({ proposalId: eurProp.id, actor: 'OWNER' });

    const missingFxRes = evaluateTradingIntent({
      accountId: 'DEMO-EUR-1',
      environment: 'DEMO',
      epic: 'GOLD',
      source: 'MANUAL',
      side: 'BUY',
      orderType: 'MARKET',
      requestedSize: 0.1,
      stopLoss: 2580,
      takeProfit: 2640,
    });
    expect(missingFxRes.decision).toBe('REJECTED');
    expect(missingFxRes.reasons).toContain('CURRENCY_MISMATCH_BLOCKED');

    // 3. Provide fresh EURUSD FX quote (1 EUR = 1.10 USD) -> USD risk converts to EUR via 1/1.10
    mockBrokerConnected('DEMO', 'DEMO-EUR-1', {
      GOLD: { bid: 2600, ask: 2601 },
      EURUSD: { bid: 1.0998, ask: 1.1002 },
    });
    const convertedRes = evaluateTradingIntent({
      accountId: 'DEMO-EUR-1',
      environment: 'DEMO',
      epic: 'GOLD',
      source: 'MANUAL',
      side: 'BUY',
      orderType: 'MARKET',
      requestedSize: 0.1,
      stopLoss: 2580,
      takeProfit: 2640,
    });
    expect(convertedRes.decision).toBe('APPROVED');
    expect(convertedRes.calculatedRiskAmount).toBeCloseTo(2.1 / 1.1, 1);
  });

  it('Criterion 1 & 11: enforces 5-tier constraint hierarchy (most restrictive of owner, broker, regulatory, and overrides)', () => {
    const prop = proposeRiskPolicyChange({
      environment: 'DEMO',
      proposed: baseDemoPolicyInput({ maxPermittedLeverage: 200 }),
      reason: 'Set owner leverage to 1:200',
    });
    confirmRiskPolicyProposal({ proposalId: prop.id, actor: 'OWNER' });

    // Owner 1:200 vs Gold broker/reg 1:20 -> 1:20 wins
    const goldProfile = resolveEffectiveRiskProfile('DEMO', 'GOLD');
    expect(goldProfile.effectiveLeverageCeiling).toBe(20);
    expect(goldProfile.regulatoryMaxLeverage).toBe(20);

    // Owner 1:200 vs Oil broker/reg 1:10 -> 1:10 wins
    const oilProfile = resolveEffectiveRiskProfile('DEMO', 'OIL_CRUDE');
    expect(oilProfile.effectiveLeverageCeiling).toBe(10);
    expect(oilProfile.regulatoryMaxLeverage).toBe(10);

    // Owner lowers leverage tighter than broker (1:5) -> 1:5 wins
    const propTight = proposeRiskPolicyChange({
      environment: 'DEMO',
      proposed: baseDemoPolicyInput({ maxPermittedLeverage: 5 }),
      reason: 'Tighten leverage below broker cap',
    });
    confirmRiskPolicyProposal({ proposalId: propTight.id, actor: 'OWNER' });
    expect(resolveEffectiveRiskProfile('DEMO', 'GOLD').effectiveLeverageCeiling).toBe(5);

    // Strategy disabled override blocks intent execution
    upsertRiskScopeOverride({
      environment: 'DEMO',
      scopeType: 'STRATEGY',
      scopeKey: 'strat-ema-adx-trend',
      maxRiskPerTradePct: 0.5,
      maxLeverage: null,
      maxExposurePct: null,
      maxDrawdownPct: null,
      enabled: false,
    });

    seedTestAccount({
      accountId: 'DEMO-USD-1',
      environment: 'DEMO',
      currency: 'USD',
      balance: 10000,
      equity: 10000,
      available: 10000,
    });
    mockBrokerConnected('DEMO', 'DEMO-USD-1', { GOLD: { bid: 2600, ask: 2601 } });

    const stratDisabledRes = evaluateTradingIntent({
      accountId: 'DEMO-USD-1',
      environment: 'DEMO',
      epic: 'GOLD',
      strategyId: 'strat-ema-adx-trend',
      source: 'STRATEGY',
      side: 'BUY',
      orderType: 'MARKET',
      requestedSize: 0.1,
      stopLoss: 2580,
      takeProfit: 2640,
    });
    expect(stratDisabledRes.decision).toBe('REJECTED');
    expect(stratDisabledRes.checks.find((c) => c.rule === 'STRATEGY_RISK_SCOPE_ENABLED')?.passed).toBe(false);
  });

  it('Criterion 7 & 8: enforces 7-step review/confirm lifecycle, immutable versioning, 10-field audit trail, comparison & safe restore', () => {
    const v1List = getRiskPolicyVersions('DEMO');
    expect(v1List.length).toBe(1);
    const v1Id = v1List[0].id;

    // Step 1-4: Propose (must NOT mutate active policy until confirmed)
    const prop2 = proposeRiskPolicyChange({
      environment: 'DEMO',
      proposed: baseDemoPolicyInput({ allocatedCapital: 2500, maxDailyLossPct: 8.0 }),
      reason: 'Increase capital to 2500 USD and tighten daily loss to 8%',
    });
    expect(prop2.status).toBe('PENDING_CONFIRMATION');
    expect(getRiskPolicy('DEMO').allocatedCapital).toBe(100);
    expect(getRiskPolicy('DEMO').configVersion).toBe(1);

    // Step 5-7: Explicit Confirm
    const confirmed2 = confirmRiskPolicyProposal({
      proposalId: prop2.id,
      actor: 'OWNER',
      confirmationNotes: 'Verified impact on open exposure',
    });
    expect(confirmed2.policy.configVersion).toBe(2);
    expect(confirmed2.policy.allocatedCapital).toBe(2500);
    expect(confirmed2.policy.maxDailyLossPct).toBe(8);

    // 10-field audit trail recorded
    const audits = getRiskConfigAuditTrail('DEMO');
    const capAudit = audits.find((a) => a.parameterId === 'allocatedCapital');
    expect(capAudit).toBeDefined();
    expect(capAudit?.previousValue).toBe('100');
    expect(capAudit?.newValue).toBe('2500');
    expect(capAudit?.configurationVersion).toBe(2);
    expect(capAudit?.authorizingOwnerId).toBe('OWNER');

    // Propose & confirm v3
    const prop3 = proposeRiskPolicyChange({
      environment: 'DEMO',
      proposed: baseDemoPolicyInput({ allocatedCapital: 5000, maxDailyLossPct: 5.0 }),
      reason: 'Scale capital to 5000 USD',
    });
    const confirmed3 = confirmRiskPolicyProposal({ proposalId: prop3.id, actor: 'OWNER' });

    // Compare v2 vs v3
    const diffs = compareRiskPolicyVersions(confirmed2.versionRecord.id, confirmed3.versionRecord.id);
    expect(diffs.some((d) => d.field === 'allocatedCapital' && d.fromValue === '2500' && d.toValue === '5000')).toBe(true);
    expect(diffs.some((d) => d.field === 'maxDailyLossPct' && d.fromValue === '8' && d.toValue === '5')).toBe(true);

    // Safe restore refuses unconfigured v1 (empty baseCurrency), accepts valid v2 via confirmation proposal
    expect(() => proposeRestoreRiskPolicyVersion({ versionId: v1Id })).toThrow();

    const restoreProp = proposeRestoreRiskPolicyVersion({ versionId: confirmed2.versionRecord.id });
    expect(getRiskPolicy('DEMO').allocatedCapital).toBe(5000); // Not active until confirmed
    const restored = confirmRiskPolicyProposal({ proposalId: restoreProp.id, actor: 'OWNER' });
    expect(restored.policy.configVersion).toBe(4);
    expect(restored.policy.allocatedCapital).toBe(2500);
  });

  it('Criterion 10: blocks new risk-increasing orders, pauses automated strategies, notifies & audits on daily loss / drawdown breach', () => {
    const prop = proposeRiskPolicyChange({
      environment: 'DEMO',
      proposed: baseDemoPolicyInput({
        allocatedCapital: 1000,
        maxDailyLossPct: 10,
        maxDrawdownPct: 10,
        breachAction: 'ACTIVATE_EMERGENCY_STOP',
      }),
      reason: 'Set 10% daily loss & drawdown limit',
    });
    confirmRiskPolicyProposal({ proposalId: prop.id, actor: 'OWNER' });

    // Enable an automated strategy to verify breach auto-pauses strategies
    db.prepare(`UPDATE strategies SET enabled = 1 WHERE id = 'strat-ema-adx-trend'`).run();

    // Seed snapshot with Day Start & High Watermark at 1000, then drop equity to 890 (11% loss)
    upsertPortfolioSnapshot({
      accountId: 'DEMO-USD-1',
      environment: 'DEMO',
      currency: 'USD',
      equity: 1000,
      balance: 1000,
      unrealizedPnl: 0,
    });
    seedTestAccount({
      accountId: 'DEMO-USD-1',
      environment: 'DEMO',
      currency: 'USD',
      balance: 950,
      equity: 890,
      available: 850,
    });
    upsertPortfolioSnapshot({
      accountId: 'DEMO-USD-1',
      environment: 'DEMO',
      currency: 'USD',
      equity: 890,
      balance: 950,
      unrealizedPnl: -60,
    });
    expect(getPortfolioSnapshot('DEMO-USD-1', 'DEMO')?.highWatermarkEquity).toBe(1000);

    mockBrokerConnected('DEMO', 'DEMO-USD-1', { GOLD: { bid: 2600, ask: 2601 } });

    const breachRes = evaluateTradingIntent({
      accountId: 'DEMO-USD-1',
      environment: 'DEMO',
      epic: 'GOLD',
      source: 'MANUAL',
      side: 'BUY',
      orderType: 'MARKET',
      requestedSize: 0.1,
      stopLoss: 2580,
      takeProfit: 2640,
    });

    expect(breachRes.decision).toBe('REJECTED');
    expect(breachRes.breachDetected).toBe(true);
    expect(breachRes.checks.find((c) => c.rule === 'MAX_DAILY_LOSS')?.passed).toBe(false);
    expect(breachRes.checks.find((c) => c.rule === 'MAX_DRAWDOWN')?.passed).toBe(false);

    // Automated strategies paused & Emergency Stop Level raised
    const strat = db.prepare(`SELECT enabled FROM strategies WHERE id = 'strat-ema-adx-trend'`).get() as { enabled: number };
    expect(strat.enabled).toBe(0);
    expect(getRiskPolicy('DEMO').emergencyStopLevel).toBeGreaterThanOrEqual(2);

    // Critical notification & audit event emitted
    const notif = db.prepare(`SELECT * FROM notifications WHERE category = 'RISK_LIMIT_BREACH'`).get() as Record<string, unknown> | undefined;
    expect(notif).toBeDefined();
    expect(notif?.severity).toBe('CRITICAL');
  });

  it('Criterion 12: binds Live trading authorization to account + policy parameters and auto-invalidates on material Live policy change', () => {
    // Cannot authorize Live while baseCurrency is unconfigured or phrase/accountId missing
    expect(() =>
      setLiveTradingAuthorization({
        authorize: true,
        confirmationPhrase: 'AUTHORIZE LIVE CAPITAL',
        brokerAccountId: 'LIVE-ACC-1',
        actor: 'OWNER',
      })
    ).toThrow(/CURRENCY_REQUIRED/);

    // Configure LIVE policy with USD & 100 capital
    const liveProp = proposeRiskPolicyChange({
      environment: 'LIVE',
      proposed: baseDemoPolicyInput({ allocatedCapital: 100, baseCurrency: 'USD', maxInstrumentExposurePct: 500 }),
      reason: 'Configure LIVE currency & exposure',
    });
    confirmRiskPolicyProposal({ proposalId: liveProp.id, actor: 'OWNER' });

    // Wrong phrase fails
    expect(() =>
      setLiveTradingAuthorization({
        authorize: true,
        confirmationPhrase: 'YES',
        brokerAccountId: 'LIVE-ACC-1',
        actor: 'OWNER',
      })
    ).toThrow(/CONFIRMATION_REQUIRED/);

    // Authorize bound to LIVE-ACC-1
    const authRes = setLiveTradingAuthorization({
      authorize: true,
      confirmationPhrase: 'AUTHORIZE LIVE CAPITAL',
      brokerAccountId: 'LIVE-ACC-1',
      actor: 'OWNER',
    });
    expect(authRes.policy.allowLiveExecution).toBe(true);
    expect(authRes.policy.liveAuthorizedByOwner).toBe(true);
    expect(authRes.authorization?.brokerAccountId).toBe('LIVE-ACC-1');
    expect(authRes.authorization?.configVersion).toBe(2);

    // Material change to LIVE policy must automatically invalidate active Live authorization
    const matProp = proposeRiskPolicyChange({
      environment: 'LIVE',
      proposed: baseDemoPolicyInput({ allocatedCapital: 250, baseCurrency: 'USD', maxInstrumentExposurePct: 500 }),
      reason: 'Increase LIVE capital to 250 USD',
    });
    expect(matProp.impact.invalidatesLiveAuthorization).toBe(true);
    const matConfirmed = confirmRiskPolicyProposal({ proposalId: matProp.id, actor: 'OWNER' });
    expect(matConfirmed.liveAuthorizationInvalidated).toBe(true);
    expect(matConfirmed.policy.allowLiveExecution).toBe(false);
    expect(matConfirmed.policy.liveAuthorizedByOwner).toBe(false);
    expect(getActiveLiveAuthorization()).toBeNull();

    const invalidatedRow = db
      .prepare(`SELECT status FROM live_authorizations WHERE environment = 'LIVE' ORDER BY authorized_at DESC LIMIT 1`)
      .get() as { status: string };
    expect(invalidatedRow.status).toBe('INVALIDATED_BY_CHANGE');
  });

  it('Criterion 5: Execution Gateway rejects unresolved order exposure and expired risk assessments', async () => {
    const prop = proposeRiskPolicyChange({
      environment: 'DEMO',
      proposed: baseDemoPolicyInput({ allocatedCapital: 10000, baseCurrency: 'USD' }),
      reason: 'Setup DEMO USD policy',
    });
    confirmRiskPolicyProposal({ proposalId: prop.id, actor: 'OWNER' });
    seedTestAccount({
      accountId: 'DEMO-USD-1',
      environment: 'DEMO',
      currency: 'USD',
      balance: 10000,
      equity: 10000,
      available: 10000,
    });
    mockBrokerConnected('DEMO', 'DEMO-USD-1', { GOLD: { bid: 2600, ask: 2601 } });

    const approved = evaluateTradingIntent({
      accountId: 'DEMO-USD-1',
      environment: 'DEMO',
      epic: 'GOLD',
      source: 'MANUAL',
      side: 'BUY',
      orderType: 'MARKET',
      requestedSize: 0.1,
      stopLoss: 2580,
      takeProfit: 2640,
    });
    expect(approved.decision).toBe('APPROVED');

    // Insert an ambiguous SUBMISSION_UNKNOWN order on GOLD
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO orders (
        id, client_order_id, trading_intent_id, risk_assessment_id, account_id,
        environment, epic, side, order_type, quantity, stop_loss, status, submitted_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, 'DEMO', 'GOLD', 'BUY', 'MARKET', '0.1', '2580', 'SUBMISSION_UNKNOWN', ?, ?)`
    ).run(
      crypto.randomUUID(),
      crypto.randomUUID(),
      approved.tradingIntentId,
      approved.id,
      'DEMO-USD-1',
      now,
      now
    );

    // Risk Engine blocks new evaluation on GOLD
    const blockedEval = evaluateTradingIntent({
      accountId: 'DEMO-USD-1',
      environment: 'DEMO',
      epic: 'GOLD',
      source: 'MANUAL',
      side: 'BUY',
      orderType: 'MARKET',
      requestedSize: 0.1,
      stopLoss: 2580,
      takeProfit: 2640,
    });
    expect(blockedEval.decision).toBe('REJECTED');
    expect(blockedEval.reasons).toContain('UNRESOLVED_ORDER_EXPOSURE');

    // Execution Gateway ALSO refuses the earlier approved assessment while unresolved exposure exists
    await expect(
      executeApprovedOrder({
        tradingIntentId: approved.tradingIntentId,
        riskAssessmentId: approved.id,
        clientOrderId: crypto.randomUUID(),
        actor: 'OWNER',
      })
    ).rejects.toThrow(/UNRESOLVED_ORDER_EXPOSURE/);
  });

  it('Criterion 3, 8 & 12: blocks expired/stale-version execution and ensures LIVE restore never silently reauthorizes Live trading', async () => {
    const liveProp2 = proposeRiskPolicyChange({
      environment: 'LIVE',
      proposed: baseDemoPolicyInput({ allocatedCapital: 500, baseCurrency: 'USD', maxInstrumentExposurePct: 500 }),
      reason: 'LIVE baseline v2',
    });
    const v2 = confirmRiskPolicyProposal({ proposalId: liveProp2.id, actor: 'OWNER' });

    // Authorize LIVE at v2
    setLiveTradingAuthorization({
      authorize: true,
      confirmationPhrase: 'AUTHORIZE LIVE CAPITAL',
      brokerAccountId: 'LIVE-ACC-1',
      actor: 'OWNER',
    });
    expect(getRiskPolicy('LIVE').liveAuthorizedByOwner).toBe(true);

    // Update LIVE to v3 -> invalidates auth
    const liveProp3 = proposeRiskPolicyChange({
      environment: 'LIVE',
      proposed: baseDemoPolicyInput({ allocatedCapital: 750, baseCurrency: 'USD', maxInstrumentExposurePct: 500 }),
      reason: 'LIVE baseline v3',
    });
    confirmRiskPolicyProposal({ proposalId: liveProp3.id, actor: 'OWNER' });
    expect(getRiskPolicy('LIVE').liveAuthorizedByOwner).toBe(false);

    // Restore LIVE back to v2 -> must NEVER silently reauthorize Live trading
    const restoreLiveProp = proposeRestoreRiskPolicyVersion({ versionId: v2.versionRecord.id });
    const restoredLive = confirmRiskPolicyProposal({ proposalId: restoreLiveProp.id, actor: 'OWNER' });
    expect(restoredLive.policy.allocatedCapital).toBe(500);
    expect(restoredLive.policy.allowLiveExecution).toBe(false);
    expect(restoredLive.policy.liveAuthorizedByOwner).toBe(false);

    // Expired DEMO assessment blocked by Execution Gateway
    const demoProp = proposeRiskPolicyChange({
      environment: 'DEMO',
      proposed: baseDemoPolicyInput({ allocatedCapital: 10000, baseCurrency: 'USD' }),
      reason: 'DEMO USD policy',
    });
    confirmRiskPolicyProposal({ proposalId: demoProp.id, actor: 'OWNER' });
    seedTestAccount({
      accountId: 'DEMO-USD-1',
      environment: 'DEMO',
      currency: 'USD',
      balance: 10000,
      equity: 10000,
      available: 10000,
    });
    mockBrokerConnected('DEMO', 'DEMO-USD-1', { GOLD: { bid: 2600, ask: 2601 } });

    const approved = evaluateTradingIntent({
      accountId: 'DEMO-USD-1',
      environment: 'DEMO',
      epic: 'GOLD',
      source: 'MANUAL',
      side: 'BUY',
      orderType: 'MARKET',
      requestedSize: 0.1,
      stopLoss: 2580,
      takeProfit: 2640,
    });
    db.prepare(`UPDATE risk_assessments SET expires_at = ? WHERE id = ?`).run(
      new Date(Date.now() - 10_000).toISOString(),
      approved.id
    );

    await expect(
      executeApprovedOrder({
        tradingIntentId: approved.tradingIntentId,
        riskAssessmentId: approved.id,
        clientOrderId: crypto.randomUUID(),
        actor: 'OWNER',
      })
    ).rejects.toThrow(/expired/i);
  });
});
