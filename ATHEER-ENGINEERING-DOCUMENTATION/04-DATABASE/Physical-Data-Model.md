# Physical Data Model (SQLite WAL V1 & PostgreSQL 16 Target)

**Document ID:** ATP-PDM-001  
**Document Title:** Physical Data Model, Dual-Engine Parity & Retention Policy  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (SQLite WAL V1 `IMPLEMENTED`; PostgreSQL 16 Target `SPECIFIED` for Gate G9)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Database Architect  
**Owner:** Project Owner  
**Source Baseline:** `ATP-LDM-001`, `ADR-005`, `ADR-012`, `src/server/db.ts`  
**Related Documents:** `ATP-DBD-001`, `ATP-DIC-001`, `ATP-IDX-001`, `04-DATABASE/SQL-Migrations/001_initial_sqlite_and_pg.sql`  
**Dependencies:** `ATP-LDM-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Database Architect | Specified physical storage pragmas, SQLite-to-PostgreSQL type mapping, partitioning plan, and retention schedules. |

---

## 1. Engine Configuration

### 1.1 V1 Runtime — SQLite WAL (`IMPLEMENTED` in `src/server/db.ts`)
- Storage path: `data/atheer.db` (excluded from Git).
- Mandatory session pragmas executed on open:
  - `PRAGMA journal_mode = WAL;` (concurrent readers during non-blocking writes)
  - `PRAGMA foreign_keys = ON;` (strict referential integrity)
  - `PRAGMA synchronous = NORMAL;` (safe durability in WAL mode; target `FULL` option for critical local Live staging)

### 1.2 Target Production — PostgreSQL 16 (`SPECIFIED` for Gate G9)
- Schema namespace: `atheer_trading` (separate from system extensions).
- Connection TLS: `sslmode=verify-full` / `require`.
- Exact numeric type: `NUMERIC(18,8)` for prices, sizes, P&L, and margin; `TIMESTAMPTZ` for all UTC timestamps; `JSONB` for validated structured metadata (`checks_json`, `reasons_json`, `params_json`, `metadata_json`).

## 2. Financial Data Integrity & Precision Rules (`NFR-003`)

| Attribute Class | SQLite V1 Storage | PostgreSQL 16 Target | Precision & Rounding Rule |
|---|---|---|---|
| Instrument Prices (`entry_price`, `stop_loss`, `take_profit`, `execution_price`) | `TEXT` (decimal string) | `NUMERIC(18,8)` | Preserve exact broker decimal string; zero IEEE-754 float persistence |
| Order & Position Quantities (`quantity`, `requested_size`, `minimum_size`, `size_increment`) | `TEXT` (decimal string) | `NUMERIC(18,6)` | Rounded strictly via `floor((raw / dQ) + 1e-9) * dQ` (`toFixed(6)`) |
| Monetary Balances, Margin & P&L (`balance`, `equity`, `used_margin`, `unrealized_pnl`, `realized_pnl`) | `TEXT` (decimal string) | `NUMERIC(18,4)` | Stored to 2–4 decimal places in account currency (`USD`, `EUR`, `GBP`) |
| Policy Threshold Percentages | `REAL` (bounded `[0.01..100]`) | `NUMERIC(8,4)` | Validated by Zod bounds before write |
| Timestamps | `TEXT` (ISO-8601 UTC `...Z`) | `TIMESTAMPTZ` | Always UTC (`new Date().toISOString()`); display timezone converted only in browser |
| Idempotency & Entity Keys | `TEXT` (UUID v4) | `UUID` | `orders.client_order_id` strictly `UNIQUE` |

## 3. Partitioning & Data Retention Policy

| Table Class | Retention Target | Archival / Partitioning Strategy |
|---|---|---|
| `orders`, `order_events`, `executions`, `positions`, `position_events`, `risk_assessments`, `audit_events` | **Minimum 7 years** (immutable financial audit) | Yearly range partitioning by `created_at` in PostgreSQL (`PARTITION BY RANGE (created_at)`) |
| `reconciliation_records`, `portfolio_snapshots` | **3 years** online, then cold archive | Monthly/quarterly PostgreSQL partitioning |
| `market_candles` (Minute bars) | **180 days** (`MINUTE_5`), **2 years** (`MINUTE_15`/`HOUR`), **5 years** (`HOUR_4`/`DAY`) | Partition by `(timeframe, month)` in PostgreSQL; historical API on-demand cache in V1 |
| `notifications` | **90 days** after acknowledgement | Scheduled purge of `read_at < now() - 90d` |
