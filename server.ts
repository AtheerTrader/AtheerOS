import 'dotenv/config';
import crypto from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { z } from 'zod';
import {
  appendAuditEvent,
  db,
  getActiveEnvironment,
  getRiskPolicy,
  initDatabase,
  setActiveEnvironment,
} from './src/server/db.ts';
import {
  claimOwnerPasscode,
  getAuthBootstrapStatus,
  issueSessionToken,
  requireOwnerAuth,
  verifyOwnerPasscode,
  verifySessionToken,
} from './src/server/auth.ts';
import { capitalAdapter } from './src/server/capitalAdapter.ts';
import { evaluateTradingIntent } from './src/server/riskEngine.ts';
import {
  activateEmergencyStop,
  executeApprovedOrder,
  reconcilePositions,
} from './src/server/executionGateway.ts';
import {
  analyzeMarketRegime,
  computeATR,
  computeBollingerBands,
  computeEMA,
  computeMACD,
  computeRSI,
  generateBenchmarkBacktestCandles,
  runHistoricalBacktest,
} from './src/server/quantEngine.ts';
import { generateMarketContextAnalysis } from './src/server/aiService.ts';
import {
  buildDocumentationZip,
  listDocumentationFiles,
  readDocumentationFile,
} from './src/server/docsService.ts';
import type { BrokerEnvironment, EmergencyStopLevel, StrategyConfig } from './src/server/types.ts';

initDatabase();

const app = express();
app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/v1/system/health', (_req, res) => {
  res.json({
    status: 'OK',
    service: 'ATHEER Trading Pro',
    environment: getActiveEnvironment(),
    timestamp: new Date().toISOString(),
  });
});

// Authentication endpoints
app.get('/api/v1/auth/status', (_req, res) => {
  const status = getAuthBootstrapStatus();
  res.json({
    requiresBootstrap: !status.hasEnvPasscode && !status.isClaimed,
    hasEnvPasscode: status.hasEnvPasscode,
  });
});

app.post('/api/v1/auth/claim', (req, res) => {
  const parsed = z
    .object({ passcode: z.string().min(6).max(128) })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Passcode must be at least 6 characters.' });
    return;
  }
  const claimed = claimOwnerPasscode(parsed.data.passcode);
  if (!claimed) {
    res.status(409).json({
      error: 'ALREADY_CLAIMED',
      message: 'Owner passcode is already configured.',
    });
    return;
  }
  const session = issueSessionToken();
  res.json({ token: session.token, expiresAt: session.expiresAt });
});

