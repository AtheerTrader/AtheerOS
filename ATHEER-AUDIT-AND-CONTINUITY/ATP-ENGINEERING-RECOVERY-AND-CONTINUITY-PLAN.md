# ATHEER Trading Pro — Engineering Recovery, Completion and Continuity Plan

## 1. Document Control

| Field | Value |
|---|---|
| **Document ID** | `ATP-REC-PLAN-001` |
| **Document Title** | Engineering Recovery, Completion and Continuity Plan — ATHEER Trading Pro |
| **Project Name** | ATHEER Trading Pro |
| **Version** | `1.0.0` |
| **Status** | `PENDING_OWNER_APPROVAL` |
| **Classification** | `CONFIDENTIAL — INTERNAL ENGINEERING & OWNER GOVERNANCE` |
| **Authoring Role** | Principal Software Architect, Chief Systems Engineer & Engineering Governance Lead |
| **Creation Date** | `2026-11-30` |
| **Last Updated Date** | `2026-11-30` |
| **Repository URL** | `https://github.com/AtheerTrader/AtheerOS` |
| **Reviewed Branch** | `main` |
| **Historical Audit Baseline Commit SHA** | `9ecaf20c0ae70001e2a87de8595d99c39b1a1462` (`docs: align engineering baseline to stage 3 readiness`) |
| **Current Repository State Commit SHA** | `9ecaf20c0ae70001e2a87de8595d99c39b1a1462` |
| **Related Documents** | `ATP-AUD-IND-001` (`ATP-INDEPENDENT-ENGINEERING-AUDIT.md`), `ATP-GAP-REG-001` (`ATP-IMPLEMENTATION-GAP-REGISTER.md`), `ATHEER-ENGINEERING-DOCUMENTATION/14-IMPLEMENTATION/Implementation-Roadmap.md` (`ATP-ROAD-001`), `ATHEER-ENGINEERING-DOCUMENTATION/14-IMPLEMENTATION/Engineering-Backlog.md` (`ATP-BACKLOG-001`) |
| **Approval Authority** | Project Owner (`OWNER_DECISION_REQUIRED`) |

### Revision History

| Version | Date | Author | Status | Summary of Changes |
|---|---|---|---|---|
| `1.0.0` | `2026-11-30` | Chief Systems Engineer | `PENDING_OWNER_APPROVAL` | Initial executable recovery plan converting all 21 open/blocked gaps (`GAP-001`–`GAP-021`) into 10 dependency-ordered Work Packages (`WP-00`–`WP-09`) across Stages 0–7 with strict continuity and Gate `G10` protections. |

### Formal Owner Review & Approval Record (`OWNER_DECISION_REQUIRED`)

| Approval Field | Recorded Value |
|---|---|
| **Owner Decision** | `PENDING` (`APPROVE` / `APPROVE WITH CONDITIONS` / `REJECT`) |
| **Approval Scope** | Engineering Recovery, Completion & Continuity Plan (`ATP-REC-PLAN-001` v1.0.0) |
| **Approved Version** | `PENDING` |
| **Approval Date** | `PENDING` |
| **Conditions or Reservations** | `OWNER_DECISION_REQUIRED` |
| **Owner Signature / Recorded Authorization** | `PENDING_OWNER_SIGNATURE` |

---

## 2. Executive Recovery Strategy

ATHEER Trading Pro does **not** need a rewrite. Its existing TypeScript Modular Monolith (`server.ts`, `src/server/*`, `src/components/*`) passes type checking (`tsc --noEmit`), bundles cleanly (`vite build`), exposes `0` client secret leaks, and cleanly executes SQLite WAL core persistence (`13` core tables).

The recovery strategy closes the **21** verified deficiencies (`GAP-001`–`GAP-021`) incrementally through **10** strictly scoped Work Packages (`WP-00`–`WP-09`) organized across **Stages 0–7**:
1. **Reconcile governance truth first (`Stage 0` / `WP-00`)** so stakeholders and future engineers never rely on contradicted `G7` or `Test-Cases.md` claims.
2. **Establish an automated test & CI shield (`Stage 1` / `WP-01`)** before touching financial or broker logic.
3. **Complete core broker/DB/OMS/strategy foundations (`Stage 2` / `WP-02`–`WP-03`)** using `IBrokerAdapter`, `MockBrokerAdapter`, and full Migration `001` persistence (`20` tables, `13` indexes).
4. **Eliminate all P0 risk & precision defects (`Stage 3` / `WP-04`)** before executing any automated trading.
5. **Prove end-to-end Capital.com Demo readiness (`Stage 4` / `WP-05`)** once Owner Demo credentials (`ASM-02`) are provided.
6. **Complete secondary UI/AI polish (`Stage 5` / `WP-06`)** and **Production/Security hardening (`Stage 6` / `WP-07`–`WP-08`)**.
7. **Hold Live Capital strictly behind Owner Gate `G10` (`Stage 7` / `WP-09`)**.

---

## 3. Current Verified Project Baseline

At commit `9ecaf20c0ae70001e2a87de8595d99c39b1a1462` (`main`):
- **Verified Implemented Core**: Auth (`scrypt` + HMAC 12h), `13` SQLite WAL tables, Capital.com REST+WS adapter (`10 RPS`, `120ms` queue, RSA login), 9-layer fail-closed Risk Engine core, idempotent Entry Execution Gateway + `/confirms` + E-Stop L0/1/2/4, Quant indicator/backtester library, Advisory Gemini service, Docs viewer/ZIP, and 8-tab React SPA.
- **Verified Empirical Checks**: `npm run lint` (`0` errors), `npm run build` (`0` errors, `1,562.50 kB` main bundle warning), `dist/` secret scan (`0` leaks), `node:sqlite` Migration `001` dry-run (`20` tables, `13` indexes), `Approved-Baseline-Manifest.md` SHA-256 check (`74/74` match).
- **Verified Gaps**: `21` total (`7` P0, `8` P1, `5` P2, `1` P3), `0` automated tests (`63/68` `TC-*` unexecuted), `0` CI workflows, and `0` live Capital.com Demo runs executed.

---

## 4. Engineering Principles

1. **Build Once. Develop Continuously.** Preserve existing working V1 modules; refactor only at well-defined contract seams (`IBrokerAdapter`, `DbClient`, `executeApprovedOrder`).
2. **Evidence Over Claims.** A task is incomplete until automated tests and build checks pass against the actual commit.
3. **Capital Safety First.** `P0` risk/execution/security blockers precede Demo or Production features.
4. **Strict Environment & Authority Boundaries.** Demo and Live remain isolated; AI remains advisory (`advisoryOnly = true`); Live trading stays `DISABLED` until Gate `G10`.
5. **Explicit Cross-Reference Traceability.** Historical backlog IDs (`ATP-BACKLOG-001` `WP-001..008`) map cleanly to recovery packages `WP-00..WP-09` as documented in Section 8.

---

## 5. Scope and Constraints

