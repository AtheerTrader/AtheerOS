# ATHEER Trading Pro — Independent Engineering Audit Report

## 1. Document Control and Revision History

| Field | Value |
|---|---|
| **Document ID** | `ATP-AUD-IND-001` |
| **Document Title** | Independent Engineering Audit Report — ATHEER Trading Pro |
| **Project Name** | ATHEER Trading Pro |
| **Version** | `1.0.0` |
| **Status** | `PENDING_OWNER_APPROVAL` |
| **Classification** | `CONFIDENTIAL — INTERNAL ENGINEERING & OWNER GOVERNANCE` |
| **Authoring Role** | Principal Software Architect, Independent Engineering Auditor, Quantitative Systems Architect & Application Security Engineer |
| **Creation Date** | `2026-11-30` |
| **Last Updated Date** | `2026-11-30` |
| **Repository URL** | `https://github.com/AtheerTrader/AtheerOS` |
| **Reviewed Branch** | `main` |
| **Historical Audit Baseline Commit SHA** | `9ecaf20c0ae70001e2a87de8595d99c39b1a1462` (`docs: align engineering baseline to stage 3 readiness`) |
| **Current Repository State Commit SHA** | `9ecaf20c0ae70001e2a87de8595d99c39b1a1462` (No commits pushed beyond historical baseline as of `2026-11-30`) |
| **Related Documents** | `ATP-GAP-REG-001` (`ATP-IMPLEMENTATION-GAP-REGISTER.md`), `ATP-REC-PLAN-001` (`ATP-ENGINEERING-RECOVERY-AND-CONTINUITY-PLAN.md`), `ATHEER-ENGINEERING-DOCUMENTATION/MASTER-ENGINEERING-BASELINE.md` (`ATP-BLN-001`), `ATHEER-ENGINEERING-DOCUMENTATION/15-APPROVAL-AND-READINESS/Engineering-Readiness-Review.md` (`ATP-ERR-001`), `ATHEER-ENGINEERING-DOCUMENTATION/15-APPROVAL-AND-READINESS/Approved-Baseline-Manifest.md` (`ATP-MANIFEST-001`) |
| **Approval Authority** | Project Owner (`OWNER_DECISION_REQUIRED`) |

### Revision History

| Version | Date | Author | Status | Summary of Changes |
|---|---|---|---|---|
| `1.0.0` | `2026-11-30` | Independent Engineering Audit Lead | `PENDING_OWNER_APPROVAL` | Initial independent technical audit of `AtheerTrader/AtheerOS` (`main` @ `9ecaf20c0ae70001e2a87de8595d99c39b1a1462`), empirically verifying all 108 source/documentation files, build/lint checks, database DDL, and Stage 3 baseline claims. |

### Formal Owner Review & Approval Record (`OWNER_DECISION_REQUIRED`)

> **Governance Notice:** In accordance with Section 20 governance rules, this document carries status `PENDING_OWNER_APPROVAL` until reviewed and signed by the Project Owner. No automated signature or assumed acceptance is recorded.

| Approval Field | Recorded Value |
|---|---|
| **Owner Decision** | `PENDING` (`APPROVE` / `APPROVE WITH CONDITIONS` / `REJECT`) |
| **Approval Scope** | Independent Engineering Audit Baseline (`ATP-AUD-IND-001` v1.0.0) |
| **Approved Version** | `PENDING` |
| **Approval Date** | `PENDING` |
| **Conditions or Reservations** | `OWNER_DECISION_REQUIRED` |
| **Owner Signature / Recorded Authorization** | `PENDING_OWNER_SIGNATURE` |

---

## 2. Executive Engineering Assessment

**ATHEER Trading Pro** has established a clean, modular, strongly typed **V1 Web-Based Modular Monolith** (`server.ts`, `src/server/*`, `src/components/*`) paired with an unusually detailed **75-file Stage 1–3 engineering documentation baseline** (`ATHEER-ENGINEERING-DOCUMENTATION/`). Empirical verification at commit `9ecaf20c0ae70001e2a87de8595d99c39b1a1462` confirms that TypeScript static checking (`npm run lint`), Vite production bundling (`npm run build`), client-bundle secret scanning, SQLite WAL Migration `001` dry-run execution, and SHA-256 baseline manifest validation (`74/74` audited files matching) all succeed without error.

However, an evidence-based separation between **what is documented/specified** and **what is implemented/verified in executing software** reveals that **ATHEER Trading Pro is NOT ready for unattended Demo automation, Production deployment, or Live Capital execution**:

1. **Zero Automated Verification (`AUD-003`)**: There are `0` automated test files (`*.test.*` / `*.spec.*`), `0` test runner dependencies, and `0` CI workflow files (`.github/workflows/*.yml`). Of the `68` test cases specified in `Test-Cases.md`, `63` (`92.6%`) are `NOT YET EXECUTED`, `2` are `PARTIALLY VERIFIED`, and `3` have only manual build/smoke notes.
2. **Open P0 Financial Safety Deficiencies (`AUD-001`, `AUD-002`, `AUD-006`, `AUD-013`)**: Although Stage 3 documentation (`ATP-RSK-001 v2.1.0`) remediated specifications for `GAP-001`, `GAP-002`, and `GAP-003`, **none of those code fixes exist yet** in `src/server/riskEngine.ts` or `src/server/executionGateway.ts`. Specifically: `FX_{q->a} = 1.0` is still silently assumed (`AUD-001`); `SUBMISSION_UNKNOWN`, `RECONCILING`, and `*_UNKNOWN` states do not block duplicate exposure (`AUD-002`); `maxDrawdownPct`, `maxInstrumentExposurePct`, `minStopDistancePct`, and `sizeIncrement` divisibility are unenforced (`AUD-006`); and `dailyLossPct` resets to `0` upon intraday realized loss settlement (`AUD-006`).
3. **Missing Core Runtime Subsystems (`AUD-007`, `AUD-008`, `AUD-009`, `AUD-010`, `AUD-011`)**: `StrategyOrchestrator` (`COMP-ORCH`) does not exist in code (enabled `AUTO_DEMO` strategies never run); position `modify`/`close` routes bypass `executionGateway` OMS tracking; Emergency Stop L3 (working-order cancellation) and L5 (transport shutdown) are incomplete; `CapitalComAdapter` lacks WebSocket auto-reconnect, `fetch` timeouts, `POST /session` `1 req/s` limiting, and `IBrokerAdapter`/`MockBrokerAdapter` abstraction; and `db.ts` creates only `13` of the `20` Migration `001` tables with `0` custom indexes.
4. **Live Capital.com Broker Integration & Production Hardening Unverified (`AUD-004`, `AUD-005`, `AUD-012`, `AUD-014`, `AUD-017`)**: Live Capital.com Demo trading (`ATP-DEMO-001`, Gate `G8`) has **NOT been executed** due to absent Demo credentials (`ASM-02`). Production authentication lacks login rate limiting, TOTP MFA for Live authorization, server-side token revocation, fail-fast production session secrets, PostgreSQL 16 runtime drivers, and structured observability.
5. **Baseline Status Contradictions (`AUD-015`, `AUD-020`)**: `Project-Vision.md:62` erroneously marks Gate `G7` (`Implementation Acceptance`) as `IMPLEMENTED (Foundation & Demo Core)`, directly contradicting `Engineering-Readiness-Review.md:89` (`IN PROGRESS`) and empirical reality.

**Overall Audit Verdict:** **FOUNDATION VIABLE — REQUIRES TARGETED HARDENING, AUTOMATED VERIFICATION, AND DEMO ACCEPTANCE BEFORE PRODUCTION OR LIVE AUTHORIZATION (`CONDITIONAL_HOLD`).**

---

## 3. Audit Scope and Objectives

### 3.1 In-Scope Artifacts and Subsystems

- **Repository Metadata & Git History**: Branch `main`, commit `9ecaf20c0ae70001e2a87de8595d99c39b1a1462` and preceding commits (`7f195a89`, `fec92c1a`, `5a526e92`) retrieved from `https://api.github.com/repos/AtheerTrader/AtheerOS`.
- **Backend Application (`server.ts`, `src/server/*`)**: `server.ts` (980 lines), `auth.ts` (151 lines), `db.ts` (567 lines), `capitalAdapter.ts` (841 lines), `riskEngine.ts` (405 lines), `executionGateway.ts` (367 lines), `quantEngine.ts` (598 lines), `aiService.ts` (179 lines), `docsService.ts` (63 lines), `types.ts` (176 lines).
- **Frontend Application (`src/App.tsx`, `src/lib/*`, `src/types/*`, `src/components/*`)**: All 10 UI components, WebSocket hookup, API client, and TypeScript contracts.
- **Engineering Baseline (`ATHEER-ENGINEERING-DOCUMENTATION/`)**: All 75 Markdown, SQL, YAML, and JSON Schema files across `00-FOUNDATION` through `16-REGISTERS`.
- **Runtime Configuration & Build Tooling**: `package.json`, `tsconfig.json`, `vite.config.ts`, `.env.example`, `index.html`, `metadata.json`.

### 3.2 Out-of-Scope / Non-Executed Boundaries

- **No Live Broker API Calls**: Capital.com Demo (`demo-api-capital.backend-capital.com`) and Live (`api-capital.backend-capital.com`) endpoints were **NOT executed** (no broker credentials present in runtime environment; Live trading strictly prohibited by governance).
- **No Native macOS Artifacts**: Frozen historical macOS materials were excluded as non-binding per Platform Governance §5.
- **No Modification of Audited Files**: Zero edits were made to `ATHEER-ENGINEERING-DOCUMENTATION/`, `server.ts`, `src/*`, or `package.json`.

---

## 4. Repository Identity and Reviewed Commit

| Identity Attribute | Verified Value | Evidence Tag |
|---|---|---|
| **GitHub Repository** | `https://github.com/AtheerTrader/AtheerOS` | `VERIFIED` |
| **Reviewed Branch** | `main` | `VERIFIED` |
| **Historical Audit Baseline SHA** | `9ecaf20c0ae70001e2a87de8595d99c39b1a1462` | `VERIFIED` |
| **Current Repository HEAD SHA** | `9ecaf20c0ae70001e2a87de8595d99c39b1a1462` | `VERIFIED` |
| **Commit Message** | `docs: align engineering baseline to stage 3 readiness` | `VERIFIED` |
| **Recent Commit Lineage** | `7f195a89` -> `fec92c1a` -> `5a526e92` -> `9ecaf20c` | `VERIFIED` |
| **Git Tree Parity vs Workspace** | `108/108` tracked non-`public` files match GitHub `9ecaf20c` blob SHA-1 digests (`0` drifts) | `VERIFIED` |
| **Workspace `.git` Directory** | Absent in `/app/applet` container; verified remotely via GitHub REST API | `VERIFIED` |

---

## 5. Audit Methodology

The audit was executed strictly from the repository source-of-truth hierarchy (Code -> Git Metadata -> Technical Specs -> Test Evidence -> Reports):

1. **GitHub API Integrity Check**: Queried `repos/AtheerTrader/AtheerOS/commits/main` and `git/trees/9ecaf20c0ae70001e2a87de8595d99c39b1a1462?recursive=1`; computed local Git blob SHA-1 (`blob <bytes>\0<content>`) for all 108 files.
2. **Baseline Manifest Check**: Executed Node SHA-256 verification against all `74` file hashes listed in `Approved-Baseline-Manifest.md` (`0` missing, `0` mismatched).
3. **Static Code & Architecture Inspection**: Read every backend and frontend TypeScript file line-by-line, tracing every HTTP route, WebSocket channel, database query, risk rule, execution transition, and UI control.
4. **Build, Type & Secret Hygiene Execution**: Ran `npm run lint` (`tsc --noEmit`), `npm run build` (`vite build`), and a regex scan of `dist/` for `GEMINI_API_KEY`, `CAPITAL_DEMO_*`, `CAPITAL_LIVE_*`, `ATHEER_SESSION_SECRET`, `ATHEER_OWNER_PASSCODE`, and `X-SECURITY-TOKEN`.
5. **SQLite Migration `001` Dry-Run**: Applied `db.ts` `initDatabase()` followed by `04-DATABASE/SQL-Migrations/001_initial_sqlite_and_pg.sql` against an in-memory `node:sqlite` instance to verify schema parity (`20` tables, `13` explicit indexes).
6. **Cross-Document Traceability Check**: Parsed `Test-Cases.md` (`68` unique `TC-*` rows) and compared claims across `Project-Vision.md`, `MASTER-ENGINEERING-BASELINE.md`, `Engineering-Readiness-Review.md`, `Requirements-Traceability-Matrix.md`, and `API-Specification.md`.

