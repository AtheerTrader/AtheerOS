# Database Design Specification & ERD

**Document ID:** ATP-DBD-001  
**Version:** 1.0.0  
**Status:** APPROVED  
**Date:** 2026-11-30  

## 1. Persistence Architecture

ATHEER persists authoritative financial state in **SQLite WAL mode** (`data/atheer.db`) with foreign-key enforcement (`PRAGMA foreign_keys = ON`) and string-encoded decimal precision for monetary amounts, sizes, and prices.

## 2. Entity Relationship Diagram

```mermaid
erDiagram
    BROKER_CONNECTIONS ||--o{ TRADING_ACCOUNTS : provides
    TRADING_ACCOUNTS ||--o{ TRADING_INTENTS : targets
    TRADING_INTENTS ||--|| RISK_ASSESSMENTS : evaluated_by
    TRADING_INTENTS ||--o| ORDERS : creates
    RISK_ASSESSMENTS ||--o| ORDERS : authorizes
    TRADING_ACCOUNTS ||--o{ POSITIONS : holds
    STRATEGIES ||--o{ TRADING_INTENTS : generates
    ORDERS ||--o{ AUDIT_EVENTS : logged_in
    POSITIONS ||--o{ AUDIT_EVENTS : logged_in
```

## 3. Integrity Rules

1. `orders.client_order_id` enforces a strict `UNIQUE` constraint for idempotency.
2. `positions(broker_deal_id, environment)` enforces `UNIQUE` isolation between Demo and Live.
3. `audit_events` is append-only; no update or delete endpoints exist.
4. Broker API keys and `CST` / `X-SECURITY-TOKEN` secrets are never stored in ordinary database tables.