- **In Scope**: Completing all `GAP-001`–`GAP-021` code, database, testing, CI, security, Demo verification, and observability work packages using the existing TypeScript + Express + React 19 + SQLite/PostgreSQL 16 architecture.
- **Hard Constraints**:
  - Do **not** rewrite the Modular Monolith into microservices.
  - Do **not** replace core stack technologies without an approved ADR.
  - Do **not** modify `ATHEER-ENGINEERING-DOCUMENTATION/` files until Owner approves `WP-00` / Gate `G6`.
  - Do **not** enable `allow_live_execution = 1` or submit live orders during development or testing.

---

## 6. Recovery Strategy

The recovery sequence enforces **Safety-First Vertical Slicing**:
- **Slice A (Governance & Shield)**: `WP-00` -> `WP-01` locks truth and installs Vitest + GitHub Actions CI so every subsequent commit is verified automatically.
- **Slice B (Persistence & Broker Seam)**: `WP-02` unlocks testability via `IBrokerAdapter` + `MockBrokerAdapter` and applies all `20` tables / `13` indexes from Migration `001`.
- **Slice C (Core Engine & Risk Integrity)**: `WP-03` + `WP-04` close all trading lifecycle, orchestrator, decimal precision, currency mismatch (`GAP-001`), unresolved exposure (`GAP-002`), and risk policy (`GAP-003`) gaps.
- **Slice D (Demo Proof & UX/AI Completion)**: `WP-05` executes `ATP-DEMO-001` (`G8`), and `WP-06` closes secondary screens (`SCR-015..017`), `API-024/027`, AI context fixes, and bundle splitting.
- **Slice E (Production & Live Gate)**: `WP-07` + `WP-08` harden auth/MFA/PG16/observability (`G9`), gating `WP-09` (`G10`).

---

## 7. Implementation Roadmap (Stages 0–7)

| Stage | Name | Work Package(s) | Core Objectives | Exit Criteria |
|---|---|---|---|---|
| **Stage 0** | Baseline Verification and Governance | `WP-00` | Lock `9ecaf20c` baseline truth, resolve `G7`/`68`-TC/Manifest contradictions, capture `G6` Owner approval | `0` doc contradictions; Owner `G6` decision recorded |
| **Stage 1** | Engineering Quality Foundation | `WP-01` | Install Vitest + Supertest, scaffold `.github/workflows/ci.yml`, run static/type/secret checks & V1 baseline tests | CI green on PRs; `npm test` runs automated checks |
| **Stage 2** | Core Trading Infrastructure | `WP-02`, `WP-03` | Apply Migration `001` (`20` tables/`13` indexes), extract `IBrokerAdapter` + `MockBrokerAdapter`, WS reconnect, `StrategyOrchestrator`, OMS modify/close, periodic reconcile & MACD fix | `MockBrokerAdapter` E2E loop + Migration `001` + OMS/Position tests pass |
| **Stage 3** | Risk and Financial Integrity | `WP-04` | Implement Decimal math (`GAP-010`), FX `FX_{q->a}` fail-closed (`GAP-001`), unresolved order/unknown exposure lock (`GAP-002`), drawdown/exposure/minStop/step/dailyLoss/E-Stop L3+L5 (`GAP-003`), execution mutex (`GAP-020`) | `100%` pass on `TC-RSK-001..015`, `TC-ORD-001..007`, concurrency race tests (`<50ms` p95) |
| **Stage 4** | Capital.com Demo Acceptance | `WP-05` | Obtain Owner Demo creds (`ASM-02`); execute `33`-step `ATP-DEMO-001` + restart recovery against live Capital.com Demo | Gate `G8` signed off with archived Demo evidence |
| **Stage 5** | AI and Advanced Trading Capabilities | `WP-06` | Build `API-024/027`, `SCR-015..017`, SL/TP edit & exposure UI (`GAP-011`), `GEMINI_MODEL` env + real `dailyLossPct` + `502` tests (`GAP-018`), lazy `mermaid` (`GAP-021`) | All 27 APIs & 18 screens pass; main bundle `<500 kB`; `TC-AI-001,002` pass |
| **Stage 6** | Production Hardening | `WP-07`, `WP-08` | Rate limit, TOTP MFA, `jti` revocation, fail-fast secret, WS ticket, bootstrap guard, headers (`WP-07`); PG16 cutover, PITR drill, JSON correlation logs, `503` health probe, soak tests (`WP-08`) | Gate `G9` Security, PG16 & `RPO/RTO` restore audit passed |
| **Stage 7** | Owner-Controlled Live Trading Authorization | `WP-09` | Verify all 12 Gate `G10` prerequisites, Owner `OD-02` live risk limits, TOTP + `"AUTHORIZE LIVE CAPITAL"` | Explicit Owner Live Authorization (`DISABLED` until signed) |

---

## 8. Engineering Work Packages (`WP-00` – `WP-09`)

### `WP-00` — Baseline Verification, Contradiction Reconciliation & Governance Lock
- **Work Package ID:** `WP-00` *(Stage 0; governance errata preceding historical `WP-001..008`)*
- **Name:** Baseline Truth Reconciliation & Gate `G6` Alignment
- **Objective:** Eliminate contradictory gate (`G7`), test-count (`66` vs `68`), and stale commit (`N/A`) claims in baseline docs while preserving `9ecaf20c` traceability.
- **Scope:** Update `Project-Vision.md:62`, `Test-Cases.md:20`, `API-Specification.md:43`, `Requirements-Traceability-Matrix.md` overclaimed rows, and regenerate `Approved-Baseline-Manifest.md` SHA-256 table **only after** Owner `G6` authorization.
- **Prerequisites:** Owner review of `ATP-AUD-IND-001` and `ATP-GAP-REG-001`.
- **Related GAP IDs:** `GAP-017`
- **Affected modules:** `ATHEER-ENGINEERING-DOCUMENTATION/00-FOUNDATION/Project-Vision.md`, `02-REQUIREMENTS/Requirements-Traceability-Matrix.md`, `05-API/API-Specification.md`, `12-QUALITY-ASSURANCE/Test-Cases.md`, `15-APPROVAL-AND-READINESS/Approved-Baseline-Manifest.md`
- **Required engineering activities:** Reclassify `G7` to `IN_PROGRESS`; fix `"66"` -> `"68"`; split RTM/API status into `CORE_IMPLEMENTED` vs `PENDING_WP`; bind commit `9ecaf20c`; run SHA-256 manifest verifier.
- **Expected deliverables:** Errata commit on `main` + updated `Approved-Baseline-Manifest.md`.
- **Test requirements:** Automated cross-document consistency script (`0` contradictions, `100%` SHA-256 match).
- **Acceptance criteria:** Zero conflicting `G7` or test-count statements across all docs; manifest `0` mismatches.
- **Evidence required for closure:** Git commit SHA + consistency/SHA-256 script stdout.
- **Blocking dependencies:** Owner `G6` / `OD-03` authorization to modify protected baseline files.
- **Owner approval requirements:** `REQUIRED` (`OWNER_DECISION_REQUIRED`).
- **Completion status:** `PENDING_OWNER_APPROVAL`