app.post('/api/v1/auth/login', (req, res) => {
  const parsed = z.object({ passcode: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Passcode required.' });
    return;
  }
  if (!verifyOwnerPasscode(parsed.data.passcode)) {
    appendAuditEvent({
      actor: 'UNKNOWN',
      action: 'OWNER_LOGIN_FAILED',
      entityType: 'IDENTITY',
      entityId: 'owner',
      environment: 'SYSTEM',
      correlationId: crypto.randomUUID(),
      result: 'REJECTED',
      metadata: {},
    });
    res.status(401).json({ error: 'INVALID_CREDENTIALS', message: 'Invalid owner passcode.' });
    return;
  }
  const session = issueSessionToken();
  appendAuditEvent({
    actor: 'OWNER',
    action: 'OWNER_LOGIN_SUCCESS',
    entityType: 'IDENTITY',
    entityId: 'owner',
    environment: 'SYSTEM',
    correlationId: crypto.randomUUID(),
    result: 'SUCCESS',
    metadata: {},
  });
  res.json({ token: session.token, expiresAt: session.expiresAt });
});

// Protected Workstation State
app.get('/api/v1/state', requireOwnerAuth, (_req, res) => {
  const env = getActiveEnvironment();
  const policy = getRiskPolicy();
  const diagnostics = capitalAdapter.getDiagnostics();

  const accounts = db
    .prepare('SELECT * FROM trading_accounts WHERE environment = ? ORDER BY preferred DESC')
    .all(env);
  const instruments = db
    .prepare('SELECT * FROM instruments ORDER BY subscribed DESC, symbol ASC')
    .all();
  const strategies = db.prepare('SELECT * FROM strategies ORDER BY id ASC').all();
  const orders = db
    .prepare('SELECT * FROM orders WHERE environment = ? ORDER BY submitted_at DESC LIMIT 50')
    .all(env);
  const positions = db
    .prepare(
      `SELECT * FROM positions WHERE environment = ? ORDER BY status = 'OPEN' DESC, opened_at DESC LIMIT 50`
    )
    .all(env);
  const riskAssessments = db
    .prepare(
      'SELECT * FROM risk_assessments WHERE environment = ? ORDER BY created_at DESC LIMIT 30'
    )
    .all(env);
  const auditEvents = db
    .prepare('SELECT * FROM audit_events ORDER BY created_at DESC LIMIT 60')
    .all();
  const aiAnalyses = db
    .prepare('SELECT * FROM ai_analyses WHERE environment = ? ORDER BY created_at DESC LIMIT 15')
    .all(env);
  const connections = db.prepare('SELECT * FROM broker_connections').all();

  res.json({
    environment: env,
    diagnostics,
    policy,
    connections,
    accounts,
    instruments,
    quotes: capitalAdapter.getAllQuotes(),
    strategies: (strategies as Array<Record<string, unknown>>).map((s) => ({
      id: s.id,
      name: s.name,
      family: s.family,
      version: s.version,
      epics: JSON.parse(String(s.epics_json)),
      timeframe: s.timeframe,
      enabled: Boolean(s.enabled),
      mode: s.mode,
      params: JSON.parse(String(s.params_json)),
      updatedAt: s.updated_at,
    })),
    orders,
    positions,
    riskAssessments,
    auditEvents,
    aiAnalyses,
  });
});

// Broker & Environment Endpoints
app.post('/api/v1/broker/environment', requireOwnerAuth, async (req, res) => {
  const parsed = z.object({ environment: z.enum(['DEMO', 'LIVE']) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Environment must be DEMO or LIVE.' });
    return;
  }
  const targetEnv = parsed.data.environment;
  const policy = getRiskPolicy();
  if (targetEnv === 'LIVE' && (!policy.allowLiveExecution || !policy.liveAuthorizedByOwner)) {
    res.status(403).json({
      error: 'LIVE_NOT_AUTHORIZED',
      message: 'Live environment cannot be activated until explicit Owner Live Authorization is completed in the Risk Center.',
    });
    return;
  }
  await capitalAdapter.disconnect();
  setActiveEnvironment(targetEnv);
  appendAuditEvent({
    actor: 'OWNER',
    action: 'ENVIRONMENT_SWITCHED',
    entityType: 'SYSTEM',
    entityId: targetEnv,
    environment: targetEnv,
    correlationId: crypto.randomUUID(),
    result: 'INFO',
    metadata: { environment: targetEnv },
  });
  res.json({ environment: targetEnv, diagnostics: capitalAdapter.getDiagnostics() });
});

app.post('/api/v1/broker/connect', requireOwnerAuth, async (req, res) => {
  const parsed = z
    .object({
      environment: z.enum(['DEMO', 'LIVE']),
      apiKey: z.string().min(1).optional(),
      identifier: z.string().min(1).optional(),
      password: z.string().min(1).optional(),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid broker connection payload.' });
    return;
  }

  const { environment, apiKey, identifier, password } = parsed.data;
  const policy = getRiskPolicy();
  if (environment === 'LIVE' && (!policy.allowLiveExecution || !policy.liveAuthorizedByOwner)) {
    res.status(403).json({
      error: 'LIVE_NOT_AUTHORIZED',
      message: 'Live Capital.com connection blocked until owner Live Trading Authorization is granted in Risk Center.',
    });
    return;
  }

  try {
    const creds =
      apiKey && identifier && password ? { apiKey, identifier, password } : undefined;
    const result = await capitalAdapter.connect(environment, creds);
    if (result.currentAccountId) {
      await reconcilePositions(environment, result.currentAccountId).catch(() => undefined);
    }
    res.json({
      ...result,
      diagnostics: capitalAdapter.getDiagnostics(),
    });
  } catch (err) {
    res.status(502).json({
      error: 'BROKER_CONNECTION_FAILED',
      message: err instanceof Error ? err.message : 'Failed to connect to Capital.com.',
    });
  }
});

app.post('/api/v1/broker/disconnect', requireOwnerAuth, async (_req, res) => {
  const env = getActiveEnvironment();
  await capitalAdapter.disconnect();
  db.prepare(
    `UPDATE broker_connections SET status = 'DISCONNECTED', updated_at = ? WHERE environment = ?`
  ).run(new Date().toISOString(), env);
  res.json({ connected: false, diagnostics: capitalAdapter.getDiagnostics() });
});

app.post('/api/v1/broker/time', requireOwnerAuth, async (req, res) => {
  const env = (req.body?.environment === 'LIVE' ? 'LIVE' : 'DEMO') as BrokerEnvironment;
  try {
    const time = await capitalAdapter.getServerTime(env);
    res.json({ environment: env, ...time });
  } catch (err) {
    res.status(502).json({
      error: 'BROKER_TIME_FAILED',
      message: err instanceof Error ? err.message : 'Capital.com server time request failed.',
    });
  }
});

app.post('/api/v1/broker/switch-account', requireOwnerAuth, async (req, res) => {
  const parsed = z.object({ accountId: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'accountId required.' });
    return;
  }
  const env = getActiveEnvironment();
  try {
    await capitalAdapter.switchAccount(env, parsed.data.accountId);
    const accounts = await capitalAdapter.syncAccounts(env);
    res.json({ accounts, currentAccountId: parsed.data.accountId });
  } catch (err) {
    res.status(502).json({
      error: 'SWITCH_ACCOUNT_FAILED',
      message: err instanceof Error ? err.message : 'Failed to switch Capital.com account.',
    });
  }
});

// Markets & Subscriptions
app.get('/api/v1/markets/search', requireOwnerAuth, async (req, res) => {
  const term = String(req.query.q || '').trim();
  if (!term) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Search query q is required.' });
    return;
  }
  const env = getActiveEnvironment();
  try {
    const markets = await capitalAdapter.searchMarkets(env, term);
    res.json({ markets });
  } catch (err) {
    res.status(502).json({
      error: 'MARKET_SEARCH_FAILED',
      message: err instanceof Error ? err.message : 'Capital.com market search failed.',
    });
  }
});

app.post('/api/v1/instruments/subscribe', requireOwnerAuth, (req, res) => {
  const parsed = z
    .object({ epic: z.string().min(1), subscribed: z.boolean() })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid subscription request.' });
    return;
  }

  if (parsed.data.subscribed) {
    const cntRow = db
      .prepare('SELECT COUNT(*) as cnt FROM instruments WHERE subscribed = 1')
      .get() as { cnt: number };
    if (Number(cntRow.cnt) >= 40) {
      res.status(400).json({
        error: 'SUBSCRIPTION_LIMIT_REACHED',
        message: 'Capital.com WebSocket streaming supports a maximum of 40 subscribed instruments.',
      });
      return;
    }
  }

  db.prepare('UPDATE instruments SET subscribed = ?, updated_at = ? WHERE broker_epic = ?').run(
    parsed.data.subscribed ? 1 : 0,
    new Date().toISOString(),
    parsed.data.epic
  );

  const subRows = db
    .prepare('SELECT broker_epic FROM instruments WHERE subscribed = 1 LIMIT 40')
    .all() as Array<{ broker_epic: string }>;
  capitalAdapter.updateSubscriptions(subRows.map((r) => r.broker_epic));

  res.json({ subscribedEpics: subRows.map((r) => r.broker_epic) });
});

