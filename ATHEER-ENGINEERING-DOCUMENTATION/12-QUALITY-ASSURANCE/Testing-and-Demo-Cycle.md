# Testing Strategy & End-to-End Demo Trading Cycle

**Document ID:** ATP-TST-001  
**Document Title:** Stage 1 Initial QA Matrix & Demo Trading Cycle Overview  
**Version:** 1.0.1  
**Stage:** Stage 1 (Preserved Baseline — Extended in `ATP-TST-STRAT-001`, `ATP-TST-002`, `ATP-DEMO-001`)  
**Status:** PASSED (Technical Review; Pending Gate G6 Owner Approval)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Quality Engineering Lead  
**Owner:** Project Owner  
**Source Baseline:** Stage 1 Foundation  
**Related Documents:** `ATP-TST-STRAT-001`, `ATP-TST-002`, `ATP-DEMO-001`  
**Dependencies:** `ATP-PRD-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 1.0.0 | 2026-11-30 | Quality Engineering Lead | Initial Stage 1 `T-001..T-011` matrix. |
| 1.0.1 | 2026-11-30 | Engineering Governance Lead | Stage 3 §23.2 metadata & Gate G6 honesty alignment (`CHG-008`); all `T-*` rows preserved. |

---

## 1. Critical Risk & Execution Test Matrix

| Test ID | Scenario | Expected Behavior |
|---|---|---|
| T-001 | Valid Demo trading intent | Risk Engine returns `APPROVED` with 60s expiry |
| T-002 | Insufficient available margin | Risk Engine fails closed (`REJECTED`) |
| T-003 | Position exceeds `maxRiskPerTradePct` | Risk Engine rejects and reports `recommendedMaxSize` |
| T-004 | Unknown or non-tradeable Epic | Risk Engine rejects |
| T-005 | Stale or missing market quote | Risk Engine blocks submission |
| T-006 | Spread exceeds `maxSpreadPct` | Risk Engine blocks submission |
| T-007 | Duplicate `client_order_id` submission | Idempotent return; zero duplicate broker orders |
| T-008 | Network failure during `POST /positions` | Order marked `SUBMISSION_UNKNOWN`; no blind retry |
| T-009 | Emergency Stop Level >= 2 | All new submissions blocked immediately |
| T-010 | Live order without Owner Live Authorization | Blocked (`403 LIVE_NOT_AUTHORIZED`) |
| T-011 | Position closed externally on Capital.com | `reconcilePositions()` marks local position `CLOSED` |

## 2. End-to-End Demo Trading Cycle

1. Authenticate Owner session -> Connect Capital.com Demo (`POST /api/v1/broker/connect`).
2. Sync accounts (`GET /api/v1/accounts`) and subscribe to Gold/Oil Epics (`<= 40`).
3. Receive live WebSocket quotes and historical OHLC candles (`GET /api/v1/prices/{epic}`).
4. Compute deterministic indicators & evaluate strategy signal.
5. Submit `TradingIntent` to Centralized Risk Engine (`POST /api/v1/risk/evaluate`).
6. Submit approved order to Execution Gateway (`POST /api/v1/orders`).
7. Verify actual deal execution via `GET /api/v1/confirms/{dealReference}`.
8. Reconcile open position (`GET /api/v1/positions`) and record immutable `audit_events`.
