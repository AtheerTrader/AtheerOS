# Logical Data Model

**Document ID:** ATP-LDM-001  
**Document Title:** Logical Data Model, Normalization & Integrity Constraints  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (Core Tables `IMPLEMENTED` in `db.ts`; Extended Event/Snapshot Tables `SPECIFIED`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Database Architect  
**Owner:** Project Owner  
**Source Baseline:** `ATP-CDM-001`, `src/server/db.ts`  
**Related Documents:** `ATP-DBD-001`, `ATP-PDM-001`, `ATP-DIC-001`  
**Dependencies:** `ATP-CDM-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Database Architect | Defined 3NF logical relations, composite uniqueness rules, financial precision conventions, and transaction boundaries. |

---

## 1. Normalization & Design Rules

1. **Third Normal Form (3NF) Core**: Transactional entities (`trading_accounts`, `instruments`, `trading_intents`, `risk_assessments`, `orders`, `positions`) store zero duplicated master data except deliberate point-in-time snapshots (`policy_version` on `risk_assessments`, `entry_price` on `positions`, `execution_price` on `orders`) required for financial audit reproducibility.
2. **Environment Isolation Key**: Every broker-scoped operational entity (`broker_connections`, `trading_accounts`, `trading_intents`, `risk_assessments`, `orders`, `positions`, `reconciliation_records`, `portfolio_snapshots`) carries `environment IN ('DEMO', 'LIVE')`. Composite unique keys `(broker_account_id, environment)` and `(broker_deal_id, environment)` guarantee Demo and Live records can never collide.
3. **Append-Only Ledgers**: `audit_events`, `order_events`, `position_events`, `executions`, and `risk_assessments` are insert-only immutable tables.

## 2. Logical Entity & Cardinality Matrix

| Parent Entity | Child Entity | Cardinality | Key & Referential Rule | Status |
|---|---|---|---|---|
| `broker_connections` | `trading_accounts` | `1 : N` | Scoped by `(broker_code, environment)` | `IMPLEMENTED` |
| `trading_accounts` | `trading_intents` | `1 : N` | `(account_id, environment)` | `IMPLEMENTED` |
| `strategies` | `trading_intents` | `1 : N` (nullable) | `strategy_id` nullable for `MANUAL` intents | `IMPLEMENTED` |
| `trading_intents` | `risk_assessments` | `1 : N` (typically `1 : 1`) | `FOREIGN KEY(trading_intent_id) REFERENCES trading_intents(id)` | `IMPLEMENTED` |
| `trading_intents` | `orders` | `1 : 0..1` | `FOREIGN KEY(trading_intent_id)` + `UNIQUE(client_order_id)` | `IMPLEMENTED` |
| `risk_assessments` | `orders` | `1 : 0..1` | `FOREIGN KEY(risk_assessment_id)` — enforces non-bypassability | `IMPLEMENTED` |
| `orders` | `order_events` | `1 : N` | `FOREIGN KEY(order_id) REFERENCES orders(id)` | `SPECIFIED` |
| `orders` | `executions` | `1 : N` | `FOREIGN KEY(order_id) REFERENCES orders(id)` | `SPECIFIED` |
| `positions` | `position_events` | `1 : N` | `FOREIGN KEY(position_id) REFERENCES positions(id)` | `SPECIFIED` |
| `trading_accounts` | `reconciliation_records` | `1 : N` | `(account_id, environment)` | `SPECIFIED` |
| `trading_accounts` | `portfolio_snapshots` | `1 : N` | `(account_id, environment, captured_at)` | `SPECIFIED` |
| `instruments` | `market_candles` | `1 : N` | `UNIQUE(epic, timeframe, candle_time_utc)` | `SPECIFIED` |

## 3. Transaction Boundaries

1. **Risk Evaluation Commit**: Insert `trading_intents` + `risk_assessments` + `audit_events` atomically.
2. **Order Acceptance Commit**: Verify `client_order_id` uniqueness and `risk_assessments.expires_at` -> insert `orders` (`SUBMISSION_PENDING`) + `order_events` inside single transaction **before** releasing HTTP call to Capital.com.
3. **Broker Confirmation Commit**: Update `orders` (`FILLED`/`REJECTED`/`RECONCILING`) + insert `order_events` + insert `executions` (if filled) + insert `audit_events` atomically.
4. **Reconciliation Commit**: Upsert open `positions`, mark missing local `OPEN` rows `CLOSED`, insert `position_events` & `reconciliation_records`, and append `audit_events`.
