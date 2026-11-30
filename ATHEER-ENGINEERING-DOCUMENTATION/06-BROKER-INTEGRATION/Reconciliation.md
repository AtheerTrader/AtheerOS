# Broker Reconciliation Specification

**Document ID:** ATP-BRK-RECON-001  
**Document Title:** Account, Order & Position Reconciliation Specification  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (`reconcilePositions()` core `IMPLEMENTED`; `reconciliation_records` & `SUBMISSION_UNKNOWN` resolver `SPECIFIED`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Broker Integration & OMS Architect  
**Owner:** Project Owner  
**Source Baseline:** `src/server/executionGateway.ts`  
**Related Documents:** `ATP-BRK-001`, `ATP-POS-001`, `ATP-OMS-001`  
**Dependencies:** `ATP-BRK-CONTRACT-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Broker Integration Architect | Detailed reconciliation flow diagram, mismatch taxonomy, and recovery matrix. |

---

## 1. Authoritative Truth Rule

Capital.com's active account ledger (`GET /api/v1/accounts`, `GET /api/v1/positions`, `GET /api/v1/workingorders`) is the **authoritative source of financial liability**. Internal ATHEER state must continuously converge to broker reality.

## 2. Reconciliation Flow Diagram

```mermaid
flowchart TD
    TRIG["Trigger: Post-Fill / Connect / Modify / Close / Manual / 60s Timer"]
    FETCH["Fetch Capital.com GET /api/v1/positions & /accounts"]
    MATCH{"Match by (broker_deal_id, environment)"}
    UPSERT["Update quantity, current_price, stop_loss, take_profit, unrealized_pnl"]
    MISSING_LOCAL["Broker deal missing locally -> Insert OPEN + Emit DRIFT_RESOLVED Alert"]
    MISSING_BROKER["Local OPEN deal missing on broker -> Mark CLOSED + closed_at + Emit Audit"]
    UNKNOWN_ORD["Check orders in SUBMISSION_UNKNOWN / RECONCILING"]
    RESOLVE{"Deal / WorkingOrder found on broker?"}
    MARK_FILLED["Resolve Order -> FILLED / ACCEPTED"]
    MARK_REVIEW["Escalate Order -> MANUAL_REVIEW + CRITICAL Notification"]
    AUDIT["Persist reconciliation_records & audit_events"]

    TRIG --> FETCH --> MATCH
    MATCH -- "Matched" --> UPSERT --> AUDIT
    MATCH -- "New External Trade" --> MISSING_LOCAL --> AUDIT
    MATCH -- "Closed Externally / SL-TP Hit" --> MISSING_BROKER --> AUDIT
    FETCH --> UNKNOWN_ORD --> RESOLVE
    RESOLVE -- "Yes" --> MARK_FILLED --> AUDIT
    RESOLVE -- "No" --> MARK_REVIEW --> AUDIT
```

## 3. Discrepancy Classification & Recovery

| Discrepancy Type | Detection Rule | Automated Action | Operator Alert |
|---|---|---|---|
| `CLOSED_EXTERNALLY` | Local `status = 'OPEN'` absent from broker `GET /positions` | Set `status = 'CLOSED'`, `closed_at = now` | `INFO` / `WARNING` |
| `EXTERNAL_OPEN_DETECTED` | Broker `dealId` absent from local `positions` | Upsert `OPEN` position with broker price/SL/TP | `WARNING` (`Manual Trade Outside ATHEER`) |
| `PROTECTIVE_LEVEL_DRIFT` | Local `stop_loss`/`take_profit` differs from broker | Overwrite local levels with broker-authoritative values | `INFO` |
| `SIZE_MISMATCH` | Local `quantity` != broker `size` (partial close on broker) | Update `quantity` and emit `position_events` (`PARTIAL_CLOSE`) | `WARNING` |
| `UNRESOLVED_SUBMISSION` | Order stuck in `SUBMISSION_UNKNOWN` after timeout | Query `/positions` + `/workingorders`; escalate if unmatched | `CRITICAL` (`MANUAL_REVIEW`) |