---

## 6. Evidence Classification and Confidence Levels

Every claim in this package uses exactly one of the following six tags:

| Tag | Definition | Applied Examples |
|---|---|---|
| `VERIFIED` | Directly confirmed via file inspection, command execution, SHA-1/SHA-256 check, or SQL dry-run | `tsc --noEmit` exit `0`; `riskEngine.ts:254` missing FX lookup; `0` test files |
| `DOCUMENTED` | Explicitly stated in `ATHEER-ENGINEERING-DOCUMENTATION/` | Stage 3 remediation specs for `GAP-001..003` in `ATP-RSK-001` |
| `PARTIALLY VERIFIED` | Partial implementation or static evidence exists, but full end-to-end invariant is unexecuted | `orders` state transitions (`SUBMISSION_UNKNOWN`) exist in code without automated/live tests |
| `UNVERIFIED` | Required live/runtime proof could not be executed in the audit environment | Capital.com REST/WS live Demo execution (`ATP-DEMO-001`), Gemini API live latency (`gemini-4-hydrogen`) |
| `INFERRED` | Engineering conclusion derived from verified code paths and specs | `dailyLossPct` resets after closing losing positions because `balance` drops to match `equity` |
| `RECOMMENDED` | Proposed engineering correction or hardening measure (`WP-00..WP-09`) | Adopting `decimal.js` or fixed-point integer micro-units in `riskEngine.ts` |

---

## 7. Project Architecture Assessment

### Truth vs. Claim Architectural Map

```mermaid
flowchart TB
    subgraph Implemented["VERIFIED IMPLEMENTED V1 CORE (server.ts + src/server/*)"]
        AUTH["auth.ts: scrypt + HMAC 12h<br/>(No MFA, No Rate Limit, No Revocation)"]
        DB["db.ts: SQLite WAL 13 Tables, 0 Indexes<br/>(Missing 7 Migration 001 Event Tables)"]
        CAP["capitalAdapter.ts: REST/WS Client<br/>(No IBrokerAdapter, No WS Reconnect, No Fetch Timeout)"]
        RISK["riskEngine.ts: 9-Layer Check<br/>(Missing FX, Unresolved Exposure, Drawdown, Step Check)"]
        EXEC["executionGateway.ts: Idempotent Market/Limit/Stop<br/>(Modify/Close Bypass Gateway; No E-Stop L3/L5)"]
        QNT["quantEngine.ts: Indicators + Backtester<br/>(MACD Warm-Up Bias; No Live Loop)"]
        AI["aiService.ts: Server-Side @google/genai<br/>(advisoryOnly=true; dailyLossPct Hardcoded 0)"]
    end

    subgraph SpecifiedOnly["DOCUMENTED ONLY — NOT YET IN CODE"]
        ORCH["COMP-ORCH: Closed-Bar StrategyOrchestrator"]
        MOCK["MockBrokerAdapter & IBrokerAdapter"]
        EV["7 Extension Tables + 13 Indexes + PG16 Driver"]
        SEC["TOTP MFA + Login Rate Limit + Revocation + Headers"]
        OBS["JSON Correlation Logs + Metrics + DB Health Probe"]
        TESTS["68 Automated TC-* Tests + CI/CD Workflows"]
    end

    UI["React 19 Workstation (8 Tabs Implemented; SCR-015..017 Missing)"] --> AUTH
    AUTH --> RISK
    RISK --> EXEC
    EXEC --> CAP
    QNT -.->|"Missing Runtime Wiring"| ORCH
    ORCH -.->|"Should Route Through"| RISK
    EXEC -.->|"Missing Writers"| EV
```

- **Assessment (`VERIFIED`)**: The **Modular Monolith** architecture (`ADR-001`) is sound, clean, and well-suited to ATHEER's private single-owner deployment model. Domain files under `src/server/` enforce clean separation between authentication, database access, broker communication, quantitative math, AI advisory analysis, deterministic risk evaluation, and execution. Recommending microservices at this stage would add network serialization latency, distributed transaction complexity, and operational overhead without justification.

---

## 8. Technical Stack Assessment

| Technology | Role in Repo | Verification Status | Suitability Verdict |
|---|---|---|---|
| **React `^19.0.1`** | SPA UI (`src/components/*`) | `VERIFIED` (`vite build` exit 0) | **Suitable.** Retain. |
| **TypeScript `^7.0.2` / `~5.8.2` notes** | Static typing (`tsc --noEmit`) | `VERIFIED` (exit 0; note `package.json` uses `typescript: ^7.0.2` beta/pre-release line in workspace manifest) | **Suitable**, though verify CI stability on TypeScript major version (`RECOMMENDED`). |
| **Vite `^8.3.0`** | Dev middleware & bundler | `VERIFIED` (3.04s build; chunk >1.5MB due to eager `mermaid`) | **Suitable.** Add dynamic `import('mermaid')` (`GAP-021`). |
| **Tailwind CSS `^4.3.3`** | UI styling (`@tailwindcss/vite`) | `VERIFIED` | **Suitable.** Retain. |
| **Node.js `node:sqlite` + Express `^4.21.2`** | Single-process runtime, `DatabaseSync`, HTTP API | `VERIFIED` | **Suitable for V1 Demo/Single-Node.** PostgreSQL `pg` driver still required for `G9` (`GAP-014`). |
| **WebSocket (`ws ^8.19.0`)** | Capital.com WS client & `/ws/stream` server | `VERIFIED` | **Suitable.** Needs reconnect/backoff (`GAP-007`) and header/ticket auth (`GAP-013`). |
| **Zod `^4.3.6`** | Payload schema validation | `VERIFIED` | **Suitable.** Missing on `POST /api/v1/broker/time` (`GAP-015`). |
| **Lightweight Charts `^5.1.0`** | Candlestick + SMA/EMA/BB charting | `VERIFIED` (`CandlestickChart.tsx`) | **Suitable.** Retain. |
| **`@google/genai ^2.4.0`** | Server-side advisory AI (`aiService.ts`) | `PARTIALLY VERIFIED` (compiles; `gemini-4-hydrogen` live call unexecuted) | **Suitable.** Isolate via configurable model env var & mock contract tests (`GAP-018`). |
| **`mermaid ^11.14.0`** | Docs diagram rendering | `VERIFIED` (`DocsRepositoryView.tsx`) | **Suitable**, but causes 1.5MB bundle warning (`GAP-021`). |

---

## 9. Documentation Quality and Completeness

- **Volume & Structural Completeness (`VERIFIED`)**: `75` files in `ATHEER-ENGINEERING-DOCUMENTATION/` (`74` audited in `Approved-Baseline-Manifest.md` with `0` hash mismatches plus the manifest itself). Covers PRD, SRS, SAD, DB design, SQL Migration `001`, OpenAPI `3.1.0` (`27` paths), Risk formulas, OMS/Position specs, Threat Model, QA strategy, Monitoring, Backup/Recovery, and Stage 3 Readiness package.
- **Critical Weakness (`VERIFIED`)**: Documentation maturity far exceeds implementation and verification maturity, creating "paper readiness" illusions:
  - `Project-Vision.md:62` states Gate `G7` is `IMPLEMENTED (Foundation & Demo Core)`, directly contradicting `Engineering-Readiness-Review.md:89` (`IN PROGRESS`) and `Test-Cases.md` (`0` automated tests executed).
  - `Test-Cases.md:20` claims `"all 66 unique TC-* IDs"` in its Change History while the actual document tables contain `68` unique rows (`15 + 22 + 16 + 15`).
  - `Approved-Baseline-Manifest.md:26` lists `Baseline Commit / Revision: N/A (no .git repository initialized in workspace)` even though commit `9ecaf20c` now anchors the repository on GitHub.

---

## 10. Requirements and Traceability Assessment

Inspecting `ATHEER-ENGINEERING-DOCUMENTATION/02-REQUIREMENTS/Requirements-Traceability-Matrix.md` (`ATP-RTM-001`) against actual code reveals premature `IMPLEMENTED` classifications:

| Requirement ID | RTM Claimed Status | Audited Reality at `9ecaf20c` | Audit Finding |
|---|---|---|---|
| `FR-008` (Pre-trade Risk Gate) | `IMPLEMENTED` | **PARTIAL** — FX (`GAP-001`), unresolved exposure (`GAP-002`), drawdown/exposure/minStop/step (`GAP-003`) missing | `AUD-001`, `AUD-002`, `AUD-006` |
| `FR-009` (Unified Execution) | `IMPLEMENTED` | **PARTIAL** — Market/Limit/Stop entry uses gateway; `modify`/`close` bypass gateway | `AUD-008` |
| `FR-010` (Strategy Engine) | `IMPLEMENTED` | **PARTIAL** — Indicators/backtest exist; `COMP-ORCH` auto loop absent | `AUD-007` |
| `FR-011` (Position Mgmt) | `IMPLEMENTED` | **PARTIAL** — `position_events` missing; `modify` UI absent | `AUD-008`, `AUD-018` |
| `FR-012` (Reconciliation) | `IMPLEMENTED` | **PARTIAL** — `reconciliation_records` missing; no `*_UNKNOWN` or boot sweep | `AUD-002`, `AUD-011`, `AUD-016` |
| `FR-013` (Emergency Stop) | `IMPLEMENTED` | **PARTIAL** — L0/1/2/4 implemented; L3 working-order cancel & L5 disconnect missing | `AUD-009` |
| `RSK-REQ-001..005` | `SPECIFIED` / `IMPLEMENTED` | **PARTIAL / OPEN** — Consecutive-loss breaker & volatility/FX/exposure caps not coded | `AUD-001`, `AUD-006`, `AUD-007` |
| `INT-REQ-001..003` | `IMPLEMENTED` / `SPECIFIED` | **PARTIAL** — `1 req/s` session limiter, WS backoff, candle dedupe missing | `AUD-007`, `AUD-010` |
| `NFR-001` (`<50ms` Risk p95) | `IMPLEMENTED` | **UNVERIFIED** — No latency benchmark test executed | `AUD-003` |
| `SEC-001, SEC-006` | `SPECIFIED (G9)` | **NOT IMPLEMENTED** — Login rate limit & TOTP MFA absent | `AUD-004` |

---

## 11. Application Architecture Assessment

- **Frontend/Backend Boundary (`VERIFIED`)**: `src/lib/api.ts` forwards all REST calls to `/api/v1/*` with `Authorization: Bearer <token>`, and `vite.config.ts` bundles SPA assets cleanly with zero `src/server/*` imports leaking into client bundles (verified by `dist/` grep scan).
- **API Contracts vs. Server Implementation (`VERIFIED`)**:
  - `server.ts` implements `25` REST routes + `/ws/stream` + `/api/v1/system/health`.
  - `OpenAPI.yaml` (`v2.1.0`) specifies `27` API contracts including `API-024` (`/notifications`, `/notifications/{id}/read`) and `API-027` (`/reports/performance`), neither of which exists in `server.ts` (`AUD-018`).
  - `server.ts:273-274` (`POST /api/v1/broker/time`) bypasses Zod validation (`req.body?.environment === 'LIVE' ? 'LIVE' : 'DEMO'`), violating uniform boundary validation (`AUD-014`).
  - `API-Specification.md:43` claims `POST /api/v1/auth/login` is `IMPLEMENTED` with `5 fail/15m (SEC-001)` rate limiting, which is absent in `server.ts:93-125` (`AUD-004`, `AUD-015`).

---

## 12. Market Data Architecture Assessment

- **Implemented (`VERIFIED`)**: `capitalAdapter.ts:418-495` parses Capital.com WS `quote` frames (`bid`, `ofr`, `timestamp`), ignores non-positive/non-finite bids, computes `mid`, `spread`, and `spreadPct`, caches in `latestQuotes` `Map`, enforces `MAX_WS_SUBSCRIPTIONS = 40` (`db.ts` query `LIMIT 40` + slice in `updateSubscriptions`), and broadcasts to browser clients via `/ws/stream`.
- **Deficiencies (`VERIFIED`)**:
  1. **No WebSocket Reconnect or Stale-Marking (`AUD-010`)**: On WS `close` or `error` (`capitalAdapter.ts:487-494`), `wsConnected` becomes `false` with **no reconnect timer, no exponential backoff, and no stale update**. While `riskEngine.ts:165` checks `receivedAt` age (`maxDataAgeMs`), `latestQuotes` entries retain `stale: false`, misleading UI tickers.
  2. **No Crossed-Quote Guard (`AUD-010`)**: `capitalAdapter.ts:457-460` sets `spread = Math.max(0, ask - bid)` instead of dropping crossed quotes where `ask < bid` (`ATP-MD-001` requires drop + audit).
  3. **No `market_candles` Persistence or Bar Deduplication (`AUD-007`, `AUD-011`)**: Historical candles fetched via `getHistoricalPrices` are returned ephemerally and never persisted to `market_candles` or deduplicated on `(epic, resolution, timestamp_utc)`.

