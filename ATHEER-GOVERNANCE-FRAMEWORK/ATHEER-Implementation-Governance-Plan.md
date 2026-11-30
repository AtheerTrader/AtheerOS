# ATHEER Trading Pro — Implementation Governance Plan (Gate 2)

## 1. Document Control

| Field | Value |
|---|---|
| **Document ID** | `ATP-GOV-G2-001` |
| **Document Title** | Implementation Governance Plan — Gate 2 (`G7` Alignment) |
| **Version** | `1.0.0` |
| **Status** | `IN_PROGRESS_PENDING_G1_AND_OPEN_WPS` |
| **Gate Mapping** | **Gate 2 — Implementation** *(Aligns to Implementation Acceptance Gate `G7`)* |
| **Recovery Reference** | `ATHEER-AUDIT-AND-CONTINUITY/ATP-ENGINEERING-RECOVERY-AND-CONTINUITY-PLAN.md` (`ATP-REC-PLAN-001`, `WP-00`–`WP-09`) |
| **Approval Authority** | Chief Systems Engineer (Technical Review) & Project Owner (Gate 2 Acceptance) |
| **Creation Date** | `2026-11-30` |

---

## 2. Gate 2 Specification (12 Mandatory Governance Dimensions)

### 2.1 Purpose
Govern the incremental, traceable software construction of ATHEER Trading Pro across all 20 platform subsystems in strict compliance with the approved baseline, preventing unapproved architectural drift, incomplete safety boundaries, or unverified completion claims.

### 2.2 Scope (20 Mandatory Implementation Subsystems)
1. Web-Based Application Foundation (`React 19`, `Vite 8`, `TypeScript`, `Express` on port 3000)
2. Authentication & Authorization (`src/server/auth.ts`: `scrypt`, HMAC-SHA256 tokens, bootstrap guard)
3. User Interface & Trading Dashboard (`src/App.tsx`, `WorkstationView.tsx`, `RiskCenterView.tsx`, etc.)
4. Backend Services & API Architecture (`server.ts`, Zod validation, `/api/v1/*`)
5. Database & Persistence Layer (`src/server/db.ts`, SQLite WAL + Migration `001` PostgreSQL 16 parity)
6. Real-Time Market Data Infrastructure (`CapitalComAdapter` WebSocket + `/ws/stream`)
7. Capital.com Broker Integration (`src/server/capitalAdapter.ts`)
8. Account Management (`DEMO` and `LIVE` isolated accounts & `portfolio_snapshots`)
9. Trading Instrument Management (`instruments` catalog: Gold, WTI/Brent Oil, Silver, Forex, Indices)
10. Algorithmic Trading Engine (`src/server/quantEngine.ts` + planned `StrategyOrchestrator`)
11. Strategy Management & Execution (`strategies` table, `ADVISORY` / `AUTO_DEMO` modes)
12. Centralized Risk Management Engine (`src/server/riskEngine.ts`)
13. Order Management System (`orders` state machine, idempotency `client_order_id`)
14. Position Management System (`positions` table, SL/TP & close workflows)
15. Execution Reconciliation (`reconcilePositions()` + `/api/v1/reconciliation/run`)
16. AI-Powered Decision Support (`src/server/aiService.ts`, strictly `advisoryOnly = true`)
17. Technical Analysis & Indicator Infrastructure (EMA, RSI, ATR, Bollinger Bands, MACD, ADX)
18. Notifications & Audio Alerts (`notifications` table & alert endpoints)
19. Platform Settings & Configuration (Owner-configurable capital, leverage, currency, risk policies, versioned history)
20. Monitoring, Logging, Audit Trails & Operational Controls (`audit_events`, `risk_config_audit_trail`, Emergency Stop L0–L5)

### 2.3 Required Inputs
- Gate 1 Approved Baseline (`ATP-BLN-001 v3.0.0`) or explicitly authorized remediation scope (`WP-00`–`WP-09`).
- `ATP-GAP-REG-001` (`GAP-001`–`GAP-021`) and `ATHEER-Requirements-Traceability-Matrix.md`.

### 2.4 Responsible Roles
- **Principal Software Architect**: Enforces modular separation (`Market Data` -> `Quant/Strategy` -> `Risk Engine` -> `Execution Gateway` -> `Broker Adapter`) and ADR compliance.
- **Quantitative & Risk Systems Engineer**: Implements exact `decimal.js` sizing, FX normalization, exposure/drawdown/leverage limits, and automated unit/integration tests.
- **Security Engineer**: Enforces fail-closed auth, secret isolation, Zod input validation, parameterized SQL, and TOTP/rate-limit hardening.
- **QA & Release Engineer**: Maintains automated test suite (`vitest`), `tsc --noEmit`, `vite build`, and CI pipeline gates.

### 2.5 Required Activities
- Preserve existing verified modules (`Build Once, Develop Continuously`).
- Track every material architectural modification via ADR and `ATHEER-Engineering-Change-Control-Policy.md`.
- Maintain strict separation between `DEMO` and `LIVE` policies, accounts, and authorizations; keep `allow_live_execution = 0` by default.
- Route 100% of manual and automated trading intents through `evaluateTradingIntent()` -> `executeApprovedOrder()`.
- Execute automated unit, integration, concurrency, and failure-path tests on every change.

### 2.6 Deliverables
- Version-controlled source code (`server.ts`, `src/server/*`, `src/components/*`).
- Automated test suite (`tests/riskPolicy.test.ts` and subsequent `WP-01..WP-08` test suites).
- Continuous Integration pipeline (`.github/workflows/ci.yml` — planned in `WP-01`).
- Updated `ATHEER-Requirements-Traceability-Matrix.md` linking each requirement to files and passing tests.