### `WP-01` — Automated Test Infrastructure, CI Pipeline & Contract/Concurrency Scaffolding
- **Work Package ID:** `WP-01` *(Stage 1; aligns with `ATP-BACKLOG-001` `WP-002`)*
- **Name:** Vitest, Supertest & GitHub Actions CI Foundation
- **Objective:** Establish continuous automated verification for TypeScript, Vite builds, secret hygiene, DB migrations, and V1 core unit/API invariants.
- **Scope:** Install `vitest` & `supertest`; add `npm test` / `npm run test:ci`; create `.github/workflows/ci.yml`; author initial V1 test suites (`auth`, `quantEngine` baseline, `db` Migration `001` dry-run, `api` Zod boundaries, `dist/` secret scan).
- **Prerequisites:** `WP-00` (or concurrent branch development without modifying docs).
- **Related GAP IDs:** `GAP-009`, `GAP-020` (scaffolding)
- **Affected modules:** `package.json`, `vitest.config.ts` (new), `tests/*` (new), `.github/workflows/ci.yml` (new)
- **Required engineering activities:** Configure isolated in-memory/temp-dir SQLite test fixtures; integrate `tsc --noEmit`, `vitest run`, `vite build`, and `dist/` grep secret check in CI.
- **Expected deliverables:** Green CI workflow + passing automated V1 baseline test suite (`>= 20` initial `TC-*` tests).
- **Test requirements:** Run `npm run lint`, `npm test`, `npm run build` cleanly on Node 22 Linux runner.
- **Acceptance criteria:** Every PR executes lint + tests + build + secret scan automatically; `0` skipped silent failures.
- **Evidence required for closure:** GitHub Actions run link/log + Vitest summary report.
- **Blocking dependencies:** None.
- **Owner approval requirements:** `Not Required`
- **Completion status:** `NOT_STARTED`

### `WP-02` — Migration `001` Parity, Event Persistence & Capital.com Adapter Resilience
- **Work Package ID:** `WP-02` *(Stage 2; expands `ATP-BACKLOG-001` `WP-003`)*
- **Name:** 20-Table Database Parity, `IBrokerAdapter`, `MockBrokerAdapter`, & WS/HTTP Resilience
- **Objective:** Bring runtime SQLite schema to full Migration `001` parity (`20` tables, `13` indexes) and decouple broker communication behind resilient `IBrokerAdapter` + `MockBrokerAdapter`.
- **Scope:** Wire idempotent Migration `001` + `schema_migrations` in `db.ts`; add event/snapshot repository helpers; extract `IBrokerAdapter`; implement `MockBrokerAdapter`; harden `CapitalComAdapter` (`1 req/s` session limiter, `10s` `AbortSignal.timeout`, `401`/`429` handling, crossed-quote drop, WS exponential reconnect + stale flag marking, `cancelWorkingOrder()`).
- **Prerequisites:** `WP-01`
- **Related GAP IDs:** `GAP-007`, `GAP-008`
- **Affected modules:** `src/server/db.ts`, `src/server/brokerInterface.ts` (new), `src/server/mockBrokerAdapter.ts` (new), `src/server/capitalAdapter.ts`, `src/server/types.ts`
- **Required engineering activities:** Refactor adapter imports to `IBrokerAdapter` dependency injection; add Zod response validation on broker payloads; implement WS reconnect timer + stale sweep.
- **Expected deliverables:** Upgraded `db.ts` (`20` tables, `13` indexes), `IBrokerAdapter`, `MockBrokerAdapter`, hardened `CapitalComAdapter`.
- **Test requirements:** `TC-DB-001`, `TC-DB-002`, `TC-INT-004,006,007,008`, `TC-MD-001,002` against `MockBrokerAdapter`.
- **Acceptance criteria:** Fresh and existing SQLite DBs migrate cleanly with zero data loss; WS drop sets `stale=true` and reconnects with backoff; `11th` RPS and `2nd` `/session`/s throttled.
- **Evidence required for closure:** Passing CI logs for Migration `001` + adapter resilience tests.
- **Blocking dependencies:** `WP-01`
- **Owner approval requirements:** `Not Required`
- **Completion status:** `NOT_STARTED`

### `WP-03` — Strategy Orchestrator, Candle Dedupe, MACD Fix & Position OMS Lifecycle
- **Work Package ID:** `WP-03` *(Stage 2; expands `ATP-BACKLOG-001` `WP-004`)*
- **Name:** Automated Closed-Bar `StrategyOrchestrator`, Tracked Position Modify/Close & Startup Sweep
- **Objective:** Complete runtime automated strategy execution, persistent OMS tracking for position modify/close/cancel, periodic reconciliation, startup unknown-state sweep, and MACD warm-up accuracy.
- **Scope:** Implement `src/server/strategyOrchestrator.ts` (`COMP-ORCH`); deduplicate/persist `market_candles`; enforce multi-strategy conflict `HOLD`; implement 3-consecutive-loss L1 circuit breaker (`RSK-REQ-004`); route position modify/close/working-order cancel through `executionGateway.ts` writing `order_events`, `executions`, `position_events`, `reconciliation_records`; run startup unknown sweep + `60s` reconcile loop; fix `computeMACD()` null slicing (`GAP-012`).
- **Prerequisites:** `WP-02`
- **Related GAP IDs:** `GAP-004`, `GAP-006`, `GAP-012`, `GAP-002` (startup sweep half)
- **Affected modules:** `src/server/strategyOrchestrator.ts` (new), `src/server/executionGateway.ts`, `src/server/quantEngine.ts`, `server.ts`
- **Required engineering activities:** Wire closed-bar trigger -> `evaluateTradingIntent()` -> `executeApprovedOrder()`; replace direct `capitalAdapter.modifyPosition/closePosition` routes in `server.ts:610-669` with tracked OMS workflows; fix `quantEngine.ts:108-110`.
- **Expected deliverables:** Working `AUTO_DEMO` strategy orchestrator, tracked OMS modify/close, startup recovery sweep, canonical MACD math.
- **Test requirements:** `TC-STRAT-001`, `TC-MD-003`, `TC-RSK-013`, `TC-OMS-001,002`, `TC-POS-001..004`, `TC-QNT-001..007`.
- **Acceptance criteria:** Duplicate bar timestamp ignored; conflicting strategy signals emit `HOLD`; 3 losses raise E-Stop L1; modify/close timeout transitions position to `*_UNKNOWN` and writes event logs; MACD parity `<1e-6`.
- **Evidence required for closure:** CI green run covering `TC-STRAT-*`, `TC-OMS-*`, `TC-POS-*`, `TC-QNT-*`.
- **Blocking dependencies:** `WP-02`
- **Owner approval requirements:** `Not Required`
- **Completion status:** `NOT_STARTED`

