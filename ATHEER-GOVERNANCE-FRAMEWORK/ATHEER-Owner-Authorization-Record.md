# ATHEER Trading Pro — Project Owner Live Authorization Record (Gate 5)

## 1. Document Control

| Field | Value |
|---|---|
| **Document ID** | `ATP-GOV-G5-REC-001` |
| **Document Title** | Formal Project Owner Live Trading Authorization Record — Gate 5 (`G10`) |
| **Version** | `1.0.0` |
| **Current Authorization Status** | `DISABLED_BY_DEFAULT — NOT AUTHORIZED` |
| **Governing Policy** | `ATHEER-Live-Trading-Authorization-Policy.md` (`ATP-GOV-G5-POL-001`) |
| **Approval Authority** | Project Owner Exclusively |
| **Creation Date** | `2026-11-30` |

> **MANDATORY GOVERNANCE LOCK:** Live real-money trading is **DISABLED**. This record is an unfilled authorization instrument. Under no circumstances may engineering or automated systems treat this file as authorization until all 12 Gate 5 prerequisites pass AND the Project Owner manually completes and signs Sections 3–5 AND executes explicit in-platform confirmation (`AUTHORIZE LIVE CAPITAL`).

---

## 2. Gate 5 Prerequisite Verification Status (`2026-11-30`)

| # | Prerequisite | Required Status | Current Verified Status |
|---|---|---|---|
| 1 | Gate 1: Owner Approval (`ATP-BLN-001`) | `PASSED` | `PENDING_OWNER_APPROVAL` |
| 2 | Gate 2: Implementation Acceptance | `PASSED` | `IN_PROGRESS` (`WP-01..08` open) |
| 3 | Gate 3: Capital.com Demo Acceptance | `PASSED` | `NOT_EXECUTED_BLOCKED` |
| 4 | Gate 4: Production Readiness | `PASSED` | `NOT_READY (HOLD)` |
| 5 | All Critical Trading Defects Resolved | `0 Open` | `IN_PROGRESS` (`GAP-001..003` code closed; `GAP-004,006,007` open) |
| 6 | Security Controls & MFA Verified | `PASSED` | `PENDING` (`WP-07` TOTP/rate-limit open) |
| 7 | Risk Management Policies Active & Tested | `PASSED` | `VERIFIED_OFFLINE` (`8/8` tests pass) |
| 8 | Real Broker Account Connected (Non-Trading) | `VERIFIED` | `NOT_CONNECTED` |
| 9 | Financial Exposure Limits Configured | `OWNER_CONFIRMED` | `UNCONFIGURED_DEFAULT` (`baseCurrency = ''`) |
| 10 | Emergency Shutdown Tested End-to-End | `PASSED` | `PARTIAL_OFFLINE` |
| 11 | Owner Reviewed Proposed Live Config | `YES` | `PENDING` |
| 12 | Residual Risks Disclosed & Accepted | `SIGNED` | `PENDING` |

---

## 3. Bound Live Configuration Specification *(To Be Completed at Gate 5)*

| Authorization Field | Entry *(Leave Blank Until Owner Completes)* |
|---|---|
| **Platform Release Identifier** | `________________________________________` |
| **Production Deployment Release Identifier** | `________________________________________` |
| **Broker** | `Capital.com (api-capital.backend-capital.com)` |
| **Capital.com Live Account ID (`brokerAccountId`)** | `________________________________________` |
| **Account Type** | `LIVE REAL-CAPITAL CFD ACCOUNT` |
| **Explicit Base Currency (ISO-4217)** | `____` *(Must match Capital.com account currency)* |
| **Approved Allocated Trading Capital** | `______________` *(Initial System Default: 100)* |
| **Approved Maximum Permitted Leverage** | `1:____` *(Initial System Default: 1:200; bounded by broker/regulatory caps)* |
| **Approved Maximum Daily Loss (%)** | `____%` *(Initial System Default: 10%)* |
| **Approved Maximum Account Drawdown (%)** | `____%` *(Initial System Default: 10%)* |
| **Approved Max Risk / Trade (%)** | `____%` |
| **Approved Max Instrument Exposure (%)** | `____%` |
| **Approved Max Concurrent Positions** | `____` |
| **Approved Trading Instruments (Epics)** | `________________________________________` |
| **Approved Strategies & Modes** | `________________________________________` |
| **Authorized Trading Mode** | `[ ] MANUAL ONLY   [ ] CONTROLLED AUTOMATED   [ ] DISABLED` |
| **Policy Version & Config Version (`configVersion`)** | `v__.__.__ / Config v____` |
| **Authorization Scope & Expiration / Review Cadence** | `________________________________________` |

---

## 4. Owner Risk Acknowledgment

By authorizing Live trading below, the Project Owner acknowledges that:
1. Algorithmic, quantitative, and AI-assisted trading carries significant risk of financial loss; **no profit is guaranteed** and **past Demo/backtest performance does not guarantee future Live results**.
2. Any material change to approved capital, base currency, leverage, daily loss, drawdown, exposure, instruments, strategies, or broker account **automatically invalidates** this authorization until explicitly re-approved.
3. The Project Owner can immediately revoke authorization at any time via Risk Center Revoke or Emergency Stop (`L2`–`L5`).

---

## 5. Project Owner Explicit Authorization *(Unfilled — Not Authorized)*

- **Live Execution Decision:** `[ ] AUTHORIZE LIVE CAPITAL   [X] REMAIN DISABLED`
- **Project Owner Name / Identity:** `________________________________________`
- **Project Owner Signature:** `________________________________________`
- **Authorization Timestamp (UTC):** `____-__-__T__:__:__Z`
- **In-App Confirmation Executed (`AUTHORIZE LIVE CAPITAL` + Bound Account):** `[ ] YES   [X] NO`
