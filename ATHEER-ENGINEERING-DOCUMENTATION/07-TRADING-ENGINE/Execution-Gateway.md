# Execution Gateway & Trading Orchestrator Specification

**Document ID:** ATP-EXEC-001  
**Document Title:** Unified Execution Gateway, Order Intent Lifecycle & Trading Sequences  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (Unified Gateway `executeApprovedOrder` `IMPLEMENTED`; Auto Orchestrator Loop `SPECIFIED`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Principal Trading Systems Engineer  
**Owner:** Project Owner  
**Source Baseline:** `src/server/executionGateway.ts`, `ADR-007`, `ADR-013`, `ADR-014`  
**Related Documents:** `ATP-OMS-001`, `ATP-RSK-001`, `ATP-BRK-001`, `ATP-POS-001`  
**Dependencies:** `ATP-RSK-001`, `ATP-BRK-CONTRACT-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Principal Trading Systems Engineer | Specified mandatory 18-step execution pipeline, Order Intent Lifecycle, Manual vs Automated trading sequences, and circuit breakers. |

---

## 1. Mandatory 18-Step Execution Sequence (`ADR-007`)

Every manual (`MANUAL`), algorithmic (`STRATEGY`), and AI-assisted (`AI_ASSISTED`) trading request **must** traverse this exact unbypassable sequence:
1. Receive request (`POST /api/v1/risk/evaluate` or `COMP-ORCH`).
2. Validate schema (`Zod`).
3. Verify target `accountId` & isolated `environment` (`DEMO` vs `LIVE`).
4. Verify instrument catalog & `TRADEABLE` status.
5. Verify fresh Capital.com market data (`age <= maxDataAgeMs`).
6. Evaluate Emergency Stop (`< 2` manual, `0` auto) & Live owner authorization.
7. Execute deterministic `evaluateTradingIntent()` (`COMP-RISK`).
8. Persist `trading_intents` & `risk_assessments` (`APPROVED`, 60s expiry).
9. Receive `POST /api/v1/orders` with `tradingIntentId`, `riskAssessmentId`, `idempotencyKey`.
10. Lookup `orders WHERE client_order_id = idempotencyKey` (return cached if present) & verify bound unexpired `APPROVED` token.
11. Insert `orders` row (`SUBMISSION_PENDING`) -> enqueue on `120ms` rate-limited `capitalAdapter.submitOrder()`.
12. Handle response: timeout -> `SUBMISSION_UNKNOWN` (halt auto-retry); success -> `SUBMITTED` with `dealReference`.
13. Query `GET /api/v1/confirms/{dealReference}` (`FR-010`).
14. Process `ACCEPTED` (`FILLED`/`ACCEPTED`) vs `REJECTED` vs confirmation timeout (`RECONCILING`).
15. Persist final `orders` status & `order_events`.
16. Invoke `reconcilePositions()` to create/update authoritative `positions`.
17. Record immutable `audit_events` with shared `correlationId`.
18. Push WebSocket/UI state update.

## 2. Order Intent Lifecycle Diagram

```mermaid
flowchart LR
    REQ["Manual / Strategy / AI-Assisted Intent"] --> VAL["Schema & Env Check"]
    VAL --> INTENT["Persist trading_intents"]
    INTENT --> RISK{"Risk Engine Evaluation"}
    RISK -- "REJECTED" --> REJ_AUD["Audit Rejection & Stop"]
    RISK -- "APPROVED (60s TTL)" --> TOKEN["Bind assessmentId + idempotencyKey"]
    TOKEN --> EXPIRED{"Submitted before expiresAt?"}
    EXPIRED -- "No" --> BLOCK["403 EXECUTION_BLOCKED"]
    EXPIRED -- "Yes" --> EXEC["Execution Gateway"]
```

## 3. Order Execution Sequence Diagram

```mermaid
sequenceDiagram
    participant CL as Caller (UI / Orchestrator)
    participant GW as Execution Gateway
    participant DB as SQLite / PG Ledger
    participant CAP as Capital.com Adapter

    CL->>GW: executeApprovedOrder(intentId, assessmentId, clientOrderId)
    GW->>DB: SELECT * FROM orders WHERE client_order_id = ?
    alt Already Exists (Idempotent Replay)
        DB-->>GW: Existing Order Row
        GW-->>CL: Return Stored Result (0 Broker Calls)
    else New Client Order ID
        GW->>DB: Verify Assessment APPROVED & Unexpired & E-Stop < 2
        GW->>DB: INSERT orders (SUBMISSION_PENDING)
        GW->>CAP: Enqueued submitOrder() (>= 120ms floor)
        alt Network Timeout
            GW->>DB: UPDATE orders -> SUBMISSION_UNKNOWN
            GW-->>CL: { status: SUBMISSION_UNKNOWN }
        else dealReference Received
            GW->>DB: UPDATE orders -> SUBMITTED
            GW->>CAP: GET /api/v1/confirms/{dealReference}
            GW->>DB: UPDATE orders -> FILLED / REJECTED
            GW->>CAP: reconcilePositions()
            GW-->>CL: Final Confirmed Status
        end
    end
```

## 4. Manual vs Automated Trading Sequences

```mermaid
sequenceDiagram
    participant OWNER as Project Owner (Workstation UI)
    participant API as REST API + Risk Engine
    participant GW as Execution Gateway
    participant CAP as Capital.com

    Note over OWNER,CAP: Manual Trading Sequence
    OWNER->>API: 1. Preview Risk (POST /api/v1/risk/evaluate)
    API-->>OWNER: APPROVED + recommendedMaxSize + 60s expiresAt
    OWNER->>GW: 2. Confirm Order Ticket (POST /api/v1/orders + UUID key)
    GW->>CAP: 3. Submit + Confirm + Reconcile
    CAP-->>OWNER: Updated Position & Audit Trail
```

```mermaid
sequenceDiagram
    participant CANDLE as Finalized Bar Close
    participant ORCH as Strategy Orchestrator
    participant RISK as Risk Engine
    participant GW as Execution Gateway
    participant CAP as Capital.com

    Note over CANDLE,CAP: Automated Trading Sequence (AUTO_DEMO)
    CANDLE->>ORCH: Closed Bar Notification
    ORCH->>ORCH: Evaluate Enabled Strategies + Conflict Check
    ORCH->>RISK: evaluateTradingIntent(source=STRATEGY)
    alt APPROVED
        RISK-->>ORCH: Assessment Token
        ORCH->>GW: executeApprovedOrder(deterministic bar key)
        GW->>CAP: Submit + Confirm + Reconcile
    else REJECTED
        RISK-->>ORCH: Audit Rejection (No Broker Call)
    end
```