---

## 13. Capital.com Integration Assessment

- **Implemented (`VERIFIED`)**: `capitalAdapter.ts` implements RSA-PKCS1 password encryption (`encryptCapitalPassword`), `CST`/`X-SECURITY-TOKEN` session headers, `8-minute` REST `/api/v1/ping` + WS `ping` keepalive (`PING_INTERVAL_MS`), `10 RPS` sliding window (`MAX_REST_RPS`), `120ms` serialized `orderQueue`, `1,000/hr` Demo order counter visibility, account sync, market search, historical prices, positions, working orders, order creation, `/confirms/{dealReference}`, position modify, and position close.
- **Deficiencies (`VERIFIED` / `UNVERIFIED`)**:
  1. **Missing `IBrokerAdapter` & `MockBrokerAdapter` (`AUD-010`)**: `CapitalComAdapter` is a concrete singleton directly imported by `server.ts`, `riskEngine.ts`, and `executionGateway.ts`, blocking deterministic CI testing without network mocks.
  2. **Missing `POST /api/v1/session` `1 req/s` Limiter (`AUD-010`)**: `enforceRateLimit()` enforces only `10 req/s`, violating Capital.com's documented `1 req/s` session creation rule (`GAP-006`).
  3. **No HTTP Timeout, `401` Session Invalidation, or `429` Backoff (`AUD-010`)**: `capitalFetch()` (`lines 149-188`) invokes `fetch()` without `AbortSignal.timeout`, never clears `this.session` on `401`, and throws immediately on `429`.
  4. **Missing Working-Order Cancel/Modify Methods (`AUD-009`)**: `getWorkingOrders()` exists (`capitalAdapter.ts:624`), but no `cancelWorkingOrder()` or `modifyWorkingOrder()` method exists.
  5. **Demo/Live Credentials Never Executed (`AUD-005`, `UNVERIFIED`)**: All live Capital.com payloads, field names (`dealId` vs `dealReference` confirm structure, `stopLevel`/`profitLevel` precision), and WebSocket frame stability remain `UNVERIFIED` against the live broker sandbox.

---

## 14. Quantitative and Strategy Engine Assessment

- **Implemented (`VERIFIED`)**: `src/server/quantEngine.ts` implements SMA, EMA, RSI (Wilder), ATR (Wilder), Bollinger Bands, MACD, ADX, Market Regime Classifier (`TRENDING_UP`, `TRENDING_DOWN`, `RANGING`, `HIGH_VOLATILITY`), 3 strategy evaluators (`trend_following`, `breakout_volatility`, `mean_reversion`), deterministic seeded PRNG `generateBenchmarkBacktestCandles()`, and `runHistoricalBacktest()` with zero-look-ahead bar-by-bar simulation (`entry at bar i+1 open`).
- **Deficiencies (`VERIFIED`)**:
  1. **No Live Runtime Strategy Orchestrator (`AUD-007`)**: `evaluateStrategyAtBar()` (`quantEngine.ts:256`) is **never called outside `runHistoricalBacktest()`**. Enabling `AUTO_DEMO` in the Strategies view updates `strategies.enabled = 1` in SQLite (`server.ts:733-735`), but **no background runner evaluates closed bars, resolves multi-strategy conflicts to `HOLD`, or submits intents to `riskEngine`**.
  2. **MACD Warm-Up Bias (`AUD-019`)**: In `computeMACD()` (`quantEngine.ts:108-110`), `const validMacd = macdLine.map((v) => v ?? 0);` coerces the `slowPeriod - 1` (`25`) leading `null` bars to `0` before computing the `9`-period EMA signal line, distorting `signalLine` and `histogram` for early bars (`25..33`).
  3. **No Consecutive-Loss Level 1 Circuit Breaker (`AUD-007`)**: `RSK-REQ-004` (3 consecutive losing trades trigger E-Stop Level 1 + strategy pause) has no runtime implementation.

---

## 15. Centralized Risk Management Assessment

`src/server/riskEngine.ts` (`evaluateTradingIntent`) acts as a non-bypassable gate for new entries (`POST /api/v1/risk/evaluate` -> 60-second `risk_assessments` record -> `POST /api/v1/orders/execute`), but contains **three P0 financial safety defects** (`AUD-001`, `AUD-002`, `AUD-006`) plus **floating-point risk** (`AUD-013`):

1. **Silent `FX = 1.0` Currency Mismatch (`AUD-001` / `GAP-001`)**: `riskEngine.ts:254` computes `calculatedRiskAmount = input.requestedSize * stopDistance` and `line 287` computes `estimatedNotional = input.requestedSize * referencePrice` without comparing `accountRow.currency` against `instrument.quote_currency`. Any cross-currency CFD (e.g., `EURUSD` on a `GBP`/`EUR` account, or `USDJPY` on a `USD` account) miscalculates monetary risk and margin by the FX ratio without failing closed (`CURRENCY_MISMATCH_BLOCKED`).
2. **Unresolved Orders & `*_UNKNOWN` Positions Ignored (`AUD-002` / `GAP-002`)**: `riskEngine.ts:309` counts only `status IN ('OPEN', 'OPENING', 'MODIFYING')`, ignoring `'OPENING_UNKNOWN'`, `'MODIFY_UNKNOWN'`, and `'CLOSE_UNKNOWN'`. Neither `riskEngine.ts` nor `executionGateway.ts` checks `orders` for `'SUBMISSION_PENDING'`, `'SUBMITTED'`, `'SUBMISSION_UNKNOWN'`, or `'RECONCILING'` on `(account_id, epic)`.
3. **Five Policy/Spec Rules Missing or Broken (`AUD-006` / `GAP-003`)**:
   - `policy.maxDrawdownPct`: Never read or evaluated; `portfolio_snapshots` peak equity (`E_peak`) does not exist.
   - `policy.maxInstrumentExposurePct`: Never evaluated; `RiskCenterView.tsx` even drops the input field from the rendered policy form (`lines 147-250`) despite keeping it in component state (`line 30`).
   - `instrument.min_stop_distance_pct`: Never validated against `stopDistance / referencePrice * 100`.
   - `instrument.size_increment`: Never validated for step divisibility on `input.requestedSize` (`0.15` passes for `dQ = 0.1`).
   - `dailyLossPct` (`line 326`): Uses `(balance - equity) / balance` rather than a persisted `day_start_balance` / `day_start_equity`. Once losing trades close and `balance` drops to `equity`, `dailyLossPct` resets to `0%`, allowing unlimited intraday realized losses.
4. **Emergency Stop L3/L5 Incomplete (`AUD-009` / `GAP-003`)**: `activateEmergencyStop()` (`executionGateway.ts:323-366`) handles L0/1/2/4 only; Level 3 working-order cancellation and Level 5 full broker transport disconnect are absent.

---

## 16. Order Management and Execution Assessment

- **Implemented (`VERIFIED`)**: `executeApprovedOrder()` (`executionGateway.ts:6-232`) enforces `client_order_id` idempotency, verifies `risk_assessments` existence/`APPROVED`/60s expiry/intent binding, checks E-Stop `< 2` and Live authorization, inserts `SUBMISSION_PENDING`, submits via serialized `capitalAdapter.submitOrder()`, marks `SUBMISSION_UNKNOWN` on network error without auto-retrying, and polls `/confirms/{dealReference}` (`FILLED`/`ACCEPTED`/`REJECTED`/`RECONCILING`).
- **Deficiencies (`VERIFIED`)**:
  1. **Modify & Close Bypass Gateway/OMS (`AUD-008`)**: `server.ts:610-669` calls `capitalAdapter.modifyPosition` and `closePosition` directly without `MODIFYING`/`CLOSING`/`*_UNKNOWN` state records, `/confirms/{dealReference}` verification, or rollback handling.
  2. **No Order/Execution Event Log (`AUD-011`)**: `order_events` and `executions` tables from Migration `001` are absent from `db.ts`; state transitions overwrite `orders.status` in place without immutable transition logs.
  3. **No Concurrency Lock / Atomicity Between Risk & Execution (`AUD-023`)**: `riskEngine.ts` and `executionGateway.ts` do not wrap intent-to-order creation in `BEGIN IMMEDIATE` serialization against simultaneous requests, creating a TOCTOU race window where two concurrent `APPROVED` intents could both pass `maxConcurrentPositions` before either inserts into `orders`/`positions`.

---

## 17. Position Management and Reconciliation Assessment

- **Implemented (`VERIFIED`)**: `reconcilePositions()` (`executionGateway.ts:234-321`) fetches active positions from Capital.com, upserts by `(broker_deal_id, environment)`, marks absent local `OPEN` rows as `CLOSED`, and writes one summary `audit_events` row.
- **Deficiencies (`VERIFIED`)**:
  1. **Forced `'OPEN'` Status Overwrite (`AUD-002`)**: `ON CONFLICT DO UPDATE SET status = 'OPEN'` (`line 257`) unconditionally overwrites status without inspecting pending `CLOSE_UNKNOWN` / `MODIFY_UNKNOWN` / `MANUAL_REVIEW` workflows or writing `position_events` and `reconciliation_records`.
  2. **No Startup Recovery Sweep or Scheduled Reconciliation (`AUD-016`)**: `server.ts` does not scan for orphaned `SUBMISSION_PENDING`, `SUBMISSION_UNKNOWN`, `RECONCILING`, or `*_UNKNOWN` rows on startup (`OPS-REQ-004`) nor run a periodic reconciliation timer.
  3. **Missing SL/TP Modify UI (`AUD-018`)**: `WorkstationView.tsx:687-749` provides a **Close** button (`POST /positions/:dealId/close`) but **zero UI controls** to modify Stop-Loss or Take-Profit (`POST /positions/:dealId/modify` / `SCR-009`).

---

## 18. AI Architecture and Governance Assessment

- **Implemented (`VERIFIED`)**: `src/server/aiService.ts` runs strictly server-side (`@google/genai`), uses `responseSchema` structured JSON output, enforces `advisoryOnly: true` (`line 162`), persists results to `ai_analyses`, and holds zero imports of `executionGateway` or `capitalAdapter` execution methods.
- **Deficiencies (`VERIFIED` / `UNVERIFIED`)**:
  1. **Hardcoded Unverified Model Name (`AUD-021`)**: `aiService.ts:52` hardcodes `const modelName = 'gemini-4-hydrogen';` without environment override (`process.env.GEMINI_MODEL`). Live invocation has **not** been executed in this audit (`UNVERIFIED`).
  2. **Stale Context Parameter (`AUD-007`, `AUD-021`)**: `server.ts:872` passes `dailyLossPct: 0` statically instead of reading actual account loss telemetry, potentially misleading advisory risk warnings during drawdown days.
  3. **No Contract/Isolation Tests (`AUD-003`, `AUD-021`)**: Missing automated test verifying `502 AI_ANALYSIS_FAILED` isolation on malformed JSON or missing `GEMINI_API_KEY`.

---

## 19. Database and Persistence Assessment

- **Implemented (`VERIFIED`)**: `db.ts` initializes `data/atheer.db` with `PRAGMA journal_mode = WAL`, `foreign_keys = ON`, `synchronous = NORMAL`, creating `13` core tables (`owner_auth`, `broker_connections`, `trading_accounts`, `instruments`, `risk_policies`, `trading_intents`, `risk_assessments`, `orders`, `positions`, `strategies`, `ai_analyses`, `audit_events`, `system_settings`) and seeding `default-policy`, Gold/Oil/EURUSD/US500 instruments, and 3 strategies.
- **Deficiencies (`VERIFIED`)**:
  1. **7 Tables & 13 Indexes Missing at Runtime (`AUD-011`)**: `04-DATABASE/SQL-Migrations/001_initial_sqlite_and_pg.sql` defines `20` tables and `13` indexes. An empirical `node:sqlite` dry-run confirmed Migration `001` cleanly upgrades `db.ts` to `20` tables + `13` indexes, proving the DDL is valid — yet `db.ts` never executes it, and no code reads/writes `order_events`, `executions`, `position_events`, `reconciliation_records`, `portfolio_snapshots`, `market_candles`, or `notifications`.
  2. **No PostgreSQL 16 Driver or Repository Layer (`AUD-012`)**: Zero `pg` dependency, zero `DATABASE_URL` routing, and zero migration version table (`schema_migrations`).
  3. **Numeric Storage Inconsistency (`AUD-013`)**: `risk_policies` stores rates as SQLite `REAL` (`db.ts:83-91`), while `orders`/`positions` store `TEXT`; all math runs in JS IEEE-754 `number`.

