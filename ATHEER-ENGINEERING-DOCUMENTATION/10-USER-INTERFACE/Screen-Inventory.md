# Complete Screen Inventory & Component Contracts (`SCR-001` to `SCR-018`)

**Document ID:** ATP-UI-SCR-001  
**Document Title:** Detailed Screen Inventory (`SCR-001` through `SCR-018`)  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (`SCR-001..014, 018` `IMPLEMENTED` in `src/components/*`; `SCR-015..017` `SPECIFIED`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Principal UI/UX Architect  
**Owner:** Project Owner  
**Source Baseline:** `ATP-UI-001`, `src/components/*`  
**Related Documents:** `ATP-UI-001`, `ATP-API-001`, `ATP-WS-001`  
**Dependencies:** `ATP-UI-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Principal UI/UX Architect | Specified all 18 workstation screens including API/WS dependencies, loading/empty/error/permission/confirmation states, accessibility, and acceptance criteria. |

---

## 1. Screen Contracts (`SCR-001` to `SCR-018`)

*(Role across all screens: Authenticated `OWNER`; Accessibility baseline: keyboard-reachable controls, `aria-label` on icon buttons, WCAG AA contrast in Light & Dark modes, responsive grid collapsing cleanly below `1024px`.)*

| Screen ID | Screen Name | Host Component / Route | Data & API Dependencies | Real-Time WS | Loading / Empty / Error / Confirmation States | Acceptance Criteria |
|---|---|---|---|---|---|---|
| `SCR-001` | Main Dashboard | `WorkstationView.tsx` | `API-005` (`/state`) | `snapshot`, `quote` | Loading spinner -> Disconnected prompt -> Banner error -> Account KPI cards (`Balance`, `Equity`, `Margin Used`, `Open UPL`) | Renders active env KPIs & zero stale secrets |
| `SCR-002` | Market Overview | `MarketsView.tsx` | `API-005`, `API-011` (`/markets/search`) | `quote` | Search loading -> Empty query prompt -> `502` broker error banner | Displays live bid/ask/spread & tradable status |
| `SCR-003` | Interactive Charts | `CandlestickChart.tsx` | `API-013` (`/market-data/candles`) | `quote` last bar | Loading skeleton -> `DISCONNECTED` explicit notice (or Sandbox opt-in) -> EMA20/50/BB overlays | Renders OHLC + overlays via `lightweight-charts` |
| `SCR-004` | Watchlists | `MarketsView.tsx` | `API-012` (`/instruments/subscribe`) | `quote` | Counter `N / 40 Epics` -> `400 SUBSCRIPTION_LIMIT_REACHED` alert on 41st | Enforces 40-Epic cap cleanly |
| `SCR-005` | Manual Trading Workspace | `WorkstationView.tsx` Order Ticket | `API-014` (`/risk/evaluate`), `API-017` (`/orders`) | `quote` | Risk check spinner -> Rejection reasons panel -> **2-step confirm** within 60s token TTL | Cannot submit without `APPROVED` assessment |
| `SCR-006` | Automated Trading Workspace | `StrategiesView.tsx` | `API-021` (`PUT /strategies/:id`) | `order_update` (`SPEC`) | E-Stop >= 1 lock badge (`403 EMERGENCY_STOP_ACTIVE`) -> Advisory vs Auto-Demo toggle | Paused automatically on E-Stop L>=1 |
| `SCR-007` | Strategy Management & Backtest | `StrategiesView.tsx` | `API-021`, `API-022` (`/backtests/run`) | None | Simulation loading -> Explicit `OFFLINE BENCHMARK SERIES` vs `CAPITAL.COM HISTORICAL` badge | Shows equity curve, drawdown, profit factor |
| `SCR-008` | AI Intelligence Center | `AiIntelligenceView.tsx` | `API-023` (`/ai/analyze`) | None | Inference loading (`<=15s`) -> Disconnected prompt requiring explicit benchmark opt-in -> `advisoryOnly` badge | Zero order buttons inside AI card |
| `SCR-009` | Open Positions | `WorkstationView.tsx` Positions Table | `API-005`, `API-018`, `API-019`, `API-020` | `quote`, `position_update` | Empty "No open positions" -> SL/TP inline edit -> Close confirmation prompt | Updates & reconciles accurately |
| `SCR-010` | Order Management | `OrdersAuditView.tsx` | `API-005`, `API-020` | `order_update` (`SPEC`) | Empty list -> `SUBMISSION_UNKNOWN` amber warning + Reconcile trigger | Displays `clientOrderId`, `dealRef`, status |
| `SCR-011` | Portfolio Management | `RiskCenterView.tsx` / `WorkstationView.tsx` | `API-005`, `API-020` | `quote` | Zero-balance prompt -> Margin utilization & concurrent position gauges | Matches `trading_accounts` totals |
| `SCR-012` | Risk Management Center | `RiskCenterView.tsx` | `API-015`, `API-015B`, `API-016` | None | Zod validation bounds -> Emergency Stop Level 0–5 controls -> `AUTHORIZE LIVE CAPITAL` phrase gate | Persists policy & audits immediately |
| `SCR-013` | Broker Connections | `BrokerConnectionView.tsx` | `API-007`, `API-008`, `API-009` | `snapshot` | Env cred status check -> Password field masked (`type=password`) -> `502` safe error | Zero secrets echoed back |
| `SCR-014` | Demo / Live Account Mgmt | `BrokerConnectionView.tsx` + Top Switcher | `API-006`, `API-010` | `snapshot` | `403 LIVE_NOT_AUTHORIZED` banner if unauthorized -> Account radio switch + WS reconnect notice | Strict Demo/Live separation |
| `SCR-015` | Notifications Center (`SPECIFIED`) | Header Bell Drawer | `API-024` (`/notifications`) | `notification` | Empty "All caught up" -> Critical alert badge & Mark-Read button | Delivers E-Stop/Drift alerts `<1s` |
| `SCR-016` | Reports & Analytics (`SPECIFIED`) | `OrdersAuditView.tsx` Analytics Tab | `API-027` (`/reports/performance`) | None | Zero-trade empty report -> Env-isolated P&L, PF, CSV export | Zero division-by-zero / Demo-Live mix |
| `SCR-017` | Settings (`SPECIFIED`) | Sidebar / Preferences Modal | `API-005` (`system_settings`) | None | Audio alert toggles & UI appearance persistence | Updates `notifications_config` |
| `SCR-018` | Audit & Activity History | `OrdersAuditView.tsx` + `DocsRepositoryView.tsx` | `API-005`, `API-025`, `API-026` | None | Filterable chronological audit log + safe Mermaid docs/ZIP | Displays correlation IDs & zero secrets |
