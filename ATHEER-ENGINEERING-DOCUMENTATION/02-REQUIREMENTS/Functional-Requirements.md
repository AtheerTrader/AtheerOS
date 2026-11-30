# Functional Requirements Specification (Detailed)

**Document ID:** ATP-SRS-FR-001  
**Document Title:** Detailed Functional Requirements Specification (`FR-001` to `FR-024`)  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (V1 Core `FR-001..016` IMPLEMENTED; `FR-017..024` SPECIFIED)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Principal Software Architect & Requirements Lead  
**Owner:** Project Owner  
**Source Baseline:** `ATP-PRD-001` (`PO-001..PO-009`), `ATP-SRS-001` (`FR-001..FR-016`)  
**Related Documents:** `ATP-SRS-001`, `ATP-SRS-NFR-001`, `ATP-RTM-001`, `ATP-API-001`, `ATP-TST-002`  
**Dependencies:** `ATP-S1B-001`, `ATP-PRD-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 1.0.0 | 2026-11-30 | Chief Systems Architect | Initial Stage 1 summary table `FR-001..FR-016`. |
| 2.0.0 | 2026-11-30 | Principal Software Architect | Expanded `FR-001..FR-016` into full 19-attribute testable engineering specifications and added `FR-017..FR-024` without renumbering Stage 1 IDs. |

---

## 1. Specification Convention

Every requirement below defines all 19 mandatory attributes: **ID, Title, Description, Category, Priority, Source, Responsible Subsystem, Preconditions, Inputs, Processing Rules, Expected Outputs, Failure Conditions, Dependencies, Security Implications, Performance Constraints, Acceptance Criteria, Verification Method, Related API/Data Contracts, Related Architecture Components**.

---

## 2. Detailed Functional Requirements (`FR-001` to `FR-024`)

### FR-001 — Owner Authentication & Session Issuance
- **Requirement ID:** `FR-001`
- **Requirement Title:** Owner Authentication via Hashed Passcode and HMAC-SHA256 Session Token
- **Requirement Description:** Authenticate the sole platform owner via `ATHEER_OWNER_PASSCODE` or one-time bootstrap claim and issue short-lived signed Bearer tokens.
- **Requirement Category:** Functional / Access Control (`IMPLEMENTED`)
- **Priority:** CRITICAL
- **Source:** `PO-009`, `ATP-SEC-001`
- **Responsible Subsystem:** Authentication & Session Guard (`COMP-AUTH`)
- **Preconditions:** Server initialized with `owner_auth` table; HTTP JSON parser active.
- **Inputs:** `POST /api/v1/auth/claim` or `POST /api/v1/auth/login` with `{ passcode: string }` (6–128 chars on claim).
- **Processing Rules:** Hash passcode using Node `crypto.scryptSync` with 16-byte random salt and verify via `crypto.timingSafeEqual`. Reject `/claim` with HTTP `409` if `owner_auth` row or `ATHEER_OWNER_PASSCODE` already exists. Sign session payload (`sub: "OWNER"`, `iat`, `exp`) with HMAC-SHA256 server secret.
- **Expected Outputs:** `{ token: string, expiresAt: string }`; immutable `audit_events` row (`OWNER_LOGIN_SUCCESS` or `OWNER_LOGIN_FAILED`).
- **Failure Conditions:** Empty/short passcode -> `400 VALIDATION_ERROR`; wrong passcode -> `401 INVALID_CREDENTIALS`; duplicate claim -> `409 ALREADY_CLAIMED`.
- **Dependencies:** `COMP-DB`, `COMP-AUDIT`.
- **Security Implications:** Never persist plaintext passcodes; browser holds token strictly in React memory (`useState`), never `localStorage`/`sessionStorage`.
- **Performance Constraints:** `scrypt` verification completes in `< 150 ms` p95; Bearer HMAC check `< 1 ms`.
- **Acceptance Criteria:** Unauthenticated requests to any operational `/api/v1/*` route or `/ws/stream` return `401` / WS close `4001`.
- **Verification Method:** Automated API & WS auth negative/positive test (`TC-SEC-001`, `TC-SEC-002`).
- **Related API / Data Contracts:** `API-002`, `API-003`, `API-004`, table `owner_auth`.
- **Related Architecture Components:** `COMP-AUTH`, `COMP-API`.

### FR-002 — Capital.com Demo Environment Connectivity & RSA Session Encryption
- **Requirement ID:** `FR-002`
- **Requirement Title:** Capital.com Demo REST and WebSocket Authenticated Connectivity
- **Requirement Description:** Connect exclusively to Capital.com Demo (`https://demo-api-capital.backend-capital.com`) using RSA PKCS1 encrypted password submission and keepalive.
- **Requirement Category:** Functional / Broker Integration (`IMPLEMENTED`)
- **Priority:** CRITICAL
- **Source:** `PO-001`
- **Responsible Subsystem:** Capital.com Broker Adapter (`COMP-BROKER`)
- **Preconditions:** Valid Demo `apiKey`, `identifier`, `password` available in server memory or `CAPITAL_DEMO_*` env vars.
- **Inputs:** `POST /api/v1/broker/connect` with `{ environment: 'DEMO', ...optionalCreds }`.
- **Processing Rules:** 1) Disconnect active session; 2) `GET /api/v1/session/encryptionKey` with `X-CAP-API-KEY`; 3) Encode `base64(password + "|" + timeStamp)` and RSA-PKCS1-encrypt using SPKI DER key; 4) `POST /api/v1/session` with `encryptedPassword: true`; 5) Extract `CST` and `X-SECURITY-TOKEN` headers into server memory; 6) Sync accounts, start 8-minute `/api/v1/ping` keepalive, open `wss://api-streaming-capital.backend-capital.com/connect`.
- **Expected Outputs:** `{ environment: 'DEMO', accounts, currentAccountId, diagnostics }`; DB `broker_connections` updated with masked identifier (`xx***yy`).
- **Failure Conditions:** Missing credentials, HTTP 401/403 from Capital.com, missing `CST`/`X-SECURITY-TOKEN` headers -> `502 BROKER_CONNECTION_FAILED` + `BROKER_CONNECT_FAILED` audit event.
- **Dependencies:** `COMP-RATE-LIMITER`, `COMP-DB`, `COMP-AUDIT`.
- **Security Implications:** Credentials and `CST`/`X-SECURITY-TOKEN` never leave `COMP-BROKER` memory.
- **Performance Constraints:** Handshake completes within `< 5,000 ms` under normal broker latency.
- **Acceptance Criteria:** Demo session established, accounts synced, WebSocket stream active, zero secret leakage in responses.
- **Verification Method:** Live Demo credential test (`TC-INT-001`) + unit mock encryption test (`TC-INT-002`).
- **Related API / Data Contracts:** `API-007`, tables `broker_connections`, `trading_accounts`.
- **Related Architecture Components:** `COMP-BROKER`, `COMP-MD`.

### FR-003 — Strict Demo/Live Isolation & Owner-Gated Live Connectivity
- **Requirement ID:** `FR-003`
- **Requirement Title:** Isolated Capital.com Live Connectivity Gated by Explicit Owner Authorization
- **Requirement Description:** Prevent switching to or connecting to Capital.com Live (`https://api-capital.backend-capital.com`) unless explicit owner authorization flags are active.
- **Requirement Category:** Functional / Financial Safety (`IMPLEMENTED`)
- **Priority:** CRITICAL
- **Source:** `PO-001`, `ADR-011`
- **Responsible Subsystem:** Broker Adapter & Risk Engine (`COMP-BROKER`, `COMP-RISK`)
- **Preconditions:** `risk_policies` defaults `allow_live_execution = 0` and `live_authorized_by_owner = 0`.
- **Inputs:** `POST /api/v1/broker/environment` or `/api/v1/broker/connect` with `LIVE`; `POST /api/v1/risk/authorize-live` with confirmation phrase `AUTHORIZE LIVE CAPITAL`.
- **Processing Rules:** On switch/connect to `LIVE`, assert `policy.allowLiveExecution && policy.liveAuthorizedByOwner`. Disconnect existing session and clear quote cache before changing `active_environment`. Require exact phrase match `AUTHORIZE LIVE CAPITAL` to enable Live flags.
- **Expected Outputs:** `403 LIVE_NOT_AUTHORIZED` when disabled; isolated `LIVE` session when explicitly enabled.
- **Failure Conditions:** Wrong confirmation phrase -> `400 CONFIRMATION_REQUIRED`.
- **Dependencies:** `COMP-RISK`, `COMP-AUDIT`.
- **Security Implications:** Eliminates accidental real-money order routing during Demo operation.
- **Performance Constraints:** Environment switch + disconnect `< 500 ms`.
- **Acceptance Criteria:** Attempting `LIVE` connection or order before `AUTHORIZE LIVE CAPITAL` always fails closed with `403`.
- **Verification Method:** `TC-RSK-010`, `TC-SEC-004`.
- **Related API / Data Contracts:** `API-006`, `API-007`, `API-016`.
- **Related Architecture Components:** `COMP-BROKER`, `COMP-RISK`.

### FR-004 — Server-Only Broker Secret Isolation
- **Requirement ID:** `FR-004`
- **Requirement Title:** Server-Memory Isolation of Capital.com Credentials and Session Tokens
- **Requirement Description:** Keep API keys, passwords, `CST`, `X-SECURITY-TOKEN`, and `GEMINI_API_KEY` exclusively in server memory / `process.env`.
- **Requirement Category:** Security / Functional (`IMPLEMENTED`)
- **Priority:** CRITICAL
- **Source:** `PO-001`, `ADR-010`
- **Responsible Subsystem:** `COMP-BROKER`, `COMP-AI`, `COMP-API`
- **Preconditions:** Express API gateway active.
- **Inputs:** All API and WS responses, audit metadata, DB writes.
- **Processing Rules:** Persist only `identifier_masked` (`ab***yz`) in `broker_connections`; strip raw headers and credentials from error messages and `audit_events`.
- **Expected Outputs:** Sanitized diagnostic flags (`hasEnvCredentials`, `hasSessionCredentials`) without secret values.
- **Failure Conditions:** Any secret appearing in bundle/response/log constitutes a CRITICAL defect.
- **Dependencies:** `COMP-BROKER`, `COMP-AI`.
- **Security Implications:** Mitigates browser XSS/devtools credential exfiltration.
- **Performance Constraints:** Zero measurable overhead.
- **Acceptance Criteria:** Static bundle scan and HTTP payload inspection confirm zero secret exposure.
- **Verification Method:** `TC-SEC-003`.
- **Related API / Data Contracts:** `API-005`, `API-007`, table `broker_connections`.
- **Related Architecture Components:** `COMP-BROKER`, `COMP-AI`.

### FR-005 — Account Discovery, Margin Telemetry & Account Switching
- **Requirement ID:** `FR-005`
- **Requirement Title:** Capital.com Account Discovery, Balance/Margin Sync, and Active Account Switching
- **Requirement Description:** Synchronize Demo/Live trading accounts (`GET /api/v1/accounts`), compute equity/used margin/utilization, and switch active account (`PUT /api/v1/session`) with mandatory WebSocket reconnect.
- **Requirement Category:** Functional / Portfolio (`IMPLEMENTED`)
- **Priority:** CRITICAL
- **Source:** `PO-007`
- **Responsible Subsystem:** `COMP-BROKER`, `COMP-DB`
- **Preconditions:** Authenticated Capital.com session.
- **Inputs:** `POST /api/v1/broker/switch-account` (`{ accountId }`), or periodic sync via `connect` / `reconciliation/run`.
- **Processing Rules:** Compute `equity = balance + profitLoss`, `usedMargin = max(0, equity - available)`, `marginUtilizationPct = equity > 0 ? (usedMargin / equity) * 100 : 0`. Upsert `trading_accounts` keyed by `(broker_account_id, environment)`. On `switchAccount`, issue `PUT /api/v1/session` and close/reopen Capital.com WS stream so stream binds to new active account.
- **Expected Outputs:** Updated `BrokerAccountSummary[]` list and `currentAccountId`.
- **Failure Conditions:** Disconnected broker or invalid `accountId` -> `502 SWITCH_ACCOUNT_FAILED`.
- **Dependencies:** `COMP-BROKER`.
- **Security Implications:** Account IDs are isolated by `environment` column.
- **Performance Constraints:** Sync completes `< 2,000 ms`.
- **Acceptance Criteria:** Multi-account Capital.com profiles switch cleanly and Risk Engine reads updated equity/margin.
- **Verification Method:** `TC-INT-003`.
- **Related API / Data Contracts:** `API-010`, table `trading_accounts`.
- **Related Architecture Components:** `COMP-BROKER`, `COMP-RISK`.

### FR-006 — Dynamic Instrument Discovery & 40-Epic WebSocket Subscription Cap
- **Requirement ID:** `FR-006`
- **Requirement Title:** Capital.com Instrument Search and 40-Epic Streaming Limit Enforcement
- **Requirement Description:** Search tradable Capital.com instruments via `GET /api/v1/markets?searchTerm=...`, seed Gold/Oil CFD priorities, and enforce Capital.com's hard 40-Epic WebSocket cap.
- **Requirement Category:** Functional / Market Data (`IMPLEMENTED`)
- **Priority:** CRITICAL
- **Source:** `PO-002`
- **Responsible Subsystem:** `COMP-BROKER`, `COMP-MD`
- **Preconditions:** `instruments` table seeded; authenticated session for live search.
- **Inputs:** `GET /api/v1/markets/search?q=...`; `POST /api/v1/instruments/subscribe` (`{ epic, subscribed }`).
- **Processing Rules:** Query `SELECT COUNT(*) FROM instruments WHERE subscribed = 1`. Reject enabling subscription #41 with `400 SUBSCRIPTION_LIMIT_REACHED`. Update Capital.com WS `marketData.subscribe` payload with `epics.slice(0, 40)`.
- **Expected Outputs:** Search matches array or updated `subscribedEpics` array (`length <= 40`).
- **Failure Conditions:** Empty `q` -> `400`; `>= 40` active subscriptions -> `400 SUBSCRIPTION_LIMIT_REACHED`.
- **Dependencies:** `COMP-BROKER`, `COMP-DB`.
- **Security Implications:** Query parameter encoded with `encodeURIComponent`.
- **Performance Constraints:** Search response `< 1,500 ms`.
- **Acceptance Criteria:** Attempting to subscribe a 41st instrument is blocked deterministically.
- **Verification Method:** `TC-MD-002`, `TC-INT-004`.
- **Related API / Data Contracts:** `API-011`, `API-012`, table `instruments`.
- **Related Architecture Components:** `COMP-MD`, `COMP-BROKER`.

### FR-007 — Historical OHLC Retrieval & Deterministic Indicator Computation
- **Requirement ID:** `FR-007`
- **Requirement Title:** Historical Price Ingestion (Max 1,000 Bars) and Technical Indicators
- **Requirement Description:** Retrieve OHLC mid-candles from Capital.com (`GET /api/v1/prices/{epic}`) capped at 1,000 bars/request, compute EMA/SMA/RSI/ATR/Bollinger/MACD/ADX, and classify market regime.
- **Requirement Category:** Functional / Quantitative (`IMPLEMENTED`)
- **Priority:** HIGH
- **Source:** `PO-003`
- **Responsible Subsystem:** `COMP-QUANT`, `COMP-MD`
- **Preconditions:** Valid `epic` and supported `resolution` (`MINUTE_5`, `MINUTE_15`, `HOUR`, `HOUR_4`).
- **Inputs:** `GET /api/v1/market-data/candles?epic=...&resolution=...&mode=broker|sandbox`.
- **Processing Rules:** Clamp `max` to `[10, 1000]`. Convert Capital.com `{ bid, ask }` OHLC quotes to deterministic mid-prices `(bid + ask) / 2`. If disconnected and `mode !== 'sandbox'`, return explicit `dataSource: 'DISCONNECTED'` with empty array (never silently pass synthetic candles as live).
- **Expected Outputs:** `{ epic, resolution, connected, dataSource, candles, indicators, regime }`.
- **Failure Conditions:** Broker API error -> `502 HISTORICAL_DATA_FAILED`.
- **Dependencies:** `COMP-BROKER`, `COMP-QUANT`.
- **Security Implications:** Clearly distinguishes `CAPITAL_COM_HISTORICAL` vs `BENCHMARK_SANDBOX`.
- **Performance Constraints:** Indicator computation on 1,000 bars `< 20 ms`.
- **Acceptance Criteria:** Calculated EMA, RSI, ATR, BB, MACD, ADX match mathematical reference test vectors within `1e-6`.
- **Verification Method:** `TC-QNT-001`..`TC-QNT-005`.
- **Related API / Data Contracts:** `API-013`.
- **Related Architecture Components:** `COMP-QUANT`, `COMP-MD`.

### FR-008 — Centralized Fail-Closed Risk Evaluation
- **Requirement ID:** `FR-008`
- **Requirement Title:** Mandatory Centralized Risk Evaluation & 60s Authorization Token
- **Requirement Description:** Evaluate every manual, strategy, and AI-assisted trading intent through deterministic pre-trade checks and position-sizing math, failing closed on any missing or stale dependency.
- **Requirement Category:** Functional / Financial Safety (`IMPLEMENTED`)
- **Priority:** CRITICAL
- **Source:** `PO-006`, `ADR-008`
- **Responsible Subsystem:** Centralized Risk Engine (`COMP-RISK`)
- **Preconditions:** Active `risk_policies` record; intent payload validated.
- **Inputs:** `TradingIntentInput` (`accountId`, `environment`, `epic`, `side`, `orderType`, `requestedSize`, `stopLoss`, optional `entryPrice`, `takeProfit`).
- **Processing Rules:** Persist `trading_intents` row. Sequentially execute all rules: Emergency Stop Gate -> Live Authorization Gate -> Instrument Validity & `TRADEABLE` Status -> Broker Connected -> Account State Validity -> Quote Freshness (`<= maxDataAgeMs`) -> Max Spread -> Stop-Loss Directional Validity -> Reward-to-Risk Ratio -> Minimum Deal Size -> Risk Budget $R = E \times r$, $Q_{\text{allowed}} = \lfloor(R/D)/\Delta Q\rfloor \Delta Q$ -> Margin Utilization Cap -> Concurrent Positions -> Daily Loss Cap. Persist `risk_assessments` with `expiresAt = now + 60s` and append audit event.
- **Expected Outputs:** `RiskAssessmentResult` (`APPROVED` or `REJECTED`, `recommendedMaxSize`, `checks[]`, `reasons[]`, `expiresAt`).
- **Failure Conditions:** Any single rule failing or missing quote/account/instrument returns `decision: 'REJECTED'`.
- **Dependencies:** `COMP-DB`, `COMP-MD`, `COMP-BROKER`, `COMP-AUDIT`.
- **Security Implications:** Authoritative server-side boundary; browser risk previews are informational only.
- **Performance Constraints:** `< 50 ms` p95 execution (`NFR-001`).
- **Acceptance Criteria:** Negative tests `TC-RSK-001..010` reject cleanly; valid Demo intent approves with 60s token.
- **Verification Method:** Unit & integration test suite (`TC-RSK-001..010`).
- **Related API / Data Contracts:** `API-014`, tables `trading_intents`, `risk_assessments`.
- **Related Architecture Components:** `COMP-RISK`.

### FR-009 — Unified Execution Gateway & Order Idempotency
- **Requirement ID:** `FR-009`
- **Requirement Title:** Single Authorized Execution Gateway with `client_order_id` Idempotency
- **Requirement Description:** Route all approved orders through `executeApprovedOrder()`, verifying unexpired `APPROVED` risk assessment binding and guaranteeing at-most-once broker submission per `client_order_id`.
- **Requirement Category:** Functional / Execution (`IMPLEMENTED`)
- **Priority:** CRITICAL
- **Source:** `PO-005`, `ADR-007`
- **Responsible Subsystem:** Unified Execution Gateway (`COMP-EXEC`)
- **Preconditions:** Valid `tradingIntentId`, `riskAssessmentId`, `idempotencyKey` (UUID v4).
- **Inputs:** `POST /api/v1/orders`.
- **Processing Rules:** 1) Query `orders WHERE client_order_id = ?` — if present, return stored state immediately without calling broker; 2) Assert `assessment.trading_intent_id === tradingIntentId`, `decision === 'APPROVED'`, `Date.now() <= expires_at`, `emergencyStopLevel < 2`, and Live auth if `LIVE`; 3) Insert `orders` row in `SUBMISSION_PENDING`; 4) Enqueue via `capitalAdapter.submitOrder()` (`>= 120 ms` order floor).
- **Expected Outputs:** `{ orderId, status, brokerDealReference, brokerDealId, rejectionReason }`.
- **Failure Conditions:** Missing/expired/mismatched/rejected assessment -> `403 EXECUTION_BLOCKED`.
- **Dependencies:** `COMP-RISK`, `COMP-OMS`, `COMP-BROKER`.
- **Security Implications:** Enforces non-bypassable Risk Engine binding.
- **Performance Constraints:** Pre-broker validation `< 25 ms`; broker submission throttled at `>= 120 ms` interval.
- **Acceptance Criteria:** Replaying identical `idempotencyKey` produces zero duplicate Capital.com orders.
- **Verification Method:** `TC-ORD-001`, `TC-ORD-002`.
- **Related API / Data Contracts:** `API-017`, table `orders`.
- **Related Architecture Components:** `COMP-EXEC`, `COMP-OMS`.

### FR-010 — Mandatory Capital.com Deal Confirmation Check
- **Requirement ID:** `FR-010`
- **Requirement Title:** Post-Submission Confirmation via `GET /api/v1/confirms/{dealReference}`
- **Requirement Description:** Never treat HTTP 200 `{ dealReference }` from `POST /positions` or `POST /workingorders` as a fill; query `/api/v1/confirms/{dealReference}` to determine `ACCEPTED` vs `REJECTED` and acquire `dealId`.
- **Requirement Category:** Functional / Execution (`IMPLEMENTED`)
- **Priority:** CRITICAL
- **Source:** `PO-005`, Capital.com API Spec
- **Responsible Subsystem:** `COMP-EXEC`, `COMP-BROKER`
- **Preconditions:** `submitOrder()` returned `dealReference`.
- **Inputs:** `dealReference` string.
- **Processing Rules:** Update order to `SUBMITTED`, invoke `getConfirmation(env, dealReference)`. If `dealStatus === 'ACCEPTED'`, update order (`FILLED` for `MARKET`, `ACCEPTED` for `LIMIT`/`STOP`), record `broker_deal_id` and `execution_price`, and trigger `reconcilePositions()`. If `REJECTED`, transition order to `REJECTED` with broker `reason`.
- **Expected Outputs:** Confirmed order record + audit event `ORDER_CONFIRMED` or `ORDER_REJECTED_BY_BROKER`.
- **Failure Conditions:** Confirmation query network timeout transitions order to `RECONCILING` (never `FILLED`).
- **Dependencies:** `COMP-BROKER`, `COMP-RECON`.
- **Security Implications:** Prevents phantom positions on broker-rejected deals.
- **Performance Constraints:** Confirmation lookup `< 2,000 ms`.
- **Acceptance Criteria:** Rejected deal confirmations never create `OPEN` positions.
- **Verification Method:** `TC-ORD-003`, `TC-ORD-004`.
- **Related API / Data Contracts:** `API-017`, Capital.com `GET /api/v1/confirms/{dealReference}`.
- **Related Architecture Components:** `COMP-EXEC`, `COMP-BROKER`.

### FR-011 — Uncertain Execution Outcome (`SUBMISSION_UNKNOWN`) Safe Recovery
- **Requirement ID:** `FR-011`
- **Requirement Title:** No Blind Retry on Network Timeout During Order Submission
- **Requirement Description:** If `POST /api/v1/positions` or `/workingorders` fails with a network timeout or ambiguous response, mark the order `SUBMISSION_UNKNOWN` and block automated retries until reconciliation resolves broker state.
- **Requirement Category:** Functional / Reliability (`IMPLEMENTED`)
- **Priority:** CRITICAL
- **Source:** `PO-005`, `RSK-02`
- **Responsible Subsystem:** `COMP-EXEC`, `COMP-RECON`
- **Preconditions:** Order in `SUBMISSION_PENDING`.
- **Inputs:** Network exception or HTTP 5xx/timeout from Capital.com order POST.
- **Processing Rules:** Persist `status = 'SUBMISSION_UNKNOWN'`, record `ORDER_SUBMISSION_UNKNOWN` audit event, return status `SUBMISSION_UNKNOWN`. Subsequent resolution must inspect `GET /api/v1/positions` and `GET /api/v1/workingorders` (via `RECONCILING` -> `FILLED` / `REJECTED` / `MANUAL_REVIEW`) before permitting any re-submission.
- **Expected Outputs:** Safe non-retried `SUBMISSION_UNKNOWN` order state.
- **Failure Conditions:** Duplicate blind retry strictly prohibited.
- **Dependencies:** `COMP-OMS`, `COMP-RECON`.
- **Security Implications:** Eliminates double-exposure financial risk.
- **Performance Constraints:** State persisted synchronously before response.
- **Acceptance Criteria:** Simulated socket timeout yields `SUBMISSION_UNKNOWN` with 1 total broker POST call.
- **Verification Method:** `TC-ORD-005`.
- **Related API / Data Contracts:** `API-017`, `API-020`.
- **Related Architecture Components:** `COMP-EXEC`, `COMP-RECON`.

### FR-012 — Broker Position Reconciliation & External Closure Detection
- **Requirement ID:** `FR-012`
- **Requirement Title:** Authoritative Capital.com Position Synchronization & Drift Resolution
- **Requirement Description:** Reconcile internal `positions` ledger against Capital.com `GET /api/v1/positions`, updating SL/TP/UPL/quantity and marking locally `OPEN` positions missing from broker state as `CLOSED`.
- **Requirement Category:** Functional / Portfolio (`IMPLEMENTED`)
- **Priority:** CRITICAL
- **Source:** `PO-007`
- **Responsible Subsystem:** Position Reconciliation Service (`COMP-RECON`)
- **Preconditions:** Connected Capital.com session and valid `accountId`.
- **Inputs:** `POST /api/v1/reconciliation/run` or post-fill/connect/modify/close hooks.
- **Processing Rules:** Fetch live broker positions; upsert by `(broker_deal_id, environment)`; compare local `OPEN` rows against `activeBrokerDealIds`; mark missing rows `CLOSED` with `closed_at`; sync account balances; emit `BROKER_POSITIONS_RECONCILED` audit event. Stage 2 extends persistence with `reconciliation_records` discrepancy history (`FR-020`).
- **Expected Outputs:** `{ syncedCount, closedExternallyCount, accounts }`.
- **Failure Conditions:** Disconnected broker -> `400 BROKER_DISCONNECTED`; broker failure -> `502 RECONCILIATION_FAILED`.
- **Dependencies:** `COMP-BROKER`, `COMP-DB`.
- **Security Implications:** Prevents ghost positions after manual Capital.com Web/App exits or SL/TP hits.
- **Performance Constraints:** Full cycle `< 2,500 ms`.
- **Acceptance Criteria:** Closing a position externally on Capital.com sets local DB status to `CLOSED` on next reconciliation.
- **Verification Method:** `TC-POS-001`, `TC-POS-002`.
- **Related API / Data Contracts:** `API-020`, `API-018`, `API-019`, table `positions`.
- **Related Architecture Components:** `COMP-RECON`, `COMP-POS`.

### FR-013 — 5-Level Emergency Stop & Kill-Switch Controls
- **Requirement ID:** `FR-013`
- **Requirement Title:** Independent Multi-Level Emergency Stop Hierarchy (Levels 0–5)
- **Requirement Description:** Provide immediate owner-triggered safety escalation pausing strategies (Level 1), blocking all orders (Level 2), cancelling working orders (Level 3), closing open positions (Level 4), and enforcing full lockout requiring explicit reset (Level 5).
- **Requirement Category:** Functional / Financial Safety (`IMPLEMENTED` Levels 0/1/2/4; Level 3 working order cancellation `SPECIFIED` for V1.1)
- **Priority:** CRITICAL
- **Source:** `PO-006`
- **Responsible Subsystem:** `COMP-EXEC`, `COMP-RISK`
- **Preconditions:** Authenticated owner session.
- **Inputs:** `POST /api/v1/risk/emergency-stop` (`{ level: 0..5, reason }`).
- **Processing Rules:** Persist `emergency_stop_level` in `risk_policies`. If `level >= 1`, disable all `strategies` (`enabled = 0`). If `level >= 3`, cancel active Capital.com working orders (`DELETE /api/v1/workingorders/{dealId}`). If `level >= 4` and connected, iterate open positions and request `DELETE /api/v1/positions/{dealId}`. Record `EMERGENCY_STOP_ACTIVATED`.
- **Expected Outputs:** `{ level, actionsExecuted, policy }`.
- **Failure Conditions:** Individual position closure failure logs warning without aborting remaining closures or resetting stop level.
- **Dependencies:** `COMP-RISK`, `COMP-BROKER`, `COMP-AUDIT`.
- **Security Implications:** Accessible in 1 click from persistent Top Bar (`Emergency Stop`).
- **Performance Constraints:** Policy flag update `< 20 ms`.
- **Acceptance Criteria:** Level >= 1 blocks strategy activation; Level >= 2 blocks all `evaluateTradingIntent()` and `executeApprovedOrder()`.
- **Verification Method:** `TC-RSK-009`.
- **Related API / Data Contracts:** `API-015`, table `risk_policies`.
- **Related Architecture Components:** `COMP-EXEC`, `COMP-RISK`.

### FR-014 — Deterministic Strategy Evaluation & Historical Backtesting
- **Requirement ID:** `FR-014`
- **Requirement Title:** Multi-Family Strategy Configuration & Bias-Free Historical Backtesting
- **Requirement Description:** Configure Trend (`EMA/ADX`), Breakout (`ATR`), and Mean Reversion (`BB/RSI`) strategies and execute historical simulations reporting equity curve, drawdown, win rate, and profit factor.
- **Requirement Category:** Functional / Quantitative (`IMPLEMENTED`)
- **Priority:** HIGH
- **Source:** `PO-004`
- **Responsible Subsystem:** `COMP-STRAT`, `COMP-QUANT`
- **Preconditions:** Strategy seeded in `strategies`; candles sourced from Capital.com historical API or explicitly labeled `OFFLINE BENCHMARK SERIES`.
- **Inputs:** `PUT /api/v1/strategies/:id`, `POST /api/v1/backtests/run`.
- **Processing Rules:** Enforce Emergency Stop check before enabling strategies. Backtest iterates sequentially from `warmUpBar` to `N-1`, evaluating only `candles[0..i]` (zero look-ahead), deducting configured `spreadPoints`, simulating SL/TP hits conservatively (SL checked first if same-bar both-touch), and capping output trades/equity points cleanly.
- **Expected Outputs:** `BacktestResult` with `dataSourceLabel`, `totalTrades`, `winRatePct`, `netProfit`, `maxDrawdownPct`, `profitFactor`, `equityCurve`, `trades`.
- **Failure Conditions:** Unknown strategy -> `404`; invalid parameter bounds -> `400`.
- **Dependencies:** `COMP-QUANT`, `COMP-BROKER`.
- **Security Implications:** Explicitly warns that past/benchmark simulation does not guarantee future returns.
- **Performance Constraints:** 500-bar backtest `< 100 ms`.
- **Acceptance Criteria:** Identical candle series + parameters produce bit-for-bit identical backtest metrics across runs.
- **Verification Method:** `TC-QNT-006`, `TC-QNT-007`.
- **Related API / Data Contracts:** `API-021`, `API-022`, table `strategies`.
- **Related Architecture Components:** `COMP-STRAT`, `COMP-QUANT`.

### FR-015 — Bounded Advisory AI Market Intelligence
- **Requirement ID:** `FR-015`
- **Requirement Title:** Server-Side Gemini Advisory Scenario & Risk Analysis
- **Requirement Description:** Generate structured JSON regime, scenario, and risk-warning analyses via server-side `@google/genai` strictly for owner/strategy advisory context.
- **Requirement Category:** Functional / AI Support (`IMPLEMENTED`)
- **Priority:** HIGH
- **Source:** `PO-008`, `ADR-009`
- **Responsible Subsystem:** AI Context Service (`COMP-AI`)
- **Preconditions:** `GEMINI_API_KEY` set on server; either live broker candles or explicit `useBenchmarkWhenDisconnected: true`.
- **Inputs:** `POST /api/v1/ai/analyze` (`{ epic, useBenchmarkWhenDisconnected }`).
- **Processing Rules:** Compute deterministic `RegimeSnapshot` first via `quantEngine`. Call `ai.models.generateContent` (`gemini-4-hydrogen`) with strict `responseSchema` (`regime`, `bias`, `confidenceLabel`, `summary`, `scenarios`, `riskWarnings`). Hard-force `advisoryOnly = true` in DB persistence (`ai_analyses`) and API output.
- **Expected Outputs:** `{ report, regimeSnapshot }`.
- **Failure Conditions:** Disconnected broker without benchmark flag -> `400 NO_MARKET_DATA`; missing `GEMINI_API_KEY` or provider outage -> `502 AI_ANALYSIS_FAILED` without interrupting core manual/algorithmic trading.
- **Dependencies:** `COMP-QUANT`, `COMP-DB`, `COMP-AUDIT`.
- **Security Implications:** No Capital.com secrets or account credentials sent in LLM prompt; AI output cannot invoke `executeApprovedOrder()`.
- **Performance Constraints:** Timeout <= `15,000 ms`; non-blocking to Risk/Execution paths.
- **Acceptance Criteria:** AI schema validates via Zod/JSON Schema; zero execution privilege exposed.
- **Verification Method:** `TC-AI-001`, `TC-AI-002`.
- **Related API / Data Contracts:** `API-023`, table `ai_analyses`.
- **Related Architecture Components:** `COMP-AI`.

### FR-016 — Append-Only Financial & Security Audit Ledger
- **Requirement ID:** `FR-016`
- **Requirement Title:** Immutable Append-Only Audit Trail Across All Critical Actions
- **Requirement Description:** Persist correlated, timestamped audit records for authentication, broker sessions, policy changes, risk evaluations, orders, reconciliations, and emergency stops.
- **Requirement Category:** Functional / Compliance & Observability (`IMPLEMENTED`)
- **Priority:** CRITICAL
- **Source:** `PO-009`
- **Responsible Subsystem:** `COMP-AUDIT`, `COMP-DB`
- **Preconditions:** `audit_events` table initialized.
- **Inputs:** Internal `appendAuditEvent({ actor, action, entityType, entityId, environment, correlationId, result, metadata })`.
- **Processing Rules:** Generate UUID v4 `id` and ISO-8601 UTC `created_at`; execute `INSERT` only. Expose zero `UPDATE` or `DELETE` API routes on `audit_events`.
- **Expected Outputs:** Persisted audit record returned in `GET /api/v1/state` and queryable by `correlationId`.
- **Failure Conditions:** Any DB write failure propagates error rather than silently discarding financial audit trail.
- **Dependencies:** `COMP-DB`.
- **Security Implications:** Metadata sanitized against credentials/tokens.
- **Performance Constraints:** Single insert `< 5 ms` under SQLite WAL.
- **Acceptance Criteria:** Every risk decision, order attempt, login, and emergency stop creates a matching `audit_events` entry.
- **Verification Method:** `TC-AUD-001`.
- **Related API / Data Contracts:** `API-005`, table `audit_events`.
- **Related Architecture Components:** `COMP-AUDIT`, `COMP-DB`.

### FR-017 — Position Modification (Stop-Loss / Take-Profit) & Manual Closure
- **Requirement ID:** `FR-017`
- **Requirement Title:** Protected Position SL/TP Modification and Controlled Position Exit
- **Requirement Description:** Allow owner/strategy-approved modification of protective `stopLevel`/`profitLevel` and explicit position closure on Capital.com followed by reconciliation.
- **Requirement Category:** Functional / Position Management (`IMPLEMENTED`)
- **Priority:** CRITICAL
- **Source:** `PO-007`
- **Responsible Subsystem:** `COMP-POS`, `COMP-BROKER`, `COMP-RECON`
- **Preconditions:** Active Capital.com session and `OPEN` position with valid `broker_deal_id`.
- **Inputs:** `POST /api/v1/positions/:dealId/modify`, `POST /api/v1/positions/:dealId/close`.
- **Processing Rules:** Validate positive numbers; reject modifications that remove mandatory stop-loss protection where policy requires SL; invoke `PUT /api/v1/positions/{dealId}` or `DELETE /api/v1/positions/{dealId}`; reconcile positions and log audit event.
- **Expected Outputs:** `{ dealReference }` and updated local `positions` state.
- **Failure Conditions:** Invalid dealId or broker error -> `502`.
- **Dependencies:** `COMP-BROKER`, `COMP-RECON`.
- **Security Implications:** Authenticated owner + environment isolation enforced.
- **Performance Constraints:** `< 2,500 ms` round-trip.
- **Acceptance Criteria:** SL/TP update and closure reflect accurately in Capital.com and local ledger.
- **Verification Method:** `TC-POS-003`, `TC-POS-004`.
- **Related API / Data Contracts:** `API-018`, `API-019`.
- **Related Architecture Components:** `COMP-POS`, `COMP-BROKER`.

### FR-018 — Automated Trading Orchestrator Loop (Background Strategy Runner)
- **Requirement ID:** `FR-018`
- **Requirement Title:** Scheduled Continuous Strategy Evaluation & Auto-Demo Execution Loop
- **Requirement Description:** Periodically evaluate enabled strategies in `AUTO_DEMO` mode upon finalized candle close, apply conflict resolution, submit resulting `TradingIntent` to Risk Engine, and execute approved intents via Unified Execution Gateway.
- **Requirement Category:** Functional / Algorithmic Trading (`SPECIFIED` for Milestone M6; UI/strategy config `IMPLEMENTED`)
- **Priority:** HIGH
- **Source:** `PO-004`, `PO-005`
- **Responsible Subsystem:** Trading Orchestrator (`COMP-ORCH`)
- **Preconditions:** Strategy `enabled = true`, `mode = 'AUTO_DEMO'`, Emergency Stop `level === 0`, broker connected, valid fresh market data.
- **Inputs:** Finalized OHLC candles per strategy `timeframe` and subscribed `epics`.
- **Processing Rules:** Trigger once per closed candle boundary (using `(strategyId, epic, candleTimestamp)` deduplication key). Skip if open position already exists on `epic` unless scale-in explicitly configured; resolve conflicting signals (`HOLD` on opposing signals); route intent strictly through `evaluateTradingIntent()` -> `executeApprovedOrder()`. Never auto-execute in `LIVE` without explicit per-strategy Live opt-in and Gate G10.
- **Expected Outputs:** Automated `trading_intents`, `risk_assessments`, `orders`, and `audit_events`.
- **Failure Conditions:** Stale candles, Emergency Stop >= 1, or Risk rejection suspends automated submission without crashing loop.
- **Dependencies:** `COMP-MD`, `COMP-QUANT`, `COMP-STRAT`, `COMP-RISK`, `COMP-EXEC`.
- **Security Implications:** Bounded by Risk Engine; zero direct adapter calls.
- **Performance Constraints:** Full tick/bar cycle `< 500 ms` across 40 Epics.
- **Acceptance Criteria:** Enabled strategy on finalized Demo candle produces risk-evaluated order lifecycle autonomously.
- **Verification Method:** `TC-STRAT-001`, `TC-DEMO-001`.
- **Related API / Data Contracts:** Event `STRATEGY_SIGNAL_GENERATED`, tables `strategies`, `trading_intents`.
- **Related Architecture Components:** `COMP-ORCH`, `COMP-STRAT`, `COMP-RISK`, `COMP-EXEC`.

### FR-019 — Order Events & Execution Fill Ledger Persistence
- **Requirement ID:** `FR-019`
- **Requirement Title:** Granular Order State Transition Events and Execution Fills
- **Requirement Description:** Persist every OMS state transition in `order_events` and every confirmed broker fill/partial fill in `executions` for deterministic replay and P&L accounting.
- **Requirement Category:** Functional / OMS (`SPECIFIED` Stage 2 Target Schema)
- **Priority:** HIGH
- **Source:** `PO-005`, `PO-009`
- **Responsible Subsystem:** `COMP-OMS`, `COMP-DB`
- **Preconditions:** Order created in `orders`.
- **Inputs:** State transitions (`CREATED` -> `RISK_PENDING` -> ... -> `FILLED`) and broker confirmation/fill records.
- **Processing Rules:** Insert immutable `order_events` row atomically within the same DB transaction updating `orders.status`. Reject illegal state machine transitions (`STATE_TRANSITION_FORBIDDEN`).
- **Expected Outputs:** Complete ordered event trail per `order_id`.
- **Failure Conditions:** Illegal transition throws domain error and rolls back transaction.
- **Dependencies:** `COMP-DB`, `COMP-EXEC`.
- **Security Implications:** Immutable ledger prevents tampering with execution chronology.
- **Performance Constraints:** Transactional commit `< 10 ms`.
- **Acceptance Criteria:** Every state transition in OMS state machine leaves a corresponding `order_events` record.
- **Verification Method:** `TC-OMS-001`, `TC-OMS-002`.
- **Related API / Data Contracts:** Tables `order_events`, `executions`, `position_events`.
- **Related Architecture Components:** `COMP-OMS`, `COMP-DB`.

### FR-020 — Persistent Reconciliation Discrepancy History
- **Requirement ID:** `FR-020`
- **Requirement Title:** Structured Broker Reconciliation Records & Discrepancy Resolution
- **Requirement Description:** Record every reconciliation run outcome, detected drift type (`MISSING_LOCAL`, `CLOSED_EXTERNALLY`, `SL_TP_MISMATCH`, `SIZE_MISMATCH`), and resolution action in `reconciliation_records`.
- **Requirement Category:** Functional / Reconciliation (`SPECIFIED` Stage 2 Target Schema)
- **Priority:** HIGH
- **Source:** `PO-007`, `PO-009`
- **Responsible Subsystem:** `COMP-RECON`, `COMP-DB`
- **Preconditions:** Active Capital.com account.
- **Inputs:** Broker positions snapshot vs local `positions` rows.
- **Processing Rules:** Classify differences per dealId; auto-reconcile safe broker-authoritative fields; flag unresolved conflicts as `MANUAL_REVIEW` and raise critical notification.
- **Expected Outputs:** Persisted `reconciliation_records` row + workstation alert if mismatch detected.
- **Failure Conditions:** Persistent mismatch elevates `reconciliation_status = 'DRIFT_DETECTED'` and alerts Risk Engine.
- **Dependencies:** `COMP-RECON`, `COMP-NOTIF`.
- **Security Implications:** Ensures internal portfolio risk metrics reflect real broker liability.
- **Performance Constraints:** `< 2,500 ms` per run.
- **Acceptance Criteria:** Simulated mismatch creates `reconciliation_records` entry and notification.
- **Verification Method:** `TC-POS-002`.
- **Related API / Data Contracts:** `API-020`, table `reconciliation_records`.
- **Related Architecture Components:** `COMP-RECON`, `COMP-NOTIF`.

### FR-021 — Real-Time Risk & Order Notifications Center
- **Requirement ID:** `FR-021`
- **Requirement Title:** Persistent Operator Alerts & WebSocket Notification Dispatch
- **Requirement Description:** Generate, persist, and stream operator notifications for risk rejections, order fills, `SUBMISSION_UNKNOWN`, reconciliation drift, WebSocket drops, and Emergency Stop events.
- **Requirement Category:** Functional / Workstation UX (`SPECIFIED` Stage 2 Target; settings stored in `system_settings`)
- **Priority:** MEDIUM
- **Source:** `PO-009`
- **Responsible Subsystem:** Notification Service (`COMP-NOTIF`)
- **Preconditions:** `notifications` table or WS event channel active.
- **Inputs:** Domain events from `COMP-RISK`, `COMP-EXEC`, `COMP-RECON`, `COMP-BROKER`.
- **Processing Rules:** Persist severity (`INFO`, `WARNING`, `CRITICAL`), read state, and correlationId; push over `/ws/stream` to active authenticated clients.
- **Expected Outputs:** Real-time notification badge and center list; acknowledge/mark-read mutation.
- **Failure Conditions:** Notification delivery failure must never block order execution or risk evaluation.
- **Dependencies:** `COMP-WSS`, `COMP-DB`.
- **Security Implications:** Notification payloads sanitized of sensitive tokens.
- **Performance Constraints:** Dispatch `< 50 ms` from event emission.
- **Acceptance Criteria:** Triggering Emergency Stop or `SUBMISSION_UNKNOWN` emits a `CRITICAL` notification within 1 second.
- **Verification Method:** `TC-UI-005`.
- **Related API / Data Contracts:** `API-024`, WS event `notification`, table `notifications`.
- **Related Architecture Components:** `COMP-NOTIF`, `COMP-WSS`.

### FR-022 — Engineering Documentation Explorer & Export
- **Requirement ID:** `FR-022`
- **Requirement Title:** In-App Engineering Documentation Repository Viewer & ZIP Archive Export
- **Requirement Description:** Allow the authenticated owner to browse, search, render Mermaid diagrams safely, and export the complete `ATHEER-ENGINEERING-DOCUMENTATION` archive as a ZIP bundle.
- **Requirement Category:** Functional / Governance (`IMPLEMENTED`)
- **Priority:** MEDIUM
- **Source:** `PO-009`
- **Responsible Subsystem:** Documentation Service (`COMP-DOCS`)
- **Preconditions:** `ATHEER-ENGINEERING-DOCUMENTATION/` directory present on server.
- **Inputs:** `GET /api/v1/docs/tree`, `GET /api/v1/docs/file?path=...`, `GET /api/v1/docs/download-zip`.
- **Processing Rules:** Enforce `path.resolve` containment within `DOCS_ROOT + path.sep` (preventing path traversal); render Mermaid SVGs on frontend using `DOMParser` + `importNode` (zero `dangerouslySetInnerHTML`).
- **Expected Outputs:** File tree JSON, UTF-8 Markdown content, or valid `.zip` download stream.
- **Failure Conditions:** Path traversal (`../`) -> `404 DOC_NOT_FOUND`.
- **Dependencies:** `COMP-AUTH`.
- **Security Implications:** Strictly authenticated and path-confined.
- **Performance Constraints:** Tree listing `< 50 ms`; ZIP generation `< 1,000 ms`.
- **Acceptance Criteria:** Traversal attempts fail; ZIP extracts cleanly with all `.md`/`.yaml`/`.sql` files.
- **Verification Method:** `TC-SEC-006`, `TC-DOC-001`.
- **Related API / Data Contracts:** `API-025`, `API-026`.
- **Related Architecture Components:** `COMP-DOCS`.

### FR-023 — Portfolio Equity Snapshots & Performance Analytics
- **Requirement ID:** `FR-023`
- **Requirement Title:** Periodic Account Equity Snapshots & Closed-Trade Performance Reporting
- **Requirement Description:** Record periodic equity/margin snapshots and compute realized P&L, Sharpe-like return ratios, profit factor, expectancy, and instrument breakdown over selectable date ranges.
- **Requirement Category:** Functional / Analytics (`SPECIFIED` Stage 2 Target)
- **Priority:** MEDIUM
- **Source:** `PO-007`, `PO-009`
- **Responsible Subsystem:** Analytics & Reporting (`COMP-ANALYTICS`)
- **Preconditions:** Closed `positions`, `orders`, and `portfolio_snapshots` records.
- **Inputs:** `GET /api/v1/reports/performance?env=...&from=...&to=...`.
- **Processing Rules:** Aggregate strictly by active environment (`DEMO` vs `LIVE` never mixed); use exact decimal sums for realized P&L; clearly label benchmark/backtest figures separately from broker-executed P&L.
- **Expected Outputs:** Performance summary DTO and CSV/JSON export.
- **Failure Conditions:** Empty date range returns explicit zero-trade empty report without division-by-zero errors.
- **Dependencies:** `COMP-DB`, `COMP-POS`.
- **Security Implications:** Environment isolation enforced on all aggregate queries.
- **Performance Constraints:** Report query `< 300 ms`.
- **Acceptance Criteria:** Zero `NaN`/`Infinity` values on zero-trade portfolios; Demo and Live totals remain isolated.
- **Verification Method:** `TC-ANA-001`.
- **Related API / Data Contracts:** `API-027`, table `portfolio_snapshots`.
- **Related Architecture Components:** `COMP-ANALYTICS`, `COMP-DB`.

### FR-024 — Broker Server Time & Connectivity Health Verification
- **Requirement ID:** `FR-024`
- **Requirement Title:** Capital.com Server Time Sync & Clock Drift Check
- **Requirement Description:** Query `GET /api/v1/time` on Demo or Live endpoints to verify network reachability and detect local-to-broker clock skew impacting quote staleness checks.
- **Requirement Category:** Functional / Diagnostics (`IMPLEMENTED`)
- **Priority:** MEDIUM
- **Source:** `PO-001`
- **Responsible Subsystem:** `COMP-BROKER`
- **Preconditions:** Network egress to Capital.com API host.
- **Inputs:** `POST /api/v1/broker/time` (`{ environment }`).
- **Processing Rules:** Execute unauthenticated `GET /api/v1/time` via rate-limited `capitalFetch`; compute clock offset against local UTC clock.
- **Expected Outputs:** `{ environment, serverTime }`.
- **Failure Conditions:** Network outage -> `502 BROKER_TIME_FAILED`.
- **Dependencies:** `COMP-RATE-LIMITER`.
- **Security Implications:** Requires owner authentication to invoke proxy route.
- **Performance Constraints:** `< 1,500 ms`.
- **Acceptance Criteria:** Returns authoritative Capital.com timestamp for requested environment.
- **Verification Method:** `TC-INT-005`.
- **Related API / Data Contracts:** `API-009`.
- **Related Architecture Components:** `COMP-BROKER`.