---

## 20. Application Security Assessment

| Control Domain | Audited State | Evidence & Findings |
|---|---|---|
| **Owner Bootstrap** | `PARTIALLY VERIFIED` | `/api/v1/auth/claim` (`server.ts:73-91`) locks out after first claim or if `ATHEER_OWNER_PASSCODE` is set, **but** allows unauthenticated first-caller takeover if publicly exposed without a bootstrap token (`AUD-014`). |
| **Passcode Storage** | `PARTIALLY VERIFIED` | DB-claimed passcode uses `scrypt` + 16-byte salt + `timingSafeEqual` (`auth.ts:17-26, 45-49`), **but** `ATHEER_OWNER_PASSCODE` env fallback compares raw plaintext lengths first (`auth.ts:69`), leaking length via timing (`AUD-004`). |
| **Session Signing & Lifecycle** | `PARTIALLY VERIFIED` | HMAC-SHA256 `12h` token (`auth.ts:5-125`). **Deficiencies**: ephemeral `randomBytes(32)` fallback if `ATHEER_SESSION_SECRET` unset; **zero server-side revocation (`jti` denylist)** so "Lock Session" (`App.tsx:242`) leaves stolen tokens valid for 12h; WS passes token in URL `?token=` (`server.ts:929`) exposing it in logs (`AUD-004`). |
| **Login Rate Limiting** | `UNIMPLEMENTED` | `server.ts:93-125` allows unlimited brute-force attempts despite `API-Specification.md:43` claiming `5 fail/15m` (`AUD-004`, `AUD-015`). |
| **Live Auth MFA (`SEC-006`)** | `UNIMPLEMENTED` | `POST /api/v1/risk/authorize-live` (`server.ts:456-485`) requires only Bearer token + static phrase `"AUTHORIZE LIVE CAPITAL"`, no TOTP MFA (`AUD-004`). |
| **Input Validation & SQL Safety** | `PARTIALLY VERIFIED` | Parameterized `?` queries used throughout `db.ts`/`server.ts`/`riskEngine.ts` (`0` dynamic SQL concatenation). Zod validates 24/25 routes, **missing** `POST /api/v1/broker/time` (`server.ts:274`) (`AUD-014`). |
| **HTTP Security Headers** | `UNIMPLEMENTED` | No `helmet`, CSP, `X-Frame-Options`, `X-Content-Type-Options`, or `HSTS` middleware (`AUD-014`). |
| **Client Secret Leakage** | `VERIFIED PASS` | `dist/` scan confirmed `0` occurrences of server keys, broker keys, or `X-SECURITY-TOKEN`. |
| **Secrets Management** | `PARTIALLY VERIFIED` | Broker credentials stored in volatile RAM (`capitalAdapter.ts:43`), **but** `disconnect()` retains `this.credentials` in RAM indefinitely (`AUD-022`). |

---

## 21. Testing and Quality Assurance Assessment

- **Verified Checks (`VERIFIED`)**:
  - `npm run lint` (`tsc --noEmit`): **PASSED** (exit `0`).
  - `npm run build` (`vite build`): **PASSED** (exit `0`, 3.04s; chunk-size warning on `1,562.50 kB` main bundle).
  - `node:sqlite` Migration `001` dry-run: **PASSED** (`20` tables, `13` indexes).
  - `dist/` Secret scan: **PASSED** (`0` leaks).
- **Critical QA Deficit (`AUD-003`, `AUD-023`, `VERIFIED`)**:
  - `0` test files (`*.test.ts`, `*.spec.ts`) exist in the repository.
  - `package.json` contains **no `test` script** and **no Vitest/test runner dependency**.
  - Cross-checking `Test-Cases.md` confirms **68** unique `TC-*` rows (`TC-RSK-001..015`, `TC-ORD-001..007`, `TC-OMS-001..002`, `TC-POS-001..004`, `TC-QNT-001..007`, `TC-STRAT-001`, `TC-MD-001..003`, `TC-INT-001..008`, `TC-CNT-001`, `TC-API-001..002`, `TC-AI-001..002`, `TC-UI-001..005`, `TC-ANA-001`, `TC-DB-001..002`, `TC-SEC-001..005`, `TC-AUD-001`, `TC-OPS-001..003`, `TC-PERF-001`, `TC-DEMO-001`). **63 (`92.6%`) are `NOT YET EXECUTED`**, `2` (`TC-DOC-001`, `TC-DB-002`) are `PARTIALLY VERIFIED`, and `3` (`TC-SEC-001..003`) rely on prior manual notes rather than repeatable CI tests.
  - Contract, concurrency (simultaneous order/risk race), and crash-recovery test suites do **not** exist (`AUD-023`).

---

## 22. CI/CD and Engineering Automation Assessment

- **Current State (`VERIFIED`)**: Zero `.github/workflows/*.yml` files, zero pre-commit hooks, and zero automated release/artifact verification scripts exist in the repository (`AUD-003`). Build, type-checking, secret scanning, and database migration checks rely entirely on manual developer invocation.

---

## 23. Deployment and Operational Readiness Assessment

- **Current State (`VERIFIED`)**: Suitable only for **local single-operator development or manual interactive Demo testing**:
  - **Health Probe (`AUD-017`)**: `GET /api/v1/system/health` (`server.ts:55-62`) returns static `{ status: 'OK' }` without executing a live `SELECT 1` DB check or returning HTTP `503` on database failure (contrary to `13-INFRASTRUCTURE/Monitoring.md`).
  - **Logging & Metrics (`AUD-017`)**: `server.ts` uses `console.log`/`console.error` (`lines 972, 977`) with no structured JSON logger, no `X-Correlation-Id` request middleware, and no Prometheus counters/histograms.
  - **Backup & Recovery (`AUD-012`)**: `13-INFRASTRUCTURE/Backup-Recovery.md` specifies `RPO <= 24h` / `RTO <= 30m` PostgreSQL PITR/backup scripts, none of which exist in the repository or have been drilled.

---

## 24. Engineering Governance and Approval Assessment

- **Gate Separation (`VERIFIED`)**: `allow_live_execution = 0` and `live_authorized_by_owner = 0` are correctly enforced by default in `db.ts:260-261` and `riskEngine.ts:65-78`. `Owner-Approval-Record.md` properly remains unfilled pending Gate `G6`.
- **Governance Contradictions (`AUD-015`, `AUD-020`, `VERIFIED`)**:
  1. **`G7` Contradiction**: `Project-Vision.md:62` declares `G7` `IMPLEMENTED (Foundation & Demo Core)` whereas `Engineering-Readiness-Review.md:89` classifies `G7` as `IN PROGRESS (V1 Core IMPLEMENTED; WP-002..006 Pending)` and `MASTER-ENGINEERING-BASELINE.md:34-43` omits a `G7` status table entirely. Because `Implementation-Roadmap.md` §4 requires 100% automated `TC-*` execution for DoD, **`G7` has NOT passed**.
  2. **Test Count Contradiction**: `Test-Cases.md:20` claims `66` unique `TC-*` IDs while its own tables define `68` (matching `MASTER-INDEX.md:79` and `Engineering-Readiness-Review.md:46`).
  3. **Manifest Commit Lag**: `Approved-Baseline-Manifest.md:26` still records `Baseline Commit / Revision: N/A` instead of `9ecaf20c0ae70001e2a87de8595d99c39b1a1462`.

---

## 25. Implementation Readiness Assessment

| Target Stage | Readiness Status | Blocking Factors |
|---|---|---|
| **Local UI / Backtest Sandbox** | `READY` (`VERIFIED`) | `npm run lint` & `vite build` pass; offline benchmark backtesting works |
| **Unattended Demo Automation** | `BLOCKED` (`VERIFIED`) | `AUD-001`, `AUD-002`, `AUD-003`, `AUD-006`, `AUD-007`, `AUD-010`, `AUD-013` |
| **Gate `G8` Live Demo Acceptance** | `BLOCKED` (`VERIFIED`) | Requires `WP-01..WP-04` fixes + Owner Demo Credentials (`ASM-02`) (`AUD-005`) |
| **Gate `G9` Production Deployment** | `BLOCKED` (`VERIFIED`) | Requires `AUD-004`, `AUD-012`, `AUD-014`, `AUD-017`, `AUD-022` |
| **Gate `G10` Live Capital Execution** | `DISABLED / OWNER-GATED` (`VERIFIED`) | Strictly locked behind `G8` + `G9` + Owner `OD-02` limits + TOTP MFA + `"AUTHORIZE LIVE CAPITAL"` |

---

## 26. Critical Findings (`AUD-001` – `AUD-005`)

### `AUD-001` — Silent `FX = 1.0` Currency Conversion Assumption in Risk Engine
- **Finding ID:** `AUD-001`
- **Title:** Risk Engine Silently Assumes 1:1 Currency Conversion (`FX_{q->a} = 1.0`)
- **Severity:** `CRITICAL`
- **Affected Component:** `COMP-RISK` (`src/server/riskEngine.ts`), `ATP-RSK-001`, `ATP-RSK-MATH-001`
- **Evidence Source:** `VERIFIED` (direct source inspection)
- **Repository File Path:** `src/server/riskEngine.ts`
- **Relevant Code Location / Document Section:** `src/server/riskEngine.ts:250-290` (`evaluateTradingIntent`); `ATHEER-ENGINEERING-DOCUMENTATION/08-RISK-ENGINE/Risk-Engine-Specification.md` §4.9
- **Description of Observed Condition:** `riskEngine.ts` never compares `accountRow.currency` with `instrument.quote_currency` (`lines 90-143`). `calculatedRiskAmount` (`line 254`) and `estimatedNotional` (`line 287`) multiply price/distance directly by `input.requestedSize` assuming `FX = 1.0`.
- **Engineering Impact:** Risk budget (`maxRiskPerTradePct`), `recommendedMaxSize`, and `requiredMargin` are mathematically wrong whenever account currency differs from instrument quote currency (e.g., `USDJPY` on `USD` account, or `GOLD` on `EUR`/`GBP` account).
- **Risk Implications:** Catastrophic over-sizing or margin miscalculation (up to `~150x` on `JPY` pairs), violating capital preservation guarantees.
- **Recommended Corrective Action:** Implement live `FX_{q->a}` resolution via subscribed FX pairs (`capitalAdapter.getQuote`) and fail closed with `CURRENCY_MISMATCH_BLOCKED` (`HTTP 403` / `REJECTED`) whenever `quoteCurrency !== accountCurrency` and no fresh (`<= maxDataAgeMs`) FX rate is available (`GAP-001` -> `WP-04`).
- **Verification Method:** Automated Vitest tests (`TC-RSK-011`) asserting exact normalized risk on cross-currency pair with fresh FX quote and deterministic `CURRENCY_MISMATCH_BLOCKED` when FX quote is missing/stale.
- **Related Requirement / ADR:** `RSK-REQ-001`, `NFR-006`, `ADR-008`, `GAP-001`

