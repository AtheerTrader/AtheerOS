# ATHEER Trading Pro — Authoritative Requirements Traceability Matrix

## 1. Document Control

| Field | Value |
|---|---|
| **Document ID** | `ATP-GOV-RTM-001` |
| **Document Title** | Authoritative Cross-Gate Requirements Traceability Matrix |
| **Version** | `1.0.0` |
| **Status** | `VERIFIED_CURRENT_STATE` |
| **Last Updated** | `2026-11-30` |

> **Governance Rule:** Status tags strictly reflect empirical workspace state as of `2026-11-30`: `VERIFIED` (code + passing automated test), `IMPLEMENTED_UNVERIFIED_LIVE` (code present, requires live broker or E2E test), `SPECIFIED_OPEN` (documented in `ATP-BLN-001`, code/infra pending in `WP-01..08`).

---

## 2. End-to-End Traceability Matrix

| Req / Gap ID | Requirement Summary | Design / Spec Ref | Implementing Artifact(s) | Verification / Test Artifact | Current Verified Status | Gate |
|---|---|---|---|---|---|---|
| `GOV-01` | Formal Owner Baseline Approval (`ATP-BLN-001`) | `ATP-OWNER-APP-001`, `ATP-MANIFEST-001` | `ATHEER-ENGINEERING-DOCUMENTATION/` (`74` files) | SHA-256 Manifest verification (`74/74` match) | `PENDING_OWNER_APPROVAL` | **Gate 1** |
| `FR-001..002` | Owner Auth (`scrypt`, HMAC 12h) & Session Lock | `ATP-SEC-001`, `ATP-API-001` | `src/server/auth.ts`, `server.ts`, `AuthScreen.tsx` | `tsc --noEmit` (`WP-01/07` API tests pending) | `IMPLEMENTED_UNVERIFIED_LIVE` | **Gate 2** |
| `FR-003..005` | Capital.com RSA Auth, Accounts, WS Quotes & Search | `ATP-BRK-001` | `src/server/capitalAdapter.ts`, `BrokerConnectionView.tsx` | Pending `ASM-02` & `MockBrokerAdapter` (`WP-02`) | `IMPLEMENTED_UNVERIFIED_LIVE` | **Gate 2/3** |
| `GAP-001` / `RSK-FX` | Explicit Base Currency & Fail-Closed `FX_{q->a}` (`CURRENCY_MISMATCH_BLOCKED`) | `ATP-RSK-001`, `ATP-RSK-MATH-001` | `src/server/riskEngine.ts` | `tests/riskPolicy.test.ts` (Criterion 4) | `VERIFIED` (`8/8` Vitest) | **Gate 2** |
| `GAP-002` / `RSK-LOCK` | Unresolved Order (`SUBMISSION_UNKNOWN`) & `*_UNKNOWN` Position Exposure Lock | `ATP-RSK-001`, `ATP-EXEC-001` | `src/server/riskEngine.ts`, `src/server/executionGateway.ts` | `tests/riskPolicy.test.ts` (Criterion 5) | `VERIFIED` (`8/8` Vitest) | **Gate 2** |
| `GAP-003` / `RSK-REQ-003` | Peak-to-Current Drawdown (`E_peak`), Exposure Cap, Min Stop, Step Divisibility, L3 Cancel | `ATP-RSK-001`, `ATP-RSK-MATH-001` | `src/server/riskEngine.ts`, `src/server/capitalAdapter.ts`, `src/server/executionGateway.ts` | `tests/riskPolicy.test.ts` (Criteria 1, 10, 11) | `VERIFIED` (`8/8` Vitest) | **Gate 2** |
| `POL-CFG-001` | Isolated `DEMO`/`LIVE` Defaults (`100` cap, `1:200` lev, `10%` daily/DD) | Owner Risk Policies Spec §2, §9 | `src/server/db.ts`, `src/server/riskEngine.ts` | `tests/riskPolicy.test.ts` (Criteria 2, 9) | `VERIFIED` (`8/8` Vitest) | **Gate 2** |
| `POL-CFG-002` | 7-Step Proposal/Impact/Confirm, Versioning, Compare, Safe Restore & 10-Field Audit | Owner Risk Policies Spec §5–8 | `src/server/riskEngine.ts`, `server.ts`, `RiskCenterView.tsx` | `tests/riskPolicy.test.ts` (Criteria 7, 8) | `VERIFIED` (`8/8` Vitest) | **Gate 2** |
| `POL-CFG-003` | 5-Tier Constraint Hierarchy & Scope Overrides | Owner Risk Policies Spec §4 | `src/server/riskEngine.ts`, `src/server/db.ts`, `RiskCenterView.tsx` | `tests/riskPolicy.test.ts` (Criteria 1, 11) | `VERIFIED` (`8/8` Vitest) | **Gate 2** |
| `POL-LIVE-001` / `ADR-011` | Bound Live Authorization (`live_authorizations`) & Material-Change Auto-Invalidation | `ATP-RSK-AUTH-001`, `ATP-GOV-G5-POL-001` | `src/server/riskEngine.ts`, `src/server/executionGateway.ts`, `server.ts`, `RiskCenterView.tsx` | `tests/riskPolicy.test.ts` (Criterion 12) | `VERIFIED` (`8/8` Vitest) | **Gate 2/5** |
| `GAP-004` / `FR-008..009` | Automated `StrategyOrchestrator` Runtime Loop & Bar Dedupe | `ATP-STRAT-001` | `src/server/quantEngine.ts` (lib only; orchestrator pending) | Pending `WP-03` | `SPECIFIED_OPEN` | **Gate 2** |
| `GAP-006` | Position Modify/Close OMS State Tracking & Periodic Reconciliation Loop | `ATP-OMS-001`, `ATP-POS-001`, `ATP-BRK-RECON-001` | `src/server/executionGateway.ts`, `server.ts` | Pending `WP-03` | `SPECIFIED_OPEN` | **Gate 2** |
| `GAP-007` | `IBrokerAdapter`, `MockBrokerAdapter`, WS Reconnect, Timeouts & `1 req/s` Session Limit | `ATP-BRK-CONTRACT-001` | `src/server/capitalAdapter.ts` | Pending `WP-02` | `SPECIFIED_OPEN` | **Gate 2** |
| `GAP-005` / `ATP-DEMO-001` | 20-Step End-to-End Capital.com Demo Lifecycle & 13 Fault Scenarios | `ATHEER-Demo-Acceptance-Test-Plan.md` | Integrated system + `ASM-02` | `ATHEER-Demo-Acceptance-Report.md` | `NOT_EXECUTED_BLOCKED` | **Gate 3** |
| `GAP-008,012,017` | PostgreSQL 16 Cutover, PITR Drill, TOTP MFA, Rate Limits, `jti` Revocation, JSON Logs | `ATHEER-Production-Readiness-Assessment.md` | Pending `WP-07`, `WP-08` | `ATHEER-Production-Readiness-Report.md` | `SPECIFIED_OPEN` | **Gate 4** |
| `GATE-05` / `G10` | Explicit Project Owner Live Trading Authorization | `ATHEER-Live-Trading-Authorization-Policy.md` | `ATHEER-Owner-Authorization-Record.md`, `live_authorizations` | Unfilled / Disabled by default | `DISABLED_BY_DEFAULT` | **Gate 5** |
