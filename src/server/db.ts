import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import type {
  AuditEventRecord,
  BrokerEnvironment,
  InstrumentSpec,
  RiskPolicy,
  StrategyConfig,
} from './types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'atheer.db');

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA synchronous = NORMAL;');

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS owner_auth (
      id TEXT PRIMARY KEY,
      passcode_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS broker_connections (
      id TEXT PRIMARY KEY,
      broker_code TEXT NOT NULL,
      environment TEXT NOT NULL CHECK(environment IN ('DEMO', 'LIVE')),
      identifier_masked TEXT NOT NULL,
      status TEXT NOT NULL,
      last_connected_at TEXT,
      last_error TEXT,
      updated_at TEXT NOT NULL,
      UNIQUE(broker_code, environment)
    );

    CREATE TABLE IF NOT EXISTS trading_accounts (
      id TEXT PRIMARY KEY,
      broker_account_id TEXT NOT NULL,
      environment TEXT NOT NULL CHECK(environment IN ('DEMO', 'LIVE')),
      account_name TEXT NOT NULL,
      currency TEXT NOT NULL,
      balance TEXT NOT NULL,
      available TEXT NOT NULL,
      equity TEXT NOT NULL,
      profit_loss TEXT NOT NULL,
      used_margin TEXT NOT NULL,
      preferred INTEGER NOT NULL DEFAULT 0,
      last_synced_at TEXT NOT NULL,
      UNIQUE(broker_account_id, environment)
    );

    CREATE TABLE IF NOT EXISTS instruments (
      id TEXT PRIMARY KEY,
      broker_code TEXT NOT NULL,
      broker_epic TEXT NOT NULL UNIQUE,
      symbol TEXT NOT NULL,
      name TEXT NOT NULL,
      asset_class TEXT NOT NULL,
      quote_currency TEXT NOT NULL,
      minimum_size TEXT NOT NULL,
      size_increment TEXT NOT NULL,
      leverage_factor TEXT NOT NULL,
      margin_rate_pct TEXT NOT NULL,
      min_stop_distance_pct TEXT NOT NULL,
      market_status TEXT NOT NULL,
      subscribed INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS risk_policies (
      id TEXT PRIMARY KEY,
      version TEXT NOT NULL,
      max_risk_per_trade_pct REAL NOT NULL,
      max_daily_loss_pct REAL NOT NULL,
      max_drawdown_pct REAL NOT NULL,
      max_margin_utilization_pct REAL NOT NULL,
      max_instrument_exposure_pct REAL NOT NULL,
      max_concurrent_positions INTEGER NOT NULL,
      min_reward_risk_ratio REAL NOT NULL,
      max_spread_pct REAL NOT NULL,
      max_data_age_ms INTEGER NOT NULL,
      allow_live_execution INTEGER NOT NULL DEFAULT 0,
      live_authorized_by_owner INTEGER NOT NULL DEFAULT 0,
      emergency_stop_level INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS trading_intents (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      environment TEXT NOT NULL CHECK(environment IN ('DEMO', 'LIVE')),
      epic TEXT NOT NULL,
      strategy_id TEXT,
      source TEXT NOT NULL,
      side TEXT NOT NULL CHECK(side IN ('BUY', 'SELL')),
      order_type TEXT NOT NULL CHECK(order_type IN ('MARKET', 'LIMIT', 'STOP')),
      requested_size TEXT NOT NULL,
      entry_price TEXT,
      stop_loss TEXT NOT NULL,
      take_profit TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS risk_assessments (
      id TEXT PRIMARY KEY,
      trading_intent_id TEXT NOT NULL,
      account_id TEXT NOT NULL,
      environment TEXT NOT NULL CHECK(environment IN ('DEMO', 'LIVE')),
      policy_version TEXT NOT NULL,
      decision TEXT NOT NULL CHECK(decision IN ('APPROVED', 'REJECTED')),
      requested_size TEXT NOT NULL,
      recommended_max_size TEXT NOT NULL,
      calculated_risk_amount TEXT NOT NULL,
      calculated_risk_pct TEXT NOT NULL,
      reward_risk_ratio TEXT,
      projected_margin_utilization_pct TEXT NOT NULL,
      checks_json TEXT NOT NULL,
      reasons_json TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(trading_intent_id) REFERENCES trading_intents(id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      client_order_id TEXT NOT NULL UNIQUE,
      trading_intent_id TEXT NOT NULL,
      risk_assessment_id TEXT NOT NULL,
      account_id TEXT NOT NULL,
      environment TEXT NOT NULL CHECK(environment IN ('DEMO', 'LIVE')),
      epic TEXT NOT NULL,
      side TEXT NOT NULL CHECK(side IN ('BUY', 'SELL')),
      order_type TEXT NOT NULL CHECK(order_type IN ('MARKET', 'LIMIT', 'STOP')),
      quantity TEXT NOT NULL,
      requested_price TEXT,
      stop_loss TEXT NOT NULL,
      take_profit TEXT,
      status TEXT NOT NULL,
      broker_deal_reference TEXT,
      broker_deal_id TEXT,
      execution_price TEXT,
      rejection_reason TEXT,
      submitted_at TEXT NOT NULL,
      confirmed_at TEXT,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(trading_intent_id) REFERENCES trading_intents(id),
      FOREIGN KEY(risk_assessment_id) REFERENCES risk_assessments(id)
    );

    CREATE TABLE IF NOT EXISTS positions (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      environment TEXT NOT NULL CHECK(environment IN ('DEMO', 'LIVE')),
      epic TEXT NOT NULL,
      broker_deal_id TEXT NOT NULL,
      side TEXT NOT NULL CHECK(side IN ('BUY', 'SELL')),
      quantity TEXT NOT NULL,
      entry_price TEXT NOT NULL,
      current_price TEXT,
      stop_loss TEXT,
      take_profit TEXT,
      unrealized_pnl TEXT NOT NULL DEFAULT '0',
      realized_pnl TEXT,
      status TEXT NOT NULL,
      strategy_id TEXT,
      opened_at TEXT NOT NULL,
      closed_at TEXT,
      updated_at TEXT NOT NULL,
      UNIQUE(broker_deal_id, environment)
    );

    CREATE TABLE IF NOT EXISTS strategies (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      family TEXT NOT NULL,
      version TEXT NOT NULL,
      epics_json TEXT NOT NULL,
      timeframe TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 0,
      mode TEXT NOT NULL DEFAULT 'ADVISORY',
      params_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ai_analyses (
      id TEXT PRIMARY KEY,
      epic TEXT NOT NULL,
      environment TEXT NOT NULL,
      regime TEXT NOT NULL,
      bias TEXT NOT NULL,
      confidence_label TEXT NOT NULL,
      summary TEXT NOT NULL,
      scenarios_json TEXT NOT NULL,
      risk_warnings_json TEXT NOT NULL,
      model_name TEXT NOT NULL,
      advisory_only INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_events (
      id TEXT PRIMARY KEY,
      actor TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      environment TEXT NOT NULL,
      correlation_id TEXT NOT NULL,
      result TEXT NOT NULL,
      metadata_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS system_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  seedInitialRecords();
}

function seedInitialRecords(): void {
  const now = new Date().toISOString();

  const existingPolicy = db
    .prepare('SELECT id FROM risk_policies WHERE id = ?')
    .get('default-policy');

  if (!existingPolicy) {
    db.prepare(
      `INSERT INTO risk_policies (
        id, version, max_risk_per_trade_pct, max_daily_loss_pct, max_drawdown_pct,
        max_margin_utilization_pct, max_instrument_exposure_pct, max_concurrent_positions,
        min_reward_risk_ratio, max_spread_pct, max_data_age_ms,
        allow_live_execution, live_authorized_by_owner, emergency_stop_level, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      'default-policy',
      '1.0.0',
      1.0,
      3.0,
      8.0,
      50.0,
      25.0,
      4,
      1.5,
      0.35,
      15000,
      0,
      0,
      0,
      now
    );
  }

  const initialInstruments: InstrumentSpec[] = [
    {
      id: 'inst-gold',
      brokerCode: 'CAPITAL_COM',
      brokerEpic: 'GOLD',
      symbol: 'XAU/USD',
      name: 'Gold Spot CFD',
      assetClass: 'PRECIOUS_METALS',
      quoteCurrency: 'USD',
      minimumSize: 0.1,
      sizeIncrement: 0.1,
      leverageFactor: 20,
      marginRatePct: 5.0,
      minStopDistancePct: 0.05,
      marketStatus: 'TRADEABLE',
      subscribed: true,
    },
    {
      id: 'inst-oil-wti',
      brokerCode: 'CAPITAL_COM',
      brokerEpic: 'OIL_CRUDE',
      symbol: 'WTI/USD',
      name: 'US Crude Oil Spot CFD',
      assetClass: 'ENERGY',
      quoteCurrency: 'USD',
      minimumSize: 1.0,
      sizeIncrement: 1.0,
      leverageFactor: 10,
      marginRatePct: 10.0,
      minStopDistancePct: 0.1,
      marketStatus: 'TRADEABLE',
      subscribed: true,
    },
    {
      id: 'inst-oil-brent',
      brokerCode: 'CAPITAL_COM',
      brokerEpic: 'OIL_BRENT',
      symbol: 'BRENT/USD',
      name: 'Brent Crude Oil CFD',
      assetClass: 'ENERGY',
      quoteCurrency: 'USD',
      minimumSize: 1.0,
      sizeIncrement: 1.0,
      leverageFactor: 10,
      marginRatePct: 10.0,
      minStopDistancePct: 0.1,
      marketStatus: 'TRADEABLE',
      subscribed: true,
    },
    {
      id: 'inst-silver',
      brokerCode: 'CAPITAL_COM',
      brokerEpic: 'SILVER',
      symbol: 'XAG/USD',
      name: 'Silver Spot CFD',
      assetClass: 'PRECIOUS_METALS',
      quoteCurrency: 'USD',
      minimumSize: 1.0,
      sizeIncrement: 1.0,
      leverageFactor: 10,
      marginRatePct: 10.0,
      minStopDistancePct: 0.08,
      marketStatus: 'TRADEABLE',
      subscribed: true,
    },
    {
      id: 'inst-eurusd',
      brokerCode: 'CAPITAL_COM',
      brokerEpic: 'EURUSD',
      symbol: 'EUR/USD',
      name: 'Euro / US Dollar CFD',
      assetClass: 'FOREX',
      quoteCurrency: 'USD',
      minimumSize: 100,
      sizeIncrement: 100,
      leverageFactor: 30,
      marginRatePct: 3.33,
      minStopDistancePct: 0.02,
      marketStatus: 'TRADEABLE',
      subscribed: false,
    },
    {
      id: 'inst-us100',
      brokerCode: 'CAPITAL_COM',
      brokerEpic: 'US100',
      symbol: 'US100',
      name: 'US Tech 100 Index CFD',
      assetClass: 'INDICES',
      quoteCurrency: 'USD',
      minimumSize: 0.1,
      sizeIncrement: 0.1,
      leverageFactor: 20,
      marginRatePct: 5.0,
      minStopDistancePct: 0.05,
      marketStatus: 'TRADEABLE',
      subscribed: false,
    },
  ];

  const insertInst = db.prepare(
    `INSERT OR IGNORE INTO instruments (
      id, broker_code, broker_epic, symbol, name, asset_class, quote_currency,
      minimum_size, size_increment, leverage_factor, margin_rate_pct,
      min_stop_distance_pct, market_status, subscribed, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  for (const inst of initialInstruments) {
    insertInst.run(
      inst.id,
      inst.brokerCode,
      inst.brokerEpic,
      inst.symbol,
      inst.name,
      inst.assetClass,
      inst.quoteCurrency,
      String(inst.minimumSize),
      String(inst.sizeIncrement),
      String(inst.leverageFactor),
      String(inst.marginRatePct),
      String(inst.minStopDistancePct),
      inst.marketStatus,
      inst.subscribed ? 1 : 0,
      now
    );
  }

  const initialStrategies: StrategyConfig[] = [
    {
      id: 'strat-ema-adx-trend',
      name: 'Gold & Oil EMA/ADX Trend Follower',
      family: 'TREND_FOLLOWING',
      version: '1.0.0',
      epics: ['GOLD', 'OIL_CRUDE'],
      timeframe: 'HOUR',
      enabled: false,
      mode: 'ADVISORY',
      params: {
        fastEma: 20,
        slowEma: 50,
        adxThreshold: 22,
        atrPeriod: 14,
        slAtrMultiplier: 1.5,
        tpAtrMultiplier: 3.0,
      },
      updatedAt: now,
    },
    {
      id: 'strat-atr-breakout',
      name: 'Energy ATR Volatility Breakout',
      family: 'BREAKOUT',
      version: '1.0.0',
      epics: ['OIL_CRUDE', 'OIL_BRENT', 'GOLD'],
      timeframe: 'MINUTE_15',
      enabled: false,
      mode: 'ADVISORY',
      params: {
        lookbackBars: 20,
        atrPeriod: 14,
        atrExpansionFactor: 1.25,
        slAtrMultiplier: 1.4,
        tpAtrMultiplier: 2.8,
      },
      updatedAt: now,
    },
    {
      id: 'strat-bb-rsi-reversion',
      name: 'Precious Metals RSI/Bollinger Mean Reversion',
      family: 'MEAN_REVERSION',
      version: '1.0.0',
      epics: ['GOLD', 'SILVER'],
      timeframe: 'MINUTE_15',
      enabled: false,
      mode: 'ADVISORY',
      params: {
        bbPeriod: 20,
        bbStdDev: 2.0,
        rsiPeriod: 14,
        rsiOversold: 30,
        rsiOverbought: 70,
        slAtrMultiplier: 1.2,
        tpAtrMultiplier: 2.0,
      },
      updatedAt: now,
    },
  ];

  const insertStrat = db.prepare(
    `INSERT OR IGNORE INTO strategies (
      id, name, family, version, epics_json, timeframe, enabled, mode, params_json, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  for (const s of initialStrategies) {
    insertStrat.run(
      s.id,
      s.name,
      s.family,
      s.version,
      JSON.stringify(s.epics),
      s.timeframe,
      s.enabled ? 1 : 0,
      s.mode,
      JSON.stringify(s.params),
      s.updatedAt
    );
  }

  db.prepare(
    `INSERT OR IGNORE INTO system_settings (key, value_json, updated_at) VALUES (?, ?, ?)`
  ).run('active_environment', JSON.stringify({ environment: 'DEMO' }), now);

  db.prepare(
    `INSERT OR IGNORE INTO system_settings (key, value_json, updated_at) VALUES (?, ?, ?)`
  ).run(
    'notifications_config',
    JSON.stringify({
      audioAlertsEnabled: true,
      alertOnRiskRejection: true,
      alertOnOrderFill: true,
      alertOnReconciliationMismatch: true,
      alertOnEmergencyStop: true,
    }),
    now
  );
}

export function getRiskPolicy(): RiskPolicy {
  const row = db
    .prepare('SELECT * FROM risk_policies WHERE id = ?')
    .get('default-policy') as Record<string, unknown>;
  return {
    id: String(row.id),
    version: String(row.version),
    maxRiskPerTradePct: Number(row.max_risk_per_trade_pct),
    maxDailyLossPct: Number(row.max_daily_loss_pct),
    maxDrawdownPct: Number(row.max_drawdown_pct),
    maxMarginUtilizationPct: Number(row.max_margin_utilization_pct),
    maxInstrumentExposurePct: Number(row.max_instrument_exposure_pct),
    maxConcurrentPositions: Number(row.max_concurrent_positions),
    minRewardRiskRatio: Number(row.min_reward_risk_ratio),
    maxSpreadPct: Number(row.max_spread_pct),
    maxDataAgeMs: Number(row.max_data_age_ms),
    allowLiveExecution: Boolean(row.allow_live_execution),
    liveAuthorizedByOwner: Boolean(row.live_authorized_by_owner),
    emergencyStopLevel: Number(row.emergency_stop_level) as RiskPolicy['emergencyStopLevel'],
    updatedAt: String(row.updated_at),
  };
}

export function appendAuditEvent(
  event: Omit<AuditEventRecord, 'id' | 'createdAt'>
): AuditEventRecord {
  const record: AuditEventRecord = {
    ...event,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };

  db.prepare(
    `INSERT INTO audit_events (
      id, actor, action, entity_type, entity_id, environment,
      correlation_id, result, metadata_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    record.id,
    record.actor,
    record.action,
    record.entityType,
    record.entityId,
    record.environment,
    record.correlationId,
    record.result,
    JSON.stringify(record.metadata),
    record.createdAt
  );

  return record;
}

export function getActiveEnvironment(): BrokerEnvironment {
  const row = db
    .prepare('SELECT value_json FROM system_settings WHERE key = ?')
    .get('active_environment') as { value_json: string } | undefined;
  if (!row) return 'DEMO';
  try {
    const parsed = JSON.parse(row.value_json);
    return parsed.environment === 'LIVE' ? 'LIVE' : 'DEMO';
  } catch {
    return 'DEMO';
  }
}

export function setActiveEnvironment(env: BrokerEnvironment): void {
  db.prepare(
    `INSERT INTO system_settings (key, value_json, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
  ).run('active_environment', JSON.stringify({ environment: env }), new Date().toISOString());
}