### `AUD-002` — Unresolved Orders and `*_UNKNOWN` Positions Ignored by Risk & Execution Locks
- **Finding ID:** `AUD-002`
- **Title:** Unresolved Orders (`SUBMISSION_UNKNOWN`, `RECONCILING`) and `*_UNKNOWN` Positions Excluded from Exposure & Duplicate Submission Guards
- **Severity:** `CRITICAL`
- **Affected Component:** `COMP-RISK`, `COMP-EXEC`, `COMP-RECON`
- **Evidence Source:** `VERIFIED` (direct source inspection)
- **Repository File Path:** `src/server/riskEngine.ts`, `src/server/executionGateway.ts`
- **Relevant Code Location / Document Section:** `src/server/riskEngine.ts:307-313`; `src/server/executionGateway.ts:6-101, 245-298`
- **Description of Observed Condition:** `riskEngine.ts:309` queries `positions WHERE status IN ('OPEN', 'OPENING', 'MODIFYING')`, omitting `'OPENING_UNKNOWN'`, `'MODIFY_UNKNOWN'`, and `'CLOSE_UNKNOWN'`. Furthermore, neither `riskEngine.ts` nor `executionGateway.ts` checks `orders` for unresolved `'SUBMISSION_PENDING'`, `'SUBMITTED'`, `'SUBMISSION_UNKNOWN'`, or `'RECONCILING'` entries on `(account_id, epic)`, and `reconcilePositions()` (`line 257`) blindly forces `status = 'OPEN'` on upsert.
- **Engineering Impact:** Network timeout during broker order submission leaves an uncounted order in `SUBMISSION_UNKNOWN`; subsequent strategy cycles or manual clicks can stack duplicate leveraged exposure on the same Epic.
- **Risk Implications:** Silent breach of `maxConcurrentPositions`, double/triple position sizing on network flaps, and orphaned broker exposure.
- **Recommended Corrective Action:** Count `*_UNKNOWN` positions and active/unknown `orders` in `COMP-RISK`, block new intents/executions on `(account_id, epic)` with `UNRESOLVED_ORDER_EXPOSURE` (`409 Conflict`), add startup/periodic reconciliation resolution (`GAP-002` -> `WP-04`, `WP-03`).
- **Verification Method:** Automated tests (`TC-ORD-005`, `TC-ORD-006`, `TC-RSK-009`) simulating broker timeout -> `SUBMISSION_UNKNOWN` -> confirming subsequent entry returns `409 UNRESOLVED_ORDER_EXPOSURE` until reconciled.
- **Related Requirement / ADR:** `FR-008`, `FR-012`, `NFR-006`, `ADR-013`, `GAP-002`

### `AUD-003` — Zero Automated Tests and Zero CI/CD Pipelines (`92.6%` of `TC-*` Unexecuted)
- **Finding ID:** `AUD-003`
- **Title:** Complete Absence of Automated Test Suite, Test Runner, and Continuous Integration Workflows
- **Severity:** `CRITICAL`
- **Affected Component:** Quality Assurance, CI/CD, All Server & Frontend Modules
- **Evidence Source:** `VERIFIED` (`find`, `package.json`, `Test-Cases.md` audit)
- **Repository File Path:** `package.json`, `ATHEER-ENGINEERING-DOCUMENTATION/12-QUALITY-ASSURANCE/Test-Cases.md`
- **Relevant Code Location / Document Section:** `package.json:6-11`; `Test-Cases.md:28-116`
- **Description of Observed Condition:** `package.json` defines no `test` script and no Vitest dependency; `0` test files (`*.test.*` / `*.spec.*`) and `0` `.github/workflows/*.yml` files exist. Out of `68` `TC-*` test specifications, `63` are `NOT YET EXECUTED`.
- **Engineering Impact:** Any code edit can silently regress risk math, idempotency, state transitions, or API validation without automated detection.
- **Risk Implications:** Unverified financial calculations and security controls reaching Demo or Production runtime; invalidates any Gate `G7` completion claim.
- **Recommended Corrective Action:** Install Vitest + Supertest (`WP-01`), create unit, integration, contract, concurrency, and recovery test suites covering all offline `TC-*` vectors, and add `.github/workflows/ci.yml` enforcing `lint`, `build`, `test`, Migration `001`, and `dist/` secret scan (`GAP-009`, `GAP-020`).
- **Verification Method:** Green CI run outputting JUnit/JSON results showing `>= 63` non-live `TC-*` automated assertions passing with `<50ms` Risk p95 benchmark.
- **Related Requirement / ADR:** `NFR-001`, `NFR-003`, `Implementation-Roadmap.md` §4 DoD, `GAP-009`, `GAP-020`

### `AUD-004` — Production Auth, Session Revocation, Rate Limiting, and MFA Deficiencies
- **Finding ID:** `AUD-004`
- **Title:** Absence of Login Rate Limiting, TOTP MFA for Live Authorization, Server-Side Token Revocation, Fail-Fast Session Secret, and Secure WS Auth
- **Severity:** `CRITICAL`
- **Affected Component:** `COMP-AUTH` (`src/server/auth.ts`, `server.ts`, `src/App.tsx`)
- **Evidence Source:** `VERIFIED` (direct source inspection)
- **Repository File Path:** `src/server/auth.ts`, `server.ts`, `src/App.tsx`
- **Relevant Code Location / Document Section:** `src/server/auth.ts:5-149`; `server.ts:93-125, 456-485, 927-933`; `src/App.tsx:242-245`
- **Description of Observed Condition:** (1) `ATHEER_SESSION_SECRET` defaults silently to `crypto.randomBytes(32)` (`auth.ts:5-6`); (2) `POST /api/v1/auth/login` has no rate limiter or lockout despite `API-Specification.md:43`; (3) `ATHEER_OWNER_PASSCODE` env check leaks passcode length via early `if (a.length !== b.length)` (`auth.ts:69`); (4) "Lock Session" (`App.tsx:242`) never revokes the HMAC `jti` on the server; (5) `POST /api/v1/risk/authorize-live` lacks TOTP MFA (`SEC-006`); (6) `/ws/stream?token=` exposes the Bearer token in URL query logs (`server.ts:929`).
- **Engineering Impact:** Vulnerable to online brute-force attacks on exposed endpoints, un-revocable 12h session hijacking, and single-factor Live Trading activation.
- **Risk Implications:** Unauthorized access to broker connectivity and potential unauthorized live trading orders if deployed outside localhost.
- **Recommended Corrective Action:** Enforce fail-fast `ATHEER_SESSION_SECRET` in `NODE_ENV=production`, hash env passcode with scrypt or constant-size HMAC before `timingSafeEqual`, add IP/account login rate limiting (`5 fails/15m`), persist revoked `jti` / active session table (`POST /api/v1/auth/logout`), enforce TOTP MFA (`SEC-006`) on Live actions, and replace WS query token with short-lived one-time WS ticket (`GAP-013` -> `WP-07`).
- **Verification Method:** Security integration tests (`TC-SEC-004`, `TC-SEC-005`) verifying `429` after 5 bad logins, `401` after `/auth/logout`, rejection of invalid/missing TOTP on Live auth, and rejection of reused WS ticket.
- **Related Requirement / ADR:** `SEC-001`, `SEC-002`, `SEC-006`, `TH-001`, `TH-003`, `GAP-013`

### `AUD-005` — Capital.com Demo End-to-End Trading Lifecycle Unverified Against Live Broker
- **Finding ID:** `AUD-005`
- **Title:** Live Capital.com Demo Integration (`ATP-DEMO-001` / Gate `G8`) Has Never Been Executed
- **Severity:** `CRITICAL`
- **Affected Component:** `COMP-BRK`, `COMP-EXEC`, `COMP-RECON`, `ATP-DEMO-001`
- **Evidence Source:** `UNVERIFIED` / `VERIFIED` (diagnostics & Readiness Review confirm `ASM-02` pending)
- **Repository File Path:** `ATHEER-ENGINEERING-DOCUMENTATION/12-QUALITY-ASSURANCE/End-to-End-Demo-Specification.md`, `Engineering-Readiness-Review.md:90`
- **Relevant Code Location / Document Section:** `Engineering-Readiness-Review.md:90`; `src/server/capitalAdapter.ts:217-841`
- **Description of Observed Condition:** Because no Capital.com Demo API key/identifier/password exist in the workspace, zero REST/WebSocket requests against `demo-api-capital.backend-capital.com` or `wss://api-streaming-capital.backend-capital.com/connect` have been executed.
- **Engineering Impact:** Capital.com payload field assumptions (e.g., `/confirms/{dealReference}`, `modifyPosition`, `closePosition`, WS frame timing, `GOLD`/`OIL_CRUDE` epic status) remain unproven against real broker responses.
- **Risk Implications:** Broker contract mismatches could fail silently or throw unexpected errors during live Demo sessions.
- **Recommended Corrective Action:** Complete `WP-01..WP-04`, obtain Owner Demo credentials (`ASM-02`), execute all 33 steps of `ATP-DEMO-001`, and archive redacted request/response verification logs (`GAP-005` -> `WP-05`).
- **Verification Method:** Recorded execution log of `TC-DEMO-001` (`33/33` steps passing on Capital.com Demo) with zero unintended positions left open.
- **Related Requirement / ADR:** `FR-004..012`, `FR-024`, `INT-REQ-001..003`, `GAP-005`

---

## 27. High-Priority Findings (`AUD-006` – `AUD-017`)

### `AUD-006` — Incomplete Risk Policy Rules & Flawed Daily Loss Calculation
- **Finding ID:** `AUD-006`
- **Title:** `maxDrawdownPct`, `maxInstrumentExposurePct`, `minStopDistancePct`, `sizeIncrement` Divisibility Unenforced; `dailyLossPct` Resets on Realized Loss
- **Severity:** `HIGH`
- **Affected Component:** `COMP-RISK`, `SCR-007` (`RiskCenterView.tsx`)
- **Evidence Source:** `VERIFIED`
- **Repository File Path:** `src/server/riskEngine.ts`, `src/components/RiskCenterView.tsx`
- **Relevant Code Location / Document Section:** `src/server/riskEngine.ts:199-243, 257-267, 326`; `src/components/RiskCenterView.tsx:26-36, 147-250`
- **Description of Observed Condition:** `riskEngine.ts` never enforces `maxDrawdownPct` (`E_peak`), `maxInstrumentExposurePct` (notional sum per `epic`), `minStopDistancePct`, or `requestedSize` step divisibility by `sizeIncrement`. `dailyLossPct` (`line 326`) computes `(balance - equity) / balance`, resetting to `0` as soon as realized losing trades settle. `RiskCenterView.tsx` drops `maxInstrumentExposurePct` from rendered `<input>` fields.
- **Engineering Impact:** Traders or future strategies can exceed single-instrument exposure caps, submit invalid fractional increments rejected by broker, ignore portfolio drawdown limits, and continue trading after exceeding daily realized loss caps.
- **Risk Implications:** Severe capital drawdown and daily loss limit circumvention.
- **Recommended Corrective Action:** Persist `portfolio_snapshots` (`E_peak` and `day_start_balance`/`day_start_equity`), implement all 5 missing checks in `riskEngine.ts`, and restore the `maxInstrumentExposurePct` input in `RiskCenterView.tsx` (`GAP-003` -> `WP-04`, `GAP-011` -> `WP-06`).
- **Verification Method:** `TC-RSK-012`, `TC-RSK-014`, `TC-RSK-015` automated test execution plus UI verification.
- **Related Requirement / ADR:** `RSK-REQ-002`, `RSK-REQ-003`, `FR-008`, `GAP-003`

### `AUD-007` — Missing Automated Strategy Orchestrator (`COMP-ORCH`), Bar Dedupe, and Loss Circuit Breaker
- **Finding ID:** `AUD-007`
- **Title:** Automated Strategy Loop (`AUTO_DEMO`), Closed-Bar Deduplication, and 3-Loss L1 Circuit Breaker Are Unimplemented
- **Severity:** `HIGH`
- **Affected Component:** `COMP-ORCH` (absent), `COMP-QNT`, `COMP-MD`
- **Evidence Source:** `VERIFIED`
- **Repository File Path:** `src/server/quantEngine.ts`, `server.ts`
- **Relevant Code Location / Document Section:** `src/server/quantEngine.ts:256`; `server.ts:694-749, 872`
- **Description of Observed Condition:** Enabling `AUTO_DEMO` in UI/API sets `strategies.enabled = 1`, yet no scheduler or WS-candle closed-bar trigger evaluates `evaluateStrategyAtBar()` at runtime. No `(epic, resolution, timestamp_utc)` deduplication or conflict `HOLD` resolver exists, nor any 3-consecutive-loss L1 circuit breaker (`RSK-REQ-004`). Additionally `server.ts:872` passes `dailyLossPct: 0` to `generateMarketContextAnalysis()`.
- **Engineering Impact:** Automated algorithmic trading (`AUTO_DEMO`) cannot run; enabling a strategy creates false expectation of automation.
- **Risk Implications:** Missing `RSK-REQ-004` circuit breaker and `INT-REQ-003` duplicate-bar protection once automation is activated.
- **Recommended Corrective Action:** Implement `src/server/strategyOrchestrator.ts` (`COMP-ORCH`) with closed-bar dedupe against `market_candles`, conflict `HOLD` resolution, 3-loss L1 circuit breaker, and real `dailyLossPct` binding (`GAP-004` -> `WP-03`, `GAP-018` -> `WP-06`).
- **Verification Method:** `TC-STRAT-001`, `TC-MD-003`, `TC-RSK-013` passing against `MockBrokerAdapter`.
- **Related Requirement / ADR:** `FR-010`, `RSK-REQ-004`, `INT-REQ-003`, `GAP-004`

