# ATHEER Trading Pro — Live Trading Authorization Policy (Gate 5)

## 1. Document Control

| Field | Value |
|---|---|
| **Document ID** | `ATP-GOV-G5-POL-001` |
| **Document Title** | Independent Live Real-Capital Trading Authorization Policy — Gate 5 (`G10` Alignment) |
| **Version** | `1.0.0` |
| **Status** | `ENFORCED_POLICY_LIVE_DISABLED` |
| **Gate Mapping** | **Gate 5 — Live Authorization** *(Aligns to Gate `G10` / `ADR-011`)* |
| **Approval Authority** | Project Owner Exclusively |
| **Creation Date** | `2026-11-30` |

---

## 2. Fundamental Isolation Principle

**Live real-money trading is disabled by default (`allow_live_execution = 0`, `live_authorized_by_owner = 0`) and MUST remain disabled across all development, testing, Demo Acceptance (Gate 3), and non-trading Production deployments (Gate 4).**

Neither:
- Gate 1 Owner Approval of documentation,
- Gate 2 Software Implementation completion,
- Gate 3 Demo Acceptance pass,
- Gate 4 Production Readiness pass, nor
- Successful Capital.com Live account authentication/read-only connectivity

may ever automatically authorize or trigger real-money order submission.

---

## 3. Gate 5 Specification (12 Mandatory Governance Dimensions)

### 3.1 Purpose
Provide a completely independent, version-bound, scope-limited, auditable, and instantly revocable authorization gate governing when and under what exact financial parameters ATHEER Trading Pro may execute trades on the Project Owner's real Capital.com account.

### 3.2 Scope
Applies to all order evaluations, submissions, automated strategy executions, and broker connections targeting the `LIVE` Capital.com environment (`api-capital.backend-capital.com`).

### 3.3 Required Inputs (All 12 Mandatory Prerequisites — Framework §7)
1. Gate 1 (`Owner Approval`) signed and locked.
2. Gate 2 (`Implementation Acceptance`) completed with zero open P0/P1 defects.
3. Gate 3 (`Demo Acceptance`) passed with archived end-to-end evidence.
4. Gate 4 (`Production Readiness`) formally established and signed.
5. All critical trading and execution defects resolved (`0` open Critical/High).
6. Security controls (including `WP-07` TOTP MFA, rate limits, fail-fast secret) verified.
7. Centralized Risk Management policies active, versioned, and verified (`tests/riskPolicy.test.ts` + live integration).
8. Real Capital.com account connected and verified in read-only/disabled state (`allow_live_execution = 0`).
9. Owner-controlled financial parameters explicitly configured and confirmed for `LIVE`:
   - Initial / Allocated Trading Capital + explicit 3-letter ISO Base Currency (`100` default; Owner-set)
   - Maximum Permitted Leverage (`1:200` default owner ceiling, strictly bounded by broker & regulatory `1:10`–`1:30` caps)
   - Maximum Daily Loss (`10%` default; Owner-set)
   - Maximum Account Drawdown (`10%` default; Owner-set)
   - Maximum Position/Instrument Exposure & Maximum Concurrent Positions
   - Instrument-specific trading restrictions & Strategy-specific risk limits / enablement
10. Emergency Shutdown (`L0–L5`) verified end-to-end.
11. Project Owner has reviewed the exact proposed Live configuration and `configVersion`.
12. All residual financial and operational risks (market gaps, slippage, liquidity, API outage, no profit guarantee) disclosed and accepted.

### 3.4 Responsible Roles
- **Chief Systems Engineer & Risk Architect**: Certifies prerequisites 1–10 and locks technical enforcement (`riskEngine.ts` + `executionGateway.ts` + `live_authorizations` table).
- **Project Owner (Sole Authority)**: Reviews configuration, signs `ATHEER-Owner-Authorization-Record.md`, and executes explicit in-app authorization (`"AUTHORIZE LIVE CAPITAL"` + bound `brokerAccountId` + MFA once `WP-07` lands).