### `WP-04` — Centralized Risk Hardening, Decimal Precision & Concurrency Safety
- **Work Package ID:** `WP-04` *(Stage 3; expands `ATP-BACKLOG-001` `WP-005`)*
- **Name:** P0 Risk Engine & Execution Concurrency Hardening (`GAP-001`, `GAP-002`, `GAP-003`, `GAP-010`, `GAP-020`)
- **Objective:** Close every verified financial safety, currency conversion, unresolved exposure, floating-point, Emergency Stop, and concurrency gap in Risk & Execution.
- **Scope:** Install `decimal.js`; refactor `riskEngine.ts` to deterministic Decimal arithmetic; implement live `FX_{q->a}` lookup + `CURRENCY_MISMATCH_BLOCKED` (`GAP-001`); lock `SUBMISSION_PENDING`/`SUBMITTED`/`SUBMISSION_UNKNOWN`/`RECONCILING` orders and `*_UNKNOWN` positions (`409 UNRESOLVED_ORDER_EXPOSURE`, `GAP-002`); enforce `maxDrawdownPct` (`E_peak`), `day_start_balance` daily loss, `maxInstrumentExposurePct`, `minStopDistancePct`, `sizeIncrement` step divisibility, L3 working-order cancellation & L5 disconnect (`GAP-003`); add per-account execution mutex/`BEGIN IMMEDIATE` transaction (`GAP-020`).
- **Prerequisites:** `WP-02`, `WP-03` (for `portfolio_snapshots`, `cancelWorkingOrder`, event tables)
- **Related GAP IDs:** `GAP-001`, `GAP-002`, `GAP-003`, `GAP-010`, `GAP-020`
- **Affected modules:** `package.json` (`decimal.js`), `src/server/riskEngine.ts`, `src/server/executionGateway.ts`, `src/server/db.ts`, `server.ts`
- **Required engineering activities:** Replace float tolerances with `Decimal`; persist `E_peak` and UTC day-start baseline in `portfolio_snapshots`; write concurrent `Promise.all` stress tests and crash-mid-submit recovery tests.
- **Expected deliverables:** Hardened `riskEngine.ts` + `executionGateway.ts` + complete `TC-RSK-001..015`, `TC-ORD-001..007`, `TC-CNT-001` passing suites.
- **Test requirements:** `100%` pass on `TC-RSK-001..015`, `TC-ORD-001..007`, `TC-CNT-001`, `TC-PERF-001` (`<50ms` Risk p95).
- **Acceptance criteria:** Non-USD mismatch blocks without fresh FX; unresolved order returns `409`; `0.15` on `0.1` step fails; realized intraday loss locks trading; `10` concurrent requests cannot breach `maxConcurrentPositions`; L3 cancels working orders & L5 severs adapter.
- **Evidence required for closure:** CI test report + `<50ms` Risk latency benchmark output.
- **Blocking dependencies:** `WP-02`, `WP-03`
- **Owner approval requirements:** `Not Required`
- **Completion status:** `NOT_STARTED`

### `WP-05` — Capital.com Demo End-to-End Acceptance (`Gate G8`)
- **Work Package ID:** `WP-05` *(Stage 4; aligns with `ATP-BACKLOG-001` `WP-001`)*
- **Name:** Live Capital.com Demo Verification & Restart Recovery Execution
- **Objective:** Validate ATHEER end-to-end against real `demo-api-capital.backend-capital.com` and `wss://api-streaming-capital.backend-capital.com/connect` infrastructure.
- **Scope:** Execute all 33 steps of `ATP-DEMO-001`: Demo login, account sync, Gold/Oil quotes, Risk pass/reject checks, Market order fill, `/confirms`, SL/TP modify, manual close, reconcile, simulated server restart recovery, and Emergency Stop verification.
- **Prerequisites:** `WP-01`, `WP-02`, `WP-03`, `WP-04`, **Owner Demo Credentials (`ASM-02`)**
- **Related GAP IDs:** `GAP-005`
- **Affected modules:** Full stack running against Capital.com Demo
- **Required engineering activities:** Run guided Demo verification script/session; capture redacted REST/WS/DB evidence; reconcile all test positions to `0` open exposure afterward.
- **Expected deliverables:** Executed `ATP-DEMO-001` Verification Report (`33/33` steps) + Gate `G8` sign-off record.
- **Test requirements:** `TC-DEMO-001`, `TC-INT-001..003,005`.
- **Acceptance criteria:** Every step of `ATP-DEMO-001` passes against real Capital.com Demo with zero unhandled errors and zero lingering open test positions.
- **Evidence required for closure:** Redacted Demo verification log + SQLite audit export + Owner `G8` acceptance.
- **Blocking dependencies:** `WP-04` + Owner `ASM-02` Demo credentials.
- **Owner approval requirements:** `REQUIRED` (Owner supplies `ASM-02` & signs Gate `G8`).
- **Completion status:** `BLOCKED` (`ASM-02` & `WP-04`)

### `WP-06` — Workstation UI Completion, AI Hardening & Bundle Optimization
- **Work Package ID:** `WP-06` *(Stage 5; aligns with `ATP-BACKLOG-001` `WP-006`)*
- **Name:** `SCR-015..017`, `API-024/027`, SL/TP & Exposure UI Controls, AI Config & `mermaid` Split
- **Objective:** Achieve 100% REST (`27/27`) and UI (`18/18`) spec parity, harden AI context/configuration, and eliminate the 1.5MB Vite bundle warning.
- **Scope:** Implement `GET /api/v1/notifications`, `POST /api/v1/notifications/:id/read` (`API-024`), `GET /api/v1/reports/performance` (`API-027`); build `SCR-015` Notifications drawer, `SCR-016` Performance Analytics view, `SCR-017` Settings panel; add `maxInstrumentExposurePct` input in `RiskCenterView.tsx` and SL/TP modify dialog in `WorkstationView.tsx`; parameterize `GEMINI_MODEL` & wire real `dailyLossPct` (`GAP-018`); lazy-load `mermaid` (`GAP-021`).
- **Prerequisites:** `WP-03`, `WP-04`
- **Related GAP IDs:** `GAP-011`, `GAP-018`, `GAP-021`
- **Affected modules:** `server.ts`, `src/server/aiService.ts`, `src/components/RiskCenterView.tsx`, `src/components/WorkstationView.tsx`, `src/components/DocsRepositoryView.tsx`, new UI views
- **Required engineering activities:** Build backend analytics/notification endpoints; update frontend tabs/modals; add mocked AI error-isolation tests (`TC-AI-001,002`); refactor `mermaid` import to dynamic `import()`.
- **Expected deliverables:** Complete 27-API / 18-screen Workstation, AI tests, `<500 kB` main bundle build.
- **Test requirements:** `TC-UI-001..005`, `TC-ANA-001`, `TC-AI-001,002`, `npm run build` chunk audit.
- **Acceptance criteria:** All UI workflows and AI failure tests pass; `vite build` main chunk `<500 kB`.
- **Evidence required for closure:** Passing CI test run + Vite bundle report.
- **Blocking dependencies:** `WP-03`, `WP-04`
- **Owner approval requirements:** `Not Required`
- **Completion status:** `NOT_STARTED`