### `AUD-008` — Position Modify & Close Bypass Execution Gateway and Lack SL/TP Edit UI
- **Finding ID:** `AUD-008`
- **Title:** Position Modification & Closure Endpoints Bypass `executionGateway` OMS Tracking and Workstation UI Lacks SL/TP Edit Controls
- **Severity:** `HIGH`
- **Affected Component:** `COMP-EXEC`, `COMP-OMS`, `COMP-POS`, `SCR-009` (`WorkstationView.tsx`)
- **Evidence Source:** `VERIFIED`
- **Repository File Path:** `server.ts`, `src/components/WorkstationView.tsx`
- **Relevant Code Location / Document Section:** `server.ts:610-669`; `src/components/WorkstationView.tsx:687-749`
- **Description of Observed Condition:** `POST /api/v1/positions/:dealId/modify` and `/close` invoke `capitalAdapter` directly, omitting OMS `MODIFYING`/`CLOSING`/`*_UNKNOWN` states, `/confirms/{dealReference}` confirmation checks, and `position_events` logging. `modifyPosition` lacks even an `audit_events` entry if reconcile fails. The Open Positions table (`WorkstationView.tsx:687-749`) renders only a `Close` button with no `SL/TP` modification dialog.
- **Engineering Impact:** Ambiguous modify/close failures leave local `positions` state stale or inconsistent with broker stops/closures.
- **Risk Implications:** Trader believes stop-loss moved or position closed when broker rejected or timed out.
- **Recommended Corrective Action:** Route position modify/close through `executionGateway.ts` with `MODIFYING`/`MODIFY_UNKNOWN`/`CLOSING`/`CLOSE_UNKNOWN` transitions + `/confirms` verification + `position_events`, and add SL/TP edit UI in `WorkstationView.tsx` (`GAP-006` -> `WP-03`, `GAP-011` -> `WP-06`).
- **Verification Method:** `TC-POS-003`, `TC-POS-004`, `TC-UI-001` automated tests.
- **Related Requirement / ADR:** `FR-011`, `FR-009`, `ATP-POS-001`, `GAP-006`

### `AUD-009` — Incomplete Emergency Stop Levels 3 and 5
- **Finding ID:** `AUD-009`
- **Title:** Emergency Stop Level 3 Does Not Cancel Working Orders and Level 5 Does Not Sever Broker Transport
- **Severity:** `HIGH`
- **Affected Component:** `COMP-EXEC`, `COMP-BRK`
- **Evidence Source:** `VERIFIED`
- **Repository File Path:** `src/server/executionGateway.ts`, `src/server/capitalAdapter.ts`
- **Relevant Code Location / Document Section:** `src/server/executionGateway.ts:323-366`; `src/server/capitalAdapter.ts:624-634`
- **Description of Observed Condition:** `activateEmergencyStop()` only pauses strategies at `level >= 1` and closes open positions at `level >= 4`. Level 3 (`cancel all pending working orders` per `Emergency-Controls.md`) is absent (`capitalAdapter` has no `cancelWorkingOrder()` method), and Level 5 neither calls `capitalAdapter.disconnect()` nor shuts down background loops beyond persisting `emergency_stop_level = 5`.
- **Engineering Impact:** Pending limit/stop entry orders remain active on Capital.com during a Level 3 panic stop and could fill unexpectedly.
- **Risk Implications:** Unintended new position openings during an active Emergency Stop event.
- **Recommended Corrective Action:** Add `cancelWorkingOrder(env, dealId)` (`DELETE /api/v1/workingorders/{dealId}`) in `capitalAdapter.ts`, implement Level 3 loop over `getWorkingOrders()` in `activateEmergencyStop()`, and trigger full adapter disconnect + loop halt at Level 5 (`GAP-003` -> `WP-04`, `GAP-006` -> `WP-03`).
- **Verification Method:** Automated test verifying L3 cancels all mock working orders and L5 disconnects adapter + halts orchestrator (`TC-RSK-009` extension).
- **Related Requirement / ADR:** `FR-013`, `ATP-RSK-EMG-001`, `GAP-003`, `GAP-006`

### `AUD-010` — Capital.com Adapter Resilience, Interface Abstraction, and Rate-Limit Gaps
- **Finding ID:** `AUD-010`
- **Title:** `CapitalComAdapter` Lacks `IBrokerAdapter` Interface, `MockBrokerAdapter`, WS Reconnect/Backoff, `fetch` Timeout, and `1 req/s` Session Limiter
- **Severity:** `HIGH`
- **Affected Component:** `COMP-BRK`, `COMP-MD`
- **Evidence Source:** `VERIFIED`
- **Repository File Path:** `src/server/capitalAdapter.ts`
- **Relevant Code Location / Document Section:** `src/server/capitalAdapter.ts:42-188, 262-280, 418-495`
- **Description of Observed Condition:** (1) No `IBrokerAdapter` interface or `MockBrokerAdapter` exists; (2) `enforceRateLimit()` checks only `10 req/s` with no `1 req/s` `POST /api/v1/session` limiter (`GAP-006`); (3) `capitalFetch()` omits `AbortSignal.timeout`, `401` session clearing, and `429` retry/backoff; (4) `ws.on('close')` (`line 487`) performs zero reconnect/backoff and leaves cached quotes marked `stale: false`; (5) `Math.max(0, ask - bid)` suppresses crossed-quote detection.
- **Engineering Impact:** Hanging broker HTTP calls or transient WS drops silently stall quotes and prevent automated testing without live network calls.
- **Risk Implications:** Undetected stale market state, session exhaustion, or frozen execution queues.
- **Recommended Corrective Action:** Extract `IBrokerAdapter`, build `MockBrokerAdapter`, enforce `1 req/s` session throttle, add `10s` `AbortSignal.timeout` + `401`/`429` handling, drop crossed quotes, and add exponential WS reconnect + stale flagging (`GAP-007` -> `WP-02`).
- **Verification Method:** `TC-INT-004`, `TC-INT-006`, `TC-INT-007`, `TC-INT-008`, `TC-MD-002` against `MockBrokerAdapter`.
- **Related Requirement / ADR:** `INT-REQ-001`, `INT-REQ-002`, `ATP-BRK-CONTRACT-001`, `GAP-007`

### `AUD-011` — Runtime SQLite Schema Diverges from Migration `001` (`13` vs `20` Tables; `0` Indexes)
- **Finding ID:** `AUD-011`
- **Title:** Seven Migration `001` Audit/Event/Candle/Notification Tables and All 13 Custom Indexes Are Missing from Runtime `db.ts`
- **Severity:** `HIGH`
- **Affected Component:** `COMP-DB`, `COMP-OMS`, `COMP-POS`, `COMP-RECON`
- **Evidence Source:** `VERIFIED` (`db.ts` inspection + `node:sqlite` dry-run)
- **Repository File Path:** `src/server/db.ts`, `ATHEER-ENGINEERING-DOCUMENTATION/04-DATABASE/SQL-Migrations/001_initial_sqlite_and_pg.sql`
- **Relevant Code Location / Document Section:** `src/server/db.ts:25-228`; `001_initial_sqlite_and_pg.sql`
- **Description of Observed Condition:** `db.ts` creates only `13` tables and `0` explicit indexes. The remaining `7` tables (`order_events`, `executions`, `position_events`, `reconciliation_records`, `portfolio_snapshots`, `market_candles`, `notifications`) and `13` indexes exist in SQL Migration `001` but are never applied or queried at runtime.
- **Engineering Impact:** Order transitions, fill executions, position modifications, reconciliation runs, equity peak history (`E_peak`), OHLC candles, and owner alerts have no persistent event log.
- **Risk Implications:** Loss of granular financial audit trail and inability to evaluate `maxDrawdownPct` or `day_start_balance`.
- **Recommended Corrective Action:** Execute idempotent Migration `001` at `initDatabase()` with a `schema_migrations` ledger and wire runtime writers/readers (`GAP-008` -> `WP-02`).
- **Verification Method:** `TC-DB-002`, `TC-OMS-001`, `TC-POS-002` verifying `20` tables, `13` indexes, and non-empty event inserts.
- **Related Requirement / ADR:** `ADR-012`, `FR-012`, `FR-021`, `GAP-008`

### `AUD-012` — Absence of PostgreSQL 16 Production Adapter and Verified Backup/Restore Drill
- **Finding ID:** `AUD-012`
- **Title:** No PostgreSQL 16 Driver (`pg`), Repository Abstraction, Migration Ledger, or Tested Backup/Restore Scripts Exist
- **Severity:** `HIGH`
- **Affected Component:** `COMP-DB`, `13-INFRASTRUCTURE`
- **Evidence Source:** `VERIFIED`
- **Repository File Path:** `package.json`, `src/server/db.ts`, `ATHEER-ENGINEERING-DOCUMENTATION/13-INFRASTRUCTURE/Backup-Recovery.md`
- **Relevant Code Location / Document Section:** `package.json:12-23`; `src/server/db.ts:1-24`
- **Description of Observed Condition:** `db.ts` hardcodes synchronous `DatabaseSync` (`node:sqlite`) against local `data/atheer.db`. Neither `pg` nor a database adapter supporting `DATABASE_URL` exists, and no backup/PITR verification drill scripts exist.
- **Engineering Impact:** Single-file local SQLite prevents multi-instance cloud resiliency, managed PITR backups, and `NUMERIC(18,8)` column typing in production.
- **Risk Implications:** Data loss risk in cloud container restarts and blocker for Gate `G9`.
- **Recommended Corrective Action:** Implement dialect-agnostic persistence repository supporting SQLite (local/test) and PostgreSQL 16 (`pg` pool + `NUMERIC(18,8)`), plus automated encrypted backup & restore verification script (`GAP-014` -> `WP-08`).
- **Verification Method:** `TC-OPS-003` + PostgreSQL 16 Migration `001` integration & restore drill proving `RPO`/`RTO` targets.
- **Related Requirement / ADR:** `ADR-012`, `OPS-REQ-003`, `OD-01`, `GAP-014`

### `AUD-013` — Floating-Point IEEE-754 Arithmetic in Financial Sizing, Risk & Margin Calculations
- **Finding ID:** `AUD-013`
- **Title:** Financial Risk, Sizing, Margin, and Increment Calculations Rely on IEEE-754 JS `number` Arithmetic
- **Severity:** `HIGH`
- **Affected Component:** `COMP-RISK`, `COMP-DB`
- **Evidence Source:** `VERIFIED`
- **Repository File Path:** `src/server/riskEngine.ts`, `src/server/db.ts`
- **Relevant Code Location / Document Section:** `src/server/riskEngine.ts:10-15, 250-337`; `src/server/db.ts:80-96`
- **Description of Observed Condition:** `riskEngine.ts` uses native JS `number` floats with ad-hoc `1e-9` / `1e-6` epsilons (`lines 12, 270`) for `floorToIncrement`, `riskBudgetOk`, and margin calculations, and `risk_policies` stores limits as SQLite `REAL`.
- **Engineering Impact:** Binary floating-point representation errors (`0.3 / 0.1 = 2.9999999999999996`, `0.1 + 0.2 !== 0.3`) cause edge-case off-by-one step rejections or rounding drift across currencies and lot increments.
- **Risk Implications:** Subtle financial discrepancy and non-deterministic rejection boundaries near exact risk/step limits.
- **Recommended Corrective Action:** Introduce fixed-point scaled integer arithmetic or `decimal.js` (`ROUND_FLOOR`) for all monetary, margin, stop-distance, and lot-step math in `riskEngine.ts` and `executionGateway.ts` (`GAP-010` -> `WP-04`).
- **Verification Method:** Boundary unit tests (`TC-RSK-003`, `TC-RSK-014` with `0.1`, `0.01`, `0.3` decimal trap inputs).
- **Related Requirement / ADR:** `NFR-003`, `ATP-RSK-MATH-001`, `GAP-010`

