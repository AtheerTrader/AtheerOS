# Non-Functional, Security, Risk, Integration & Operational Requirements Specification

**Document ID:** ATP-SRS-NFR-001  
**Document Title:** Non-Functional, Security, Risk, Integration & Operational Requirements  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (Baseline `NFR-001..006` IMPLEMENTED; Extended IDs SPECIFIED/IMPLEMENTED as tagged)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Chief Systems Architect & Cybersecurity Architect  
**Owner:** Project Owner  
**Source Baseline:** `ATP-SRS-001` (`NFR-001..NFR-006`), `ATP-ADR-001`, `ATP-SEC-001`  
**Related Documents:** `ATP-SRS-001`, `ATP-SRS-FR-001`, `ATP-RTM-001`, `ATP-SEC-001`, `ATP-RSK-001`  
**Dependencies:** `ATP-S1B-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 1.0.0 | 2026-11-30 | Chief Systems Architect | Stage 1 baseline `NFR-001..NFR-006`. |
| 2.0.0 | 2026-11-30 | Chief Systems Architect | Full 19-attribute Stage 2 specification preserving `NFR-001..006` and adding `SEC-001..006`, `RSK-REQ-001..005`, `INT-REQ-001..005`, `OPS-REQ-001..004`. |

---

## 1. Preserved Stage 1 Non-Functional Requirements (`NFR-001` to `NFR-006`)

### NFR-001 — Risk Validation Latency (`< 50 ms` p95)
- **Requirement ID:** `NFR-001` | **Category:** Performance (`IMPLEMENTED`) | **Priority:** CRITICAL | **Source:** `PO-006` | **Subsystem:** `COMP-RISK`
- **Preconditions:** Warm SQLite WAL connection and in-memory quote map.
- **Inputs:** Valid `TradingIntentInput`.
- **Processing Rules:** Execute all deterministic risk checks synchronously in server memory + indexed SQLite lookups without external HTTP calls.
- **Expected Outputs:** `RiskAssessmentResult` within `<= 50 ms` at p95.
- **Failure Conditions:** Latency exceeding `250 ms` triggers warning metric; missing data fails closed immediately (`< 5 ms`).
- **Dependencies:** `COMP-DB`, `COMP-MD`.
- **Security Implications:** Fast fail-closed path avoids race windows during volatile markets.
- **Performance Constraints:** `p95 < 50 ms`, `p99 < 100 ms`.
- **Acceptance Criteria:** 1,000-iteration benchmark of `evaluateTradingIntent()` demonstrates `p95 < 50 ms`.
- **Verification Method:** Automated performance test (`TC-PERF-001`).
- **Related Contracts / Components:** `API-014`, `COMP-RISK`.

### NFR-002 — Zero-Secret Browser & Log Isolation
- **Requirement ID:** `NFR-002` | **Category:** Security (`IMPLEMENTED`) | **Priority:** CRITICAL | **Source:** `ADR-010` | **Subsystem:** `COMP-API`, `COMP-AUTH`, `COMP-BROKER`, `COMP-AI`
- **Preconditions:** Server configured with env vars or vault session credentials.
- **Inputs:** Frontend production bundle (`dist/`), HTTP responses, WS frames, DB rows, stdout logs.
- **Processing Rules:** Keep `CAPITAL_*`, `GEMINI_API_KEY`, `CST`, `X-SECURITY-TOKEN`, and `ATHEER_OWNER_PASSCODE` exclusively in backend memory/env; hold Bearer JWT/HMAC token only in React state memory.
- **Expected Outputs:** Zero secret strings in client assets, `localStorage`, `sessionStorage`, or `audit_events`.
- **Failure Conditions:** Presence of any secret prefix/key in browser artifacts fails release gate.
- **Dependencies:** `vite.config.ts`, `server.ts`.
- **Security Implications:** Eliminates client-side credential harvesting.
- **Performance Constraints:** N/A.
- **Acceptance Criteria:** `grep` on `dist/` and HTTP response inspection confirm 0 secret leaks.
- **Verification Method:** Security static + dynamic inspection (`TC-SEC-003`).
- **Related Contracts / Components:** `COMP-AUTH`, `COMP-BROKER`, `COMP-AI`.

### NFR-003 — Financial Decimal Precision & Exact Accounting
- **Requirement ID:** `NFR-003` | **Category:** Data Integrity (`IMPLEMENTED` SQLite string decimals; `SPECIFIED` PG `NUMERIC(18,8)`) | **Priority:** CRITICAL | **Source:** `ADR-005` | **Subsystem:** `COMP-DB`, `COMP-RISK`, `COMP-POS`
- **Preconditions:** Database initialized.
- **Inputs:** Prices, quantities, margin amounts, P&L values.
- **Processing Rules:** Persist monetary and quantity columns as exact decimal-safe `TEXT` in SQLite V1 (target `NUMERIC(18,8)` in PostgreSQL), round order sizes exclusively via floor-to-increment `floor(raw / dQ) * dQ`, and store UTC ISO-8601 timestamps.
- **Expected Outputs:** Zero binary floating-point drift on persisted balances or sizes.
- **Failure Conditions:** `NaN`, `Infinity`, or negative sizes rejected at Zod/DB boundary.
- **Dependencies:** `COMP-DB`.
- **Security Implications:** Prevents rounding-induced over-sizing or margin miscalculation.
- **Performance Constraints:** `< 1 ms` conversion overhead.
- **Acceptance Criteria:** Precision unit tests across `0.1`, `1.0`, `100` increments pass with zero rounding drift.
- **Verification Method:** Unit tests (`TC-DB-002`, `TC-RSK-003`).
- **Related Contracts / Components:** `04-DATABASE/Data-Dictionary.md`, `COMP-DB`.

### NFR-004 — Capital.com Rate-Limit & Execution Throttle Compliance
- **Requirement ID:** `NFR-004` | **Category:** Reliability / Integration (`IMPLEMENTED`) | **Priority:** CRITICAL | **Source:** `PO-001` | **Subsystem:** `COMP-BROKER`
- **Preconditions:** Outbound REST queue active.
- **Inputs:** Concurrent REST reads (`GET`) and order creations (`POST` / `DELETE`).
- **Processing Rules:** Sliding-window limiter enforces `<= 10 req/s` across all Capital.com REST calls; serialized FIFO `orderQueue` enforces `>= 120 ms` between order-mutating calls (respecting Capital.com's 1 order / 0.1s limit) and tracks Demo hourly count (`1,000/hr` ceiling).
- **Expected Outputs:** Throttled outbound requests without HTTP `429` bursts.
- **Failure Conditions:** HTTP `429` triggers exponential backoff + `BROKER_RATE_LIMITED` audit warning.
- **Dependencies:** `COMP-BROKER`.
- **Security Implications:** Prevents broker IP/session throttling during volatility spikes or Level 4 emergency liquidation.
- **Performance Constraints:** Max sustained throughput `<= 10 req/s` REST, `<= 8.3 orders/s`.
- **Acceptance Criteria:** Burst of 20 concurrent calls spaces execution strictly within limits.
- **Verification Method:** Rate-limiter unit test (`TC-INT-006`).
- **Related Contracts / Components:** `COMP-BROKER`.

### NFR-005 — Broker Session Keepalive & Stale Connection Recovery
- **Requirement ID:** `NFR-005` | **Category:** Reliability (`IMPLEMENTED` 8-min ping; `SPECIFIED` WS exponential backoff) | **Priority:** HIGH | **Source:** `PO-001` | **Subsystem:** `COMP-BROKER`
- **Preconditions:** Active Capital.com session.
- **Inputs:** Session timer (`480,000 ms`) & WS close/error events.
- **Processing Rules:** Issue `GET /api/v1/ping` and WS `ping` every 8 minutes (prior to Capital.com 10-minute inactivity timeout). On WS disconnect while REST session valid, perform exponential backoff reconnect (`1s, 2s, 4s, 8s, max 30s`) and resubscribe active `<= 40` Epics; mark quotes `stale: true` if age > `maxDataAgeMs`.
- **Expected Outputs:** Continuous active session across idle periods and bounded recovery on transient drops.
- **Failure Conditions:** Expired `CST`/`X-SECURITY-TOKEN` (HTTP 401) sets `connected = false` and fails closed on orders until re-authenticated.
- **Dependencies:** `COMP-BROKER`, `COMP-MD`.
- **Security Implications:** Avoids half-open zombie stream masquerading as live pricing.
- **Performance Constraints:** Keepalive ping `< 500 ms`.
- **Acceptance Criteria:** Session remains valid past 12 minutes of idle time; WS drop flags quotes stale and reconnects.
- **Verification Method:** `TC-INT-007`.
- **Related Contracts / Components:** `COMP-BROKER`, `COMP-MD`.

### NFR-006 — Fail-Closed Safety Invariant
- **Requirement ID:** `NFR-006` | **Category:** Financial Safety (`IMPLEMENTED`) | **Priority:** CRITICAL | **Source:** `ADR-008` | **Subsystem:** `COMP-RISK`, `COMP-EXEC`
- **Preconditions:** Any trading intent or execution request.
- **Inputs:** Missing quote, stale quote (`ageMs > maxDataAgeMs`), disconnected broker, missing account equity, invalid risk policy, expired authorization, or active Emergency Stop.
- **Processing Rules:** Deny (`REJECTED` / `403 EXECUTION_BLOCKED`) whenever any required safety invariant cannot be positively verified.
- **Expected Outputs:** Zero broker order submissions under degraded telemetry.
- **Failure Conditions:** Any bypass under missing data is a P0 blocker.
- **Dependencies:** All core safety modules.
- **Security Implications:** Primary defense against runaway algorithms or partial outage execution.
- **Performance Constraints:** Rejection path `< 10 ms`.
- **Acceptance Criteria:** All negative fault-injection tests block order submission 100% of the time.
- **Verification Method:** `TC-RSK-002..010`.
- **Related Contracts / Components:** `COMP-RISK`, `COMP-EXEC`.

---

## 2. Extended Stage 2 Security Requirements (`SEC-001` to `SEC-006`)

| ID | Title | Priority | Responsible | Core Processing Rule & Constraint | Acceptance Criterion & Verification |
|---|---|---|---|---|---|
| `SEC-001` | Brute-Force Login Rate Limiting | HIGH | `COMP-API`, `COMP-AUTH` | Limit `/api/v1/auth/login` to max 5 failed attempts per IP per 15-minute window (`429 RATE_LIMITED`) + audit log (`SPECIFIED`). | 6th consecutive invalid passcode returns HTTP `429` (`TC-SEC-005`). |
| `SEC-002` | Strict Input Schema Validation (`Zod`) | CRITICAL | `COMP-API` | Validate every REST JSON body, query param, and path ID with Zod strict bounds before handler execution (`IMPLEMENTED`). | Malformed payload returns `400 VALIDATION_ERROR` (`TC-API-002`). |
| `SEC-003` | Parameterized SQL & No Dynamic SQL Concat | CRITICAL | `COMP-DB` | All SQLite/PostgreSQL queries bind values via positional/named placeholders (`?` / `$1`); zero string interpolation (`IMPLEMENTED`). | SQLi payloads treated strictly as literal data (`TC-SEC-006`). |
| `SEC-004` | Path-Traversal Confinement | HIGH | `COMP-DOCS` | Normalize with `path.resolve`, reject if outside `DOCS_ROOT + path.sep` (`IMPLEMENTED`). | `../server.ts` returns `404` (`TC-SEC-006`). |
| `SEC-005` | XSS-Safe SVG & Markdown Rendering | HIGH | `COMP-UI` | Zero `dangerouslySetInnerHTML`; Mermaid SVG parsed via `DOMParser('image/svg+xml')` (`IMPLEMENTED`). | Script injection in Markdown renders inertly (`TC-SEC-007`). |
| `SEC-006` | Two-Factor / Re-Auth Gate for Live Activation | CRITICAL | `COMP-AUTH`, `COMP-RISK` | Live activation requires owner session + exact phrase `AUTHORIZE LIVE CAPITAL` (`IMPLEMENTED`); production target adds TOTP MFA verification (`SPECIFIED` G9). | Unauthorized caller cannot toggle `allow_live_execution` (`TC-SEC-004`). |

---

## 3. Extended Financial Safety & Risk Requirements (`RSK-REQ-001` to `RSK-REQ-005`)

| ID | Title | Priority | Responsible | Core Processing Rule & Constraint | Acceptance Criterion & Verification |
|---|---|---|---|---|---|
| `RSK-REQ-001` | Instrument-Specific Contract Normalization | CRITICAL | `COMP-RISK`, `COMP-DB` | Load `minimum_size`, `size_increment`, `margin_rate_pct`, `quote_currency`, and `contract_size` per instrument; convert quote-currency risk to account currency when `quoteCurrency !== accountCurrency` (`SPECIFIED` FX conversion extension; same-currency USD `IMPLEMENTED`). | Non-USD account sizing applies live FX rate or fails closed if FX quote missing (`TC-RSK-011`). |
| `RSK-REQ-002` | Mandatory Stop-Loss Enforcement | CRITICAL | `COMP-RISK` | Every manual and automated entry intent must specify a valid directional `stopLoss` respecting broker `minStopDistancePct` (`IMPLEMENTED` direction; `minStopDistancePct` check `SPECIFIED`). | Zero-SL or wrong-side SL rejected (`TC-RSK-004`). |
| `RSK-REQ-003` | Aggregate Portfolio & Instrument Exposure Cap | HIGH | `COMP-RISK` | Sum notional exposure per `epic` (`<= maxInstrumentExposurePct` of equity) and total account drawdown (`<= maxDrawdownPct` from peak equity) (`SPECIFIED` full drawdown tracking; daily loss `IMPLEMENTED`). | Exceeding `maxInstrumentExposurePct` returns `REJECTED` (`TC-RSK-012`). |
| `RSK-REQ-004` | Consecutive-Loss Circuit Breaker | MEDIUM | `COMP-RISK`, `COMP-ORCH` | Automatically escalate Emergency Stop to Level 1 if `N` consecutive realized losses occur within 24h (`SPECIFIED` Milestone M6). | 3 consecutive losses pause auto-strategies & emit `CRITICAL` alert (`TC-RSK-013`). |
| `RSK-REQ-005` | Volatility & Market-Session Guard | HIGH | `COMP-RISK`, `COMP-MD` | Block automated entries during `CLOSED`/`EDITS_ONLY` market status (`IMPLEMENTED`) or abnormal ATR spike `> 3x` rolling baseline (`SPECIFIED`). | `EDITS_ONLY` instrument returns `REJECTED` (`TC-RSK-008`). |

---

## 4. Extended Integration & Operational Requirements (`INT-REQ-*`, `OPS-REQ-*`)

| ID | Title | Priority | Responsible | Core Processing Rule & Constraint | Acceptance Criterion & Verification |
|---|---|---|---|---|---|
| `INT-REQ-001` | Normalized Broker Error Mapping | HIGH | `COMP-BROKER` | Map Capital.com `errorCode` payloads into canonical `BrokerErrorCode` enum (`AUTH_FAILED`, `RATE_LIMITED`, `MARKET_CLOSED`, `INSUFFICIENT_FUNDS`, `INVALID_STOP`, `TIMEOUT_AMBIGUOUS`, `UNKNOWN`) (`SPECIFIED` extension on `capitalFetch`). | Every broker failure maps deterministically without leaking raw headers (`TC-INT-008`). |
| `INT-REQ-002` | Broker-Independent `IBrokerAdapter` Interface | HIGH | `COMP-BROKER` | All domain services (`COMP-RISK`, `COMP-EXEC`, `COMP-MD`, `COMP-RECON`) depend exclusively on `IBrokerAdapter` contract, isolating Capital.com wire DTOs (`SPECIFIED` formal interface refactor). | Mock adapter implements `IBrokerAdapter` cleanly for offline CI testing (`TC-CNT-001`). |
| `INT-REQ-003` | Historical Bar Gap & Duplicate Handling | HIGH | `COMP-MD` | Deduplicate candles by `(epic, timeframe, timestamp)`, discard non-monotonic/NaN bars, and mark gaps before indicator pass (`SPECIFIED`). | Duplicate/out-of-order candle payloads yield clean monotonic array (`TC-MD-003`). |
| `OPS-REQ-001` | Structured JSON Logging & Correlation IDs | HIGH | `COMP-OBS`, `COMP-API` | Attach UUID `correlationId` to every HTTP request, risk check, order, and audit record; emit structured JSON logs free of secrets (`IMPLEMENTED` audit correlation; HTTP middleware `SPECIFIED`). | End-to-end trace queryable by single `correlationId` (`TC-OPS-001`). |
| `OPS-REQ-002` | Health & Readiness Probes | HIGH | `COMP-API`, `COMP-OBS` | Expose `/api/v1/system/health` returning DB connectivity, active environment, and broker session state without exposing secrets (`IMPLEMENTED`). | Returns `200 OK` within `< 50 ms` (`TC-OPS-002`). |
| `OPS-REQ-003` | Backup & Recovery RPO/RTO | HIGH | `COMP-DB`, `COMP-OPS` | Daily encrypted backup (`sqlite3 .backup` / `pg_dump`) with tested restore runbook (`RPO <= 24h`, `RTO <= 30m` for Demo/Prod) (`SPECIFIED`). | Restore drill reproduces exact `orders`, `positions`, and `audit_events` counts (`TC-OPS-003`). |
| `OPS-REQ-004` | Startup Recovery & Unresolved Order Sweep | CRITICAL | `COMP-EXEC`, `COMP-RECON` | On server boot, inspect `orders WHERE status IN ('SUBMISSION_PENDING','SUBMISSION_UNKNOWN','RECONCILING')` and force immediate reconciliation or `MANUAL_REVIEW` flag (`SPECIFIED`). | Restarting server with stuck `SUBMISSION_UNKNOWN` order flags operator alert cleanly (`TC-ORD-006`). |