### 2.7 Verification Procedures
1. `npm test` (`vitest run`) passes 100% of unit and integration tests.
2. `npm run lint` (`tsc --noEmit`) exits `0`.
3. `npm run build` (`vite build`) succeeds with `0` client-bundle secret leaks (`dist/` scan).
4. SQLite & PostgreSQL migration parity verified cleanly.
5. Security review confirms no bypass of Risk Engine, no hardcoded secrets, and fail-closed broker/currency behavior.

### 2.8 Acceptance Criteria
Gate 2 is completed **only when**:
- All 20 subsystems in scope are implemented per approved specifications (`GAP-001`–`GAP-021` P0/P1 items closed).
- All unit, integration, contract, and concurrency tests pass in CI (`0` skipped critical safety suites).
- Security controls (rate limiting, TOTP MFA for Live, token revocation, fail-fast secret enforcement) are verified.
- Requirements traceability (`100%` of mandatory `FR-*`, `NFR-*`, `RSK-REQ-*`, `SEC-*`) maps to verified code and test evidence.
- Formal implementation review completed with zero unresolved Critical/High defects.

### 2.9 Rejection Conditions
- Any order submission path bypassing `evaluateTradingIntent()` or `executeApprovedOrder()`.
- Any silent currency assumption, missing FX fail-closed guard, or unblocked `SUBMISSION_UNKNOWN` exposure.
- Any hardcoded API credential or `allow_live_execution = 1` default.
- Declaring Gate 2 complete without executing automated integration tests or while P0/P1 defects remain open.

### 2.10 Exit Criteria
- Gate 2 section in `ATHEER-Gate-Transition-Checklist.md` verified and signed.
- Release candidate tagged and recorded in `ATHEER-Release-and-Approval-Register.md`.

### 2.11 Approval Authority
**Chief Systems Engineer** (Technical Certification) + **Project Owner** (Gate 2 Sign-off).

### 2.12 Evidence Retention Requirements
Retain Git commit hashes, CI build/test logs, `tsc`/`vite` output, secret-scan outputs, and updated traceability matrices linked to the exact release tag.

---

## 3. Trading Execution Safety Controls Diagram

```mermaid
flowchart TB
    IN["Manual Ticket or Strategy Signal"] --> INT["Persist Trading Intent<br/>(Bound to Policy & Config vN)"]
    INT --> RISK["Centralized Fail-Closed Risk Engine<br/>(Independent Authority)"]
    RISK -->|"Any Check Fails"| REJ["REJECTED<br/>Audit + Breach Handler<br/>(Pause Strategies / E-Stop)"]
    RISK -->|"All 10+ Gates Pass"| APP["APPROVED Risk Assessment<br/>(60s TTL, Config vN Bound)"]
    APP --> GW["Unified Execution Gateway<br/>(Idempotent client_order_id)"]
    GW -->|"Check Expiry, Config vN,<br/>UNRESOLVED_ORDER_EXPOSURE, Live Auth"| BRK["Capital.com Adapter<br/>(10 RPS, 120ms Queue, DEMO/LIVE Isolated)"]
    BRK -->|"Ambiguous Error"| UNK["SUBMISSION_UNKNOWN<br/>Blocks Duplicate Exposure"]
    BRK -->|"dealReference"| CONF["GET /api/v1/confirms"]
    CONF -->|"ACCEPTED"| RECON["Position & Snapshot Reconciliation"]
```

---

## 4. Current Verified Implementation Snapshot (`2026-11-30`)

| Subsystem / Gap | Verified Status | Evidence |
|---|---|---|
| Owner-Configurable Capital (`100`), Leverage (`1:200`), Daily Loss (`10%`), Drawdown (`10%`), 7-Step Proposal/Confirm, Versioning & Bound Live Auth | **IMPLEMENTED & TESTED** | `src/server/riskEngine.ts`, `src/server/db.ts`, `server.ts`, `src/components/RiskCenterView.tsx`, `tests/riskPolicy.test.ts` (`8/8` pass) |
| `GAP-001` Multi-Currency FX Fail-Closed (`CURRENCY_MISMATCH_BLOCKED`) | **IMPLEMENTED & TESTED** | `riskEngine.ts`, `tests/riskPolicy.test.ts` |
| `GAP-002` Unresolved Order & `*_UNKNOWN` Exposure Lock | **IMPLEMENTED & TESTED** | `riskEngine.ts`, `executionGateway.ts`, `tests/riskPolicy.test.ts` |
| `GAP-003` Drawdown (`E_peak`), Exposure Cap, Min Stop, Step Divisibility, Level 3 E-Stop | **IMPLEMENTED & TESTED** | `riskEngine.ts`, `capitalAdapter.ts`, `executionGateway.ts`, `tests/riskPolicy.test.ts` |
| `npm run lint` (`tsc --noEmit`) & `npm run build` (`vite build`) | **PASSED** | Verified `0` TypeScript errors and clean bundle build |
| `GAP-004` Automated `StrategyOrchestrator` Runtime Loop | **OPEN (Pending)** | Scheduled in `ATP-REC-PLAN-001` (`WP-03`) |
| `GAP-006`, `GAP-007`, `GAP-008`, `GAP-009`, `GAP-012`, `GAP-017` | **OPEN (Pending)** | Scheduled in `WP-01`, `WP-02`, `WP-03`, `WP-07`, `WP-08` |