### `AUD-014` — Unprotected First-Caller Bootstrap, Unvalidated `/broker/time`, and Missing HTTP Security Headers
- **Finding ID:** `AUD-014`
- **Title:** Missing HTTP Security Headers, Unvalidated `/api/v1/broker/time` Request Body, and Open `/api/v1/auth/claim` Window
- **Severity:** `HIGH`
- **Affected Component:** `COMP-API`, `COMP-AUTH`
- **Evidence Source:** `VERIFIED`
- **Repository File Path:** `server.ts`, `src/server/auth.ts`
- **Relevant Code Location / Document Section:** `server.ts:51-91, 273-274`; `src/server/auth.ts:40-62`
- **Description of Observed Condition:** (1) `POST /api/v1/broker/time` coerces `req.body?.environment` without Zod validation; (2) Express uses zero security-header middleware (`helmet` / CSP / `X-Frame-Options` / `HSTS`); (3) If `ATHEER_OWNER_PASSCODE` is unset on a fresh deployment, the first external network caller to `POST /api/v1/auth/claim` permanently claims owner identity without a bootstrap secret or localhost/setup-token check.
- **Engineering Impact:** Public cloud deployment before bootstrap enables hostile takeover; invalid inputs to `/broker/time` bypass structured `400 VALIDATION_ERROR` contracts.
- **Risk Implications:** Full platform takeover on fresh cloud deploy (`TH-001`) and weak browser defense-in-depth.
- **Recommended Corrective Action:** Require `ATHEER_BOOTSTRAP_TOKEN` or `ATHEER_OWNER_PASSCODE` when `NODE_ENV=production` on `/auth/claim`, validate `/broker/time` with Zod, and mount `helmet` / strict CSP headers (`GAP-015` -> `WP-07`).
- **Verification Method:** Security tests confirming `403` on unauthenticated remote `/claim` without bootstrap token, `400 VALIDATION_ERROR` on malformed `/broker/time`, and presence of CSP/HSTS/X-Content-Type-Options headers.
- **Related Requirement / ADR:** `SEC-001`, `SEC-002`, `TH-001`, `GAP-015`

### `AUD-015` — Gate `G7` Status Contradiction & Overclaimed `IMPLEMENTED` Entries in Baseline Docs
- **Finding ID:** `AUD-015`
- **Title:** Authoritative Baseline Documents Disagree on Gate `G7` Completion and Overclaim `IMPLEMENTED` Status for Unbuilt Controls
- **Severity:** `HIGH`
- **Affected Component:** Governance Baseline (`00-FOUNDATION`, `02-REQUIREMENTS`, `05-API`, `15-APPROVAL-AND-READINESS`)
- **Evidence Source:** `VERIFIED` (cross-file comparison)
- **Repository File Path:** `ATHEER-ENGINEERING-DOCUMENTATION/00-FOUNDATION/Project-Vision.md`, `Engineering-Readiness-Review.md`, `MASTER-ENGINEERING-BASELINE.md`, `API-Specification.md`, `Requirements-Traceability-Matrix.md`
- **Relevant Code Location / Document Section:** `Project-Vision.md:62`; `Engineering-Readiness-Review.md:89`; `MASTER-ENGINEERING-BASELINE.md:34-43`; `API-Specification.md:43`
- **Description of Observed Condition:** `Project-Vision.md:62` lists Gate `G7` as `IMPLEMENTED (Foundation & Demo Core)`, whereas `Engineering-Readiness-Review.md:89` marks `G7` as `IN PROGRESS (V1 Core IMPLEMENTED; WP-002..006 Pending)` and `Implementation-Roadmap.md` §4 requires 100% automated `TC-*` pass (currently `0` tests). Similarly, `API-Specification.md:43` marks `API-004` (`5 fail/15m`) `IMPLEMENTED` despite zero rate limiting in `server.ts:93`, and `Requirements-Traceability-Matrix.md` marks `FR-008..012`, `NFR-001` as `IMPLEMENTED`.
- **Engineering Impact:** Stakeholders reading `Project-Vision.md` or `API-Specification.md` can falsely conclude implementation acceptance (`G7`) and rate-limiting controls are complete.
- **Risk Implications:** Premature promotion toward Demo/Production without closing P0/P1 engineering gaps.
- **Recommended Corrective Action:** Reconcile `G7` to `IN_PROGRESS / BLOCKED_ON_WP01_TO_WP04` and downgrade overclaimed RTM/API rows to `PARTIALLY_IMPLEMENTED` via Stage 0 continuity governance (`GAP-017` -> `WP-00`).
- **Verification Method:** Automated cross-doc consistency check confirming zero `G7 = IMPLEMENTED` or `API-004 = IMPLEMENTED (5 fail/15m)` contradictions before Gate `G6`.
- **Related Requirement / ADR:** Prompt §21, `Implementation-Roadmap.md` §4 DoD, `GAP-017`

### `AUD-016` — Missing Startup `SUBMISSION_UNKNOWN` Recovery Sweep and Periodic Reconciliation Loop
- **Finding ID:** `AUD-016`
- **Title:** No Startup Recovery Sweep for Ambiguous Orders/Positions and No Scheduled Periodic Reconciliation Loop
- **Severity:** `HIGH`
- **Affected Component:** `COMP-EXEC`, `COMP-RECON`, `server.ts`
- **Evidence Source:** `VERIFIED`
- **Repository File Path:** `server.ts`, `src/server/executionGateway.ts`
- **Relevant Code Location / Document Section:** `server.ts:49, 954-974`; `src/server/executionGateway.ts:234-321`
- **Description of Observed Condition:** On server restart (`startServer()`), ATHEER never inspects SQLite for orphaned `SUBMISSION_PENDING`, `SUBMISSION_UNKNOWN`, `RECONCILING`, or `*_UNKNOWN` rows (`OPS-REQ-004`), nor runs a periodic broker reconciliation interval while connected.
- **Engineering Impact:** Process crash or restart mid-order permanently leaves orders/positions in limbo until manual click of "Reconcile Now".
- **Risk Implications:** Drift between broker exposure and local database state after crashes or silent external SL/TP triggers.
- **Recommended Corrective Action:** Implement startup unknown-state sweep + `60s` connected reconciliation loop + `reconciliation_records` audit persistence (`GAP-002` -> `WP-04`, `GAP-006` -> `WP-03`).
- **Verification Method:** `TC-ORD-006` crash-restart recovery test + `TC-POS-001` periodic external close detection test.
- **Related Requirement / ADR:** `OPS-REQ-004`, `FR-012`, `ADR-013`, `GAP-002`, `GAP-006`

### `AUD-017` — Missing Structured Observability, Metrics, and Live DB Health Probe
- **Finding ID:** `AUD-017`
- **Title:** Health Check Does Not Probe Database; No Structured JSON Logger, Correlation IDs, or Metrics Exist
- **Severity:** `HIGH`
- **Affected Component:** `COMP-OBS`, `server.ts`, `13-INFRASTRUCTURE/Monitoring.md`
- **Evidence Source:** `VERIFIED`
- **Repository File Path:** `server.ts`
- **Relevant Code Location / Document Section:** `server.ts:55-62, 972-977`
- **Description of Observed Condition:** `/api/v1/system/health` returns unconditional `200 OK` without running `SELECT 1` or checking WS/adapter state (`Monitoring.md` specifies `503` on DB failure). Express lacks `X-Correlation-Id` request middleware, structured JSON logs, and `/metrics` / operational alerting counters.
- **Engineering Impact:** Load balancers cannot detect stalled DB connections; incident debugging across HTTP -> Risk -> Execution -> Broker lacks request correlation IDs.
- **Risk Implications:** Silent failures and high MTTR in production incidents.
- **Recommended Corrective Action:** Add `X-Correlation-Id` middleware, Pino/JSON redacting logger, live DB-probing `/api/v1/system/health` (`503` on failure), and Prometheus metrics counters (`GAP-016` -> `WP-08`).
- **Verification Method:** `TC-OPS-001`, `TC-OPS-002` verifying JSON log fields, secret redaction, and `503` health response on DB fault injection.
- **Related Requirement / ADR:** `OPS-REQ-001`, `OPS-REQ-002`, `GAP-016`

---

## 28. Medium- and Low-Priority Findings (`AUD-018` – `AUD-025`)

### `AUD-018` — Missing REST Endpoints (`API-024`, `API-027`) and UI Screens (`SCR-015`–`SCR-017`)
- **Finding ID:** `AUD-018`
- **Title:** Notifications API/Drawer, Performance Analytics API/View, Settings Panel, and Risk Exposure Form Field Are Unimplemented
- **Severity:** `MEDIUM`
- **Affected Component:** `COMP-API`, `COMP-UI` (`src/components/*`)
- **Evidence Source:** `VERIFIED`
- **Repository File Path:** `server.ts`, `src/components/RiskCenterView.tsx`, `src/App.tsx`
- **Relevant Code Location / Document Section:** `OpenAPI.yaml` (`API-024`, `API-027`); `Screen-Inventory.md` (`SCR-015..017`); `RiskCenterView.tsx:26-36, 147-250`
- **Description of Observed Condition:** `server.ts` omits `/api/v1/notifications`, `/api/v1/notifications/:id/read`, and `/api/v1/reports/performance`. Frontend omits `SCR-015` (Notifications drawer), `SCR-016` (Performance Analytics tab), and `SCR-017` (Settings panel), and `RiskCenterView.tsx` omits the rendered `<input>` for `maxInstrumentExposurePct`.
- **Engineering Impact:** Owner cannot inspect alert feeds, equity/Sharpe analytics, or adjust `maxInstrumentExposurePct` via UI.
- **Risk Implications:** Operational blind spots for risk alerts (`RSK-REQ-004`, E-Stop, external closes).
- **Recommended Corrective Action:** Implement `API-024`, `API-027`, `SCR-015..017`, and missing Risk UI input (`GAP-011` -> `WP-06`).
- **Verification Method:** `TC-UI-001`, `TC-UI-005`, `TC-ANA-001` automated tests + UI render verification.
- **Related Requirement / ADR:** `FR-018`, `FR-021`, `GAP-011`

### `AUD-019` — MACD Signal-Line Warm-Up Bias from Zero-Padding `null` Values
- **Finding ID:** `AUD-019`
- **Title:** `computeMACD` Coerces Leading Warm-Up `null` Values to `0` Before Signal EMA Calculation
- **Severity:** `MEDIUM`
- **Affected Component:** `COMP-QNT` (`src/server/quantEngine.ts`)
- **Evidence Source:** `VERIFIED`
- **Repository File Path:** `src/server/quantEngine.ts`
- **Relevant Code Location / Document Section:** `src/server/quantEngine.ts:108-110`
- **Description of Observed Condition:** `const validMacd = macdLine.map((v) => v ?? 0);` feeds `25` synthetic zeroes into `computeEMA(validMacd, signalPeriod)`, anchoring the first real signal EMA toward `0` and biasing `signalLine` and `histogram` for early bars (`25..33`).
- **Engineering Impact:** Diverges from canonical MACD reference implementations (`TA-Lib`/TradingView) during the first ~40 bars of a 120-bar or 300-bar window.
- **Risk Implications:** Minor strategy signal timing skew on short historical windows.
- **Recommended Corrective Action:** Slice `macdLine` starting at first non-null index (`slowPeriod - 1`), compute `computeEMA(nonNullSlice, signalPeriod)`, and re-align with leading `null` padding (`GAP-012` -> `WP-03`).
- **Verification Method:** `TC-QNT-004` parity test comparing output against golden reference within `< 1e-6`.
- **Related Requirement / ADR:** `FR-006`, `NFR-003`, `GAP-012`

### `AUD-020` — Test Case Count Discrepancy (`66` vs `68`) and Manifest Commit Lag (`N/A`)
- **Finding ID:** `AUD-020`
- **Title:** `Test-Cases.md` Change History Claims `66` Cases While Defining `68`; Manifest Still Records `N/A` Commit
- **Severity:** `MEDIUM`
- **Affected Component:** Governance Documentation (`12-QUALITY-ASSURANCE`, `15-APPROVAL-AND-READINESS`)
- **Evidence Source:** `VERIFIED` (automated parser count + file inspection)
- **Repository File Path:** `ATHEER-ENGINEERING-DOCUMENTATION/12-QUALITY-ASSURANCE/Test-Cases.md`, `15-APPROVAL-AND-READINESS/Approved-Baseline-Manifest.md`
- **Relevant Code Location / Document Section:** `Test-Cases.md:20, 28-116`; `Approved-Baseline-Manifest.md:26`
- **Description of Observed Condition:** `Test-Cases.md:20` reads `"all 66 unique TC-* IDs"` while the actual 4 sections contain `15 + 22 + 16 + 15 = 68` unique `TC-*` rows (matching `MASTER-INDEX.md:79` and `Engineering-Readiness-Review.md:46`). `Approved-Baseline-Manifest.md:26` still states `Baseline Commit / Revision: N/A`.
- **Engineering Impact:** Minor auditability mismatch during Gate `G6` baseline review.
- **Risk Implications:** Low operational risk, moderate governance ambiguity.
- **Recommended Corrective Action:** Record actual count `68` and commit SHA `9ecaf20c` in Stage 0 baseline reconciliation (`GAP-017` -> `WP-00`).
- **Verification Method:** Cross-document count parity script confirming `68` across all QA/Index/Readiness artifacts.
- **Related Requirement / ADR:** Prompt §21, `GAP-017`

