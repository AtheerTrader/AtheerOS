# Software Requirements Specification (SRS) & Traceability Matrix

**Document ID:** ATP-SRS-001  
**Version:** 1.0.0  
**Status:** APPROVED  
**Date:** 2026-11-30  

## 1. Functional Requirements

| ID | Requirement | Priority | Component | Verification |
|---|---|---|---|---|
| FR-001 | Owner authentication via hashed passcode & HMAC Bearer session | Critical | `auth.ts` | Login / invalid-token rejection test |
| FR-002 | Capital.com Demo REST + WS connectivity with RSA encrypted auth | Critical | `capitalAdapter.ts` | `POST /session` & `GET /time` verification |
| FR-003 | Isolated Capital.com Live connectivity gated by owner authorization | Critical | `capitalAdapter.ts`, `riskEngine.ts` | Live block test when unauthorized |
| FR-004 | Server-only broker credentials & CST/X-SECURITY-TOKEN storage | Critical | `capitalAdapter.ts` | Network payload inspection |
| FR-005 | Account balance, equity, margin, and account switching | Critical | `capitalAdapter.ts`, `db.ts` | `GET /accounts` & `PUT /session` |
| FR-006 | Dynamic instrument discovery & 40-Epic WS subscription cap | Critical | `capitalAdapter.ts` | Cap enforcement on 41st Epic |
| FR-007 | Historical OHLC retrieval (max 1,000 bars/req) & indicator computation | High | `quantEngine.ts` | Indicator reference accuracy test |
| FR-008 | Fail-closed Centralized Risk Engine evaluating every intent | Critical | `riskEngine.ts` | Negative risk scenarios T-001..T-018 |
| FR-009 | Unified Execution Gateway with `client_order_id` idempotency | Critical | `executionGateway.ts` | Duplicate request test |
| FR-010 | Mandatory `GET /api/v1/confirms/{dealReference}` verification | Critical | `executionGateway.ts` | Confirmation state transition |
| FR-011 | `SUBMISSION_UNKNOWN` safe handling without blind retry | Critical | `executionGateway.ts` | Simulated timeout test |
| FR-012 | Broker position reconciliation & external closure detection | Critical | `executionGateway.ts` | Reconciliation sync test |
| FR-013 | 5-Level Emergency Stop independent of Strategy Engine | Critical | `executionGateway.ts`, `riskEngine.ts` | Level 1–5 suspension check |
| FR-014 | Historical backtesting with spread/drawdown/profit-factor metrics | High | `quantEngine.ts` | Backtest execution test |
| FR-015 | Advisory AI scenario analysis with strict non-execution boundary | High | `aiService.ts` | Schema validation & audit check |
| FR-016 | Append-only financial & security audit ledger | Critical | `db.ts` | Immutable `audit_events` query |

## 2. Non-Functional Requirements

| ID | Category | Target |
|---|---|---|
| NFR-001 | Risk Validation Latency | `< 50 ms` p95 internal evaluation |
| NFR-002 | Secret Isolation | Zero secrets in browser bundle, localStorage, or audit logs |
| NFR-003 | Financial Precision | Decimal-safe `NUMERIC`/string persistence in SQLite WAL |
| NFR-004 | Rate Limit Compliance | `<= 10 req/s` general REST, `>= 100 ms` between order creations |
| NFR-005 | Session Maintenance | Automatic `GET /ping` every 8 minutes (before 10m timeout) |
| NFR-006 | Fail-Closed Safety | Missing quote, stale quote, or disconnected broker rejects all orders |
