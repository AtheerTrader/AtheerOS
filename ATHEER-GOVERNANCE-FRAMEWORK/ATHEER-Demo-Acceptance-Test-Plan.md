# ATHEER Trading Pro — Demo Acceptance Test Plan (Gate 3)

## 1. Document Control

| Field | Value |
|---|---|
| **Document ID** | `ATP-GOV-G3-PLAN-001` |
| **Document Title** | Official Capital.com Demo Acceptance Test Plan — Gate 3 (`G8` Alignment) |
| **Version** | `1.0.0` |
| **Status** | `APPROVED_TEST_PLAN_PENDING_EXECUTION` |
| **Gate Mapping** | **Gate 3 — Demo Acceptance** *(Aligns to Gate `G8` & `ATP-DEMO-001`)* |
| **Baseline Reference** | `ATHEER-ENGINEERING-DOCUMENTATION/12-QUALITY-ASSURANCE/End-to-End-Demo-Specification.md` |
| **Approval Authority** | QA Lead & Project Owner |
| **Creation Date** | `2026-11-30` |

---

## 2. Gate 3 Specification (12 Mandatory Governance Dimensions)

### 2.1 Purpose
Prove through live execution against the **Capital.com Demo API** (`demo-api-capital.backend-capital.com`) and WebSocket stream that ATHEER Trading Pro operates reliably as a complete, risk-governed, end-to-end automated and manual trading system—not merely a charting or signal display UI.

### 2.2 Scope
Covers all 20 mandatory end-to-end lifecycle steps and all 13 mandatory resilience/failure scenarios defined in Master Framework §5, executed exclusively in `DEMO` mode (`allow_live_execution = 0`).

### 2.3 Required Inputs
- Gate 1 Approved Baseline and Gate 2 Completed Implementation (`WP-01`–`WP-04` including `StrategyOrchestrator`).
- Owner-supplied Capital.com Demo credentials (`ASM-02`: `CAPITAL_DEMO_API_KEY`, `CAPITAL_DEMO_IDENTIFIER`, `CAPITAL_DEMO_PASSWORD`) injected securely server-side.
- Explicit Owner-configured `DEMO` policy (`baseCurrency` matching Demo account currency, e.g. `USD`, capital, leverage, daily loss, and drawdown bounds).

### 2.4 Responsible Roles
- **QA & Release Engineer**: Executes all 20 lifecycle steps and 13 fault/safety scenarios, captures raw API/WS/DB evidence.
- **Quantitative & Risk Systems Engineer**: Verifies Risk Engine sizing, stop distances, daily loss/drawdown triggers, and reconciliation math.
- **Project Owner**: Supplies isolated Demo credentials (`ASM-02`) and reviews `ATHEER-Demo-Acceptance-Report.md` for Gate 3 sign-off.

### 2.5 Required Activities
#### Part A — 20-Step Mandatory End-to-End Trading Lifecycle
1. Connect successfully to Capital.com Demo REST (`/api/v1/session/encryptionKey` + RSA `/api/v1/session`).
2. Authenticate and retrieve Demo account balance, equity, available funds, and currency.
3. Connect WebSocket (`wss://api-streaming-capital.backend-capital.com/connect`) and receive live quotes.
4. Identify and subscribe to supported instruments (`GOLD`, `OIL_CRUDE`, `OIL_BRENT`, `SILVER`).
5. Process incoming quotes and compute market data freshness & spread checks.
6. Execute algorithmic technical analysis (`EMA`, `RSI`, `ATR`, `ADX`, `Bollinger`, `MACD`) on broker candles.
7. Generate a deterministic trading opportunity (manual or strategy-driven).
8. Evaluate the opportunity through `evaluateTradingIntent()` against active `DEMO` risk policy.
9. Calculate exact `decimal.js` position size, step divisibility, FX conversion, leverage ceiling, and exposure.
10. Produce an immutable `APPROVED` `risk_assessments` record (`60s` TTL, bound to `configVersion`).
11. Submit the Demo order through `executeApprovedOrder()` with unique `clientOrderId` (`idempotencyKey`).
12. Receive and process Capital.com `dealReference` response (`POST /positions` or `POST /workingorders`).
13. Track order lifecycle transitions (`SUBMISSION_PENDING` -> `SUBMITTED` -> `FILLED` / `ACCEPTED`).
14. Confirm execution via `GET /api/v1/confirms/{dealReference}` and persist broker `dealId` in `positions`.
15. Monitor the open position with live quote mark-to-market unrealized P&L updates.
16. Manage stop-loss and take-profit levels (`PUT /api/v1/positions/{dealId}`).
17. Detect relevant market condition or indicator state changes.
18. Modify or close the position (`DELETE /api/v1/positions/{dealId}`) when permitted by strategy & risk policies.
19. Reconcile final execution state with Capital.com (`/api/v1/positions` + `trading_accounts` + `portfolio_snapshots`).
20. Record realized P&L, `audit_events`, and closure timestamps in persistence.