// Market Data Candles & Indicators
app.get('/api/v1/market-data/candles', requireOwnerAuth, async (req, res) => {
  const epic = String(req.query.epic || 'GOLD');
  const resolution = String(req.query.resolution || 'HOUR');
  const mode = String(req.query.mode || 'broker');
  const env = getActiveEnvironment();
  const diag = capitalAdapter.getDiagnostics();

  let candles = [];
  let dataSource: 'CAPITAL_COM_HISTORICAL' | 'BENCHMARK_SANDBOX' = 'CAPITAL_COM_HISTORICAL';

  if (diag.connected && mode !== 'sandbox') {
    try {
      candles = await capitalAdapter.getHistoricalPrices(env, epic, resolution, 200);
      dataSource = 'CAPITAL_COM_HISTORICAL';
    } catch (err) {
      res.status(502).json({
        error: 'HISTORICAL_DATA_FAILED',
        message: err instanceof Error ? err.message : 'Failed to fetch historical candles from Capital.com.',
      });
      return;
    }
  } else if (mode === 'sandbox') {
    candles = generateBenchmarkBacktestCandles(epic, 240);
    dataSource = 'BENCHMARK_SANDBOX';
  } else {
    res.json({
      epic,
      resolution,
      connected: false,
      dataSource: 'DISCONNECTED',
      candles: [],
      indicators: null,
      regime: null,
    });
    return;
  }

  const closes = candles.map((c) => c.close);
  const ema20 = computeEMA(closes, 20);
  const ema50 = computeEMA(closes, 50);
  const rsi14 = computeRSI(closes, 14);
  const atr14 = computeATR(candles, 14);
  const bb = computeBollingerBands(closes, 20, 2);
  const macd = computeMACD(closes);
  const regime = analyzeMarketRegime(candles);

  res.json({
    epic,
    resolution,
    connected: diag.connected,
    dataSource,
    candles,
    indicators: {
      ema20,
      ema50,
      rsi14,
      atr14,
      bbUpper: bb.upper,
      bbLower: bb.lower,
      macdLine: macd.macdLine,
      signalLine: macd.signalLine,
    },
    regime,
  });
});

