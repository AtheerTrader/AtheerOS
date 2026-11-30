# Detailed Component Architecture Specification

**Document ID:** ATP-COMP-001  
**Document Title:** Component Architecture & Responsibility Contracts (`COMP-*`)  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (Core modules `IMPLEMENTED`; Orchestrator/Notifications/Analytics `SPECIFIED`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Principal Software Architect  
**Owner:** Project Owner  
**Source Baseline:** `ATP-SAD-001`, `ATP-ADR-001`  
**Related Documents:** `ATP-SAD-001`, `ATP-RUN-001`, `ATP-RTM-001`, `ATP-XCM-001`  
**Dependencies:** `ATP-SRS-001`, `ATP-SAD-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Principal Software Architect | Defined 16-attribute contracts and explicit exclusions for all 13 ATHEER components (`COMP-*`). |

---

## 1. Component Dependency Architecture

```mermaid
flowchart TB
    API["COMP-API (Express Router)"]
    AUTH["COMP-AUTH (scrypt + HMAC)"]
    WSS["COMP-WSS (/ws/stream)"]
    MD["COMP-MD (Market Data Normalizer)"]
    QUANT["COMP-QUANT (Indicators & Backtest)"]
    STRAT["COMP-STRAT (Strategy Rules)"]
    ORCH["COMP-ORCH (Automated Runner)"]
    RISK["COMP-RISK (Fail-Closed Risk Engine)"]
    EXEC["COMP-EXEC (Execution Gateway)"]
    OMS["COMP-OMS (Order State Machine)"]
    POS["COMP-POS (Position Lifecycle)"]
    RECON["COMP-RECON (Broker Reconciliation)"]
    BROKER["COMP-BROKER (CapitalComAdapter)"]
    AI["COMP-AI (Gemini Advisory)"]
    AUDIT["COMP-AUDIT (Immutable Ledger)"]
    DB["COMP-DB (SQLite WAL / PostgreSQL)"]

    API --> AUTH
    API --> RISK
    API --> EXEC
    API --> QUANT
    API --> AI
    API --> BROKER
    ORCH --> MD
    ORCH --> QUANT
    ORCH --> STRAT
    ORCH --> RISK
    ORCH --> EXEC
    EXEC --> RISK
    EXEC --> OMS
    EXEC --> BROKER
    EXEC --> RECON
    RECON --> BROKER
    RECON --> POS
    MD --> BROKER
    MD --> WSS
    RISK --> MD
    RISK --> BROKER
    RISK --> DB
    OMS --> DB
    POS --> DB
    EXEC --> AUDIT
    RISK --> AUDIT
    AUDIT --> DB
```

---

## 2. Subsystem Contracts (`COMP-AUTH` through `COMP-DOCS`)

### 2.1 `COMP-AUTH` — Authentication & Session Guard (`src/server/auth.ts`, `IMPLEMENTED`)
- **Purpose**: Enforce single-owner passcode verification and stateless HMAC-SHA256 Bearer session validation.
- **Responsibilities**: Bootstrap passcode claim (`owner_auth`), `scryptSync` + `timingSafeEqual` verification, token issuance/verification, Express middleware `requireOwnerAuth`.
- **Explicit Exclusions**: Must NOT store Capital.com credentials, authorize Live capital limits, or persist tokens in browser storage.
- **Inputs**: Passcode string (`claim`/`login`), `Authorization: Bearer` header, WS `?token=`.
- **Outputs**: `{ token, expiresAt }`, `401` rejections, audit events.
- **Internal Modules**: `hashPasscode`, `verifyOwnerPasscode`, `issueSessionToken`, `verifySessionToken`.
- **Dependencies**: `COMP-DB`, `COMP-AUDIT`, Node `crypto`.
- **Interfaces**: `POST /api/v1/auth/claim`, `/login`, `GET /status`.
- **State Ownership**: `owner_auth` table; ephemeral fallback signing secret if `ATHEER_SESSION_SECRET` unset.
- **Persistence**: `owner_auth(id, passcode_hash, salt, created_at)`.
- **Failure Modes / Recovery**: Missing env secret generates process-scoped 32-byte random key (sessions invalidate cleanly on restart requiring owner re-login).
- **Security / Performance / Observability**: `< 150 ms` `scrypt`; logs failed logins to `audit_events`.

### 2.2 `COMP-API` — Express REST & WebSocket Edge (`server.ts`, `IMPLEMENTED`)
- **Purpose**: Expose owner-authenticated `/api/v1/*` and `/ws/stream` interfaces with strict Zod validation.
- **Responsibilities**: Request parsing, Zod validation (`400 VALIDATION_ERROR`), auth middleware invocation, uniform JSON error envelopes, static/Vite SPA serving.
- **Explicit Exclusions**: Must NOT embed risk formulas, strategy calculations, or raw `fetch()` calls to Capital.com.
- **Inputs**: HTTP requests, WebSocket upgrade requests.
- **Outputs**: JSON responses, `/ws/stream` JSON frames.
- **Dependencies**: `COMP-AUTH`, all domain modules.
- **Failure Modes / Recovery**: Unhandled route exceptions return structured `500`/`502` without stack traces or secret headers.

### 2.3 `COMP-BROKER` — Capital.com Broker Adapter (`src/server/capitalAdapter.ts`, `IMPLEMENTED`; `IBrokerAdapter` refactor `SPECIFIED`)
- **Purpose**: Encapsulate all Capital.com Demo and Live REST + WebSocket communications behind rate/concurrency/session safeguards.
- **Responsibilities**: RSA-PKCS1 password encryption, `CST`/`X-SECURITY-TOKEN` memory vault, 8-minute `/ping` keepalive, 10 RPS sliding-window limiter, `>= 120 ms` serialized `orderQueue`, 40-Epic WS cap, market search, historical prices (`<= 1000`), account sync, position/working-order queries, order POST, `/confirms/{dealReference}`.
- **Explicit Exclusions**: Must NOT evaluate risk limits, determine position sizing, auto-retry failed order POSTs, or mix Demo and Live headers.
- **State Ownership**: In-memory `credentials`, `session`, `latestQuotes`, `orderQueue`, `demoHourlyOrderCount`; `broker_connections`, `trading_accounts`.
- **Failure Modes / Recovery**: 401 marks session disconnected and clears active tokens; WS disconnect marks quotes stale (`SPECIFIED` exponential backoff reconnect); timeout during `submitOrder` bubbles error to `COMP-EXEC` for `SUBMISSION_UNKNOWN` handling.

### 2.4 `COMP-MD` — Market Data Engine (`capitalAdapter.ts` quote cache `IMPLEMENTED`; full normalizer/candle builder `SPECIFIED`)
- **Purpose**: Ingest, validate, normalize, and distribute canonical quotes and OHLC bars.
- **Responsibilities**: Convert Capital.com `{ bid, ofr }` into `CanonicalQuote` (`mid`, `spread`, `spreadPct`, `stale`), deduplicate historical bars, construct finalized timeframe candles, enforce 40-Epic subscription limit.
- **Explicit Exclusions**: Must NOT generate trading signals or execute orders.
- **State Ownership**: `latestQuotes` in-memory map, `instruments.subscribed`, target `market_candles`.
- **Failure Modes / Recovery**: Invalid/crossed/NaN prices dropped and logged; gaps trigger historical backfill on reconnect.

### 2.5 `COMP-QUANT` — Quantitative Calculation Engine (`src/server/quantEngine.ts`, `IMPLEMENTED`)
- **Purpose**: Compute deterministic technical indicators, market regime snapshots, and historical backtests.
- **Responsibilities**: `computeSMA`, `computeEMA`, `computeRSI`, `computeATR`, `computeBollingerBands`, `computeMACD`, `computeADX`, `analyzeMarketRegime`, `runHistoricalBacktest`, labeled `generateBenchmarkBacktestCandles`.
- **Explicit Exclusions**: Must NOT present synthetic benchmark candles as live broker data; must NOT submit orders or override Risk Engine.
- **Dependencies**: Pure functions consuming `Candle[]` and `StrategyConfig`.
- **Failure Modes / Recovery**: Insufficient candle warm-up returns empty/neutral safe snapshot rather than `NaN`.

### 2.6 `COMP-STRAT` & `COMP-ORCH` — Strategy Engine & Automated Trading Orchestrator (`quantEngine.ts` evaluation `IMPLEMENTED`; background worker `SPECIFIED`)
- **Purpose**: Evaluate enabled strategy rules on finalized candles, resolve multi-strategy conflicts, and route intents through `COMP-RISK` -> `COMP-EXEC`.
- **Responsibilities**: Strategy parameter validation, signal deduplication per `(strategyId, epic, candleTimestamp)`, conflict resolution (`OPPOSING -> HOLD`), `AUTO_DEMO` execution gating.
- **Explicit Exclusions**: Must NOT bypass `COMP-RISK` or `COMP-EXEC`, and must NOT execute in `LIVE` when Emergency Stop >= 1 or Owner Live Gate is false.

### 2.7 `COMP-RISK` — Centralized Risk Engine (`src/server/riskEngine.ts`, `IMPLEMENTED`)
- **Purpose**: Authoritative, fail-closed financial safety boundary evaluating every manual and automated `TradingIntentInput`.
- **Responsibilities**: Persist `trading_intents`, verify Emergency Stop, Live authorization, instrument `TRADEABLE` status, broker connection, equity/margin validity, quote freshness (`<= maxDataAgeMs`), spread limit, SL side, RR ratio, $Q_{\text{allowed}}$ sizing, margin cap, concurrent positions, daily loss; issue 60s bound `risk_assessments`.
- **Explicit Exclusions**: Must NOT transmit orders to Capital.com or allow AI confidence scores to relax any numeric threshold.
- **Performance**: `< 50 ms` p95 synchronous execution.

### 2.8 `COMP-EXEC` & `COMP-OMS` — Unified Execution Gateway & OMS (`src/server/executionGateway.ts`, `IMPLEMENTED`; `order_events`/`executions` `SPECIFIED`)
- **Purpose**: Enforce risk-authorization verification, idempotency (`client_order_id`), order state machine transitions, and mandatory broker deal confirmation.
- **Responsibilities**: Reject missing/expired/mismatched `riskAssessmentId`; persist `orders`; enqueue broker submission; verify `GET /api/v1/confirms/{dealReference}`; transition timeouts to `SUBMISSION_UNKNOWN`; trigger `COMP-RECON`; execute Emergency Stop actions.
- **Explicit Exclusions**: Must NOT accept orders lacking `APPROVED` assessment and must NOT auto-retry `SUBMISSION_UNKNOWN`.

### 2.9 `COMP-POS` & `COMP-RECON` — Position Management & Reconciliation (`executionGateway.ts`, `IMPLEMENTED`; `reconciliation_records` `SPECIFIED`)
- **Purpose**: Maintain authoritative open/closed position state synchronized against Capital.com `GET /api/v1/positions`.
- **Responsibilities**: Upsert open deals by `(broker_deal_id, environment)`, detect externally closed deals, process SL/TP modifications and manual closures, record discrepancies.
- **Explicit Exclusions**: Must NOT invent local fills or ignore broker-reported closures.

### 2.10 `COMP-AI` — AI Intelligence Service (`src/server/aiService.ts`, `IMPLEMENTED`)
- **Purpose**: Provide structured, schema-bound market regime and scenario commentary using server-side `@google/genai` (`gemini-4-hydrogen`).
- **Responsibilities**: Format deterministic `RegimeSnapshot` context, enforce strict JSON `responseSchema`, persist `ai_analyses` with `advisoryOnly: 1`.
- **Explicit Exclusions**: Zero access to Capital.com credentials, `COMP-EXEC`, or position sizing overrides.

### 2.11 `COMP-DB`, `COMP-AUDIT`, `COMP-DOCS` (`db.ts`, `docsService.ts`, `IMPLEMENTED`)
- **Purpose**: ACID persistence (`node:sqlite` WAL V1 / PostgreSQL target), immutable `audit_events`, and path-confined Markdown/ZIP documentation access.
- **Explicit Exclusions**: Zero `UPDATE`/`DELETE` mutations on `audit_events`; zero secret persistence in plain columns.
