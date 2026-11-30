# Order Management System (OMS) Specification

**Document ID:** ATP-OMS-001  
**Document Title:** Order Management System, State Machine & Transition Contracts  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (Core `orders` states `IMPLEMENTED`; `order_events` & `PARTIALLY_FILLED` handling `SPECIFIED`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** OMS & Execution Architect  
**Owner:** Project Owner  
**Source Baseline:** `src/server/types.ts`, `src/server/executionGateway.ts`  
**Related Documents:** `ATP-EXEC-001`, `ATP-POS-001`, `ATP-DBD-001`  
**Dependencies:** `ATP-EXEC-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | OMS & Execution Architect | Formalized 14 internal order states, broker-to-internal mapping, Mermaid state machine, and explicit transition matrix rejecting illegal jumps. |

---

## 1. Internal Order State Machine (`OrderStatus`)

```mermaid
stateDiagram-v2
    [*] --> CREATED
    CREATED --> RISK_PENDING
    RISK_PENDING --> RISK_REJECTED
    RISK_PENDING --> RISK_APPROVED
    RISK_APPROVED --> SUBMISSION_PENDING
    SUBMISSION_PENDING --> SUBMITTED
    SUBMISSION_PENDING --> SUBMISSION_UNKNOWN
    SUBMITTED --> ACCEPTED
    SUBMITTED --> PARTIALLY_FILLED
    SUBMITTED --> FILLED
    SUBMITTED --> REJECTED
    SUBMITTED --> RECONCILING
    ACCEPTED --> PARTIALLY_FILLED
    ACCEPTED --> FILLED
    ACCEPTED --> CANCELLED
    PARTIALLY_FILLED --> FILLED
    PARTIALLY_FILLED --> CANCELLED
    SUBMISSION_UNKNOWN --> RECONCILING
    RECONCILING --> ACCEPTED
    RECONCILING --> FILLED
    RECONCILING --> REJECTED
    RECONCILING --> CANCELLED
    RECONCILING --> MANUAL_REVIEW
    FILLED --> [*]
    REJECTED --> [*]
    CANCELLED --> [*]
    RISK_REJECTED --> [*]
    MANUAL_REVIEW --> [*]
```

## 2. Internal State vs Capital.com Broker Status Mapping

| Internal ATHEER State | Meaning & Ownership | Capital.com Equivalent (`dealStatus` / `status`) | Terminal? |
|---|---|---|---|
| `CREATED` / `RISK_PENDING` | Intent persisted awaiting Risk Engine | None (pre-broker) | No |
| `RISK_REJECTED` | Blocked by Risk Engine | None (never sent to broker) | Yes |
| `RISK_APPROVED` | Bound 60s token issued | None (awaiting Execution Gateway) | No |
| `SUBMISSION_PENDING` | Persisted locally immediately prior to broker POST | In-flight HTTP POST | No |
| `SUBMITTED` | `dealReference` received; awaiting `/confirms` | `POST /positions` or `/workingorders` HTTP 200 | No |
| `SUBMISSION_UNKNOWN` | Network timeout/5xx on order POST — **auto-retry forbidden** | Ambiguous / Unknown | No |
| `ACCEPTED` | Working `LIMIT`/`STOP` order resting on broker book | `dealStatus: ACCEPTED` on working order | No |
| `PARTIALLY_FILLED` | Partial fill quantity reported (CFD/working fills) | `affectedDeals` partial size (`SPECIFIED`) | No |
| `FILLED` | Market or triggered working order fully executed | `dealStatus: ACCEPTED` + open position `dealId` | Yes |
| `REJECTED` | Broker rejected order (`INSUFFICIENT_FUNDS`, `INVALID_STOP`, etc.) | `dealStatus: REJECTED` | Yes |
| `CANCELLED` | Working order cancelled by owner or Emergency Stop L3 | `DELETE /workingorders/{dealId}` confirmed | Yes |
| `RECONCILING` | Confirmation timed out or unknown outcome under inspection | Querying `/positions` + `/workingorders` | No |
| `MANUAL_REVIEW` | Unresolvable discrepancy escalated to owner | Requires manual Capital.com portal verification | Yes (Manual resolve) |

## 3. Legal State Transition Matrix

Any state transition outside the table below throws `ILLEGAL_ORDER_STATE_TRANSITION`:
- `SUBMISSION_PENDING` -> `{ SUBMITTED, SUBMISSION_UNKNOWN }` (never directly `FILLED` or `REJECTED`)
- `SUBMISSION_UNKNOWN` -> `{ RECONCILING }` (never directly `SUBMISSION_PENDING` via blind retry)
- `FILLED`, `REJECTED`, `CANCELLED`, `RISK_REJECTED` -> `{}` (strictly terminal)
