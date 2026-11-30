# Centralized Risk Engine Specification

**Document ID:** ATP-RSK-001  
**Document Title:** Centralized Fail-Closed Risk Engine & 9-Layer Evaluation Specification  
**Version:** 2.1.0  
**Stage:** Stage 2 / Stage 3 Remediated  
**Status:** PASSED (Technical Review; Pending G6) — Core V1 `IMPLEMENTED`; `GAP-001..003` Hardening `SPECIFIED` (`WP-005`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Financial Risk Systems Architect  
**Owner:** Project Owner  
**Source Baseline:** `src/server/riskEngine.ts`, `ADR-008`, `ADR-014`  
**Related Documents:** `ATP-RSK-MATH-001`, `ATP-RSK-AUTH-001`, `ATP-RSK-EMG-001`, `ATP-EXEC-001`  
**Dependencies:** `ATP-SRS-001`, `ATP-DBD-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 1.0.0 | 2026-11-30 | Financial Risk Systems Architect | Stage 1 fail-closed pipeline, core formulas, and 5-level Emergency Stop table. |
| 2.0.0 | 2026-11-30 | Financial Risk Systems Architect | Expanded into 9 risk evaluation layers, Architecture & Sequence Mermaid diagrams, complete fail-closed triggers, and linked mathematical/authorization/emergency volumes. |
| 2.1.0 | 2026-11-30 | Financial Risk Systems Architect | Stage 3 Remediation (`GAP-001..003`): Added fail-closed `CURRENCY_MISMATCH_BLOCKED` pre-`WP-005` rule, unknown-order exposure lock (`SUBMISSION_UNKNOWN`/`RECONCILING` + `*_UNKNOWN` positions), and explicit V1 vs `WP-005` enforcement table. |

---

## 1. Authoritative Financial Safety Boundary

`COMP-RISK` (`src/server/riskEngine.ts`) is an **independent, deterministic, fail-closed safety boundary**. Neither the UI, any algorithmic strategy, nor Gemini AI may bypass its evaluation (`ADR-008`). Proposed default thresholds (`maxRiskPerTradePct = 1.0%`, `maxDailyLossPct = 3.0%`, `maxDrawdownPct = 8.0%`) are technical safety defaults only; authoritative Live limits remain `OWNER_DECISION_REQUIRED` (`OD-02`).

## 2. Centralized Risk Engine Architecture Diagram

```mermaid
flowchart TB
    IN["Manual / Strategy / AI-Assisted TradingIntentInput"]
    subgraph LAYERS["9-Layer Fail-Closed Risk Pipeline (evaluateTradingIntent)"]
        L1["L1: Operational & Emergency Stop Gate (Levels 0-5)"]
        L2["L2: Broker Environment & Live Owner Auth Gate"]
        L3["L3: Broker Connectivity & Account Margin Validity"]
        L4["L4: Instrument Catalog & TRADEABLE Market Status"]
        L5["L5: Market Data Freshness (<= maxDataAgeMs) & Spread Cap"]
        L6["L6: Trade-Level Stop-Loss, Min Stop Distance & Min RR"]
        L7["L7: Mathematical Sizing (R = E*r, Q_allowed)"]
        L8["L8: Instrument Exposure & Portfolio Margin/Concurrency Cap"]
        L9["L9: Account Daily Loss, Drawdown & Circuit Breaker"]
    end
    DEC{"All Checks Passed?"}
    APP["APPROVED -> 60s Bound Token + Audit Log"]
    REJ["REJECTED -> Reasons + recommendedMaxSize + Audit Log"]

    IN --> L1 --> L2 --> L3 --> L4 --> L5 --> L6 --> L7 --> L8 --> L9 --> DEC
    DEC -- "Yes" --> APP
    DEC -- "No" --> REJ
```

## 3. Risk Evaluation Sequence Diagram

```mermaid
sequenceDiagram
    participant SRC as UI / Strategy Orchestrator
    participant RISK as Centralized Risk Engine
    participant MD as Quote Cache
    participant DB as SQLite / PG Ledger
    participant EXEC as Execution Gateway

    SRC->>RISK: evaluateTradingIntent(input)
    RISK->>DB: INSERT trading_intents (immutable record)
    RISK->>DB: SELECT risk_policies, trading_accounts, instruments, open positions
    RISK->>MD: getQuote(epic) -> verify receivedAt age & spreadPct
    RISK->>RISK: Compute R, Q_allowed, Margin Utilization, Daily Loss
    RISK->>DB: INSERT risk_assessments (decision, checks_json, expiresAt=+60s)
    RISK->>DB: INSERT audit_events
    RISK-->>SRC: RiskAssessmentResult
    opt decision == APPROVED
        SRC->>EXEC: POST /api/v1/orders (intentId, assessmentId, idempotencyKey)
        EXEC->>DB: Verify assessment APPROVED, matching intent, & now <= expiresAt
    end
```

## 4. Mandatory Fail-Closed Conditions (`NFR-006`)

The Risk Engine **immediately rejects** (`REJECTED`) when any of the following conditions hold:
1. Essential market quote is missing, crossed (`ask < bid`), or older than `policy.maxDataAgeMs` (default `15,000 ms`).
2. Capital.com session for the active environment is disconnected (`!diag.connected || diag.environment !== input.environment`).
3. Account balance/equity/available margin record is missing or `equity <= 0`.
4. Instrument is unregistered or `market_status !== 'TRADEABLE'`.
5. `risk_policies` record is missing or corrupted.
6. Environment is `LIVE` without `allowLiveExecution && liveAuthorizedByOwner`.
7. Emergency Stop `>= 2` (or `=== 1` for non-`MANUAL` intents).
8. `stopLoss <= 0` or placed on invalid side of entry price (`STOP_LOSS_DIRECTION`), or closer than `minStopDistancePct` (`SPECIFIED` `WP-005`).
9. **Currency Conversion Safety (`GAP-001`)**: Whenever `instrument.quote_currency !== account.currency` and no live, fresh (`<= maxDataAgeMs`) FX conversion rate `FX_{q->a}` is available, the Risk Engine **MUST fail closed** (`CURRENCY_MISMATCH_BLOCKED`) rather than defaulting `FX_{q->a} = 1.0`. (`SPECIFIED` `WP-005` — mandatory before non-USD CFD activation).
10. **Unresolved Exposure & Transient Unknown States (`GAP-002`)**: Active concurrency and exposure checks **MUST** count positions in `('OPEN','OPENING','MODIFYING','OPENING_UNKNOWN','MODIFY_UNKNOWN','CLOSE_UNKNOWN')` and reject new entry intents on `(account_id, epic)` while any order in `('SUBMISSION_PENDING','SUBMITTED','SUBMISSION_UNKNOWN','RECONCILING')` remains unresolved. (`SUBMISSION_UNKNOWN` non-retry `IMPLEMENTED` in `executionGateway.ts`; risk-layer & `*_UNKNOWN` query inclusion `SPECIFIED` `WP-005`).

## 5. V1 Code Ground Truth vs `WP-005` Target Enforcement Matrix (`GAP-003`)

| Check / Rule | Code Status in `src/server/riskEngine.ts` | Target Work Package | Linked Verification |
|---|---|---|---|
| Emergency Stop (`L0/1/2/4`), Live Gate, Instrument Status, Account Equity > 0 | `IMPLEMENTED` | V1 Baseline | `TC-RSK-004,009,010` |
| Live Quote Freshness (`maxDataAgeMs`) & Max Spread (`maxSpreadPct`) | `IMPLEMENTED` | V1 Baseline | `TC-RSK-005,006` |
| Stop-Loss Side, Reward/Risk Ratio, Min Deal Size, Risk Budget `R=E*r`, Margin Util, Daily Loss (`balance` vs `equity`) | `IMPLEMENTED` | V1 Baseline | `TC-RSK-001..003,007` |
| Multi-currency `FX_{q->a}` lookup + fail-closed `CURRENCY_MISMATCH_BLOCKED` (`GAP-001`) | `SPECIFIED` (V1 USD-matched assumption) | `WP-005` | `TC-RSK-011` |
| Unknown-state position count (`*_UNKNOWN`) & pending/unknown order lock (`GAP-002`) | `SPECIFIED` (V1 counts `OPEN/OPENING/MODIFYING`) | `WP-005` | `TC-ORD-005,006` |
| `maxDrawdownPct` (`E_peak`), `maxInstrumentExposurePct`, `minStopDistancePct`, `sizeIncrement` step divisibility (`GAP-003`) | `SPECIFIED` (Schema columns present; checks pending) | `WP-005` | `TC-RSK-012,014,015` |
