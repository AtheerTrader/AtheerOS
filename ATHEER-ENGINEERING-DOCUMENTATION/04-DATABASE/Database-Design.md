# Database Design Specification, ERD & Migration Governance

**Document ID:** ATP-DBD-001  
**Document Title:** Database Design Specification, Full ERD & Migration Governance  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (V1 Core `IMPLEMENTED` in `src/server/db.ts`; Extended Tables `SPECIFIED`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Database Architect  
**Owner:** Project Owner  
**Source Baseline:** Stage 1 `ATP-DBD-001` v1.0.0, `ADR-005`, `ADR-012`  
**Related Documents:** `ATP-CDM-001`, `ATP-LDM-001`, `ATP-PDM-001`, `ATP-DIC-001`, `ATP-IDX-001`, `ATP-OPS-001`  
**Dependencies:** `ATP-SAD-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 1.0.0 | 2026-11-30 | Database Architect | Stage 1 SQLite WAL persistence architecture & core ERD. |
| 2.0.0 | 2026-11-30 | Database Architect | Expanded ERD to full Stage 2 schema, added Migration Versioning, Rollback Strategy, and linked Data Dictionary/Models. |

---

## 1. Persistence Architecture Overview

ATHEER persists authoritative trading, risk, execution, position, and audit state in **SQLite WAL mode** (`data/atheer.db`, `PRAGMA foreign_keys = ON`) for V1 single-node determinism, paired with a strict **PostgreSQL 16 `NUMERIC(18,8)` parity model** (`ATP-PDM-001`) for Gate G9 Production Readiness.

Sub-volumes in `04-DATABASE/`:
- `Conceptual-Data-Model.md` (`ATP-CDM-001`)
- `Logical-Data-Model.md` (`ATP-LDM-001`)
- `Physical-Data-Model.md` (`ATP-PDM-001`)
- `Data-Dictionary.md` (`ATP-DIC-001`)
- `Index-Strategy.md` (`ATP-IDX-001`)
- `SQL-Migrations/001_initial_sqlite_and_pg.sql` (`ATP-MIG-001`)

---

## 2. Complete Entity Relationship Diagram (Mermaid)

```mermaid
erDiagram
    OWNER_AUTH {
        text id PK
        text passcode_hash
        text salt
        text created_at
    }
    BROKER_CONNECTIONS {
        text id PK
        text broker_code
        text environment
        text identifier_masked
        text status
    }
    TRADING_ACCOUNTS {
        text id PK
        text broker_account_id
        text environment
        text currency
        text balance
        text equity
        text available
        text used_margin
    }
    INSTRUMENTS {
        text id PK
        text broker_epic
        text symbol
        text minimum_size
        text size_increment
        text margin_rate_pct
        text market_status
        int subscribed
    }
    MARKET_CANDLES {
        text id PK
        text epic
        text timeframe
        text candle_time_utc
        text close
    }
    STRATEGIES {
        text id PK
        text name
        text family
        text version
        text timeframe
        int enabled
        text mode
    }
    RISK_POLICIES {
        text id PK
        text version
        real max_risk_per_trade_pct
        real max_daily_loss_pct
        int allow_live_execution
        int live_authorized_by_owner
        int emergency_stop_level
    }
    TRADING_INTENTS {
        text id PK
        text account_id
        text environment
        text epic
        text strategy_id FK
        text side
        text order_type
        text requested_size
        text stop_loss
    }
    RISK_ASSESSMENTS {
        text id PK
        text trading_intent_id FK
        text decision
        text recommended_max_size
        text expires_at
    }
    ORDERS {
        text id PK
        text client_order_id
        text trading_intent_id FK
        text risk_assessment_id FK
        text status
        text broker_deal_reference
        text broker_deal_id
    }
    ORDER_EVENTS {
        text id PK
        text order_id FK
        text from_status
        text to_status
        text created_at
    }
    EXECUTIONS {
        text id PK
        text order_id FK
        text broker_deal_id
        text filled_size
        text fill_price
    }
    POSITIONS {
        text id PK
        text account_id
        text environment
        text epic
        text broker_deal_id
        text quantity
        text status
    }
    POSITION_EVENTS {
        text id PK
        text position_id FK
        text event_type
        text created_at
    }
    RECONCILIATION_RECORDS {
        text id PK
        text account_id
        text environment
        text status
        int closed_externally_count
    }
    PORTFOLIO_SNAPSHOTS {
        text id PK
        text account_id
        text environment
        text equity
        text drawdown_pct
    }
    AI_ANALYSES {
        text id PK
        text epic
        text environment
        text regime
        int advisory_only
    }
    AUDIT_EVENTS {
        text id PK
        text actor
        text action
        text entity_type
        text entity_id
        text correlation_id
    }

    BROKER_CONNECTIONS ||--o{ TRADING_ACCOUNTS : provides
    INSTRUMENTS ||--o{ MARKET_CANDLES : produces
    TRADING_ACCOUNTS ||--o{ TRADING_INTENTS : targets
    STRATEGIES ||--o{ TRADING_INTENTS : proposes
    TRADING_INTENTS ||--|| RISK_ASSESSMENTS : evaluated_by
    TRADING_INTENTS ||--o| ORDERS : creates
    RISK_ASSESSMENTS ||--o| ORDERS : authorizes
    ORDERS ||--o{ ORDER_EVENTS : emits
    ORDERS ||--o{ EXECUTIONS : fills
    TRADING_ACCOUNTS ||--o{ POSITIONS : holds
    POSITIONS ||--o{ POSITION_EVENTS : emits
    TRADING_ACCOUNTS ||--o{ RECONCILIATION_RECORDS : verified_by
    TRADING_ACCOUNTS ||--o{ PORTFOLIO_SNAPSHOTS : records
    ORDERS ||--o{ AUDIT_EVENTS : logged_in
    POSITIONS ||--o{ AUDIT_EVENTS : logged_in
```

---

## 3. Financial Integrity Rules

1. `orders.client_order_id` enforces `UNIQUE` at the storage engine level for duplicate submission protection.
2. `positions(broker_deal_id, environment)` enforces `UNIQUE` isolation between Demo and Live deals.
3. `audit_events`, `order_events`, `executions`, and `risk_assessments` are strictly append-only.
4. Broker API keys, passwords, `CST`, and `X-SECURITY-TOKEN` are **prohibited** from database storage.

---

## 4. Migration Versioning & Rollback Strategy

1. **Versioning Scheme**: Sequential zero-padded SQL scripts (`001_*.sql`, `002_*.sql`) tracked in `schema_migrations(version PK, checksum, applied_at)`.
2. **Additive-First Rule**: Never drop or destructively alter financial ledger columns (`orders`, `executions`, `positions`, `audit_events`) in-place; perform expand-contract migrations (`ADD COLUMN` -> dual write -> backfill -> deprecate).
3. **Rollback Procedure**:
   - **Pre-Migration Backup**: Mandatory pre-flight hot snapshot (`sqlite3 data/atheer.db ".backup ..."` or `pg_dump`) verified via checksum before running DDL.
   - **Safe Downgrade**: Down-migrations may drop only newly created indexes/views/unpopulated extension tables; if a schema change corrupts state, stop server -> restore verified pre-migration snapshot -> re-run `reconcilePositions()` on startup against Capital.com authoritative state.