### `AUD-021` — AI Model Alias Hardcoding, Unverified Schema Isolation, and Static `dailyLossPct: 0`
- **Finding ID:** `AUD-021`
- **Title:** AI Service Hardcodes Unverified Model `gemini-4-hydrogen`, Lacks Failure Isolation Tests, and Receives `dailyLossPct: 0`
- **Severity:** `MEDIUM`
- **Affected Component:** `COMP-AI` (`src/server/aiService.ts`, `server.ts`)
- **Evidence Source:** `VERIFIED` / `UNVERIFIED` (live call not run)
- **Repository File Path:** `src/server/aiService.ts`, `server.ts`
- **Relevant Code Location / Document Section:** `src/server/aiService.ts:52`; `server.ts:872`
- **Description of Observed Condition:** `modelName = 'gemini-4-hydrogen'` is hardcoded without `process.env.GEMINI_MODEL` configuration; `server.ts:872` passes `dailyLossPct: 0` unconditionally; and `TC-AI-001`/`002` failure isolation tests do not exist.
- **Engineering Impact:** Switching or deprecating Gemini model IDs requires a source code edit; AI prompt receives inaccurate risk drawdown context.
- **Risk Implications:** Advisory service failures or misleading qualitative commentary during losing sessions.
- **Recommended Corrective Action:** Externalize `GEMINI_MODEL` env config with validated fallback, wire real computed `dailyLossPct`, and add mocked `TC-AI-001`/`002` error-isolation tests (`GAP-018` -> `WP-06`).
- **Verification Method:** `TC-AI-001`, `TC-AI-002` unit tests verifying `502` fail-safe isolation and real `dailyLossPct` propagation.
- **Related Requirement / ADR:** `FR-017`, `ADR-009`, `GAP-018`

### `AUD-022` — Broker Credential Memory Retention & Secrets Management Hardening
- **Finding ID:** `AUD-022`
- **Title:** `CapitalComAdapter.disconnect()` Retains Plaintext Credentials in RAM; Production Secret Vault Pattern Missing
- **Severity:** `MEDIUM`
- **Affected Component:** `COMP-BRK`, `11-SECURITY`
- **Evidence Source:** `VERIFIED`
- **Repository File Path:** `src/server/capitalAdapter.ts`, `.env.example`
- **Relevant Code Location / Document Section:** `src/server/capitalAdapter.ts:43, 225-227, 377-393`
- **Description of Observed Condition:** Calling `disconnect()` (`lines 377-393`) clears `this.session` and `latestQuotes` but leaves `this.credentials[env]` (API key, identifier, plaintext password) populated in memory, and `.env.example` omits documented server secrets (`ATHEER_SESSION_SECRET`, `CAPITAL_*`, `DATABASE_URL`).
- **Engineering Impact:** Explicit broker disconnect does not clear operator-entered credentials from process heap until full process restart; deployment operators lack complete env documentation.
- **Risk Implications:** Prolonged exposure window in heap dumps or process memory inspection (`TH-004`).
- **Recommended Corrective Action:** Purge non-env runtime credentials on explicit `disconnect()` (or provide explicit purge flag), update `.env.example`, and document cloud secret manager binding for `G9` (`GAP-019` -> `WP-07`).
- **Verification Method:** Unit test verifying `hasSessionCredentials` clears on explicit purge disconnect; `.env.example` completeness review.
- **Related Requirement / ADR:** `SEC-003`, `TH-004`, `GAP-019`

### `AUD-023` — Missing Contract, Concurrency, and Crash-Recovery Test Suites
- **Finding ID:** `AUD-023`
- **Title:** Zero Automated Coverage for Broker Contract Fuzzing, Concurrent Order/Risk Races, or SQLite/Crash Recovery
- **Severity:** `HIGH` (Elevated to High in Risk Impact, grouped here for QA traceability; mapped to P1 `GAP-020`)
- **Affected Component:** `COMP-RISK`, `COMP-EXEC`, `COMP-BRK`, `COMP-DB`
- **Evidence Source:** `VERIFIED`
- **Repository File Path:** `src/server/riskEngine.ts`, `src/server/executionGateway.ts`
- **Relevant Code Location / Document Section:** `src/server/executionGateway.ts:6-232`; `src/server/riskEngine.ts:17-404`
- **Description of Observed Condition:** Beyond general unit tests (`AUD-003`), there is zero concurrency locking around `evaluateTradingIntent` -> `executeApprovedOrder` (`maxConcurrentPositions` TOCTOU race) and zero tests covering malformed broker payloads (`Zod` schema parse on Capital responses) or process crash mid-submission.
- **Engineering Impact:** Two concurrent requests (`Promise.all`) within 5ms can both read `openCount = 3 < 4`, receive `APPROVED`, and breach `maxConcurrentPositions = 4`.
- **Risk Implications:** Race-condition limit breach under automated multi-instrument trading.
- **Recommended Corrective Action:** Serialize intent evaluation + order reservation per account/mutex (`BEGIN IMMEDIATE`), validate broker REST/WS schemas defensively, and implement dedicated contract/concurrency/recovery tests (`GAP-020` -> `WP-01`, `WP-04`, `WP-08`).
- **Verification Method:** `Promise.all` concurrent `executeApprovedOrder` stress test confirming strict `<= maxConcurrentPositions` invariant and `TC-CNT-001` / `TC-ORD-005,006`.
- **Related Requirement / ADR:** `NFR-002`, `NFR-006`, `RSK-REQ-003`, `GAP-020`

### `AUD-024` — Frontend Main Bundle Size Warning (`1.56 MB` Main Chunk from Eager `mermaid` Import)
- **Finding ID:** `AUD-024`
- **Title:** Eager `mermaid` Import in `DocsRepositoryView.tsx` Inflates Production JS Bundle Above `1.5 MB`
- **Severity:** `LOW`
- **Affected Component:** `COMP-UI` (`src/components/DocsRepositoryView.tsx`)
- **Evidence Source:** `VERIFIED` (`npm run build` output)
- **Repository File Path:** `src/components/DocsRepositoryView.tsx`
- **Relevant Code Location / Document Section:** `vite build` output (`dist/assets/index-BWjMMmlK.js 1,562.50 kB`, `elk 1,502.50 kB`)
- **Description of Observed Condition:** `DocsRepositoryView.tsx` statically imports `mermaid` at top level, forcing Vite to bundle the diagram engine into the primary application chunk loaded on auth/workstation boot.
- **Engineering Impact:** Slower initial load time and unnecessary memory footprint for trading terminal sessions that do not open the Engineering Docs tab.
- **Risk Implications:** Minor UX/performance penalty; zero trading safety impact.
- **Recommended Corrective Action:** Convert `mermaid` to lazy dynamic `import('mermaid')` inside `DocsRepositoryView` effect (`GAP-021` -> `WP-06`).
- **Verification Method:** Re-run `npm run build` and verify main chunk drops below `500 kB`.
- **Related Requirement / ADR:** `NFR-001` (UI responsiveness), `GAP-021`

### `AUD-025` — Local Container Workspace Lacks `.git` Metadata
- **Finding ID:** `AUD-025`
- **Title:** Local Workspace Snapshot Excludes `.git` Metadata (Remote Verified via GitHub API)
- **Severity:** `LOW`
- **Affected Component:** Developer Environment / Continuity Tooling
- **Evidence Source:** `VERIFIED`
- **Repository File Path:** `/app/applet/` (workspace root)
- **Relevant Code Location / Document Section:** `Approved-Baseline-Manifest.md:26`
- **Description of Observed Condition:** The container filesystem holds all 108 tracked files at exact `9ecaf20c` SHA-1 digests without a `.git` folder, requiring remote GitHub API queries to confirm branch history and commit SHAs.
- **Engineering Impact:** Local `git status` / `git diff` continuity steps require cloning or binding `.git` before committing future code changes.
- **Risk Implications:** Minor operational friction in continuity workflow.
- **Recommended Corrective Action:** Enforce explicit GitHub commit SHA verification in the Continuity Protocol (Section 17 of `ATP-REC-PLAN-001`) and capture `9ecaf20c` in Stage 0 governance (`GAP-017` -> `WP-00`).
- **Verification Method:** Pre-work Continuity Step #2 confirms remote/local commit alignment before every engineering session.
- **Related Requirement / ADR:** Prompt §17, §22, `GAP-017`

---

## 29. Architectural Decisions Requiring Revalidation

| ADR ID | Title | Baseline State | Audit Revalidation Assessment | Required Action |
|---|---|---|---|---|
| **`ADR-001`** | Modular Monolith (`server.ts` + `src/server/*`) | `PASSED (G6 Pending)` | **VALIDATED.** Clean domain boundaries; zero justification for microservices. | Retain without change. |
| **`ADR-008` / Risk** | Fail-Closed Centralized Risk Engine | `PASSED (G6 Pending)` | **REQUIRES CODE ALIGNMENT.** Spec is sound; code lags on `GAP-001..003` and concurrency locking (`AUD-023`). | Complete `WP-04` before unattended Demo/Live. |
| **`ADR-009`** | Server-Side Advisory AI (`gemini-4-hydrogen`) | `PASSED (G6 Pending)` | **REVALIDATE MODEL ID.** Pattern is safe (`advisoryOnly=true`), but hardcoded model alias needs env parameterization and live check. | Externalize `GEMINI_MODEL` in `WP-06`. |
| **`ADR-011`** | Owner-Gated Live Capital (`G10`) | `OWNER_RESERVED` | **STRICTLY VALIDATED.** `allow_live_execution = 0` verified in code; keep locked until `G8` + `G9` + `OD-02`. | Preserve `DISABLED` until `WP-09`. |
| **`ADR-012`** | SQLite WAL (V1) -> PostgreSQL 16 (Prod `G9`) | `PASSED (G6 Pending)` | **REVALIDATE MIGRATION PATH.** SQLite lacks 7 Migration `001` tables (`AUD-011`); no `pg` repository abstraction exists yet (`AUD-012`). | Apply Migration `001` in `WP-02`; build PG adapter in `WP-08`. |
| **`ADR-013`** | `SUBMISSION_UNKNOWN` Non-Retry + Reconcile | `PASSED (G6 Pending)` | **REQUIRES COMPLETION.** Non-retry works in `executionGateway.ts`, but duplicate exposure lock & boot sweep missing (`AUD-002`, `AUD-016`). | Complete in `WP-03` & `WP-04`. |

---

## 30. Final Independent Engineering Verdict

At commit `9ecaf20c0ae70001e2a87de8595d99c39b1a1462` (`https://github.com/AtheerTrader/AtheerOS`, branch `main`), **ATHEER Trading Pro** possesses a **credible, clean, compiling V1 Web-Based Modular Monolith** and a comprehensive Stage 1–3 engineering specification library (`75` files). Zero fundamental architectural defects require discarding or rebuilding the codebase.

Nevertheless, **the platform is NOT operationally complete and MUST NOT be promoted to unattended Demo trading, Production hosting, or Live Capital execution in its current state**:

- **Gate `G7` (Implementation Acceptance):** **`NOT PASSED`** (`AUD-001`, `AUD-002`, `AUD-003`, `AUD-006`, `AUD-007`, `AUD-008`, `AUD-009`, `AUD-010`, `AUD-011`, `AUD-013`, `AUD-016`, `AUD-023`).
- **Gate `G8` (Demo Trading Acceptance):** **`PENDING`** (`AUD-005` — blocked on `WP-01..WP-04` and Owner Demo credentials `ASM-02`).
- **Gate `G9` (Production Readiness):** **`BLOCKED`** (`AUD-004`, `AUD-012`, `AUD-014`, `AUD-017`, `AUD-022`).
- **Gate `G10` (Live Capital Authorization):** **`DISABLED / OWNER-GATED`** (`allow_live_execution = 0` strictly preserved).

All **25** verified audit findings (`5` Critical, `12` High, `6` Medium, `2` Low) are converted into **21** prioritized, actionable implementation gaps (`GAP-001`–`GAP-021`) in `ATP-IMPLEMENTATION-GAP-REGISTER.md` (`ATP-GAP-REG-001`) and sequenced into **10** dependency-ordered Work Packages (`WP-00`–`WP-09`) in `ATP-ENGINEERING-RECOVERY-AND-CONTINUITY-PLAN.md` (`ATP-REC-PLAN-001`).
