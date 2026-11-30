# Quality Engineering & Testing Strategy

**Document ID:** ATP-TST-STRAT-001  
**Document Title:** Comprehensive Multi-Level Quality & Trading Verification Strategy  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Quality Engineering Lead  
**Owner:** Project Owner  
**Source Baseline:** `ATP-TST-001`, `ATP-SRS-001`  
**Related Documents:** `ATP-TST-001`, `ATP-TST-002`, `ATP-DEMO-001`, `ATP-RTM-001`  
**Dependencies:** `ATP-SRS-001`, `ATP-COMP-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Quality Engineering Lead | Defined all 14 software testing levels and 17 trading-specific verification suites with strict evidence rules. |

---

## 1. Evidence & Integrity Mandate

- **A documented test case is NOT execution evidence.**
- Every test case tracks an explicit `Actual Result` (`NOT YET EXECUTED` unless backed by a real recorded run).

## 2. Testing Levels (All 14 Required Levels)

| Level | Scope & Tooling | Blocking Gate |
|---|---|---|
| 1. Unit Testing | Pure math (`quantEngine.ts`, `riskEngine.ts` sizing, rounding, state transitions) | CI Commit Gate |
| 2. Component Testing | Isolated `COMP-AUTH`, `COMP-RISK`, `COMP-EXEC`, `COMP-OMS` with temp SQLite | CI Commit Gate |
| 3. Integration Testing | Express REST + SQLite WAL + `MockBrokerAdapter` / Capital.com Demo sandbox | Milestone Gate |
| 4. Contract Testing | `IBrokerAdapter` parity, OpenAPI 3.1 schema, `trading-events.schema.json` validation | CI Commit Gate |
| 5. Database Testing | Foreign keys, `UNIQUE(client_order_id)`, `(broker_deal_id, environment)`, SQL migration rollback | Milestone Gate |
| 6. API Testing | Zod boundary rejections (`400`), auth (`401`), live gate (`403`), error envelope | CI Commit Gate |
| 7. WebSocket Testing | `/ws/stream` token rejection (`4001`), snapshot/quote ordering, reconnect resubscription | Milestone Gate |
| 8. End-to-End Testing | Full 33-step Capital.com Demo trading lifecycle (`ATP-DEMO-001`) | Gate G8 |
| 9. Security Testing | Secret scan (`dist/`), SQLi, XSS Mermaid `DOMParser`, path traversal, rate limits | Gate G9 |
| 10. Performance Testing | `evaluateTradingIntent()` `p95 < 50 ms` over 1,000 runs (`NFR-001`) | Gate G9 |
| 11. Load Testing | 40-Epic WS tick burst + 10 RPS throttling + 500-bar backtest latency | Gate G9 |
| 12. Stress Testing | Burst concurrent `POST /orders` testing serialized `120 ms` queue | Gate G9 |
| 13. Recovery Testing | `SUBMISSION_UNKNOWN` socket timeout, WS drop recovery, DB backup restore | Gate G8/G9 |
| 14. Regression Testing | Full non-bypass & fail-closed Risk Engine regression before every release | Every Release |

## 3. Mandatory Trading-Specific Verification Suites

1. Indicator vector accuracy (`SMA`, `EMA`, `RSI`, `ATR`, `BB`, `MACD`, `ADX`).
2. Strategy determinism & zero look-ahead verification.
3. Backtesting conservative SL-first & spread deduction verification.
4. Risk calculation & floor-increment sizing (`GOLD`, `OIL_CRUDE`, `EURUSD`).
5. Fail-closed Risk rejection across all 9 layers.
6. Order state machine transition & illegal-jump rejection.
7. `client_order_id` idempotent replay (`0` duplicate broker orders).
8. Partial fill, cancellation, broker timeout, & `SUBMISSION_UNKNOWN` non-retry.
9. Position reconciliation & external closure detection.
10. Demo/Live environment isolation & 5-level Emergency Stop verification.