### `WP-07` — Application Security, Auth, MFA & Secrets Hardening
- **Work Package ID:** `WP-07` *(Stage 6; security half of `ATP-BACKLOG-001` `WP-007`)*
- **Name:** Production Auth, Rate Limiting, TOTP MFA (`SEC-006`), Revocation, Headers & Secrets Hygiene
- **Objective:** Remediate every application security vulnerability prior to non-localhost or cloud deployment.
- **Scope:** Require `ATHEER_SESSION_SECRET` (min 32 bytes) on `NODE_ENV=production` boot; HMAC-normalize `ATHEER_OWNER_PASSCODE`; add login rate limiter (`5 fails/15m` -> `429`); implement `revoked_sessions` (`jti` denylist) + `POST /api/v1/auth/logout`; implement TOTP MFA (`SEC-006`) for Live authorization/connect; replace WS query `?token=` with single-use `POST /auth/ws-ticket`; guard `/auth/claim` with `ATHEER_BOOTSTRAP_TOKEN` in production; validate `/broker/time` with Zod; mount `helmet`/CSP/HSTS; purge UI-supplied broker creds on explicit `disconnect()`; complete `.env.example`.
- **Prerequisites:** `WP-01`, `WP-02`
- **Related GAP IDs:** `GAP-013`, `GAP-015`, `GAP-019`
- **Affected modules:** `src/server/auth.ts`, `server.ts`, `src/server/capitalAdapter.ts`, `src/App.tsx`, `.env.example`, `package.json` (`helmet`, `otpauth`/TOTP)
- **Required engineering activities:** Add security middleware and persistence tables; update frontend Lock Session + WS ticket handshake + TOTP prompt modal for Live actions.
- **Expected deliverables:** Security-hardened auth/WS/headers layer + security integration test suite.
- **Test requirements:** `TC-SEC-001..005` + custom exploit checks (`429`, `401` revoked, `403` remote claim, TOTP fail/pass, WS ticket replay reject).
- **Acceptance criteria:** All OWASP/ATHEER threat controls (`TH-001..012`) verified by automated tests.
- **Evidence required for closure:** CI security test log + `helmet` header verification.
- **Blocking dependencies:** `WP-01`, `WP-02`
- **Owner approval requirements:** `Not Required` (Operational TOTP seed enrollment occurs with Owner before `G9`/`G10`)
- **Completion status:** `NOT_STARTED`

### `WP-08` — PostgreSQL 16 Production Adapter, Observability & Backup/Restore Readiness (`Gate G9`)
- **Work Package ID:** `WP-08` *(Stage 6; infrastructure half of `ATP-BACKLOG-001` `WP-007`)*
- **Name:** PostgreSQL 16 Cutover, Structured Observability, Backup/PITR Drill & Load Soak
- **Objective:** Achieve Gate `G9` Production Readiness with cloud-grade persistence, observability, and verified disaster recovery.
- **Scope:** Add `pg` dependency & async repository adapter supporting SQLite WAL (dev/test) and PostgreSQL 16 (`DATABASE_URL`, `NUMERIC(18,8)`, `schema_migrations`); implement `pino` JSON redacting logger + `X-Correlation-Id` middleware + live DB `SELECT 1` `/api/v1/system/health` (`503` on failure) + `/metrics`; script & execute encrypted backup/restore drill (`RPO <= 24h`, `RTO <= 30m`); run PG16 concurrency soak (`GAP-020`).
- **Prerequisites:** `WP-02`, `WP-05`, `WP-07`, **Owner Decision `OD-01`**
- **Related GAP IDs:** `GAP-014`, `GAP-016`, `GAP-020` (PG soak)
- **Affected modules:** `package.json` (`pg`, `pino`), `src/server/db.ts`, `src/server/logger.ts` (new), `server.ts`, `scripts/backup-restore-drill.*` (new)
- **Required engineering activities:** Run full test suite against PostgreSQL 16 service container in CI; verify zero `console` secret leaks; execute timed backup/restore drill.
- **Expected deliverables:** Dual-dialect repository, observability stack, verified PITR/restore drill report, Gate `G9` Readiness package.
- **Test requirements:** `TC-OPS-001`, `TC-OPS-002`, `TC-OPS-003`, PG16 CI suite (`68/68` non-live tests + concurrency soak).
- **Acceptance criteria:** PG16 CI suite passes 100%; DB outage returns `503` on `/system/health`; backup/restore completes inside `RTO <= 30m`.
- **Evidence required for closure:** PG16 CI log + timed restore drill report + Gate `G9` Owner review.
- **Blocking dependencies:** `WP-05`, `WP-07`, Owner `OD-01`
- **Owner approval requirements:** `REQUIRED` (`OD-01` target cloud/PG infrastructure & `G9` approval)
- **Completion status:** `NOT_STARTED`

### `WP-09` — Owner-Controlled Live Trading Authorization Gate (`Gate G10`)
- **Work Package ID:** `WP-09` *(Stage 7; aligns with `ATP-BACKLOG-001` `WP-008`)*
- **Name:** Gate `G10` Live Capital Governance & Controlled Activation
- **Objective:** Provide a controlled, auditable, strictly owner-authorized gate before `allow_live_execution` may ever leave `0`.
- **Scope:** Verify all 12 Gate `G10` prerequisites (Section 16); record Owner `OD-02` authoritative live risk limits; execute live account read-only balance verification (`LOWEST_RISK` sync check only, zero orders); record TOTP-verified `"AUTHORIZE LIVE CAPITAL"` audit trail.
- **Prerequisites:** `WP-05` (`Gate G8` Passed), `WP-08` (`Gate G9` Passed), **Owner `OD-02` Authorization**
- **Related GAP IDs:** None (Governance Gate protecting Live Capital; depends on closure of all `P0`/`P1`/`P2` gaps `GAP-001..020`)
- **Affected modules:** `risk_policies` runtime record (explicit Owner action only), `Owner-Approval-Record.md`
- **Required engineering activities:** Pre-flight checklist verification only; **zero automated activation allowed**.
- **Expected deliverables:** Signed Gate `G10` Owner Authorization Record + verified Live account sync audit event.
- **Test requirements:** `TC-SEC-004`, `TC-RSK-010` (confirming Live stays blocked right up until final TOTP + Owner phrase).
- **Acceptance criteria:** All 12 Section 16 prerequisites independently verified and signed by Project Owner.
- **Evidence required for closure:** Signed `G10` Owner record + immutable `LIVE_TRADING_AUTHORIZED` audit event.
- **Blocking dependencies:** `WP-05`, `WP-06`, `WP-07`, `WP-08`, Owner `OD-02`.
- **Owner approval requirements:** `REQUIRED` (`OWNER_DECISION_REQUIRED` — Absolute Owner Authority).
- **Completion status:** `DISABLED / OWNER-GATED`

---

## 9. Dependency Graph

```mermaid
flowchart LR
    WP00["WP-00: Stage 0 Gov & Truth Lock<br/>(GAP-017) [Owner G6]"] --> WP01["WP-01: Stage 1 Vitest & CI<br/>(GAP-009, GAP-020)"]
    WP01 --> WP02["WP-02: Stage 2 DB 20-Tbl & IBrokerAdapter<br/>(GAP-007, GAP-008)"]
    WP02 --> WP03["WP-03: Stage 2 Orchestrator & OMS<br/>(GAP-004, GAP-006, GAP-012)"]
    WP02 --> WP04["WP-04: Stage 3 Risk P0 & Decimal<br/>(GAP-001..003, GAP-010, GAP-020)"]
    WP03 --> WP04
    WP04 --> WP05["WP-05: Stage 4 Demo G8<br/>(GAP-005) [Needs ASM-02]"]
    WP03 & WP04 --> WP06["WP-06: Stage 5 UI/AI/Bundle<br/>(GAP-011, GAP-018, GAP-021)"]
    WP01 & WP02 --> WP07["WP-07: Stage 6 Security/MFA/Auth<br/>(GAP-013, GAP-015, GAP-019)"]
    WP05 & WP07 --> WP08["WP-08: Stage 6 PG16 & Obs G9<br/>(GAP-014, GAP-016, GAP-020) [Needs OD-01]"]
    WP06 & WP08 --> WP09["WP-09: Stage 7 Live Gate G10<br/>[OWNER_DECISION_REQUIRED OD-02]"]
```

