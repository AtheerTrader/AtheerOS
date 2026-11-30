# Data Dictionary

**Document ID:** ATP-DIC-001  
**Document Title:** Complete Database Schema & Column Data Dictionary  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (Tables 1–13 `IMPLEMENTED`; Tables 14–20 `SPECIFIED` Target Schema)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Database Architect  
**Owner:** Project Owner  
**Source Baseline:** `src/server/db.ts`, `ATP-PDM-001`  
**Related Documents:** `ATP-DBD-001`, `ATP-PDM-001`, `04-DATABASE/SQL-Migrations/001_initial_sqlite_and_pg.sql`  
**Dependencies:** `ATP-PDM-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Database Architect | Full table-by-table, column-by-column specification covering all V1 implemented and Stage 2 target tables. |

---

## 1. Implemented V1 Tables (`src/server/db.ts`)

### 1.1 `owner_auth` (`IMPLEMENTED`)
| Column | SQLite Type | PG Type | Nullable | Constraints / Description |
|---|---|---|---|---|
| `id` | `TEXT` | `TEXT` | NO | `PRIMARY KEY` (constant `'owner'`) |
| `passcode_hash` | `TEXT` | `TEXT` | NO | `scrypt` 64-byte hex digest |
| `salt` | `TEXT` | `TEXT` | NO | 16-byte random hex salt |
| `created_at` | `TEXT` | `TIMESTAMPTZ` | NO | UTC ISO-8601 timestamp |

### 1.2 `broker_connections` (`IMPLEMENTED`)
| Column | SQLite Type | PG Type | Nullable | Constraints / Description |
|---|---|---|---|---|
| `id` | `TEXT` | `TEXT` | NO | `PRIMARY KEY` (`capital-demo` / `capital-live`) |
| `broker_code` | `TEXT` | `TEXT` | NO | `'CAPITAL_COM'` (`UNIQUE(broker_code, environment)`) |
| `environment` | `TEXT` | `TEXT` | NO | `CHECK(environment IN ('DEMO', 'LIVE'))` |
| `identifier_masked` | `TEXT` | `TEXT` | NO | Masked login ID (never raw API key or password) |
| `status` | `TEXT` | `TEXT` | NO | `CONNECTED`, `DISCONNECTED`, `ERROR` |
| `last_connected_at` | `TEXT` | `TIMESTAMPTZ` | YES | Last successful handshake UTC |
| `last_error` | `TEXT` | `TEXT` | YES | Sanitized error string |
| `updated_at` | `TEXT` | `TIMESTAMPTZ` | NO | Last update UTC |

### 1.3 `trading_accounts` (`IMPLEMENTED`)
| Column | SQLite Type | PG Type | Nullable | Constraints / Description |
|---|---|---|---|---|
| `id` | `TEXT` | `TEXT` | NO | `PRIMARY KEY` (`{env}-{broker_account_id}`) |
| `broker_account_id` | `TEXT` | `TEXT` | NO | Capital.com `accountId` (`UNIQUE(broker_account_id, environment)`) |
| `environment` | `TEXT` | `TEXT` | NO | `CHECK(environment IN ('DEMO', 'LIVE'))` |
| `account_name` | `TEXT` | `TEXT` | NO | Broker account label |
| `currency` | `TEXT` | `VARCHAR(8)` | NO | Account settlement currency (`USD`, `EUR`, `GBP`) |
| `balance` | `TEXT` | `NUMERIC(18,4)` | NO | Settled cash balance |
| `available` | `TEXT` | `NUMERIC(18,4)` | NO | Free margin available |
| `equity` | `TEXT` | `NUMERIC(18,4)` | NO | `balance + profit_loss` |
| `profit_loss` | `TEXT` | `NUMERIC(18,4)` | NO | Aggregate floating P&L |
| `used_margin` | `TEXT` | `NUMERIC(18,4)` | NO | `max(0, equity - available)` |
| `preferred` | `INTEGER` | `BOOLEAN` | NO | Default `0` |
| `last_synced_at` | `TEXT` | `TIMESTAMPTZ` | NO | Last sync UTC |

### 1.4 `instruments` (`IMPLEMENTED`)
| Column | SQLite Type | PG Type | Nullable | Constraints / Description |
|---|---|---|---|---|
| `id` | `TEXT` | `TEXT` | NO | `PRIMARY KEY` (`inst-gold`, etc.) |
| `broker_code` | `TEXT` | `TEXT` | NO | `'CAPITAL_COM'` |
| `broker_epic` | `TEXT` | `TEXT` | NO | `UNIQUE` Capital.com Epic (`GOLD`, `OIL_CRUDE`, `OIL_BRENT`) |
| `symbol` | `TEXT` | `TEXT` | NO | Human display symbol (`XAU/USD`, `WTI/USD`) |
| `name` | `TEXT` | `TEXT` | NO | Instrument name |
| `asset_class` | `TEXT` | `TEXT` | NO | `PRECIOUS_METALS`, `ENERGY`, `INDICES`, `FOREX`, `COMMODITIES` |
| `quote_currency` | `TEXT` | `VARCHAR(8)` | NO | Pricing quote currency |
| `minimum_size` | `TEXT` | `NUMERIC(18,6)` | NO | Broker minimum deal size |
| `size_increment` | `TEXT` | `NUMERIC(18,6)` | NO | Step increment $\Delta Q$ |
| `leverage_factor` | `TEXT` | `NUMERIC(10,4)` | NO | Retail/pro leverage multiplier |
| `margin_rate_pct` | `TEXT` | `NUMERIC(8,4)` | NO | Required initial margin percentage |
| `min_stop_distance_pct` | `TEXT` | `NUMERIC(8,4)` | NO | Minimum broker stop distance percentage |
| `market_status` | `TEXT` | `TEXT` | NO | `TRADEABLE`, `CLOSED`, `EDITS_ONLY`, `UNKNOWN` |
| `subscribed` | `INTEGER` | `BOOLEAN` | NO | `1` if in active `<= 40` WS watchlist |
| `updated_at` | `TEXT` | `TIMESTAMPTZ` | NO | UTC timestamp |

### 1.5 `risk_policies` (`IMPLEMENTED`)
| Column | SQLite Type | PG Type | Nullable | Description |
|---|---|---|---|---|
| `id` | `TEXT` | `TEXT` | NO | `PRIMARY KEY` (`default-policy`) |
| `version` | `TEXT` | `TEXT` | NO | Policy semver (`1.0.0`) |
| `max_risk_per_trade_pct` | `REAL` | `NUMERIC(8,4)` | NO | Default `1.0` (`[0.1..5.0]`) |
| `max_daily_loss_pct` | `REAL` | `NUMERIC(8,4)` | NO | Default `3.0` (`[0.5..15.0]`) |
| `max_drawdown_pct` | `REAL` | `NUMERIC(8,4)` | NO | Default `8.0` (`[1.0..30.0]`) |
| `max_margin_utilization_pct` | `REAL` | `NUMERIC(8,4)` | NO | Default `50.0` (`[5.0..85.0]`) |
| `max_instrument_exposure_pct` | `REAL` | `NUMERIC(8,4)` | NO | Default `25.0` (`[5.0..50.0]`) |
| `max_concurrent_positions` | `INTEGER` | `INTEGER` | NO | Default `4` (`[1..20]`) |
| `min_reward_risk_ratio` | `REAL` | `NUMERIC(8,4)` | NO | Default `1.5` (`[1.0..10.0]`) |
| `max_spread_pct` | `REAL` | `NUMERIC(8,4)` | NO | Default `0.35` (`[0.01..2.0]`) |
| `max_data_age_ms` | `INTEGER` | `INTEGER` | NO | Default `15000` (`[1000..120000]`) |
| `allow_live_execution` | `INTEGER` | `BOOLEAN` | NO | Default `0` (`FALSE`) — owner-gated |
| `live_authorized_by_owner` | `INTEGER` | `BOOLEAN` | NO | Default `0` (`FALSE`) — owner-gated |
| `emergency_stop_level` | `INTEGER` | `SMALLINT` | NO | `0..5`, default `0` |
| `updated_at` | `TEXT` | `TIMESTAMPTZ` | NO | UTC timestamp |

### 1.6 `trading_intents` & `risk_assessments` (`IMPLEMENTED`)
- `trading_intents`: `(id PK, account_id, environment, epic, strategy_id, source, side, order_type, requested_size, entry_price, stop_loss, take_profit, created_at)`.
- `risk_assessments`: `(id PK, trading_intent_id FK, account_id, environment, policy_version, decision CHECK('APPROVED','REJECTED'), requested_size, recommended_max_size, calculated_risk_amount, calculated_risk_pct, reward_risk_ratio, projected_margin_utilization_pct, checks_json, reasons_json, expires_at, created_at)`.

### 1.7 `orders` & `positions` (`IMPLEMENTED`)
- `orders`: `(id PK, client_order_id UNIQUE, trading_intent_id FK, risk_assessment_id FK, account_id, environment, epic, side, order_type, quantity, requested_price, stop_loss, take_profit, status, broker_deal_reference, broker_deal_id, execution_price, rejection_reason, submitted_at, confirmed_at, updated_at)`.
- `positions`: `(id PK, account_id, environment, epic, broker_deal_id, side, quantity, entry_price, current_price, stop_loss, take_profit, unrealized_pnl, realized_pnl, status, strategy_id, opened_at, closed_at, updated_at)` with `UNIQUE(broker_deal_id, environment)`.

### 1.8 `strategies`, `ai_analyses`, `audit_events`, `system_settings` (`IMPLEMENTED`)
- `strategies`: `(id PK, name, family, version, epics_json, timeframe, enabled, mode, params_json, updated_at)`.
- `ai_analyses`: `(id PK, epic, environment, regime, bias, confidence_label, summary, scenarios_json, risk_warnings_json, model_name, advisory_only DEFAULT 1, created_at)`.
- `audit_events`: `(id PK, actor, action, entity_type, entity_id, environment, correlation_id, result, metadata_json, created_at)`.
- `system_settings`: `(key PK, value_json, updated_at)`.

---

## 2. Extended Stage 2 Target Tables (`SPECIFIED` in `001_initial_sqlite_and_pg.sql`)

| Table | Purpose | Key Columns |
|---|---|---|
| `order_events` | Immutable OMS state transition audit | `id PK, order_id FK, from_status, to_status, reason, broker_payload_json, created_at` |
| `executions` | Confirmed broker fill / partial fill ledger | `id PK, order_id FK, broker_deal_id, environment, epic, side, filled_size, fill_price, commission, realized_pnl, executed_at` |
| `position_events` | Position open, SL/TP modify, partial/full close log | `id PK, position_id FK, event_type, prev_stop_loss, new_stop_loss, prev_take_profit, new_take_profit, delta_size, created_at` |
| `reconciliation_records` | Audit log of broker vs local position sync & drift | `id PK, account_id, environment, broker_count, synced_count, closed_externally_count, discrepancies_json, status, created_at` |
| `portfolio_snapshots` | Time-series equity, margin & drawdown tracking | `id PK, account_id, environment, balance, equity, available, used_margin, unrealized_pnl, peak_equity, drawdown_pct, captured_at` |
| `market_candles` | Normalized finalized OHLC bars (`MINUTE_5`..`HOUR_4`) | `id PK, epic, timeframe, candle_time_utc, open, high, low, close, volume, source, UNIQUE(epic, timeframe, candle_time_utc)` |
| `notifications` | Operator risk/execution/reconciliation alerts | `id PK, severity, category, title, message, correlation_id, environment, read_at, created_at` |
