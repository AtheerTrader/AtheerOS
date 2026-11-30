# Testing Strategy & End-to-End Demo Trading Cycle

**Document ID:** ATP-TST-001  
**Version:** 1.0.0  
**Status:** APPROVED  
**Date:** 2026-11-30  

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