---

## 10. Milestone Definitions

| Milestone | Linked WPs | Entry Criteria | Exit Criteria |
|---|---|---|---|
| **`MS-0` Truth & Test Shield** | `WP-00`, `WP-01` | Audit package reviewed; Owner `G6` decision recorded for `WP-00` | `0` doc contradictions; Vitest + CI running on every commit |
| **`MS-1` Core Trading & Risk Integrity** | `WP-02`, `WP-03`, `WP-04` | `MS-0` green | `MockBrokerAdapter`, `20` tables/`13` indexes, `StrategyOrchestrator`, OMS modify/close, Decimal math, `GAP-001..003`, & concurrency tests `100%` green |
| **`MS-2` Demo Acceptance (`G8`)** | `WP-05` | `MS-1` green + Owner supplies Demo credentials (`ASM-02`) | `33/33` steps of `ATP-DEMO-001` verified on live Capital.com Demo |
| **`MS-3` Workstation & AI Parity** | `WP-06` | `MS-1` green | `27/27` APIs, `18/18` screens, `GEMINI_MODEL` + `502` tests, main bundle `<500 kB` |
| **`MS-4` Production Readiness (`G9`)** | `WP-07`, `WP-08` | `MS-2` + `MS-3` green + `OD-01` | Security/MFA tests pass, PG16 CI green, `503` health probe, `RPO/RTO` restore drill passed |
| **`MS-5` Owner Live Gate (`G10`)** | `WP-09` | `MS-4` green + `OD-02` signed | Owner TOTP + `"AUTHORIZE LIVE CAPITAL"` recorded (`DISABLED` until signed) |

---

## 11. Acceptance Gates

- **Gate `G6` (Baseline & Recovery Package Approval):** Owner approves `ATP-AUD-IND-001`, `ATP-GAP-REG-001`, `ATP-REC-PLAN-001`, and `WP-00` errata.
- **Gate `G7` (Implementation Acceptance — Currently `IN_PROGRESS / NOT PASSED`):** Passes **only** upon completion of `WP-01`, `WP-02`, `WP-03`, `WP-04`, and `WP-06` with `100%` automated offline `TC-*` pass rate.
- **Gate `G8` (Demo Trading Acceptance):** Passes upon `WP-05` (`ATP-DEMO-001` 33-step live Demo verification using `ASM-02`).
- **Gate `G9` (Production Readiness):** Passes upon `WP-07` + `WP-08` (Security, TOTP MFA, PG16, Observability, PITR drill).
- **Gate `G10` (Live Capital Authorization):** Strictly isolated Owner-only authorization (`WP-09`).

---

## 12. Verification and Testing Strategy

1. **Test Pyramid & Suites**:
   - **Unit (`tests/unit/`)**: `quantEngine` (including MACD fix `GAP-012`), `riskEngine` (`GAP-001..003`, Decimal `GAP-010`), `auth` (`scrypt`, HMAC, TOTP, rate limit).
   - **Contract (`tests/contract/`)**: Zod verification of Capital.com mock REST/WS payloads (`GAP-007`, `GAP-020`) and OpenAPI `27/27` route conformity.
   - **Integration (`tests/integration/`)**: Supertest against Express + SQLite WAL (and PG16 in `WP-08` CI) covering `ExecutionGateway`, OMS transitions, `/positions/:dealId/modify` & `/close`, and `StrategyOrchestrator`.
   - **Concurrency & Recovery (`tests/reliability/`)**: `Promise.all` parallel intent race (`GAP-020`), simulated mid-submit crash -> `SUBMISSION_UNKNOWN` -> startup sweep (`GAP-002`), WS drop -> stale block -> reconnect (`GAP-007`).
   - **Performance & Security (`tests/nfr/`)**: Risk engine `<50ms` p95 benchmark (`TC-PERF-001`), brute-force `429` lock, `jti` revocation, `dist/` zero-secret scan.

---

## 13. Security and Risk Controls

- **Fail-Closed Financial Boundary**: Every order intent (manual, strategy, AI-assisted) must obtain a fresh (`<= 60s`), `APPROVED` `risk_assessments` ID prior to `executeApprovedOrder()`.
- **Non-Bypassable Locks**: Unresolved orders (`SUBMISSION_UNKNOWN`, `RECONCILING`), `*_UNKNOWN` positions, currency mismatches without fresh FX (`CURRENCY_MISMATCH_BLOCKED`), stale quotes (`> maxDataAgeMs`), and E-Stop `>= 2` always fail closed.
- **Defense-in-Depth Auth (`WP-07`)**: Production boot refuses to run with ephemeral `ATHEER_SESSION_SECRET`; `/auth/claim` requires `ATHEER_BOOTSTRAP_TOKEN` or pre-configured `ATHEER_OWNER_PASSCODE`; login enforces `5/15m` rate limiting; Live actions enforce TOTP MFA (`SEC-006`).

---

## 14. Demo Trading Completion Strategy

ATHEER maintains an **explicit, non-negotiable separation** between simulated offline testing and real Capital.com Demo verification:

| Dimension | Simulated Offline Verification (`WP-01`–`WP-04`) | Actual Capital.com Demo Verification (`WP-05` / `G8`) |
|---|---|---|
| **Broker Target** | `MockBrokerAdapter` (in-memory deterministic simulator) | Live `demo-api-capital.backend-capital.com` + `wss://api-streaming-capital.backend-capital.com/connect` |
| **Credentials Needed** | None (`CI` safe) | Owner Demo API key, identifier, password (`ASM-02`) |
| **Verified Capabilities** | Math, Decimal precision, state machine transitions, concurrency mutex, crash recovery | Real RSA key fetch, CST/X-SECURITY-TOKEN headers, live Epic specs (`GOLD`/`OIL_CRUDE`), real `/confirms/{dealReference}`, real WS tick frames |
| **Sufficiency for `G8`** | **Insufficient alone** (proves logic, not broker integration) | **Mandatory** for Gate `G8` sign-off |

---

## 15. Production Hardening Strategy

Executed in `WP-07` and `WP-08` prior to cloud hosting:
1. Replace local-only SQLite coupling with dual-dialect `DbClient` supporting managed PostgreSQL 16 (`NUMERIC(18,8)`, TLS, `schema_migrations`).
2. Enforce `helmet` CSP/HSTS headers, `ATHEER_SESSION_SECRET` startup assertion, TOTP MFA, `jti` token revocation, login rate limiting, and single-use WS tickets.
3. Replace static health check and `console.log` with live DB-probing `/api/v1/system/health` (`503` on failure), secret-redacting JSON logs (`X-Correlation-Id`), and `/metrics`.
4. Prove backup & restore automation (`RPO <= 24h`, `RTO <= 30m`) before allowing persistent production traffic.

