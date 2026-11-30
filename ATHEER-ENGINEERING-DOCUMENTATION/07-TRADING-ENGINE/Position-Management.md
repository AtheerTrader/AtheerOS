# Position Management Specification

**Document ID:** ATP-POS-001  
**Document Title:** Position Lifecycle, Protective Orders & P&L Specification  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (Core Open/Modify/Close/Reconcile `IMPLEMENTED`; `position_events` & Trailing Protection `SPECIFIED`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Portfolio & Execution Architect  
**Owner:** Project Owner  
**Source Baseline:** `src/server/executionGateway.ts`, `src/server/types.ts`  
**Related Documents:** `ATP-OMS-001`, `ATP-BRK-RECON-001`, `ATP-RSK-001`  
**Dependencies:** `ATP-OMS-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Portfolio & Execution Architect | Defined 9-state position lifecycle diagram, P&L equations, SL/TP protection rules, and external-change handling. |

---

## 1. Position Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> OPENING
    OPENING --> OPEN: Broker Position Synced
    OPENING --> OPENING_UNKNOWN: Sync Timeout
    OPENING_UNKNOWN --> OPEN: Reconcile Found Deal
    OPENING_UNKNOWN --> MANUAL_REVIEW: Unmatched After Grace Window
    OPEN --> MODIFYING: SL/TP Modify Requested
    MODIFYING --> OPEN: Broker Confirmed & Reconciled
    MODIFYING --> MODIFY_UNKNOWN: Modify Timeout
    MODIFY_UNKNOWN --> OPEN: Reconcile Converged
    OPEN --> CLOSING: Close Requested
    CLOSING --> CLOSED: Broker Confirmed Closure
    CLOSING --> CLOSE_UNKNOWN: Close Timeout
    CLOSE_UNKNOWN --> CLOSED: Reconcile Absent on Broker
    CLOSE_UNKNOWN --> OPEN: Reconcile Still Open on Broker
    CLOSED --> [*]
    MANUAL_REVIEW --> [*]
```

## 2. Position Attributes & Valuation Formulas

- **Identity**: `(id, account_id, environment, epic, broker_deal_id)` with `UNIQUE(broker_deal_id, environment)`.
- **Mark-to-Market Price**:
  - `BUY` position closes at **Bid** (`current_price = market.bid`).
  - `SELL` position closes at **Ask** (`current_price = market.offer`).
- **Unrealized P&L (Same-Currency CFD)**:
  - `BUY`: $\text{UPL} = (\text{Bid}_{\text{now}} - \text{EntryPrice}) \times \text{RemainingQuantity}$
  - `SELL`: $\text{UPL} = (\text{EntryPrice} - \text{Ask}_{\text{now}}) \times \text{RemainingQuantity}$
  - Authoritative broker `position.upl` overwrites computed estimate on every `reconcilePositions()` sync (captures overnight swap/funding & FX conversion).
- **Protective Orders (`stopLoss`, `takeProfit`)**:
  - Updated via `POST /api/v1/positions/:dealId/modify` -> Capital.com `PUT /api/v1/positions/{dealId}` (`stopLevel`, `profitLevel`).
  - Trailing stops: Capital.com supports `trailingStop` on `POST/PUT /positions` (`VERIFIED FACT` in docs, `UNVERIFIED IN V1 ADAPTER` until live Demo test); V1 uses deterministic `stopLevel` modifications.

## 3. External Broker Changes & Partial Closure Rules

1. **Manual Exit Outside ATHEER**: Detected on `reconcilePositions()` when local `OPEN` deal disappears from `GET /api/v1/positions`; local row transitions to `CLOSED`, `closed_at = now`.
2. **External Partial Closure / Size Edit**: Broker-reported `size` replaces local `quantity` and emits `position_events(PARTIAL_CLOSE)` (`SPECIFIED`).
3. **Conflicting Local vs Broker State**: Capital.com broker state always wins; discrepancies persist to `reconciliation_records` and raise operator notifications.
