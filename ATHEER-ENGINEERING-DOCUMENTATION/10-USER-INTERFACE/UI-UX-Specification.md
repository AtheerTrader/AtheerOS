# Professional Web-Based Trading Workstation UI/UX Specification

**Document ID:** ATP-UI-001  
**Document Title:** Trading Workstation UI/UX, Interaction Safety & Design System Specification  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (Core 8 Workspace Views `IMPLEMENTED` in `src/components/*`; Dedicated Sub-Panes `SCR-015..017` `SPECIFIED`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Principal UI/UX & Trading Workstation Architect  
**Owner:** Project Owner  
**Source Baseline:** `src/App.tsx`, `src/components/*`, `ATP-PRD-001`  
**Related Documents:** `ATP-UI-SCR-001`, `ATP-API-001`, `ATP-WS-001`, `ATP-RSK-EMG-001`  
**Dependencies:** `ATP-SAD-001`, `ATP-API-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Principal UI/UX Architect | Materialized missing `UI-UX-Specification.md` with workstation layout, 10 mandatory Trading UI Safety controls, and Screen Inventory cross-map. |

---

## 1. Workstation Design System & Layout Topology

- **Shell Architecture (`src/App.tsx`)**:
  - **Top Bar (`56px`)**: Product title (`ATHEER Trading Pro`), active breadcrumb, persistent 1-click **Emergency Stop** action (`POST /api/v1/risk/emergency-stop` Level 2).
  - **Left Sidebar (`248px`)**: 8 primary navigation modules (`Trading Workstation`, `Markets & Watchlist`, `Strategies & Backtest`, `Risk Center`, `AI Intelligence`, `Orders & Audit`, `Broker Connection`, `Engineering Docs`), Light/Dark toggle, and Lock Session button.
  - **Workspace Context Toolbar**: Displays `Broker: Capital.com`, `Session: CONNECTED | DISCONNECTED`, `Stream: Live Quotes Active | Standby`, and explicit **Demo Account / Live Account** isolation switcher.
- **Typography & Numerical Clarity**: `Plus Jakarta Sans` headings, `DM Sans` UI body, `JetBrains Mono` with `.tabular-nums` on all bids, asks, spreads, equity, margin, and P&L cells.

## 2. Trading UI Safety Mandates (All 10 Required Safeguards)

| Safety Control | UI Behavior & Fail-Safe Enforcement | Backend Authority |
|---|---|---|
| 1. Demo/Live Account Identification | Top toolbar highlights `Demo Account` (slate) vs `Live Account` (high-contrast rose badge) and shows active account ID/currency. | `getActiveEnvironment()` |
| 2. Trading Environment Visibility | Every order ticket, position row, AI report, and audit table scopes strictly to active `environment`. | `WHERE environment = ?` |
| 3. Two-Step Order Confirmation | Order Ticket requires **Evaluate Risk** (`POST /risk/evaluate`) -> renders `APPROVED`, `recommendedMaxSize`, `expiresAt` countdown -> enables **Confirm & Submit Order** (`POST /orders`). | `executeApprovedOrder()` checks 60s token |
| 4. Position Closure Confirmation | Closing a position triggers explicit confirmation before sending `POST /positions/:dealId/close`. | `capitalAdapter.closePosition()` |
| 5. Risk Rejection Visibility | Displays exact failing `checks[]` rules (e.g., `MAX_RISK_PER_TRADE`, `MARKET_DATA_FRESHNESS`) and `recommendedMaxSize`; execution button stays locked. | `evaluateTradingIntent()` |
| 6. Trading Suspension Banner | Emergency Stop Level `>= 1` flags paused strategies; Level `>= 2` renders suspension banner and locks order submission. | `risk_policies.emergency_stop_level` |
| 7. Persistent Emergency Stop | Always reachable in Top Bar (`1 click` -> Level 2) plus granular Levels 0–5 in Risk Center. | `activateEmergencyStop()` |
| 8. Connection Loss Indicator | When `diagnostics.connected === false`, chart labels `DISCONNECTED`, order risk evaluation fails closed, and reconnect action links to Broker tab. | `capitalAdapter.getDiagnostics()` |
| 9. Stale Price Guard | Quotes with `stale: true` or age `> maxDataAgeMs` visually warn operator and fail Risk Engine validation. | `MARKET_DATA_FRESHNESS` check |
| 10. Uncertain Order Status (`SUBMISSION_UNKNOWN`) | Orders table highlights `SUBMISSION_UNKNOWN` / `RECONCILING` in amber with disabled duplicate retry and direct **Run Reconciliation** action. | `executionGateway.ts` |

## 3. Navigation-to-Screen Mapping (`SCR-001`–`SCR-018`)

All 18 mandatory Stage 2 workstation screens (`ATP-UI-SCR-001`) map cleanly into the 8 primary navigation tabs without fragmenting the operator's focus:
- **Trading Workstation tab**: `SCR-001` Main Dashboard, `SCR-003` Interactive Charts, `SCR-005` Manual Trading Workspace, `SCR-009` Open Positions.
- **Markets & Watchlist tab**: `SCR-002` Market Overview, `SCR-004` Watchlists (40-Epic Subscription Manager).
- **Strategies & Backtest tab**: `SCR-006` Automated Trading Workspace, `SCR-007` Strategy Management & Backtest Lab.
- **Risk Center tab**: `SCR-011` Portfolio Margin & Exposure Summary, `SCR-012` Risk Management Center & Emergency Stop.
- **AI Intelligence tab**: `SCR-008` AI Intelligence Center.
- **Orders & Audit tab**: `SCR-010` Order Management, `SCR-016` Reports & Analytics (Target Sub-view), `SCR-018` Audit & Activity History.
- **Broker Connection tab**: `SCR-013` Broker Connections, `SCR-014` Demo/Live Account Management.
- **Utility / Header Controls (`SPECIFIED` Targets)**: `SCR-015` Notifications Center Drawer, `SCR-017` Settings Panel (supplementing `DocsRepositoryView`).