---

## 16. Live Trading Authorization Governance (`Stage 7` / Gate `G10`)

Completion of software development (`WP-01`–`WP-08`) **never** grants permission to trade live capital. All **12** prerequisites below must be verified and explicitly signed by the Project Owner before `allow_live_execution` may transition from `0` to `1`:

1. **Explicit Owner Authorization**: Signed Gate `G10` record (`Owner-Approval-Record.md`) + interactive `"AUTHORIZE LIVE CAPITAL"` confirmation.
2. **Demo Acceptance Evidence**: Passed and archived `WP-05` (`ATP-DEMO-001` 33-step report, Gate `G8`).
3. **Production Security Acceptance**: Passed `WP-07` security suite (TOTP MFA, rate limiting, `jti` revocation, bootstrap lock, headers, zero leaked secrets).
4. **Capital Allocation Approval**: Written Owner specification (`OD-02`) of funded Live account equity allocation.
5. **Maximum Leverage Constraints**: Verified instrument-level CFD leverage caps aligned with Owner risk tolerance.
6. **Maximum Daily Loss**: Authoritative `maxDailyLossPct` (`day_start_balance` enforced) approved by Owner.
7. **Maximum Drawdown**: Authoritative `maxDrawdownPct` (`E_peak` enforced) approved by Owner.
8. **Maximum Position Exposure**: Authoritative `maxInstrumentExposurePct` and `maxConcurrentPositions` approved by Owner.
9. **Emergency Shutdown Capability**: Live-verified E-Stop Levels 1–5 (`WP-04`) capable of immediate strategy pause, working-order cancel, position liquidation, and adapter disconnect.
10. **Broker Account Verification**: Read-only `syncAccounts('LIVE')` check confirming correct Capital.com Live account ID, base currency, and initial margin balance (zero orders placed).
11. **Recovery Readiness**: Verified `WP-08` PostgreSQL 16 PITR/restore drill (`RPO <= 24h`, `RTO <= 30m`) and startup `SUBMISSION_UNKNOWN` recovery sweep (`WP-03`).
12. **Complete Execution Audit Trail**: Confirmed immutable logging in `audit_events`, `order_events`, `executions`, `position_events`, and `reconciliation_records`.

---

## 17. Git and Repository Governance

### Mandatory Repository Protection Rules (§18)

1. Do **not** reset, squash-erase, or recreate `https://github.com/AtheerTrader/AtheerOS`.
2. Do **not** replace the Modular Monolith architecture without an approved ADR.
3. Do **not** delete existing `ATHEER-ENGINEERING-DOCUMENTATION/` files to simplify the baseline.
4. Do **not** modify original baseline documents outside an explicitly approved `WP-00` / Gate `G6` errata commit.
5. Do **not** modify `Approved-Baseline-Manifest.md` without explicit Owner authorization.
6. Do **not** fabricate historical acceptance, owner signatures, or unexecuted test passes.
7. Do **not** mark incomplete or unexecuted work as `COMPLETED` or `VERIFIED`.
8. Do **not** claim tests passed unless executed with captured stdout/CI artifacts.
9. Do **not** activate live trading (`allow_live_execution` stays `0`).
10. Do **not** change broker account configuration or submit live orders during development.
11. Do **not** introduce unrelated refactoring outside the active Work Package scope.
12. Preserve all verified V1 implementation and approved decisions unless modified through formal ADR/Change Control.

---

## 18. Documentation Maintenance Policy

- All code PRs modifying APIs, schemas, risk formulas, or UI screens must update `OpenAPI.yaml`, SQL migrations, `ATP-RTM-001`, and `ATP-IMPLEMENTATION-GAP-REGISTER.md` within the **same PR** (subject to `WP-00` baseline unlock).
- Separate historical audit baseline (`9ecaf20c`) from evolving current HEAD SHAs in all revision tables.

---

## 19. Engineering Session Continuity Protocol

Every future human or AI engineering session **must** execute both checklists verbatim so work resumes cleanly from the latest verified commit without repeating completed work or breaking invariants.

### 19.1 Pre-Work Protocol (Before Modifying Any File)

1. **Inspect the current repository state:** Verify workspace files match remote repository tree (`git status` / GitHub tree API).
2. **Confirm branch and latest commit:** Verify active branch (`main` or feature branch off `main`) and record exact HEAD SHA vs historical baseline `9ecaf20c0ae70001e2a87de8595d99c39b1a1462`.
3. **Inspect working tree status:** Confirm zero uncommitted drift or leftover artifacts before starting.
4. **Read applicable project instructions:** Read governing ATHEER project governance and security rules.
5. **Inspect relevant architecture and engineering documents:** Read `ATP-IMPLEMENTATION-GAP-REGISTER.md`, `ATP-ENGINEERING-RECOVERY-AND-CONTINUITY-PLAN.md`, and target subsystem specs in `ATHEER-ENGINEERING-DOCUMENTATION/`.
6. **Review recent commits and changes:** Inspect `git log -n 10` to understand what prior sessions actually completed and verified.
7. **Review open gaps and their dependencies:** Check `GAP-*` statuses and confirm all upstream dependencies (`WP-*`) are `Resolved` before starting dependent work.
8. **Confirm the latest accepted milestone:** Verify which `MS-*` / `WP-*` items have recorded closure evidence (never assume docs equal implemented code).
9. **Identify the exact scope of the current task:** Declare the single target `WP-*` and exact `GAP-*` IDs being addressed; forbid unrelated edits.
10. **Establish the verification plan:** List exact `npm run lint`, `npm test`, `npm run build`, migration dry-run, and `TC-*` checks required to close the target `GAP-*`.

### 19.2 Post-Work Protocol (After Completing Changes)

1. **Run relevant automated tests:** Execute `npm test` (including new/updated `TC-*` tests) and record exact pass/fail counts.
2. **Perform applicable static and security checks:** Run `npm run lint` (`tsc --noEmit`), `npm run build`, and `dist/` secret scan.
3. **Verify affected interfaces and contracts:** Validate changed REST routes against `OpenAPI.yaml` / Zod schemas and DB changes against Migration `001` parity.
4. **Inspect the final diff:** Review `git diff` line-by-line to verify zero unintended edits, zero protected baseline violations, and `allow_live_execution = 0`.
5. **Record actual verification results:** Capture exact command outputs (no paraphrased or assumed pass claims).
6. **Update relevant gap statuses:** Transition `GAP-*` in `ATP-IMPLEMENTATION-GAP-REGISTER.md` only when every Acceptance Criterion and Verification Method passes.
7. **Update documentation where required:** Update `WP-*` completion status, `OpenAPI.yaml`, or `ATP-RTM-001` as authorized.
8. **Record commit and evidence references:** Populate `Closure Evidence` with the exact commit SHA and CI/test artifact references.
9. **Identify remaining blockers:** Explicitly note any remaining `Open` / `Blocked` gaps or pending Owner decisions (`ASM-02`, `OD-01`, `OD-02`, `G6`).
10. **Produce a formal engineering handover report:** Summarize changed files, exact verified checks, updated `GAP-*`/`WP-*` statuses, and the exact next `WP-*` for the subsequent session.

