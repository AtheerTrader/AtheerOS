# ATHEER Trading Pro — Five-Gate Transition Checklist

## 1. Document Control

| Field | Value |
|---|---|
| **Document ID** | `ATP-GOV-CHK-001` |
| **Document Title** | Official Five-Gate Governance Transition Checklist |
| **Version** | `1.0.0` |
| **Status** | `ACTIVE_GATEKEEPER` |
| **Last Updated** | `2026-11-30` |

---

## 2. Five-Gate Lifecycle & Approval Transitions Diagram

```mermaid
flowchart TB
    G1["GATE 1: OWNER APPROVAL<br/>(Baseline ATP-BLN-001 v3.0.0)<br/>Status: PENDING OWNER DECISION"]
    G2["GATE 2: IMPLEMENTATION<br/>(20 Subsystems + Automated Tests + CI)<br/>Status: IN PROGRESS"]
    G3["GATE 3: DEMO ACCEPTANCE<br/>(Capital.com Demo 20-Step + 13 Fault Tests)<br/>Status: NOT EXECUTED / BLOCKED"]
    G4["GATE 4: PRODUCTION READINESS<br/>(Domains A-F: Security, PG16, PITR, Soak)<br/>Status: NOT READY (HOLD)"]
    G5["GATE 5: LIVE AUTHORIZATION<br/>(Explicit Owner Sign-Off + Bound Config vN)<br/>Status: DISABLED BY DEFAULT"]

    G1 -->|"Requires Explicit Owner Signature<br/>(No Auto-Progression)"| G2
    G2 -->|"Requires 100% Scope + Tests + Sec Review<br/>+ Owner Demo Creds (ASM-02)"| G3
    G3 -->|"Requires Full Demo Lifecycle Report<br/>(Does NOT Authorize Live)"| G4
    G4 -->|"Requires 0 Critical/High + PITR + Residual Risk Acceptance<br/>(Non-Trading Production Only)"| G5
```

---

## 3. Gate-by-Gate Verification Checklist

### Gate 1 — Owner Approval (`ATP-GOV-G1-001`)
- `[x]` All 15 foundational documentation domains exist in `/ATHEER-ENGINEERING-DOCUMENTATION/`.
- `[x]` `74/74` SHA-256 checksums match `Approved-Baseline-Manifest.md`.
- `[x]` Independent audit (`ATP-AUD-IND-001`) and gap register (`ATP-GAP-REG-001`) disclose all discrepancies and open gaps.
- `[ ]` Project Owner has reviewed exact release `ATP-BLN-001 v3.0.0` and signed `Owner-Approval-Record.md` (`ATP-OWNER-APP-001`).

**Gate 1 Status:** `PENDING_OWNER_APPROVAL`

### Gate 2 — Implementation (`ATP-GOV-G2-001`)
- `[x]` Owner-configurable capital (`100`), leverage (`1:200`), daily loss (`10%`), drawdown (`10%`), 7-step proposal/confirm, versioning, 5-tier hierarchy & bound Live auth implemented and passing (`tests/riskPolicy.test.ts` `8/8`).
- `[x]` `GAP-001` (FX fail-closed), `GAP-002` (unresolved order exposure lock), `GAP-003` (drawdown/exposure/minStop/step/L3 E-Stop) implemented and passing (`tests/riskPolicy.test.ts`).
- `[x]` `npm run lint` (`tsc --noEmit`) and `npm run build` (`vite build`) pass with zero errors.
- `[ ]` `WP-01`: GitHub Actions CI workflow active and running full suite.
- `[ ]` `WP-02`: `IBrokerAdapter` / `MockBrokerAdapter`, WS reconnect, full 20-table Migration `001` parity.
- `[ ]` `WP-03`: Automated `StrategyOrchestrator` loop, OMS modify/close tracking, periodic reconciliation loop.
- `[ ]` `WP-07`: Login rate limiting, TOTP MFA, `jti` token revocation, fail-fast production session secret, security headers.

**Gate 2 Status:** `IN_PROGRESS`

### Gate 3 — Demo Acceptance (`ATP-GOV-G3-PLAN-001` / `ATP-GOV-G3-RPT-001`)
- `[ ]` Gate 1 and Gate 2 completed.
- `[ ]` Owner Capital.com Demo credentials (`ASM-02`) provided securely.
- `[ ]` All 20 end-to-end trading lifecycle steps executed & archived against Capital.com Demo.
- `[ ]` All 13 mandatory fault, duplicate, risk-breach, E-Stop, and isolation scenarios passed.
- `[ ]` `ATHEER-Demo-Acceptance-Report.md` signed by QA Lead and accepted by Project Owner.

**Gate 3 Status:** `NOT_EXECUTED_BLOCKED`

### Gate 4 — Production Readiness (`ATP-GOV-G4-ASSESS-001` / `ATP-GOV-G4-RPT-001`)
- `[ ]` Gate 3 passed.
- `[ ]` Domain A–F assessments completed with `0` open Critical/High defects.
- `[ ]` Managed PostgreSQL 16 cutover (`OD-01` / `WP-08`) and live PITR backup/restore drill verified (`RPO <= 5m`, `RTO <= 15m`).
- `[ ]` Load, stress, concurrency race, `SIGKILL` failure injection, and `72h` soak tests passed.
- `[ ]` Deployment, monitoring/alerting, and rollback runbooks verified.
- `[ ]` `ATHEER-Production-Readiness-Report.md` signed and residual risks accepted by Project Owner.

**Gate 4 Status:** `NOT_READY (HOLD)`

### Gate 5 — Live Authorization (`ATP-GOV-G5-POL-001` / `ATP-GOV-G5-REC-001`)
- `[ ]` All 12 mandatory prerequisites verified `PASS`.
- `[ ]` Real Capital.com account connected and verified in non-trading state (`allow_live_execution = 0`).
- `[ ]` Owner-controlled `LIVE` financial parameters (`OD-02`) configured and confirmed with explicit `baseCurrency`.
- `[ ]` `ATHEER-Owner-Authorization-Record.md` explicitly signed by Project Owner for exact release & `configVersion`.
- `[ ]` In-app affirmative activation executed (`AUTHORIZE LIVE CAPITAL` + bound `brokerAccountId` + MFA).

**Gate 5 Status:** `DISABLED_BY_DEFAULT — NOT AUTHORIZED`