// Centralized Risk Engine
app.post('/api/v1/risk/evaluate', requireOwnerAuth, (req, res) => {
  const parsed = z
    .object({
      accountId: z.string().min(1),
      epic: z.string().min(1),
      strategyId: z.string().nullable().optional(),
      source: z.enum(['MANUAL', 'STRATEGY', 'AI_ASSISTED']).default('MANUAL'),
      side: z.enum(['BUY', 'SELL']),
      orderType: z.enum(['MARKET', 'LIMIT', 'STOP']).default('MARKET'),
      requestedSize: z.number().positive(),
      entryPrice: z.number().positive().optional(),
      stopLoss: z.number().positive(),
      takeProfit: z.number().positive().optional(),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message || 'Invalid trading intent.' });
    return;
  }

  const env = getActiveEnvironment();
  const assessment = evaluateTradingIntent({
    ...parsed.data,
    environment: env,
  });

  res.json(assessment);
});

app.put('/api/v1/risk/policy', requireOwnerAuth, (req, res) => {
  const parsed = z
    .object({
      maxRiskPerTradePct: z.number().min(0.1).max(5.0),
      maxDailyLossPct: z.number().min(0.5).max(15.0),
      maxDrawdownPct: z.number().min(1.0).max(30.0),
      maxMarginUtilizationPct: z.number().min(5.0).max(85.0),
      maxInstrumentExposurePct: z.number().min(5.0).max(50.0),
      maxConcurrentPositions: z.number().int().min(1).max(20),
      minRewardRiskRatio: z.number().min(1.0).max(10.0),
      maxSpreadPct: z.number().min(0.01).max(2.0),
      maxDataAgeMs: z.number().int().min(1000).max(120000),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid risk policy bounds.' });
    return;
  }

  const p = parsed.data;
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE risk_policies SET
      max_risk_per_trade_pct = ?, max_daily_loss_pct = ?, max_drawdown_pct = ?,
      max_margin_utilization_pct = ?, max_instrument_exposure_pct = ?,
      max_concurrent_positions = ?, min_reward_risk_ratio = ?, max_spread_pct = ?,
      max_data_age_ms = ?, updated_at = ?
    WHERE id = 'default-policy'`
  ).run(
    p.maxRiskPerTradePct,
    p.maxDailyLossPct,
    p.maxDrawdownPct,
    p.maxMarginUtilizationPct,
    p.maxInstrumentExposurePct,
    p.maxConcurrentPositions,
    p.minRewardRiskRatio,
    p.maxSpreadPct,
    p.maxDataAgeMs,
    now
  );

  appendAuditEvent({
    actor: 'OWNER',
    action: 'RISK_POLICY_UPDATED',
    entityType: 'RISK_POLICY',
    entityId: 'default-policy',
    environment: getActiveEnvironment(),
    correlationId: crypto.randomUUID(),
    result: 'SUCCESS',
    metadata: p,
  });

  res.json(getRiskPolicy());
});

app.post('/api/v1/risk/emergency-stop', requireOwnerAuth, async (req, res) => {
  const parsed = z
    .object({
      level: z.number().int().min(0).max(5),
      reason: z.string().min(1).max(240),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Level (0-5) and reason required.' });
    return;
  }

  const env = getActiveEnvironment();
  const result = await activateEmergencyStop(
    parsed.data.level as EmergencyStopLevel,
    parsed.data.reason,
    env
  );
  res.json({ ...result, policy: getRiskPolicy() });
});

app.post('/api/v1/risk/authorize-live', requireOwnerAuth, (req, res) => {
  const parsed = z
    .object({
      authorize: z.boolean(),
      confirmationPhrase: z.string().optional(),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid authorization payload.' });
    return;
  }

  if (parsed.data.authorize) {
    if (parsed.data.confirmationPhrase !== 'AUTHORIZE LIVE CAPITAL') {
      res.status(400).json({
        error: 'CONFIRMATION_REQUIRED',
        message: 'Type exact confirmation phrase: AUTHORIZE LIVE CAPITAL',
      });
      return;
    }
  }

  const val = parsed.data.authorize ? 1 : 0;
  db.prepare(
    `UPDATE risk_policies SET allow_live_execution = ?, live_authorized_by_owner = ?, updated_at = ? WHERE id = 'default-policy'`
  ).run(val, val, new Date().toISOString());

  appendAuditEvent({
    actor: 'OWNER',
    action: parsed.data.authorize ? 'LIVE_TRADING_AUTHORIZED' : 'LIVE_TRADING_REVOKED',
    entityType: 'RISK_POLICY',
    entityId: 'default-policy',
    environment: 'SYSTEM',
    correlationId: crypto.randomUUID(),
    result: 'INFO',
    metadata: { authorized: parsed.data.authorize },
  });

  res.json(getRiskPolicy());
});

// Unified Order Execution Gateway
app.post('/api/v1/orders', requireOwnerAuth, async (req, res) => {
  const parsed = z
    .object({
      tradingIntentId: z.string().uuid(),
      riskAssessmentId: z.string().uuid(),
      idempotencyKey: z.string().uuid(),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid order execution request.' });
    return;
  }

  try {
    const result = await executeApprovedOrder({
      tradingIntentId: parsed.data.tradingIntentId,
      riskAssessmentId: parsed.data.riskAssessmentId,
      clientOrderId: parsed.data.idempotencyKey,
      actor: 'OWNER',
    });
    res.json(result);
  } catch (err) {
    res.status(403).json({
      error: 'EXECUTION_BLOCKED',
      message: err instanceof Error ? err.message : 'Order execution blocked.',
    });
  }
});

// Position Management
app.post('/api/v1/positions/:dealId/modify', requireOwnerAuth, async (req, res) => {
  const parsed = z
    .object({
      stopLoss: z.number().positive().optional(),
      takeProfit: z.number().positive().optional(),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid stop/limit values.' });
    return;
  }

  const env = getActiveEnvironment();
  try {
    const resp = await capitalAdapter.modifyPosition(
      env,
      req.params.dealId,
      parsed.data.stopLoss,
      parsed.data.takeProfit
    );
    const diag = capitalAdapter.getDiagnostics();
    if (diag.currentAccountId) {
      await reconcilePositions(env, diag.currentAccountId);
    }
    res.json(resp);
  } catch (err) {
    res.status(502).json({
      error: 'MODIFY_POSITION_FAILED',
      message: err instanceof Error ? err.message : 'Failed to modify Capital.com position.',
    });
  }
});

app.post('/api/v1/positions/:dealId/close', requireOwnerAuth, async (req, res) => {
  const env = getActiveEnvironment();
  try {
    const resp = await capitalAdapter.closePosition(env, req.params.dealId);
    const diag = capitalAdapter.getDiagnostics();
    if (diag.currentAccountId) {
      await reconcilePositions(env, diag.currentAccountId);
    }
    appendAuditEvent({
      actor: 'OWNER',
      action: 'POSITION_CLOSE_REQUESTED',
      entityType: 'POSITION',
      entityId: req.params.dealId,
      environment: env,
      correlationId: crypto.randomUUID(),
      result: 'SUCCESS',
      metadata: { dealReference: resp.dealReference },
    });
    res.json(resp);
  } catch (err) {
    res.status(502).json({
      error: 'CLOSE_POSITION_FAILED',
      message: err instanceof Error ? err.message : 'Failed to close Capital.com position.',
    });
  }
});

app.post('/api/v1/reconciliation/run', requireOwnerAuth, async (_req, res) => {
  const env = getActiveEnvironment();
  const diag = capitalAdapter.getDiagnostics();
  if (!diag.connected || !diag.currentAccountId) {
    res.status(400).json({
      error: 'BROKER_DISCONNECTED',
      message: 'Connect to Capital.com before running broker reconciliation.',
    });
    return;
  }
  try {
    const result = await reconcilePositions(env, diag.currentAccountId);
    const accounts = await capitalAdapter.syncAccounts(env);
    res.json({ ...result, accounts });
  } catch (err) {
    res.status(502).json({
      error: 'RECONCILIATION_FAILED',
      message: err instanceof Error ? err.message : 'Reconciliation failed.',
    });
  }
});

// Strategies & Backtesting
app.put('/api/v1/strategies/:id', requireOwnerAuth, (req, res) => {
  const parsed = z
    .object({
      enabled: z.boolean().optional(),
      mode: z.enum(['ADVISORY', 'AUTO_DEMO']).optional(),
      timeframe: z.enum(['MINUTE_5', 'MINUTE_15', 'HOUR', 'HOUR_4']).optional(),
      params: z.record(z.string(), z.number()).optional(),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid strategy update.' });
    return;
  }

  const row = db
    .prepare('SELECT * FROM strategies WHERE id = ?')
    .get(req.params.id) as Record<string, unknown> | undefined;

  if (!row) {
    res.status(404).json({ error: 'NOT_FOUND', message: 'Strategy not found.' });
    return;
  }

  const policy = getRiskPolicy();
  if (parsed.data.enabled && policy.emergencyStopLevel >= 1) {
    res.status(403).json({
      error: 'EMERGENCY_STOP_ACTIVE',
      message: 'Cannot enable strategies while Emergency Stop is active.',
    });
    return;
  }

  const enabled = parsed.data.enabled !== undefined ? (parsed.data.enabled ? 1 : 0) : Number(row.enabled);
  const mode = parsed.data.mode ?? String(row.mode);
  const timeframe = parsed.data.timeframe ?? String(row.timeframe);
  const paramsJson = parsed.data.params ? JSON.stringify(parsed.data.params) : String(row.params_json);
  const now = new Date().toISOString();

  db.prepare(
    `UPDATE strategies SET enabled = ?, mode = ?, timeframe = ?, params_json = ?, updated_at = ? WHERE id = ?`
  ).run(enabled, mode, timeframe, paramsJson, now, req.params.id);

  appendAuditEvent({
    actor: 'OWNER',
    action: 'STRATEGY_UPDATED',
    entityType: 'STRATEGY',
    entityId: req.params.id,
    environment: getActiveEnvironment(),
    correlationId: crypto.randomUUID(),
    result: 'SUCCESS',
    metadata: { enabled: Boolean(enabled), mode, timeframe },
  });

  res.json({ id: req.params.id, enabled: Boolean(enabled), mode, timeframe, params: JSON.parse(paramsJson) });
});

app.post('/api/v1/backtests/run', requireOwnerAuth, async (req, res) => {
  const parsed = z
    .object({
      strategyId: z.string().min(1),
      epic: z.string().min(1),
      initialEquity: z.number().min(100).max(10_000_000).default(10_000),
      riskPerTradePct: z.number().min(0.1).max(5.0).default(1.0),
      spreadPoints: z.number().min(0).max(50).default(0.35),
      useBrokerHistory: z.boolean().default(false),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid backtest parameters.' });
    return;
  }

  const row = db
    .prepare('SELECT * FROM strategies WHERE id = ?')
    .get(parsed.data.strategyId) as Record<string, unknown> | undefined;

  if (!row) {
    res.status(404).json({ error: 'NOT_FOUND', message: 'Strategy not found.' });
    return;
  }

  const strategy: StrategyConfig = {
    id: String(row.id),
    name: String(row.name),
    family: String(row.family) as StrategyConfig['family'],
    version: String(row.version),
    epics: JSON.parse(String(row.epics_json)),
    timeframe: String(row.timeframe) as StrategyConfig['timeframe'],
    enabled: Boolean(row.enabled),
    mode: String(row.mode) as StrategyConfig['mode'],
    params: JSON.parse(String(row.params_json)),
    updatedAt: String(row.updated_at),
  };

  let candles = [];
  let dataSourceLabel = 'OFFLINE BENCHMARK SERIES (NON-LIVE)';

  if (parsed.data.useBrokerHistory && capitalAdapter.getDiagnostics().connected) {
    candles = await capitalAdapter.getHistoricalPrices(
      getActiveEnvironment(),
      parsed.data.epic,
      strategy.timeframe,
      500
    );
    dataSourceLabel = `CAPITAL.COM HISTORICAL (${strategy.timeframe})`;
  } else {
    candles = generateBenchmarkBacktestCandles(parsed.data.epic, 300);
  }

  const result = runHistoricalBacktest({
    strategy,
    epic: parsed.data.epic,
    candles,
    dataSourceLabel,
    initialEquity: parsed.data.initialEquity,
    riskPerTradePct: parsed.data.riskPerTradePct,
    spreadPoints: parsed.data.spreadPoints,
  });

  res.json(result);
});

// AI Intelligence Center (Server-side @google/genai)
app.post('/api/v1/ai/analyze', requireOwnerAuth, async (req, res) => {
  const parsed = z
    .object({
      epic: z.string().min(1),
      useBenchmarkWhenDisconnected: z.boolean().default(false),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid AI analysis request.' });
    return;
  }

  const env = getActiveEnvironment();
  const diag = capitalAdapter.getDiagnostics();

  try {
    let candles = [];
    let currentPrice = 0;
    let spreadPct = 0.05;

    if (diag.connected) {
      candles = await capitalAdapter.getHistoricalPrices(env, parsed.data.epic, 'HOUR', 120);
      const quote = capitalAdapter.getQuote(parsed.data.epic);
      currentPrice = quote ? quote.mid : candles[candles.length - 1]?.close ?? 0;
      spreadPct = quote ? quote.spreadPct : 0.05;
    } else if (parsed.data.useBenchmarkWhenDisconnected) {
      candles = generateBenchmarkBacktestCandles(parsed.data.epic, 120);
      currentPrice = candles[candles.length - 1]?.close ?? 0;
    } else {
      res.status(400).json({
        error: 'NO_MARKET_DATA',
        message: 'Connect to Capital.com or explicitly select Sandbox Benchmark Series for offline analysis.',
      });
      return;
    }

    const regimeSnapshot = analyzeMarketRegime(candles);
    const openPosRow = db
      .prepare(`SELECT COUNT(*) as cnt FROM positions WHERE environment = ? AND status = 'OPEN'`)
      .get(env) as { cnt: number };
    const instRow = db
      .prepare('SELECT symbol FROM instruments WHERE broker_epic = ?')
      .get(parsed.data.epic) as { symbol: string } | undefined;

    const report = await generateMarketContextAnalysis({
      epic: parsed.data.epic,
      symbol: instRow?.symbol || parsed.data.epic,
      environment: env,
      currentPrice,
      spreadPct,
      regimeSnapshot,
      openPositionsCount: Number(openPosRow?.cnt ?? 0),
      dailyLossPct: 0,
    });

    res.json({ report, regimeSnapshot });
  } catch (err) {
    res.status(502).json({
      error: 'AI_ANALYSIS_FAILED',
      message: err instanceof Error ? err.message : 'AI market analysis failed.',
    });
  }
});

// Documentation Repository Endpoints
app.get('/api/v1/docs/tree', requireOwnerAuth, (_req, res) => {
  res.json({ files: listDocumentationFiles() });
});

app.get('/api/v1/docs/file', requireOwnerAuth, (req, res) => {
  const filePath = String(req.query.path || '');
  if (!filePath) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'path query parameter required.' });
    return;
  }
  try {
    const content = readDocumentationFile(filePath);
    res.json({ path: filePath, content });
  } catch (err) {
    res.status(404).json({
      error: 'DOC_NOT_FOUND',
      message: err instanceof Error ? err.message : 'Document not found.',
    });
  }
});

app.get('/api/v1/docs/download-zip', requireOwnerAuth, async (_req, res) => {
  try {
    const buffer = await buildDocumentationZip();
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="ATHEER-ENGINEERING-DOCUMENTATION.zip"'
    );
    res.send(buffer);
  } catch (err) {
    res.status(500).json({
      error: 'ZIP_FAILED',
      message: err instanceof Error ? err.message : 'Failed to build ZIP archive.',
    });
  }
});

// HTTP + WebSocket Server
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws/stream' });

wss.on('connection', (socket: WebSocket, req) => {
  const url = new URL(req.url || '/', 'http://localhost:3000');
  const token = url.searchParams.get('token') || '';
  if (!verifySessionToken(token)) {
    socket.close(4001, 'Unauthorized');
    return;
  }

  socket.send(
    JSON.stringify({
      type: 'snapshot',
      quotes: capitalAdapter.getAllQuotes(),
      diagnostics: capitalAdapter.getDiagnostics(),
    })
  );

  const unsubscribe = capitalAdapter.onQuote((quote) => {
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: 'quote', quote }));
    }
  });

  socket.on('close', () => {
    unsubscribe();
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`ATHEER Trading Pro server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ATHEER server:', err);
  process.exit(1);
});
