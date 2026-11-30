-- =============================================================================
-- ATHEER Trading Pro — Migration 001: Core & Stage 2 Target DDL (SQLite + PG Parity)
-- Document ID: ATP-MIG-001 | Version: 2.0.0 | Status: SPECIFIED (V1 Core IMPLEMENTED)
-- =============================================================================

-- SECTION A: INDEXES FOR EXISTING V1 CORE TABLES (SQLite & PostgreSQL Compatible)
CREATE INDEX IF NOT EXISTS idx_orders_env_submitted
  ON orders (environment, submitted_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_unresolved_status
  ON orders (status, environment);

CREATE INDEX IF NOT EXISTS idx_positions_env_account_status
  ON positions (account_id, environment, status);

CREATE INDEX IF NOT EXISTS idx_positions_env_opened
  ON positions (environment, status, opened_at DESC);

CREATE INDEX IF NOT EXISTS idx_risk_assessments_env_created
  ON risk_assessments (environment, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_events_created
  ON audit_events (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_events_correlation
  ON audit_events (correlation_id);

CREATE INDEX IF NOT EXISTS idx_instruments_subscribed
  ON instruments (subscribed, symbol);

-- SECTION B: STAGE 2 EXTENDED TRADING & AUDIT TABLES (SQLite WAL Compatible DDL)
CREATE TABLE IF NOT EXISTS order_events (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT NOT NULL,
  reason TEXT,
  broker_payload_json TEXT,
  correlation_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id)
);

CREATE INDEX IF NOT EXISTS idx_order_events_order_created
  ON order_events (order_id, created_at ASC);

CREATE TABLE IF NOT EXISTS executions (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  account_id TEXT NOT NULL,
  environment TEXT NOT NULL CHECK (environment IN ('DEMO', 'LIVE')),
  epic TEXT NOT NULL,
  broker_deal_id TEXT NOT NULL,
  broker_deal_reference TEXT,
  side TEXT NOT NULL CHECK (side IN ('BUY', 'SELL')),
  filled_size TEXT NOT NULL,
  fill_price TEXT NOT NULL,
  commission TEXT NOT NULL DEFAULT '0',
  realized_pnl TEXT,
  executed_at TEXT NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id)
);

CREATE INDEX IF NOT EXISTS idx_executions_env_time
  ON executions (environment, executed_at DESC);

CREATE TABLE IF NOT EXISTS position_events (
  id TEXT PRIMARY KEY,
  position_id TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('OPENED', 'SL_TP_MODIFIED', 'PARTIAL_CLOSE', 'CLOSED', 'RECONCILED_CLOSE')),
  prev_stop_loss TEXT,
  new_stop_loss TEXT,
  prev_take_profit TEXT,
  new_take_profit TEXT,
  delta_size TEXT,
  metadata_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (position_id) REFERENCES positions(id)
);

CREATE TABLE IF NOT EXISTS reconciliation_records (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  environment TEXT NOT NULL CHECK (environment IN ('DEMO', 'LIVE')),
  broker_positions_count INTEGER NOT NULL,
  synced_count INTEGER NOT NULL,
  closed_externally_count INTEGER NOT NULL,
  discrepancies_json TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('CLEAN', 'DRIFT_RESOLVED', 'MANUAL_REVIEW')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS portfolio_snapshots (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  environment TEXT NOT NULL CHECK (environment IN ('DEMO', 'LIVE')),
  balance TEXT NOT NULL,
  equity TEXT NOT NULL,
  available TEXT NOT NULL,
  used_margin TEXT NOT NULL,
  unrealized_pnl TEXT NOT NULL,
  peak_equity TEXT NOT NULL,
  drawdown_pct TEXT NOT NULL,
  captured_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_portfolio_snapshots_lookup
  ON portfolio_snapshots (account_id, environment, captured_at DESC);

CREATE TABLE IF NOT EXISTS market_candles (
  id TEXT PRIMARY KEY,
  epic TEXT NOT NULL,
  timeframe TEXT NOT NULL CHECK (timeframe IN ('MINUTE_5', 'MINUTE_15', 'HOUR', 'HOUR_4', 'DAY')),
  candle_time_utc TEXT NOT NULL,
  open TEXT NOT NULL,
  high TEXT NOT NULL,
  low TEXT NOT NULL,
  close TEXT NOT NULL,
  volume TEXT NOT NULL DEFAULT '0',
  source TEXT NOT NULL DEFAULT 'CAPITAL_COM_HISTORICAL',
  UNIQUE (epic, timeframe, candle_time_utc)
);

CREATE INDEX IF NOT EXISTS idx_market_candles_series
  ON market_candles (epic, timeframe, candle_time_utc DESC);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  severity TEXT NOT NULL CHECK (severity IN ('INFO', 'WARNING', 'CRITICAL')),
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  environment TEXT NOT NULL CHECK (environment IN ('DEMO', 'LIVE', 'SYSTEM')),
  correlation_id TEXT,
  read_at TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_notifications_unread
  ON notifications (read_at, created_at DESC);

-- SECTION C: POSTGRESQL 16 PRODUCTION PARITY REFERENCE (TARGET GATE G9)
-- During PostgreSQL cutover:
--   * Replace TEXT financial amounts (balance, equity, quantity, price, pnl) with NUMERIC(18,8)
--   * Replace TEXT timestamps with TIMESTAMPTZ NOT NULL
--   * Replace *_json TEXT columns with JSONB NOT NULL
--   * Partition audit_events and market_candles by time range.
