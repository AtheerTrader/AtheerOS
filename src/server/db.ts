import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import type {
  AuditEventRecord,
  BrokerEnvironment,
  InstrumentSpec,
  LiveAuthorizationRecord,
  PortfolioSnapshot,
  RiskPolicy,
  RiskScopeOverride,
  StrategyConfig,
} from './types.ts';

const configuredDbPath = process.env.ATHEER_DB_PATH?.trim();
const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!configuredDbPath && !fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
} else if (configuredDbPath && configuredDbPath !== ':memory:') {
  const parent = path.dirname(path.resolve(configuredDbPath));
  if (!fs.existsSync(parent)) {
    fs.mkdirSync(parent, { recursive: true });
  }
}

const DB_PATH = configuredDbPath || path.join(DATA_DIR, 'atheer.db');

export const db = new DatabaseSync(DB_PATH);
if (DB_PATH !== ':memory:') {
  db.exec('PRAGMA journal_mode = WAL;');
}
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA synchronous = NORMAL;');

function ensureColumn(table: string, column: string, definition: string): void {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`);
  }
}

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
      environment TEXT NOT NULL UNIQUE CHECK(environment IN ('DEMO', 'LIVE')),
      version TEXT NOT NULL,
      config_version INTEGER NOT NULL DEFAULT 1,
      allocated_capital REAL NOT NULL DEFAULT 100.0,
      base_currency TEXT NOT NULL DEFAULT '',
      max_permitted_leverage INTEGER NOT NULL DEFAULT 200,
      max_risk_per_trade_pct REAL NOT NULL,
      max_daily_loss_pct REAL NOT NULL,
      max_drawdown_pct REAL NOT NULL,
      max_margin_utilization_pct REAL NOT NULL,
      max_instrument_exposure_pct REAL NOT NULL,
      max_concurrent_positions INTEGER NOT NULL,
      min_reward_risk_ratio REAL NOT NULL,
      max_spread_pct REAL NOT NULL,
      max_data_age_ms INTEGER NOT NULL,
      daily_loss_basis TEXT NOT NULL DEFAULT 'START_OF_DAY_EQUITY',
      daily_reset_timezone TEXT NOT NULL DEFAULT 'UTC',
      daily_reset_hour INTEGER NOT NULL DEFAULT 0,
      drawdown_scope TEXT NOT NULL DEFAULT 'ACCOUNT_WIDE',
      breach_action TEXT NOT NULL DEFAULT 'BLOCK_NEW_ORDERS',
      policy_review_required INTEGER NOT NULL DEFAULT 1,
      explicit_owner_auth_required INTEGER NOT NULL DEFAULT 1,
      allow_live_execution INTEGER NOT NULL DEFAULT 0,
      live_authorized_by_owner INTEGER NOT NULL DEFAULT 0,
      emergency_stop_level INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS risk_policy_proposals (
      id TEXT PRIMARY KEY,
      environment TEXT NOT NULL CHECK(environment IN ('DEMO', 'LIVE')),
      base_config_version INTEGER NOT NULL,
      proposed_json TEXT NOT NULL,
      impact_json TEXT NOT NULL,
      reason TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('PENDING_CONFIRMATION', 'CONFIRMED', 'REJECTED', 'CANCELLED')),
      source_version_id TEXT,
      created_at TEXT NOT NULL,
      confirmed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS risk_policy_versions (
      id TEXT PRIMARY KEY,
      environment TEXT NOT NULL CHECK(environment IN ('DEMO', 'LIVE')),
      config_version INTEGER NOT NULL,
      policy_version TEXT NOT NULL,
      policy_json TEXT NOT NULL,
      change_summary TEXT NOT NULL,
      impact_json TEXT,
      previous_version_id TEXT,
      approved_by TEXT NOT NULL,
      approval_event_id TEXT NOT NULL,
      effective_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(environment, config_version)
    );

    CREATE TABLE IF NOT EXISTS risk_config_audit_trail (
      id TEXT PRIMARY KEY,
      environment TEXT NOT NULL CHECK(environment IN ('DEMO', 'LIVE')),
      parameter_id TEXT NOT NULL,
      previous_value TEXT NOT NULL,
      new_value TEXT NOT NULL,
      configuration_version INTEGER NOT NULL,
      risk_policy_version TEXT NOT NULL,
      authorizing_owner_id TEXT NOT NULL,
      approval_event_id TEXT NOT NULL,
      effective_activation_time TEXT NOT NULL,
      impact_assessment_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS risk_scope_overrides (
      id TEXT PRIMARY KEY,
      environment TEXT NOT NULL CHECK(environment IN ('DEMO', 'LIVE')),
      scope_type TEXT NOT NULL CHECK(scope_type IN ('INSTRUMENT', 'STRATEGY')),
      scope_key TEXT NOT NULL,
      max_risk_per_trade_pct REAL,
      max_leverage INTEGER,
      max_exposure_pct REAL,
      max_drawdown_pct REAL,
      enabled INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL,
      UNIQUE(environment, scope_type, scope_key)
    );

    CREATE TABLE IF NOT EXISTS portfolio_snapshots (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      environment TEXT NOT NULL CHECK(environment IN ('DEMO', 'LIVE')),
      currency TEXT NOT NULL,
      valuation_basis TEXT NOT NULL DEFAULT 'START_OF_DAY_EQUITY',
      day_key TEXT NOT NULL,
      day_start_equity TEXT NOT NULL,
      day_start_balance TEXT NOT NULL,
      net_external_cashflow TEXT NOT NULL DEFAULT '0',
      high_watermark_equity TEXT NOT NULL,
      current_equity TEXT NOT NULL,
      realized_pnl_today TEXT NOT NULL DEFAULT '0',
      unrealized_pnl TEXT NOT NULL DEFAULT '0',
      fees_and_financing_today TEXT NOT NULL DEFAULT '0',
      updated_at TEXT NOT NULL,
      UNIQUE(account_id, environment)
    );

    CREATE TABLE IF NOT EXISTS live_authorizations (
      id TEXT PRIMARY KEY,
      environment TEXT NOT NULL CHECK(environment = 'LIVE'),
      broker_account_id TEXT NOT NULL,
      allocated_capital TEXT NOT NULL,
      max_permitted_leverage INTEGER NOT NULL,
      max_daily_loss_pct TEXT NOT NULL,
      max_drawdown_pct TEXT NOT NULL,
      policy_version TEXT NOT NULL,
      config_version INTEGER NOT NULL,
      confirmation_phrase TEXT NOT NULL,
      authorized_by TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('ACTIVE', 'REVOKED', 'INVALIDATED_BY_CHANGE')),
      invalidation_reason TEXT,
      authorized_at TEXT NOT NULL,
      revoked_at TEXT
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      environment TEXT NOT NULL,
      severity TEXT NOT NULL,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      metadata_json TEXT NOT NULL,
      read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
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
      policy_version TEXT,
      config_version INTEGER,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS risk_assessments (
      id TEXT PRIMARY KEY,
      trading_intent_id TEXT NOT NULL,
      account_id TEXT NOT NULL,
      environment TEXT NOT NULL CHECK(environment IN ('DEMO', 'LIVE')),
      policy_version TEXT NOT NULL,
      config_version INTEGER NOT NULL DEFAULT 1,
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
      policy_version TEXT,
      config_version INTEGER,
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

  // Backward-compatible column upgrades for existing pre-migration SQLite DBs
  ensureColumn('risk_policies', 'environment', "TEXT NOT NULL DEFAULT 'DEMO'");
  ensureColumn('risk_policies', 'config_version', 'INTEGER NOT NULL DEFAULT 1');
  ensureColumn('risk_policies', 'allocated_capital', 'REAL NOT NULL DEFAULT 100.0');
  ensureColumn('risk_policies', 'base_currency', "TEXT NOT NULL DEFAULT ''");
  ensureColumn('risk_policies', 'max_permitted_leverage', 'INTEGER NOT NULL DEFAULT 200');
  ensureColumn('risk_policies', 'daily_loss_basis', "TEXT NOT NULL DEFAULT 'START_OF_DAY_EQUITY'");
  ensureColumn('risk_policies', 'daily_reset_timezone', "TEXT NOT NULL DEFAULT 'UTC'");
  ensureColumn('risk_policies', 'daily_reset_hour', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn('risk_policies', 'drawdown_scope', "TEXT NOT NULL DEFAULT 'ACCOUNT_WIDE'");
  ensureColumn('risk_policies', 'breach_action', "TEXT NOT NULL DEFAULT 'BLOCK_NEW_ORDERS'");
  ensureColumn('risk_policies', 'policy_review_required', 'INTEGER NOT NULL DEFAULT 1');
  ensureColumn('risk_policies', 'explicit_owner_auth_required', 'INTEGER NOT NULL DEFAULT 1');
  ensureColumn('trading_intents', 'policy_version', 'TEXT');
  ensureColumn('trading_intents', 'config_version', 'INTEGER');
  ensureColumn('risk_assessments', 'config_version', 'INTEGER NOT NULL DEFAULT 1');
  ensureColumn('orders', 'policy_version', 'TEXT');
  ensureColumn('orders', 'config_version', 'INTEGER');

  seedInitialRecords();
}

function seedEnvironmentPolicy(env: BrokerEnvironment, now: string): void {
  const id = `policy-${env}`;
  const existing = db
    .prepare('SELECT id FROM risk_policies WHERE environment = ? OR id = ?')
    .get(env, id) as { id: string } | undefined;

  if (!existing) {
    // Migrate legacy single 'default-policy' into DEMO if present
    if (env === 'DEMO') {
      const legacy = db.prepare("SELECT * FROM risk_policies WHERE id = 'default-policy'").get() as
        | Record<string, unknown>
        | undefined;
      if (legacy) {
        db.prepare(`DELETE FROM risk_policies WHERE id = 'default-policy'`).run();
      }
    }

    db.prepare(
      `INSERT INTO risk_policies (
        id, environment, version, config_version, allocated_capital, base_currency,
        max_permitted_leverage, max_risk_per_trade_pct, max_daily_loss_pct, max_drawdown_pct,
        max_margin_utilization_pct, max_instrument_exposure_pct, max_concurrent_positions,
        min_reward_risk_ratio, max_spread_pct, max_data_age_ms,
        daily_loss_basis, daily_reset_timezone, daily_reset_hour, drawdown_scope,
        breach_action, policy_review_required, explicit_owner_auth_required,
        allow_live_execution, live_authorized_by_owner, emergency_stop_level, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      env,
      '1.0.0',
      1,
      100.0, // Initial Default: 100 account-currency units
      '', // Explicit currency required (never silently assumed)
      200, // Initial Default: 1:200 leverage
      1.0,
      10.0, // Initial Default: 10% max daily loss
      10.0, // Initial Default: 10% max drawdown
      50.0,
      25.0,
      4,
      1.5,
      0.35,
      15000,
      'START_OF_DAY_EQUITY',
      'UTC',
      0,
      'ACCOUNT_WIDE',
      'BLOCK_NEW_ORDERS',
      1, // policy_review_required
      1, // explicit_owner_auth_required
      0, // allow_live_execution disabled by default
      0, // live_authorized_by_owner disabled by default
      0,
      now
    );
  }

  // Ensure initial v1 immutable version snapshot exists
  const existingVer = db
    .prepare('SELECT id FROM risk_policy_versions WHERE environment = ? AND config_version = 1')
    .get(env);

  if (!existingVer) {
    const policy = getRiskPolicy(env);
    const verId = `ver-${env.toLowerCase()}-1`;
    const eventId = `init-${env.toLowerCase()}-v1`;
    db.prepare(
      `INSERT OR IGNORE INTO risk_policy_versions (
        id, environment, config_version, policy_version, policy_json,
        change_summary, impact_json, previous_version_id, approved_by,
        approval_event_id, effective_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      verId,
      env,
      policy.configVersion,
      policy.version,
      JSON.stringify(policy),
      `Initial ${env} default policy baseline (Capital: 100, Max Leverage: 1:200, Daily Loss: 10%, Max Drawdown: 10%)`,
      null,
      null,
      'SYSTEM_DEFAULT_SEED',
      eventId,
      now,
      now
    );
  }
}

function seedInitialRecords(): void {
  const now = new Date().toISOString();
  seedEnvironmentPolicy('DEMO', now);
  seedEnvironmentPolicy('LIVE', now);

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

export function mapRiskPolicyRow(row: Record<string, unknown>): RiskPolicy {
  return {
    id: String(row.id),
    environment: (String(row.environment || 'DEMO') === 'LIVE' ? 'LIVE' : 'DEMO') as BrokerEnvironment,
    version: String(row.version),
    configVersion: Number(row.config_version ?? 1),
    allocatedCapital: Number(row.allocated_capital ?? 100),
    baseCurrency: String(row.base_currency ?? ''),
    maxPermittedLeverage: Number(row.max_permitted_leverage ?? 200),
    maxRiskPerTradePct: Number(row.max_risk_per_trade_pct),
    maxDailyLossPct: Number(row.max_daily_loss_pct),
    maxDrawdownPct: Number(row.max_drawdown_pct),
    maxMarginUtilizationPct: Number(row.max_margin_utilization_pct),
    maxInstrumentExposurePct: Number(row.max_instrument_exposure_pct),
    maxConcurrentPositions: Number(row.max_concurrent_positions),
    minRewardRiskRatio: Number(row.min_reward_risk_ratio),
    maxSpreadPct: Number(row.max_spread_pct),
    maxDataAgeMs: Number(row.max_data_age_ms),
    dailyLossBasis:
      String(row.daily_loss_basis || 'START_OF_DAY_EQUITY') === 'ALLOCATED_CAPITAL'
        ? 'ALLOCATED_CAPITAL'
        : 'START_OF_DAY_EQUITY',
    dailyResetTimezone: String(row.daily_reset_timezone || 'UTC'),
    dailyResetHour: Number(row.daily_reset_hour ?? 0),
    drawdownScope:
      String(row.drawdown_scope || 'ACCOUNT_WIDE') === 'STRATEGY_GROUP'
        ? 'STRATEGY_GROUP'
        : 'ACCOUNT_WIDE',
    breachAction: (String(row.breach_action || 'BLOCK_NEW_ORDERS') as RiskPolicy['breachAction']),
    policyReviewRequired: Boolean(row.policy_review_required ?? 1),
    explicitOwnerAuthorizationRequired: Boolean(row.explicit_owner_auth_required ?? 1),
    allowLiveExecution: Boolean(row.allow_live_execution),
    liveAuthorizedByOwner: Boolean(row.live_authorized_by_owner),
    emergencyStopLevel: Number(row.emergency_stop_level) as RiskPolicy['emergencyStopLevel'],
    updatedAt: String(row.updated_at),
  };
}

export function getRiskPolicy(env?: BrokerEnvironment): RiskPolicy {
  const targetEnv = env ?? getActiveEnvironment();
  const row = db
    .prepare('SELECT * FROM risk_policies WHERE environment = ? LIMIT 1')
    .get(targetEnv) as Record<string, unknown> | undefined;

  if (!row) {
    seedEnvironmentPolicy(targetEnv, new Date().toISOString());
    const seeded = db
      .prepare('SELECT * FROM risk_policies WHERE environment = ? LIMIT 1')
      .get(targetEnv) as Record<string, unknown>;
    return mapRiskPolicyRow(seeded);
  }
  return mapRiskPolicyRow(row);
}

export function getRiskScopeOverrides(env: BrokerEnvironment): RiskScopeOverride[] {
  const rows = db
    .prepare('SELECT * FROM risk_scope_overrides WHERE environment = ? ORDER BY scope_type, scope_key')
    .all(env) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    environment: String(r.environment) as BrokerEnvironment,
    scopeType: String(r.scope_type) as 'INSTRUMENT' | 'STRATEGY',
    scopeKey: String(r.scope_key),
    maxRiskPerTradePct: r.max_risk_per_trade_pct !== null ? Number(r.max_risk_per_trade_pct) : null,
    maxLeverage: r.max_leverage !== null ? Number(r.max_leverage) : null,
    maxExposurePct: r.max_exposure_pct !== null ? Number(r.max_exposure_pct) : null,
    maxDrawdownPct: r.max_drawdown_pct !== null ? Number(r.max_drawdown_pct) : null,
    enabled: Boolean(r.enabled),
    updatedAt: String(r.updated_at),
  }));
}

export function getActiveLiveAuthorization(): LiveAuthorizationRecord | null {
  const row = db
    .prepare(
      `SELECT * FROM live_authorizations WHERE environment = 'LIVE' AND status = 'ACTIVE' ORDER BY authorized_at DESC LIMIT 1`
    )
    .get() as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    id: String(row.id),
    environment: 'LIVE',
    brokerAccountId: String(row.broker_account_id),
    allocatedCapital: Number(row.allocated_capital),
    maxPermittedLeverage: Number(row.max_permitted_leverage),
    maxDailyLossPct: Number(row.max_daily_loss_pct),
    maxDrawdownPct: Number(row.max_drawdown_pct),
    policyVersion: String(row.policy_version),
    configVersion: Number(row.config_version),
    authorizedBy: String(row.authorized_by),
    status: String(row.status) as LiveAuthorizationRecord['status'],
    invalidationReason: row.invalidation_reason ? String(row.invalidation_reason) : null,
    authorizedAt: String(row.authorized_at),
    revokedAt: row.revoked_at ? String(row.revoked_at) : null,
  };
}

export function getPortfolioSnapshot(
  accountId: string,
  env: BrokerEnvironment
): PortfolioSnapshot | null {
  const row = db
    .prepare('SELECT * FROM portfolio_snapshots WHERE account_id = ? AND environment = ?')
    .get(accountId, env) as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    id: String(row.id),
    accountId: String(row.account_id),
    environment: String(row.environment) as BrokerEnvironment,
    currency: String(row.currency),
    valuationBasis: String(row.valuation_basis) as PortfolioSnapshot['valuationBasis'],
    dayKey: String(row.day_key),
    dayStartEquity: Number(row.day_start_equity),
    dayStartBalance: Number(row.day_start_balance),
    netExternalCashflow: Number(row.net_external_cashflow),
    highWatermarkEquity: Number(row.high_watermark_equity),
    currentEquity: Number(row.current_equity),
    realizedPnlToday: Number(row.realized_pnl_today),
    unrealizedPnl: Number(row.unrealized_pnl),
    feesAndFinancingToday: Number(row.fees_and_financing_today),
    updatedAt: String(row.updated_at),
  };
}

export function appendNotification(params: {
  environment: BrokerEnvironment | 'SYSTEM';
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  category: string;
  title: string;
  message: string;
  metadata?: Record<string, unknown>;
}): void {
  db.prepare(
    `INSERT INTO notifications (
      id, environment, severity, category, title, message, metadata_json, read, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`
  ).run(
    crypto.randomUUID(),
    params.environment,
    params.severity,
    params.category,
    params.title,
    params.message,
    JSON.stringify(params.metadata ?? {}),
    new Date().toISOString()
  );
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