#### Part B — 13 Mandatory Fault & Edge-Case Scenarios
1. Successful manual and automated order execution.
2. Broker-rejected order handling (`REJECTED` status + `rejection_reason` logged).
3. Partial fills / working-order acceptance where supported by broker instrument rules.
4. Network / broker connection interruption (fail-closed Risk Engine blocks new submissions).
5. Market data interruption / stale quote (`ageMs > maxDataAgeMs` blocks execution).
6. Broker API error (`5xx` / timeout -> `SUBMISSION_UNKNOWN` locks duplicate retries).
7. Duplicate order prevention (`idempotencyKey` replay returns existing order without second broker call).
8. Reconnection and state recovery (`reconcilePositions()` resolves local state vs broker truth).
9. Risk limit enforcement (daily loss `10%` / drawdown `10%` breach blocks orders & pauses strategies).
10. Emergency shutdown (L1–L5 pause strategies, block orders, cancel working orders, close positions).
11. Manual order execution end-to-end.
12. Automated strategy order execution end-to-end (`StrategyOrchestrator` in `AUTO_DEMO`).
13. Demo account isolation (switching/attempting `LIVE` remains blocked `403 LIVE_NOT_AUTHORIZED`).

### 2.6 Deliverables
- Executed evidence bundle (broker request/response JSON with secrets redacted, DB snapshots, WebSocket frame timestamps, UI screenshots).
- Completed `ATHEER-Demo-Acceptance-Report.md` (`ATP-GOV-G3-RPT-001`).

### 2.7 Verification Procedures
- Independent reviewer cross-checks every `dealReference`, `dealId`, `audit_events` correlation ID, and `orders`/`positions` database record against Capital.com Demo portal/API history.

### 2.8 Acceptance Criteria
Gate 3 is completed **only when**:
- All 20 end-to-end lifecycle steps succeed consecutively on Capital.com Demo without manual DB edits.
- All 13 mandatory test scenarios pass with archived verifiable evidence.
- `0` duplicate orders, `0` unassessed broker submissions, and `0` live-account leaks occur.

### 2.9 Rejection Conditions
- Isolated ping/quote connection or a single manual order without full modification, closure, reconciliation, and failure-injection testing.
- Any crash, silent order duplication, stale-quote trade acceptance, or bypassed risk check.

### 2.10 Exit Criteria
- `ATHEER-Demo-Acceptance-Report.md` signed `PASS` by QA Lead and accepted by Project Owner.
- `LIVE` remains `DISABLED` (`Demo Acceptance != Live Authorization`).

### 2.11 Approval Authority
**QA Lead** (Verification Sign-off) + **Project Owner** (Gate 3 Acceptance).

### 2.12 Evidence Retention Requirements
Archive test run logs, sanitized API confirms, SQLite/PG dumps of test `orders`/`positions`/`audit_events`, and `ATHEER-Demo-Acceptance-Report.md` for a minimum of 12 months.

---

## 3. Demo-to-Production Progression Diagram

```mermaid
flowchart LR
    G2["Gate 2: Implementation Complete"] --> CRED["Owner Provides Demo Credentials<br/>(ASM-02, Non-Live)"]
    CRED --> DEMO["Gate 3: 20-Step Demo Lifecycle<br/>+ 13 Fault & Safety Scenarios"]
    DEMO -->|"Pass + Evidence Archived"| G3["Gate 3 Signed Off<br/>(Live STILL Disabled)"]
    G3 --> G4["Gate 4: Production Readiness Assessment<br/>(Security, PG16, PITR, Soak, Runbooks)"]
    G4 -->|"Production Controls Verified"| READY["Non-Trading Production Ready"]
    READY -->|"Separate Gate 5 Decision"| G5["Gate 5: Explicit Owner Live Authorization"]
```