---

## 20. Change Control and ADR Governance

- Any modification to architectural boundaries (e.g., broker adapter contract, DB engine, auth mechanism, risk formula, AI authority boundary) requires a versioned ADR entry (`ADR-021+`) in `03-ARCHITECTURE/ADR-Register.md` and Owner approval if it affects exposure, security posture, or deployment topology.

---

## 21. Regression Prevention Strategy

- Mandatory CI checks on every commit (`WP-01`): `tsc --noEmit`, `vitest run`, `vite build`, Migration `001` dry-run, and `dist/` secret regex check.
- Dedicated non-regression assertions for `GAP-001` (FX mismatch), `GAP-002` (unresolved exposure), `GAP-003` (risk rules), `GAP-010` (Decimal trap inputs), `GAP-013` (auth/MFA/rate-limit), and `GAP-020` (concurrent race).

---

## 22. Risk and Blocker Management

| Risk / Blocker | Likelihood | Impact | Mitigation / Fallback |
|---|---|---|---|
| **Delayed Owner Demo Credentials (`ASM-02`)** | Medium | Blocks `WP-05` (`G8`) | Execute `WP-00`–`WP-04`, `WP-06`, `WP-07` cleanly offline using `MockBrokerAdapter`; run `WP-05` immediately upon credential provision |
| **Capital.com Live API Payload Drift (`UNVERIFIED`)** | Medium | Contract mismatch in `WP-05` | Isolate parser inside `CapitalComAdapter` (`IBrokerAdapter`) with defensive Zod validation (`GAP-020`) |
| **TOCTOU Race Under Multi-Strategy Load** | High (if unaddressed) | Limit breach | Enforce per-account mutex / `BEGIN IMMEDIATE` in `WP-04` and verify via `Promise.all` concurrency tests |
| **Pre-Release TypeScript `^7.0.2` Compatibility** | Low–Medium | CI instability | Monitor `tsc --noEmit` in `WP-01` CI; pin or align only via approved ADR if compiler regressions appear |

---

## 23. Owner Approval Requirements

All four decisions remain explicitly reserved for the Project Owner (`OWNER_DECISION_REQUIRED`):
1. **`OD-AUD-01` / `G6` (`WP-00`)**: Approve this 3-document Audit/Gap/Recovery package and authorize `WP-00` errata to reconcile `G7`, `68` TCs, RTM split status, and `Approved-Baseline-Manifest.md`.
2. **`ASM-02` (`WP-05` / `G8`)**: Supply Capital.com Demo credentials and sign off Gate `G8` Demo Acceptance.
3. **`OD-01` (`WP-08` / `G9`)**: Select cloud hosting region & managed PostgreSQL 16 environment and sign off Gate `G9` Production Readiness.
4. **`OD-02` (`WP-09` / `G10`)**: Authorize Live Capital parameters, complete TOTP enrollment, and execute explicit `"AUTHORIZE LIVE CAPITAL"` sign-off.

---

## 24. Definition of Done

A Work Package (`WP-00`–`WP-09`) is `COMPLETED` only when **all** of the following hold:
1. All mapped `GAP-*` Acceptance Criteria are satisfied in committed code/config.
2. `npm run lint` (`tsc --noEmit`), `npm test` (relevant `TC-*` suites), and `npm run build` pass with zero errors.
3. `dist/` bundle scan confirms zero secret leaks.
4. Database changes maintain SQLite WAL + PostgreSQL 16 parity and pass migration dry-runs.
5. Affected documentation and Gap Register statuses are updated with exact commit SHAs and empirical test logs.
6. Live trading remains `DISABLED` (`allow_live_execution = 0`) across `WP-00`–`WP-08`.

---

## 25. Final Completion Criteria & Package Validation Matrix

ATHEER Trading Pro reaches **Controlled Demo Readiness** upon closure of `WP-00`–`WP-05` (`Gate G8`), **Production Operational Readiness** upon closure of `WP-06`–`WP-08` (`Gate G9`), and **Owner-Authorized Live Capability** exclusively upon signed completion of `WP-09` (`Gate G10`).

### Cross-Document Package Validation Matrix (§24)

| # | Validation Requirement | Verification Result | Verified Details |
|---|---|---|---|
| 1 | All three documents identify the same project & repository | `VERIFIED` | `ATHEER Trading Pro` / `https://github.com/AtheerTrader/AtheerOS` / branch `main` across all 3 docs |
| 2 | Historical and current commits are distinguished correctly | `VERIFIED` | Historical Audit Baseline & Current HEAD both verified at `9ecaf20c0ae70001e2a87de8595d99c39b1a1462` |
| 3 | All Audit Finding IDs are unique | `VERIFIED` | `AUD-001` through `AUD-025` (`25` unique findings) |
| 4 | All Gap IDs are unique | `VERIFIED` | `GAP-001` through `GAP-021` (`21` unique gaps; `GAP-001..003` preserved & revalidated) |
| 5 | All Work Package IDs are unique | `VERIFIED` | `WP-00` through `WP-09` (`10` unique packages mapped across Stages 0–7) |
| 6 | Every cross-reference (`AUD-*` <-> `GAP-*` <-> `WP-*`) resolves | `VERIFIED` | Every `AUD-*` maps to >=1 `GAP-*`; every `GAP-*` references its `AUD-*` and maps to >=1 `WP-*` |
| 7 | Every Critical finding has an actionable disposition | `VERIFIED` | `AUD-001..005` -> `GAP-001, GAP-002, GAP-005, GAP-009, GAP-013` -> `WP-01, WP-04, WP-05, WP-07` |
| 8 | Every P0/P1 gap has defined remediation & acceptance criteria | `VERIFIED` | All `7` P0 and `8` P1 gaps include all 20 mandatory §10 fields |
| 9 | Every Work Package has verifiable deliverables & closure evidence | `VERIFIED` | All `10` WPs (`WP-00..09`) include all 15 mandatory §16 fields |
| 10 | No unsupported completion claim exists | `VERIFIED` | Live Capital.com execution, `63/68` tests, and AI live calls explicitly flagged as unexecuted |
| 11 | No original baseline document modified or represented as approved | `VERIFIED` | `ATHEER-ENGINEERING-DOCUMENTATION/` (`74/74` manifest SHA-256) untouched; `G6` pending |
| 12 | Owner approval remains pending where required | `VERIFIED` | All 3 documents marked `PENDING_OWNER_APPROVAL` with unfilled signature tables |
| 13 | Live trading remains disabled pending separate authorization | `VERIFIED` | `allow_live_execution = 0`, `WP-09` (`G10`) strictly `DISABLED / OWNER-GATED` |
| 14 | Continuity protocol is practical & executable | `VERIFIED` | 10-step Pre-Work & 10-step Post-Work protocol codified in Section 19 |
