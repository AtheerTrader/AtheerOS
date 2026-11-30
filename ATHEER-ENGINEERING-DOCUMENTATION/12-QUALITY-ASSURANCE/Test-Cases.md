# Detailed Verification Test Cases (`TC-*`)

**Document ID:** ATP-TST-002  
**Document Title:** Master Verification Test Case Catalog (Preserving `T-001`–`T-011`)  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (Test Specs Authored; Execution Status Recorded Honestly Per Case)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Quality Engineering Lead  
**Owner:** Project Owner  
**Source Baseline:** `ATP-TST-001`, `ATP-RTM-001`  
**Related Documents:** `ATP-TST-STRAT-001`, `ATP-DEMO-001`, `ATP-RTM-001`  
**Dependencies:** `ATP-TST-STRAT-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Quality Engineering Lead | Expanded Stage 1 `T-001..T-011` into full structured test cases across Risk, Execution, OMS, Quant, Broker, Security, and Performance. |

---

## 1. Risk & Financial Safety Test Cases (`TC-RSK-*`)

| Test ID | Stage 1 Ref | Req ID | Objective & Preconditions | Test Data & Execution Steps | Expected Result | Actual Result | Pass/Fail Criteria |
|---|---|---|---|---|---|---|---|
| `TC-RSK-001` | `T-001` | `FR-008` | Verify valid Demo intent approves with 60s token. Pre: Demo connected, `E=10000`, fresh `GOLD` quote. | Submit `GOLD BUY 0.5 SL=2620 TP=2680` at `ask=2640` to `POST /api/v1/risk/evaluate`. | `decision='APPROVED'`, `calculatedRiskAmount=10`, `expiresAt=+60s`. | `NOT YET EXECUTED` (Requires Demo/Mock harness) | All 9 layers `passed=true`. |
| `TC-RSK-002` | `T-002` | `FR-008`, `NFR-006` | Verify fail-closed rejection on insufficient margin. Pre: `available=50`, `equity=10000`. | Submit `GOLD BUY 10.0` (`reqMargin=13200 > 50`). | `decision='REJECTED'`, rule `MARGIN_UTILIZATION_CAP` fails. | `NOT YET EXECUTED` | `decision==='REJECTED'`, 0 orders created. |
| `TC-RSK-003` | `T-003` | `FR-008`, `NFR-003` | Verify over-budget size rejection & `recommendedMaxSize`. Pre: `E=10000, r=1%, D=15, dQ=0.1`. | Submit `GOLD BUY 10.0` (`risk=$150 > $100`). | `REJECTED`, `recommendedMaxSize=6.6`. | `NOT YET EXECUTED` | Exact floor rounding `6.6` returned. |
| `TC-RSK-004` | `T-004` | `FR-008`, `RSK-REQ-002` | Verify unknown Epic & wrong-side SL fail closed. | Submit `epic='UNKNOWN_XYZ'`, and valid `GOLD BUY` with `SL=2700 > entry=2640`. | Both return `REJECTED` (`INSTRUMENT_SPEC_VALIDITY`, `STOP_LOSS_DIRECTION`). | `NOT YET EXECUTED` | 100% deterministic rejection. |
| `TC-RSK-005` | `T-005` | `NFR-006` | Verify stale or missing quote fails closed. | Clear quote or set `receivedAt = now - 20000ms` (`>15000ms`), call `/risk/evaluate`. | `REJECTED` (`MARKET_DATA_FRESHNESS`). | `NOT YET EXECUTED` | Fails closed `< 10ms`. |
| `TC-RSK-006` | `T-006` | `FR-008` | Verify spread limit rejection. | Inject quote `bid=2640, ask=2655` (`spreadPct=0.56% > 0.35%`). | `REJECTED` (`MAX_SPREAD_LIMIT`). | `NOT YET EXECUTED` | Exact spread fail message. |
| `TC-RSK-009` | `T-009` | `FR-013` | Verify Emergency Stop Level 1 & Level 2 behavior. | Activate Level 1 -> try Strategy enable (`403`) & Manual BUY (allowed); Activate Level 2 -> try Manual BUY. | Level 2 rejects all new intents; strategies paused. | `NOT YET EXECUTED` | Zero orders allowed at `>=2`. |
| `TC-RSK-010` | `T-010` | `FR-003` | Verify Live execution blocked without owner authorization. | Switch/connect `LIVE` or evaluate `LIVE` intent before `/risk/authorize-live`. | `403 LIVE_NOT_AUTHORIZED` / `REJECTED`. | `NOT YET EXECUTED` | Zero Live network calls made. |

## 2. Execution, OMS, Reconciliation & Broker Test Cases (`TC-ORD-*`, `TC-INT-*`, `TC-POS-*`)

| Test ID | Stage 1 Ref | Req ID | Objective & Execution Steps | Expected Result | Actual Result |
|---|---|---|---|---|---|
| `TC-ORD-002` | `T-007` | `FR-009` | Replay `POST /api/v1/orders` twice with identical `idempotencyKey` UUID. | 1st call submits once; 2nd returns stored `orderId` with 0 broker calls. | `NOT YET EXECUTED` |
| `TC-ORD-003,004` | — | `FR-010` | Mock `/confirms/{ref}` returning `ACCEPTED` vs `REJECTED`. | `ACCEPTED` -> `FILLED` + reconcile; `REJECTED` -> `REJECTED`, no open position. | `NOT YET EXECUTED` |
| `TC-ORD-005` | `T-008` | `FR-011` | Simulate socket timeout on `POST /api/v1/positions`. | Order saved as `SUBMISSION_UNKNOWN`; 0 retries fired. | `NOT YET EXECUTED` |
| `TC-ORD-007` | — | `FR-009`, `TH-001` | Submit `POST /api/v1/orders` with expired (`>60s`) or `REJECTED` `riskAssessmentId`. | `403 EXECUTION_BLOCKED`; 0 broker calls. | `NOT YET EXECUTED` |
| `TC-POS-001,002` | `T-011` | `FR-012` | Open Demo position, remove deal from mocked `GET /positions`, invoke `POST /reconciliation/run`. | Local row transitions to `CLOSED` with `closed_at` populated. | `NOT YET EXECUTED` |
| `TC-INT-004` | — | `FR-006` | Subscribe 40 Epics -> attempt 41st `POST /api/v1/instruments/subscribe`. | 41st request fails with `400 SUBSCRIPTION_LIMIT_REACHED`. | `NOT YET EXECUTED` |
| `TC-INT-006` | — | `NFR-004` | Fire 20 concurrent calls & 5 queued order creations in `CapitalComAdapter`. | Max 10 REST calls per 1s window; `>= 120ms` spacing between orders. | `NOT YET EXECUTED` |

## 3. Quantitative, AI, Security & Build Verification (`TC-QNT-*`, `TC-SEC-*`)

| Test ID | Req ID | Objective & Execution Steps | Expected Result | Actual Result |
|---|---|---|---|---|
| `TC-QNT-001..005` | `FR-007` | Verify `computeSMA`, `computeEMA`, `computeRSI`, `computeATR`, `computeADX` on fixed vectors. | Output matches analytical formulas within `1e-6`; safe `null` during warm-up. | `NOT YET EXECUTED` |
| `TC-SEC-001,002` | `FR-001` | Call `GET /api/v1/auth/status` and unauthenticated `GET /api/v1/state`. | `/auth/status` -> `200`; `/state` without token -> `401`. | **VERIFIED (Turn 1 curl check)**: `/auth/status` 200, `/state` 401. |
| `TC-SEC-003,007` | `NFR-002`, `SEC-005` | Run `vite build`, `tsc --noEmit`, `bun audit`, and grep `dist/` for secret env names. | 0 TS errors, 0 audit vulns, 0 leaked secrets. | **VERIFIED (Turn 1)**: `tsc`, `vite build`, `bun audit` (0 vulns across 383 pkgs) passed. |
| `TC-PERF-001` | `NFR-001` | Benchmark 1,000 invocations of `evaluateTradingIntent()`. | `p95 < 50 ms`. | `NOT YET EXECUTED` |