### 3.5 Required Activities
1. Verify all 12 Gate 5 prerequisites in `ATHEER-Gate-Transition-Checklist.md`.
2. Configure and confirm `LIVE` policy parameters via the 7-step Proposal -> Impact -> Explicit Confirm workflow (`/api/v1/risk/policy/propose` + `/confirm`), generating an immutable `configVersion` and explicit `baseCurrency`.
3. Complete and sign `ATHEER-Owner-Authorization-Record.md` referencing exact Platform Release ID, Production Release ID, `brokerAccountId`, `policyVersion`, `configVersion`, and approved instruments/strategies.
4. Execute explicit affirmative activation (`POST /api/v1/risk/authorize-live` with `"AUTHORIZE LIVE CAPITAL"` + bound `brokerAccountId`), creating an `ACTIVE` record in `live_authorizations`.
5. Enforce automatic invalidation (`INVALIDATED_BY_CHANGE`) whenever any material `LIVE` policy parameter changes, requiring fresh Owner re-authorization.

### 3.6 Deliverables
- Completed Gate 5 prerequisite verification table.
- Signed `ATHEER-Owner-Authorization-Record.md` (`ATP-GOV-G5-REC-001`).
- Database `live_authorizations` (`ACTIVE`) and `audit_events` (`LIVE_TRADING_AUTHORIZED`) records.

### 3.7 Verification Procedures
- Automated & runtime verification (`riskPolicy.test.ts` Criterion 12):
  - Confirm `LIVE` order evaluation fails closed without active bound `live_authorizations` record matching `brokerAccountId`, `policyVersion`, and `configVersion`.
  - Confirm material `LIVE` policy update automatically flips `status = 'INVALIDATED_BY_CHANGE'`, sets `allow_live_execution = 0`, and blocks subsequent `LIVE` orders until re-authorized.
  - Confirm restoring a historical `LIVE` version **never** silently reauthorizes Live trading.
  - Confirm immediate revocation (`authorize: false` or Emergency Stop) halts new Live submissions immediately.

### 3.8 Acceptance Criteria
Gate 5 is completed **only when**:
- All 12 mandatory prerequisites are verified `PASS`.
- Both `ATHEER-Owner-Authorization-Record.md` AND the runtime bound `live_authorizations` record are explicitly executed by the Project Owner for the exact production release and `LIVE` `configVersion`.

### 3.9 Rejection / Automatic Revocation Conditions
- Any prerequisite (Gates 1–4) incomplete or failed.
- Missing explicit `baseCurrency` or mismatched Capital.com Live account currency.
- Any material change to `allocatedCapital`, `baseCurrency`, `maxPermittedLeverage`, `maxRiskPerTradePct`, `maxDailyLossPct`, `maxDrawdownPct`, `maxMarginUtilizationPct`, `maxInstrumentExposurePct`, `maxConcurrentPositions`, `minRewardRiskRatio`, `dailyLossBasis`, `drawdownScope`, or `breachAction` automatically invalidates active Live authorization.
- Owner revocation or Emergency Stop Level `>= 2`.

### 3.10 Exit Criteria
- Explicit Owner authorization recorded for the exact `configVersion` + `brokerAccountId` (or Revocation/Emergency shutdown verified if exiting Live mode).

### 3.11 Approval Authority
**Project Owner exclusively.**

### 3.12 Evidence Retention Requirements
Retain all `live_authorizations` rows, `audit_events` (`LIVE_TRADING_AUTHORIZED`, `LIVE_TRADING_REVOKED`, `INVALIDATED_BY_CHANGE`), and signed `ATHEER-Owner-Authorization-Record.md` permanently in tamper-evident audit archives (`>= 7 years`).

---

## 4. Live Trading Activation & Revocation Lifecycle Diagram

```mermaid
stateDiagram-v2
    [*] --> DISABLED: Default State (allow_live_execution = 0)
    DISABLED --> BLOCKED_PREREQS: Prerequisites G1-G4 Incomplete
    BLOCKED_PREREQS --> READY_FOR_AUTH: All 12 Prerequisites Verified PASS
    READY_FOR_AUTH --> ACTIVE_BOUND: Owner Explicit Phrase + Bound Account + Config vN
    ACTIVE_BOUND --> INVALIDATED_BY_CHANGE: Any Material LIVE Policy Edit (Auto-Lock)
    ACTIVE_BOUND --> REVOKED: Owner Revokes or Emergency Stop >= L2
    INVALIDATED_BY_CHANGE --> READY_FOR_AUTH: Owner Reviews New Impact & Re-Authorizes
    REVOKED --> READY_FOR_AUTH: Owner Explicit Re-Authorization
```
