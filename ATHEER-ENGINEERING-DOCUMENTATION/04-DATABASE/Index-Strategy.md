# Database Index Strategy

**Document ID:** ATP-IDX-001  
**Document Title:** Query Access Patterns & Index Strategy  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Database Architect  
**Owner:** Project Owner  
**Source Baseline:** `ATP-PDM-001`, `server.ts`, `src/server/riskEngine.ts`  
**Related Documents:** `ATP-DBD-001`, `ATP-DIC-001`, `04-DATABASE/SQL-Migrations/001_initial_sqlite_and_pg.sql`  
**Dependencies:** `ATP-PDM-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Database Architect | Defined covering and composite indexes for Risk Engine `<50 ms` p95, Workstation snapshot queries, OMS lookups, and audit correlation. |

---

## 1. Critical Indexes

| Index Name | Table & Columns | Access Pattern Supported | SLA Target |
|---|---|---|---|
| `idx_orders_client_order_id` | `orders(client_order_id)` (`UNIQUE`) | Idempotency check inside `executeApprovedOrder()` | `< 1 ms` |
| `idx_orders_env_submitted` | `orders(environment, submitted_at DESC)` | `GET /api/v1/state` recent order feed | `< 5 ms` |
| `idx_orders_unresolved_status` | `orders(status, environment)` | Boot sweep & reconciliation of `SUBMISSION_UNKNOWN` / `RECONCILING` | `< 2 ms` |
| `idx_positions_env_account_status` | `positions(account_id, environment, status)` | Risk Engine `MAX_CONCURRENT_POSITIONS` & `reconcilePositions()` | `< 2 ms` |
| `idx_positions_env_opened` | `positions(environment, status, opened_at DESC)` | Workstation Open Positions view | `< 5 ms` |
| `idx_risk_assessments_env_created` | `risk_assessments(environment, created_at DESC)` | Recent risk decisions & intent lookup | `< 5 ms` |
| `idx_audit_events_created` | `audit_events(created_at DESC)` | Audit ledger stream | `< 5 ms` |
| `idx_audit_events_correlation` | `audit_events(correlation_id)` | End-to-end trade trace inspection | `< 3 ms` |
| `idx_instruments_subscribed` | `instruments(subscribed, symbol)` | 40-Epic WS cap check & watchlist ordering | `< 1 ms` |
| `idx_market_candles_lookup` | `market_candles(epic, timeframe, candle_time_utc DESC)` | Indicator warm-up & backtest candle retrieval | `< 10 ms` |
| `idx_portfolio_snapshots_env_time` | `portfolio_snapshots(account_id, environment, captured_at DESC)` | Peak equity drawdown & analytics chart | `< 5 ms` |
