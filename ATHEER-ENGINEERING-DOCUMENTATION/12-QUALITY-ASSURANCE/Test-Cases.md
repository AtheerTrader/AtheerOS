# Detailed Verification Test Cases (`TC-*`)

**Document ID:** ATP-TST-002  
**Document Title:** Master Verification Test Case Catalog (Preserving `T-001`–`T-011`)  
**Version:** 2.1.0  
**Stage:** Stage 2 / Stage 3 Remediated  
**Status:** PASSED (Technical Review; Pending G6) — Authored 1-to-1 Test Specs (`TC-*` Execution Status Recorded Honestly Per Case)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Quality Engineering Lead  
**Owner:** Project Owner  
**Source Baseline:** `ATP-TST-001`, `ATP-RTM-001`, `ATP-TM-001`  
**Related Documents:** `ATP-TST-STRAT-001`, `ATP-DEMO-001`, `ATP-RTM-001`  
**Dependencies:** `ATP-TST-STRAT-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Quality Engineering Lead | Expanded Stage 1 `T-001..T-011` into initial structured test cases across Risk, Execution, OMS, Quant, Broker, Security, and Performance. |
| 2.1.0 | 2026-11-30 | Quality Engineering Lead | Stage 3 Remediation (`GAP-005`): Unrolled all collapsed ranges and authored explicit 1-to-1 definitions for all 66 unique `TC-*` IDs referenced across `ATP-RTM-001`, `ATP-TM-001`, and `ATP-RSK-001`. |

---

## 1. Risk & Financial Safety Test Cases (`TC-RSK-001` to `TC-RSK-015`)

| Test ID | Stage 1 Ref | Req / Threat | Objective & Preconditions | Test Data & Execution Steps | Expected Result | Actual Result | Pass/Fail Criteria |
|---|---|---|---|---|---|---|---|
| `TC-RSK-001` | `T-001` | `FR-008` | Verify valid Demo intent approves with 60s token. Pre: Demo connected, `E=10000`, fresh `GOLD` quote. | Submit `GOLD BUY 0.5 SL=2620 TP=2680` at `ask=2640` to `POST /api/v1/risk/evaluate`. | `decision='APPROVED'`, `calculatedRiskAmount=10`, `expiresAt=+60s`. | `NOT YET EXECUTED` (`WP-002`) | All layers `passed=true`. |
| `TC-RSK-002` | `T-002` | `FR-008`, `NFR-006` | Verify fail-closed rejection on insufficient margin. Pre: `available=50`, `equity=10000`. | Submit `GOLD BUY 10.0` (`reqMargin=13200 > 50`). | `decision='REJECTED'`, rule `MARGIN_UTILIZATION_CAP` fails. | `NOT YET EXECUTED` (`WP-002`) | `decision==='REJECTED'`, 0 orders created. |
| `TC-RSK-003` | `T-003` | `FR-008`, `NFR-003` | Verify over-budget size rejection & `recommendedMaxSize`. Pre: `E=10000, r=1%, D=15, dQ=0.1`. | Submit `GOLD BUY 10.0` (`risk=$150 > $100`). | `REJECTED`, `recommendedMaxSize=6.6`. | `NOT YET EXECUTED` (`WP-002`) | Exact floor rounding `6.6` returned. |
| `TC-RSK-004` | `T-004` | `FR-008`, `RSK-REQ-002` | Verify unknown Epic & wrong-side SL fail closed. | Submit `epic='UNKNOWN_XYZ'`, and `GOLD BUY` with `SL=2700 > entry=2640`. | Both return `REJECTED` (`INSTRUMENT_SPEC_VALIDITY`, `STOP_LOSS_DIRECTION`). | `NOT YET EXECUTED` (`WP-002`) | 100% deterministic rejection. |
| `TC-RSK-005` | `T-005` | `NFR-006`, `TH-005` | Verify stale or missing quote fails closed. | Clear quote or set `receivedAt = now - 20000ms` (`>15000ms`), call `/risk/evaluate`. | `REJECTED` (`MARKET_DATA_FRESHNESS`). | `NOT YET EXECUTED` (`WP-002`) | Fails closed `< 10ms`. |
| `TC-RSK-006` | `T-006` | `FR-008` | Verify spread limit rejection. | Inject quote `bid=2640, ask=2655` (`spreadPct=0.56% > 0.35%`). | `REJECTED` (`MAX_SPREAD_LIMIT`). | `NOT YET EXECUTED` (`WP-002`) | Exact spread fail message. |
| `TC-RSK-007` | — | `FR-008`, `NFR-006` | Verify Reward-to-Risk rejection & disconnected broker fail closed. | Submit `GOLD BUY 0.5 SL=2620 TP=2645` (`RR=0.25 < 1.5`), and repeat with broker disconnected. | Both return `REJECTED` (`REWARD_TO_RISK_RATIO`, `BROKER_CONNECTIVITY`). | `NOT YET EXECUTED` (`WP-002`) | Zero orders permitted. |
| `TC-RSK-008` | — | `RSK-REQ-005` | Verify non-tradeable `EDITS_ONLY`/`CLOSED` instrument & volatility spike guard. | Set `GOLD` `market_status='EDITS_ONLY'`; also test ATR > 3x median (`WP-005`). | `REJECTED` (`INSTRUMENT_TRADABLE` / `VOLATILITY_SPIKE`). | `NOT YET EXECUTED` (`WP-002`) | Fails closed on non-`TRADEABLE`. |
| `TC-RSK-009` | `T-009` | `FR-013` | Verify Emergency Stop Level 1 & Level 2 behavior. | Activate Level 1 -> pause strats + allow Manual; Activate Level 2 -> submit Manual BUY. | Level 2 rejects all intents; strategies paused. | `NOT YET EXECUTED` (`WP-002`) | Zero orders allowed at `>=2`. |
| `TC-RSK-010` | `T-010` | `FR-003`, `TH-003` | Verify Live execution blocked without owner authorization. | Switch/connect `LIVE` or evaluate `LIVE` intent before `/risk/authorize-live`. | `403 LIVE_NOT_AUTHORIZED` / `REJECTED`. | `NOT YET EXECUTED` (`WP-002`) | Zero Live network calls made. |
| `TC-RSK-011` | — | `RSK-REQ-001` (`GAP-001`) | Verify multi-currency FX conversion & fail-closed currency mismatch guard. | Evaluate `EUR`-quoted CFD on `USD` account (a) with fresh `EURUSD` quote, (b) with missing FX quote. | (a) Normalizes via `FX_{q->a}`; (b) Fails closed `REJECTED` (`CURRENCY_MISMATCH_BLOCKED`). | `NOT YET EXECUTED` (`WP-005`) | Never defaults `FX=1.0` on mismatch. |
| `TC-RSK-012` | — | `RSK-REQ-003` (`GAP-003`) | Verify single-instrument exposure cap (`maxInstrumentExposurePct`). | Submit intent pushing cumulative `GOLD` notional / `equity` above `maxInstrumentExposurePct`. | `REJECTED` (`INSTRUMENT_EXPOSURE_CAP`). | `NOT YET EXECUTED` (`WP-005`) | Cumulative notional capped. |
| `TC-RSK-013` | — | `RSK-REQ-004` | Verify consecutive-loss automated circuit breaker. | Record 3 consecutive losing closed trades on active strategy within `WP-004`. | Auto strategies paused + Emergency Stop Level 1 raised + notification pushed. | `NOT YET EXECUTED` (`WP-004`) | Automated entries halted immediately. |
| `TC-RSK-014` | — | `RSK-REQ-002` (`GAP-003`) | Verify `minStopDistancePct` & `sizeIncrement` step divisibility enforcement. | Submit `GOLD BUY` with `SL` distance `0.005%` (`< minStopDistancePct`) and `requestedSize=0.15` (`dQ=0.1`). | `REJECTED` (`MIN_STOP_DISTANCE`, `SIZE_INCREMENT_INVALID`). | `NOT YET EXECUTED` (`WP-005`) | Non-increment sizes rejected. |
| `TC-RSK-015` | — | `RSK-REQ-003` (`GAP-003`) | Verify peak-equity drawdown gate (`maxDrawdownPct` using `E_peak`). | Seed `E_peak=10000`, drop current `equity` to `9150` (`8.5% > 8.0%`). | `REJECTED` (`MAX_DRAWDOWN_BREACHED`). | `NOT YET EXECUTED` (`WP-005`) | Blocks entries during peak drawdown. |

---

## 2. Execution, OMS, Position & Broker Test Cases (`TC-ORD-*`, `TC-OMS-*`, `TC-POS-*`, `TC-INT-*`, `TC-CNT-*`)

| Test ID | Stage 1 Ref | Req / Threat | Objective & Execution Steps | Expected Result | Actual Result | Pass/Fail Criteria |
|---|---|---|---|---|---|---|
| `TC-ORD-001` | — | `FR-009` | Verify valid approved order submits via single `executeApprovedOrder()` gateway. | `status='FILLED'`/`'ACCEPTED'`, `brokerDealReference` persisted. | `NOT YET EXECUTED` (`WP-002`) | Order persisted + audit recorded. |
| `TC-ORD-002` | `T-007` | `FR-009`, `TH-004` | Replay `POST /api/v1/orders` twice with identical `idempotencyKey` UUID. | 1st submits once; 2nd returns cached `orderId` with 0 broker calls. | `NOT YET EXECUTED` (`WP-002`) | Broker POST count === 1. |
| `TC-ORD-003` | — | `FR-010` | Mock `/confirms/{ref}` returning `dealStatus='ACCEPTED'`. | Order transitions `SUBMITTED -> FILLED` + `reconcilePositions()` triggered. | `NOT YET EXECUTED` (`WP-002`) | Position row created cleanly. |
| `TC-ORD-004` | — | `FR-010` | Mock `/confirms/{ref}` returning `dealStatus='REJECTED'`. | Order transitions `SUBMITTED -> REJECTED`, `rejectionReason` saved, 0 open positions. | `NOT YET EXECUTED` (`WP-002`) | Local state matches broker rejection. |
| `TC-ORD-005` | `T-008` | `FR-011`, `TH-004`, `GAP-002` | Simulate socket timeout on `POST /api/v1/positions` + verify unknown-order lock. | Order saved as `SUBMISSION_UNKNOWN`; 0 auto-retries; subsequent entry on `(account, epic)` blocked (`WP-005`). | `NOT YET EXECUTED` (`WP-002/005`) | Zero duplicate POSTs fired. |
| `TC-ORD-006` | — | `OPS-REQ-004` | Boot startup recovery sweep with lingering `SUBMISSION_UNKNOWN` order. | Startup sweep reconciles via `/positions` & `/confirms`, resolving state or flagging `RECONCILING`. | `NOT YET EXECUTED` (`WP-004`) | No silent unknown orders left unflagged. |
| `TC-ORD-007` | — | `FR-009`, `TH-001` | Submit `POST /api/v1/orders` with expired (`>60s`), mismatched `tradingIntentId`, or `REJECTED` `riskAssessmentId`. | `403 EXECUTION_BLOCKED`; 0 broker calls. | `NOT YET EXECUTED` (`WP-002`) | Zero unauthorized executions. |
| `TC-OMS-001` | — | `FR-019` | Verify atomic persistence of `order_events` & `executions` on order fill. | Every state change inserts an immutable row in `order_events`; fill creates row in `executions`. | `NOT YET EXECUTED` (`WP-003`) | 100% FK integrity. |
| `TC-OMS-002` | — | `FR-019` | Attempt illegal OMS state transition (e.g., `FILLED -> CREATED` or `REJECTED -> FILLED`). | State machine rejects transition and logs violation. | `NOT YET EXECUTED` (`WP-003`) | Zero terminal-state mutations. |
| `TC-POS-001` | `T-011` | `FR-012` | Open Demo position, invoke `POST /reconciliation/run` against broker snapshot. | Local position fields (`quantity`, `current_price`, `unrealized_pnl`) match broker. | `NOT YET EXECUTED` (`WP-001/002`) | Exact field parity. |
| `TC-POS-002` | `T-011` | `FR-012`, `FR-020` | Remove active `dealId` from broker snapshot and invoke `POST /reconciliation/run`. | Local row marks `CLOSED` with `closed_at`; `reconciliation_records` & notification logged (`WP-003`). | `NOT YET EXECUTED` (`WP-002/003`) | External exit reconciled cleanly. |
| `TC-POS-003` | — | `FR-017` | Call `POST /api/v1/positions/:dealId/modify` updating SL & TP. | `PUT /api/v1/positions/{dealId}` called and `/confirms` verified; DB row updated. | `NOT YET EXECUTED` (`WP-001/002`) | Updated SL/TP persisted. |
| `TC-POS-004` | — | `FR-017` | Call `POST /api/v1/positions/:dealId/close`. | `DELETE /api/v1/positions/{dealId}` called, confirmed, and reconciled to `CLOSED`. | `NOT YET EXECUTED` (`WP-001/002`) | Open position count decrements. |
| `TC-INT-001` | — | `FR-002` | Connect to Capital.com Demo via `/broker/connect` with RSA encryption. | `CST` & `X-SECURITY-TOKEN` obtained in RAM; `diagnostics.connected=true`. | `NOT YET EXECUTED` (`WP-001`) | Demo session active. |
| `TC-INT-002` | — | `FR-002` | Subscribe `GOLD` on Capital.com WebSocket stream and observe ticks. | Live bid/ask quotes update `quoteCache` within latency bounds. | `NOT YET EXECUTED` (`WP-001`) | Fresh quotes cached. |
| `TC-INT-003` | — | `FR-005` | Call `POST /api/v1/broker/switch-account` on multi-account Demo profile. | Active account switches, balances sync, and WS resubscribes cleanly. | `NOT YET EXECUTED` (`WP-001/002`) | Active account reflects switch. |
| `TC-INT-004` | — | `FR-006` | Subscribe 40 Epics -> attempt 41st `POST /api/v1/instruments/subscribe`. | 41st request fails with `400 SUBSCRIPTION_LIMIT_REACHED`. | `NOT YET EXECUTED` (`WP-002`) | Hard 40-Epic ceiling enforced. |
| `TC-INT-005` | — | `FR-024` | Call `POST /api/v1/broker/time`. | Returns Capital.com `serverTime` & calculated clock skew. | `NOT YET EXECUTED` (`WP-001/002`) | Valid ISO timestamp returned. |
| `TC-INT-006` | — | `NFR-004`, `TH-011` | Fire 20 concurrent calls, 5 queued orders, and 2 rapid `/session` calls in `CapitalComAdapter`. | Max 10 REST calls/s; `>= 120ms` order spacing; `POST /session` `>= 1s` spacing. | `NOT YET EXECUTED` (`WP-002`) | Zero HTTP 429 breaches. |
| `TC-INT-007` | — | `NFR-005` | Hold session idle 12 minutes & simulate WS socket drop. | 8-min `GET /ping` keeps `CST` valid; WS reconnects with backoff & stale quote marked. | `NOT YET EXECUTED` (`WP-001/004`) | Session remains valid >10m. |
| `TC-INT-008` | — | `INT-REQ-001` | Feed Capital.com error codes (`401`, `429`, `error.invalid.stoplevel`, timeout) into adapter. | Normalized deterministically to canonical `BrokerErrorCode` without leaking secrets. | `NOT YET EXECUTED` (`WP-002`) | 100% mapped error codes. |
| `TC-CNT-001` | — | `INT-REQ-002` | Run `IBrokerAdapter` contract test suite against `MockBrokerAdapter`. | All 13 interface methods return conforming typed DTOs. | `NOT YET EXECUTED` (`WP-002`) | 100% TypeScript & contract pass. |

---

## 3. Market Data, Quant, Strategy, AI & UI Test Cases (`TC-MD-*`, `TC-QNT-*`, `TC-STRAT-*`, `TC-AI-*`, `TC-UI-*`, `TC-ANA-*`, `TC-DOC-*`)

| Test ID | Req / Threat | Objective & Execution Steps | Expected Result | Actual Result | Pass/Fail Criteria |
|---|---|---|---|---|---|
| `TC-MD-002` | `FR-006` | Query `GET /api/v1/markets/search?q=GOLD` & persist specs. | Returns tradable Capital.com metadata (`minimumSize`, `marginRatePct`) safely URL-encoded. | `NOT YET EXECUTED` (`WP-001/002`) | Specs stored cleanly. |
| `TC-MD-003` | `INT-REQ-003` | Feed duplicate timestamps, out-of-order candles, and `NaN`/crossed ticks into `MarketDataEngine`. | Crossed/NaN ticks dropped; bars monotonically ordered & deduplicated. | `NOT YET EXECUTED` (`WP-002/004`) | Zero invalid bars stored. |
| `TC-QNT-001` | `FR-007` | Verify `computeSMA()` against fixed reference series (warm-up + steady-state). | Exact analytical match within `1e-6`; `null` before period `N`. | `NOT YET EXECUTED` (`WP-002`) | Max error `< 1e-6`. |
| `TC-QNT-002` | `FR-007` | Verify `computeEMA()` (SMA-seeded EMA-20 / EMA-50) against fixed reference vector. | Exact analytical match within `1e-6`. | `NOT YET EXECUTED` (`WP-002`) | Max error `< 1e-6`. |
| `TC-QNT-003` | `FR-007` | Verify `computeRSI()` (Wilder 14-period) including flat/zero-loss edge case (`RSI=100`). | Exact match within `1e-6`; zero `NaN`/divide-by-zero errors. | `NOT YET EXECUTED` (`WP-002`) | Bounded `[0, 100]`, no `NaN`. |
| `TC-QNT-004` | `FR-007` | Verify `computeATR()` & `computeBollingerBands()` / `computeMACD()`. | Exact match within `1e-6`; deterministic warm-up `null`s. | `NOT YET EXECUTED` (`WP-002`) | Max error `< 1e-6`. |
| `TC-QNT-005` | `FR-007` | Verify `computeADX()` & `classifyMarketRegime()` across trending, ranging, and volatile fixtures. | Regime classification matches thresholds (`ADX > 25`, `ATR` percentile). | `NOT YET EXECUTED` (`WP-002`) | Deterministic regime label. |
| `TC-QNT-006` | `FR-014` | Run `runBacktest()` verify zero future-bar look-ahead (truncate tail bars -> identical earlier signals). | Prefix signals & entries remain 100% invariant when future bars are altered. | `NOT YET EXECUTED` (`WP-002`) | Zero look-ahead leakage. |
| `TC-QNT-007` | `FR-014` | Verify backtest summary metrics (`winRatePct`, `profitFactor`, `maxDrawdownPct`, `totalReturnPct`). | Matches manual calculation on known 5-trade sequence (`0` `NaN`). | `NOT YET EXECUTED` (`WP-002`) | Exact metric parity. |
| `TC-STRAT-001` | `FR-018` | Trigger closed-bar event in `StrategyOrchestrator` with conflicting BUY + SELL strategy signals. | Conflict resolves conservatively to `HOLD`; single intent routed via `COMP-RISK`. | `NOT YET EXECUTED` (`WP-004`) | Zero unassessed strategy orders. |
| `TC-AI-001` | `FR-015`, `TH-006` | Invoke `POST /api/v1/ai/analyze` with valid market context and inspect returned DTO + imports. | Valid schema with `advisoryOnly: true`; `aiService.ts` has zero execution imports. | `NOT YET EXECUTED` (`WP-002`) | Zero order execution side effects. |
| `TC-AI-002` | `FR-015`, `TH-006` | Simulate Gemini outage / malformed response -> verify `502` isolation. | Trading/Risk/Execution loops continue unaffected; clean error envelope returned. | `NOT YET EXECUTED` (`WP-002`) | Platform availability 100% intact. |
| `TC-UI-001` | `NFR` / `UI` | Verify 8-tab workstation renders `DEMO`/`LIVE` safety banners and 2-step Order Ticket (`Evaluate -> Execute`). | Execute button disabled until unexpired `APPROVED` assessment exists. | `NOT YET EXECUTED` (`WP-006`) | Cannot bypass Risk step in UI. |
| `TC-UI-005` | `FR-021` | Dispatch `CRITICAL` notification -> verify `SCR-015` badge updates and `POST /notifications/:id/read` persists ack. | Badge decrements and `read_at` timestamp persisted in SQLite/PG. | `NOT YET EXECUTED` (`WP-006`) | Persistent notification sync. |
| `TC-ANA-001` | `FR-023` | Query `GET /api/v1/reports/performance?environment=DEMO` vs `LIVE`. | Strict environment separation, valid numbers, zero `NaN` values. | `NOT YET EXECUTED` (`WP-006`) | Zero cross-env leakage. |
| `TC-DOC-001` | `FR-022` | Call `GET /api/v1/docs/tree`, `/docs/file`, and `/docs/download-zip`. | All manifest files listed; valid non-empty ZIP archive streamed. | **PARTIALLY VERIFIED (Stage 3 Node check)**: `buildDocumentationZip()` builds cleanly (`> 0` bytes). | HTTP E2E check in `WP-002`. |

---

## 4. Security, Database, Operations, Performance & Demo E2E (`TC-API-*`, `TC-SEC-*`, `TC-AUD-*`, `TC-DB-*`, `TC-OPS-*`, `TC-PERF-*`, `TC-DEMO-*`)

| Test ID | Req / Threat | Objective & Execution Steps | Expected Result | Actual Result | Pass/Fail Criteria |
|---|---|---|---|---|---|
| `TC-API-002` | `SEC-002` | Send malformed payloads (`requestedSize: -5`, invalid UUID, missing `stopLoss`) to protected routes. | Returns `400 VALIDATION_ERROR` via Zod before hitting DB or broker. | `NOT YET EXECUTED` (`WP-002`) | 100% rejection at route edge. |
| `TC-SEC-001` | `FR-001` | Call `GET /api/v1/auth/status` and `GET /api/v1/system/health` unauthenticated. | Returns `200 OK` without exposing secrets. | **VERIFIED (Turn 1 curl check)**: `200 OK`. | HTTP 200. |
| `TC-SEC-002` | `FR-001` | Call protected endpoints (`/state`, `/orders`, `/risk/evaluate`) without Bearer token or with tampered HMAC. | Returns `401 UNAUTHORIZED`. | **VERIFIED (Turn 1 curl check)**: `/state` returned `401`. | Zero unauthenticated access. |
| `TC-SEC-003` | `FR-004`, `NFR-002`, `TH-002` | Run `tsc --noEmit`, `vite build`, `npm audit`, and grep `dist/` for API key/CST/passcode strings. | 0 TS errors, 0 audit vulns, 0 leaked secrets in frontend bundle. | **VERIFIED (Turn 1 + Stage 3)**: `compile_applet` & `lint_applet` pass; `bun audit` 0 vulns. | Zero secrets in client bundle. |
| `TC-SEC-004` | `FR-003`, `SEC-006`, `TH-003` | Call `POST /api/v1/risk/authorize-live` with wrong phrase vs `"AUTHORIZE LIVE CAPITAL"` (+ TOTP at G9). | Wrong phrase returns `400 CONFIRMATION_REQUIRED`; valid phrase + TOTP updates `risk_policies`. | `NOT YET EXECUTED` (`WP-002/007`) | Live stays locked on mismatch. |
| `TC-SEC-005` | `SEC-001`, `TH-008` | Send 6 consecutive invalid passcodes to `POST /api/v1/auth/login` from same IP. | 6th request returns `429 RATE_LIMITED` + `audit_events` lockout record (`WP-007`). | `NOT YET EXECUTED` (`WP-007`) | IP throttled for 15m window. |
| `TC-SEC-006` | `SEC-003`, `SEC-004`, `TH-009`, `TH-010` | Attempt SQLi payloads in `/markets/search` & path traversal `../../server.ts` in `/docs/file`. | SQLi safely parameterized; traversal fails with `404 DOC_NOT_FOUND`. | `NOT YET EXECUTED` (`WP-002`) | Zero injection or escape. |
| `TC-SEC-007` | `SEC-005`, `TH-007` | Render `<script>alert(1)</script>` and XSS SVG payload inside Markdown/Mermaid docs viewer. | `DOMParser` strips scripts; zero script execution. | `NOT YET EXECUTED` (`WP-002`) | Zero JS execution. |
| `TC-AUD-001` | `FR-016`, `TH-012` | Execute login, risk evaluation, order submission, and verify `audit_events` integrity + absence of DELETE/UPDATE routes. | Every critical action has correlated immutable audit record with zero secrets. | `NOT YET EXECUTED` (`WP-002`) | 100% audit trail coverage. |
| `TC-DB-002` | `NFR-003` | Execute SQLite WAL + Migration `001` DDL (`order_events`, `executions`, etc.) and verify decimal rounding parity. | All 20 tables + 13 indexes apply cleanly; zero floating-point rounding drift. | **PARTIALLY VERIFIED (Stage 3 `node:sqlite`)**: Migration `001` dry-run created 20 tables + 13 indexes cleanly. | Precision vectors added in `WP-002`. |
| `TC-OPS-001` | `OPS-REQ-001` | Trace single `X-Correlation-Id` across REST request -> risk assessment -> order -> `audit_events` & JSON logs. | Identical UUID recorded across logs and DB without secrets. | `NOT YET EXECUTED` (`WP-007`) | End-to-end log trace intact. |
| `TC-OPS-002` | `OPS-REQ-002` | Query `GET /api/v1/system/health` under normal load and degraded DB test. | Healthy returns `200 < 50 ms`; failed DB probe returns `503`. | `NOT YET EXECUTED` (`WP-002`) | Accurate health semantics. |
| `TC-OPS-003` | `OPS-REQ-003` | Execute backup snapshot (`sqlite3 .backup` / `pg_dump`) -> restore into clean instance -> compare row counts & reconcile. | 100% row count match across all 20 tables within RTO `<= 30m`. | `NOT YET EXECUTED` (`WP-007`) | Verified restore drill. |
| `TC-PERF-001` | `NFR-001` | Benchmark 1,000 sequential invocations of `evaluateTradingIntent()` on local SQLite WAL. | `p95 < 50 ms`, zero SQLITE_BUSY errors. | `NOT YET EXECUTED` (`WP-002`) | `p95 < 50 ms` achieved. |
| `TC-DEMO-001` | `G8` (`PO-001..009`) | Execute complete 33-step Capital.com Demo Lifecycle (`ATP-DEMO-001`) end-to-end. | Full login -> connect -> risk -> buy -> modify SL/TP -> close -> reconcile -> E-stop passes. | `NOT YET EXECUTED` (Pending Owner Demo Creds `ASM-02`) | Gate G8 Sign-Off criteria met. |
