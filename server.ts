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
  getActiveLiveAuthorization,
  getPortfolioSnapshot,
  getRiskPolicy,
  getRiskScopeOverrides,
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
import {
  compareRiskPolicyVersions,
  confirmRiskPolicyProposal,
  evaluateTradingIntent,
  getRiskConfigAuditTrail,
  getRiskPolicyVersions,
  proposeRestoreRiskPolicyVersion,
  proposeRiskPolicyChange,
  resolveEffectiveRiskProfile,
  setLiveTradingAuthorization,
  upsertPortfolioSnapshot,
  upsertRiskScopeOverride,
} from './src/server/riskEngine.ts';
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
  const policy = getRiskPolicy(env);
  const policies = {
    DEMO: getRiskPolicy('DEMO'),
    LIVE: getRiskPolicy('LIVE'),
  };
  const diagnostics = capitalAdapter.getDiagnostics();

  const accounts = db
    .prepare('SELECT * FROM trading_accounts WHERE environment = ? ORDER BY preferred DESC')
    .all(env);
  const allAccounts = db
    .prepare('SELECT * FROM trading_accounts ORDER BY environment ASC, preferred DESC')
    .all();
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
  const pendingProposalRows = db
    .prepare(
      `SELECT * FROM risk_policy_proposals WHERE status = 'PENDING_CONFIRMATION' ORDER BY created_at DESC LIMIT 20`
    )
    .all() as Array<Record<string, unknown>>;
  const pendingProposals = pendingProposalRows.map((r) => ({
    id: String(r.id),
    environment: String(r.environment) as BrokerEnvironment,
    baseConfigVersion: Number(r.base_config_version),
    proposedPolicy: JSON.parse(String(r.proposed_json)),
    impact: JSON.parse(String(r.impact_json)),
    reason: String(r.reason),
    status: String(r.status),
    sourceVersionId: r.source_version_id ? String(r.source_version_id) : null,
    createdAt: String(r.created_at),
    confirmedAt: r.confirmed_at ? String(r.confirmed_at) : null,
  }));

  const portfolioSnapshotRows = db
    .prepare('SELECT * FROM portfolio_snapshots WHERE environment = ? ORDER BY updated_at DESC')
    .all(env) as Array<Record<string, unknown>>;
  const portfolioSnapshots = portfolioSnapshotRows.map((r) => ({
    id: String(r.id),
    accountId: String(r.account_id),
    environment: String(r.environment) as BrokerEnvironment,
    currency: String(r.currency),
    valuationBasis: String(r.valuation_basis),
    dayKey: String(r.day_key),
    dayStartEquity: Number(r.day_start_equity),
    dayStartBalance: Number(r.day_start_balance),
    netExternalCashflow: Number(r.net_external_cashflow),
    highWatermarkEquity: Number(r.high_watermark_equity),
    currentEquity: Number(r.current_equity),
    realizedPnlToday: Number(r.realized_pnl_today),
    unrealizedPnl: Number(r.unrealized_pnl),
    feesAndFinancingToday: Number(r.fees_and_financing_today),
    updatedAt: String(r.updated_at),
  }));

  const notifications = db
    .prepare(
      `SELECT * FROM notifications WHERE environment IN (?, 'SYSTEM') ORDER BY created_at DESC LIMIT 30`
    )
    .all(env);

  res.json({
    environment: env,
    diagnostics,
    policy,
    policies,
    effectiveProfile: resolveEffectiveRiskProfile(env),
    policyVersions: {
      DEMO: getRiskPolicyVersions('DEMO'),
      LIVE: getRiskPolicyVersions('LIVE'),
    },
    configAuditTrail: {
      DEMO: getRiskConfigAuditTrail('DEMO'),
      LIVE: getRiskConfigAuditTrail('LIVE'),
    },
    pendingProposals,
    scopeOverrides: {
      DEMO: getRiskScopeOverrides('DEMO'),
      LIVE: getRiskScopeOverrides('LIVE'),
    },
    activeLiveAuthorization: getActiveLiveAuthorization(),
    portfolioSnapshots,
    notifications,
    connections,
    accounts,
    allAccounts,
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

function isLiveAuthorizationActiveForPolicy(): boolean {
  const livePolicy = getRiskPolicy('LIVE');
  const activeAuth = getActiveLiveAuthorization();
  return (
    livePolicy.allowLiveExecution &&
    livePolicy.liveAuthorizedByOwner &&
    Boolean(activeAuth) &&
    activeAuth!.configVersion === livePolicy.configVersion &&
    activeAuth!.policyVersion === livePolicy.version
  );
}

// Broker & Environment Endpoints
app.post('/api/v1/broker/environment', requireOwnerAuth, async (req, res) => {
  const parsed = z.object({ environment: z.enum(['DEMO', 'LIVE']) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Environment must be DEMO or LIVE.' });
    return;
  }
  const targetEnv = parsed.data.environment;
  if (targetEnv === 'LIVE' && !isLiveAuthorizationActiveForPolicy()) {
    res.status(403).json({
      error: 'LIVE_NOT_AUTHORIZED',
      message: 'Live environment cannot be activated until explicit bound Owner Live Authorization is completed in the Risk Center.',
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
  if (environment === 'LIVE' && !isLiveAuthorizationActiveForPolicy()) {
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
    for (const acc of result.accounts) {
      upsertPortfolioSnapshot({
        accountId: acc.accountId,
        environment,
        currency: acc.currency || 'USD',
        equity: acc.equity,
        balance: acc.balance,
        unrealizedPnl: acc.profitLoss,
      });
    }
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
    for (const acc of accounts) {
      upsertPortfolioSnapshot({
        accountId: acc.accountId,
        environment: env,
        currency: acc.currency || 'USD',
        equity: acc.equity,
        balance: acc.balance,
        unrealizedPnl: acc.profitLoss,
      });
    }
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

const riskPolicyInputSchema = z.object({
  allocatedCapital: z.number().positive().max(1_000_000_000),
  baseCurrency: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{3}$/, 'Base currency must be an explicit 3-letter ISO code (e.g., USD, EUR, GBP).')
    .transform((s) => s.toUpperCase()),
  maxPermittedLeverage: z.number().int().min(1).max(500),
  maxRiskPerTradePct: z.number().min(0.1).max(5.0),
  maxDailyLossPct: z.number().min(0.5).max(50.0),
  maxDrawdownPct: z.number().min(1.0).max(50.0),
  maxMarginUtilizationPct: z.number().min(5.0).max(85.0),
  maxInstrumentExposurePct: z.number().min(1.0).max(2000.0),
  maxConcurrentPositions: z.number().int().min(1).max(50),
  minRewardRiskRatio: z.number().min(1.0).max(10.0),
  maxSpreadPct: z.number().min(0.01).max(5.0),
  maxDataAgeMs: z.number().int().min(1000).max(120000),
  dailyLossBasis: z.enum(['START_OF_DAY_EQUITY', 'ALLOCATED_CAPITAL']).default('START_OF_DAY_EQUITY'),
  dailyResetTimezone: z
    .string()
    .min(1)
    .max(64)
    .default('UTC')
    .refine((tz) => {
      try {
        Intl.DateTimeFormat(undefined, { timeZone: tz });
        return true;
      } catch {
        return false;
      }
    }, 'Invalid IANA timezone identifier.'),
  dailyResetHour: z.number().int().min(0).max(23).default(0),
  drawdownScope: z.enum(['ACCOUNT_WIDE', 'STRATEGY_GROUP']).default('ACCOUNT_WIDE'),
  breachAction: z
    .enum([
      'BLOCK_NEW_ORDERS',
      'REDUCE_EXPOSURE',
      'CLOSE_POSITIONS',
      'ACTIVATE_EMERGENCY_STOP',
    ])
    .default('BLOCK_NEW_ORDERS'),
  policyReviewRequired: z.boolean().default(true),
});

app.post('/api/v1/risk/policy/propose', requireOwnerAuth, (req, res) => {
  const schema = z.object({
    environment: z.enum(['DEMO', 'LIVE']).optional(),
    reason: z.string().min(3).max(240).default('Owner risk policy adjustment'),
    policy: riskPolicyInputSchema,
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message || 'Invalid risk policy parameters.',
    });
    return;
  }

  const targetEnv = parsed.data.environment ?? getActiveEnvironment();
  const proposal = proposeRiskPolicyChange({
    environment: targetEnv,
    proposed: parsed.data.policy,
    reason: parsed.data.reason,
  });
  res.json(proposal);
});

app.post('/api/v1/risk/policy/confirm', requireOwnerAuth, (req, res) => {
  const parsed = z
    .object({
      proposalId: z.string().uuid(),
      confirmationNotes: z.string().max(240).optional(),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Valid proposalId UUID required.' });
    return;
  }

  try {
    const result = confirmRiskPolicyProposal({
      proposalId: parsed.data.proposalId,
      actor: 'OWNER',
      confirmationNotes: parsed.data.confirmationNotes,
    });
    res.json(result);
  } catch (err) {
    res.status(400).json({
      error: 'PROPOSAL_CONFIRMATION_FAILED',
      message: err instanceof Error ? err.message : 'Unable to confirm policy proposal.',
    });
  }
});

app.post('/api/v1/risk/policy/cancel', requireOwnerAuth, (req, res) => {
  const parsed = z.object({ proposalId: z.string().uuid() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Valid proposalId required.' });
    return;
  }
  const info = db
    .prepare(
      `UPDATE risk_policy_proposals SET status = 'CANCELLED' WHERE id = ? AND status = 'PENDING_CONFIRMATION'`
    )
    .run(parsed.data.proposalId);
  if (info.changes === 0) {
    res.status(404).json({ error: 'NOT_FOUND', message: 'Pending proposal not found.' });
    return;
  }
  res.json({ cancelled: true, proposalId: parsed.data.proposalId });
});

app.put('/api/v1/risk/policy', requireOwnerAuth, (req, res) => {
  const bodySchema = riskPolicyInputSchema.extend({
    environment: z.enum(['DEMO', 'LIVE']).optional(),
    reason: z.string().min(3).max(240).optional(),
    explicitConfirmation: z.boolean().optional(),
  });
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message || 'Invalid risk policy bounds.',
    });
    return;
  }

  const targetEnv = parsed.data.environment ?? getActiveEnvironment();
  const current = getRiskPolicy(targetEnv);
  const { environment: _e, reason, explicitConfirmation, ...policyInput } = parsed.data;

  const proposal = proposeRiskPolicyChange({
    environment: targetEnv,
    proposed: policyInput,
    reason: reason || 'Owner policy configuration update',
  });

  if (current.policyReviewRequired && !explicitConfirmation) {
    res.status(409).json({
      error: 'REVIEW_CONFIRMATION_REQUIRED',
      message:
        'Risk Policy Review is required. Inspect impact assessment and confirm via /api/v1/risk/policy/confirm or set explicitConfirmation=true.',
      proposal,
    });
    return;
  }

  const confirmed = confirmRiskPolicyProposal({
    proposalId: proposal.id,
    actor: 'OWNER',
    confirmationNotes: reason || 'Explicitly confirmed by owner',
  });
  res.json(confirmed);
});

app.get('/api/v1/risk/effective', requireOwnerAuth, (req, res) => {
  const env = (req.query.environment === 'LIVE' ? 'LIVE' : req.query.environment === 'DEMO' ? 'DEMO' : getActiveEnvironment()) as BrokerEnvironment;
  const epic = req.query.epic ? String(req.query.epic) : null;
  const strategyId = req.query.strategyId ? String(req.query.strategyId) : null;
  res.json(resolveEffectiveRiskProfile(env, epic, strategyId));
});

app.get('/api/v1/risk/versions', requireOwnerAuth, (req, res) => {
  const env = (req.query.environment === 'LIVE' ? 'LIVE' : req.query.environment === 'DEMO' ? 'DEMO' : getActiveEnvironment()) as BrokerEnvironment;
  res.json({
    environment: env,
    versions: getRiskPolicyVersions(env),
    auditTrail: getRiskConfigAuditTrail(env),
  });
});

app.get('/api/v1/risk/versions/compare', requireOwnerAuth, (req, res) => {
  const fromVersionId = String(req.query.fromVersionId || '');
  const toVersionId = String(req.query.toVersionId || '');
  if (!fromVersionId || !toVersionId) {
    res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: 'fromVersionId and toVersionId are required.',
    });
    return;
  }
  try {
    const diffs = compareRiskPolicyVersions(fromVersionId, toVersionId);
    res.json({ fromVersionId, toVersionId, diffs });
  } catch (err) {
    res.status(404).json({
      error: 'VERSION_NOT_FOUND',
      message: err instanceof Error ? err.message : 'Version comparison failed.',
    });
  }
});

app.post('/api/v1/risk/versions/:versionId/restore', requireOwnerAuth, (req, res) => {
  const parsed = z
    .object({ reason: z.string().min(3).max(240).optional() })
    .safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid restore payload.' });
    return;
  }
  try {
    const proposal = proposeRestoreRiskPolicyVersion({
      versionId: req.params.versionId,
      reason: parsed.data.reason,
    });
    res.json(proposal);
  } catch (err) {
    res.status(400).json({
      error: 'RESTORE_PROPOSAL_FAILED',
      message: err instanceof Error ? err.message : 'Cannot restore policy version.',
    });
  }
});

app.put('/api/v1/risk/overrides', requireOwnerAuth, (req, res) => {
  const parsed = z
    .object({
      environment: z.enum(['DEMO', 'LIVE']).default('DEMO'),
      scopeType: z.enum(['INSTRUMENT', 'STRATEGY']),
      scopeKey: z.string().min(1).max(64),
      maxRiskPerTradePct: z.number().min(0.1).max(5.0).nullable(),
      maxLeverage: z.number().int().min(1).max(500).nullable(),
      maxExposurePct: z.number().min(1.0).max(2000.0).nullable(),
      maxDrawdownPct: z.number().min(1.0).max(50.0).nullable(),
      enabled: z.boolean(),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message || 'Invalid scope override parameters.',
    });
    return;
  }

  const saved = upsertRiskScopeOverride(parsed.data);
  res.json(saved);
});

app.delete('/api/v1/risk/overrides/:id', requireOwnerAuth, (req, res) => {
  const info = db.prepare('DELETE FROM risk_scope_overrides WHERE id = ?').run(req.params.id);
  if (info.changes === 0) {
    res.status(404).json({ error: 'NOT_FOUND', message: 'Override not found.' });
    return;
  }
  appendAuditEvent({
    actor: 'OWNER',
    action: 'RISK_SCOPE_OVERRIDE_DELETED',
    entityType: 'RISK_SCOPE_OVERRIDE',
    entityId: req.params.id,
    environment: getActiveEnvironment(),
    correlationId: crypto.randomUUID(),
    result: 'INFO',
    metadata: {},
  });
  res.json({ deleted: true, id: req.params.id });
});

app.post('/api/v1/risk/emergency-stop', requireOwnerAuth, async (req, res) => {
  const parsed = z
    .object({
      environment: z.enum(['DEMO', 'LIVE']).optional(),
      level: z.number().int().min(0).max(5),
      reason: z.string().min(1).max(240),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Level (0-5) and reason required.' });
    return;
  }

  const env = parsed.data.environment ?? getActiveEnvironment();
  const result = await activateEmergencyStop(
    parsed.data.level as EmergencyStopLevel,
    parsed.data.reason,
    env
  );
  res.json({ ...result, policy: getRiskPolicy(env) });
});

app.post('/api/v1/risk/authorize-live', requireOwnerAuth, (req, res) => {
  const parsed = z
    .object({
      authorize: z.boolean(),
      confirmationPhrase: z.string().optional(),
      brokerAccountId: z.string().optional(),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Invalid authorization payload.' });
    return;
  }

  try {
    const result = setLiveTradingAuthorization({
      authorize: parsed.data.authorize,
      confirmationPhrase: parsed.data.confirmationPhrase,
      brokerAccountId: parsed.data.brokerAccountId,
      actor: 'OWNER',
    });
    res.json(result);
  } catch (err) {
    res.status(400).json({
      error: 'LIVE_AUTHORIZATION_FAILED',
      message: err instanceof Error ? err.message : 'Live trading authorization failed.',
    });
  }
});

app.post('/api/v1/notifications/:id/read', requireOwnerAuth, (req, res) => {
  db.prepare('UPDATE notifications SET read = 1 WHERE id = ?').run(req.params.id);
  res.json({ read: true, id: req.params.id });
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

    const accRow = db
      .prepare('SELECT broker_account_id FROM trading_accounts WHERE environment = ? ORDER BY preferred DESC LIMIT 1')
      .get(env) as { broker_account_id: string } | undefined;
    const snap = accRow ? getPortfolioSnapshot(accRow.broker_account_id, env) : null;
    const dailyLossPct =
      snap && snap.dayStartEquity > 0
        ? Math.max(
            0,
            ((snap.dayStartEquity + snap.netExternalCashflow - snap.currentEquity) /
              snap.dayStartEquity) *
              100
          )
        : 0;

    const report = await generateMarketContextAnalysis({
      epic: parsed.data.epic,
      symbol: instRow?.symbol || parsed.data.epic,
      environment: env,
      currentPrice,
      spreadPct,
      regimeSnapshot,
      openPositionsCount: Number(openPosRow?.cnt ?? 0),
      dailyLossPct: Number(dailyLossPct.toFixed(2)),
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
