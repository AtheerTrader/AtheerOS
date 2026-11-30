# Engineering Work-Package Backlog Structure

**Document ID:** ATP-BACKLOG-001  
**Document Title:** Prioritized Stage 2-to-Production Engineering Work Packages  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Engineering Delivery Lead  
**Owner:** Project Owner  
**Source Baseline:** `ATP-ROAD-001`  
**Related Documents:** `ATP-ROAD-001`, `ATP-RTM-001`, `ATP-TST-002`  
**Dependencies:** `ATP-ROAD-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Engineering Delivery Lead | Structured actionable work packages closing the gap between V1 Core Foundation and Gate G8/G9/G10 production readiness. |

---

## 1. Active Work Packages (Ordered by Vertical Priority)

| WP ID | Milestone | Work Package Scope | Dependencies | Verification Criteria |
|---|---|---|---|---|
| `WP-001` | `M3/M13` | Execute Gate G8 end-to-end Capital.com Demo credential verification (`ATP-DEMO-001`). | Owner Demo API creds | Recorded Demo buy/modify/close/reconcile evidence |
| `WP-002` | `M6/M8` | Add automated Vitest/Node unit & contract suite executing `TC-RSK-*`, `TC-QNT-*`, `TC-ORD-*`. | `M1`, `M8`, `M9` | 100% pass in CI (`MockBrokerAdapter`) |
| `WP-003` | `M10/M11` | Apply SQL Migration `001` extension tables (`order_events`, `executions`, `position_events`, `reconciliation_records`, `portfolio_snapshots`, `notifications`). | `M1` | Transaction & FK integrity tests pass |
| `WP-004` | `M7` | Implement closed-bar background `StrategyOrchestrator` loop (`COMP-ORCH`) + startup `SUBMISSION_UNKNOWN` recovery sweep. | `WP-003` | `TC-STRAT-001`, `TC-ORD-006` pass |
| `WP-005` | `M8/M12` | Implement Level 3 E-Stop working-order cancellation (`DELETE /workingorders/{dealId}`), multi-currency FX risk normalization, and peak-equity drawdown tracking. | `WP-003` | `TC-RSK-011`, `TC-RSK-012` pass |
| `WP-006` | `M15` | Implement `SCR-015` Notifications Center drawer, `SCR-016` Performance Analytics sub-tab, and `SCR-017` Settings panel. | `WP-003` | `TC-UI-005`, `TC-ANA-001` pass |
| `WP-007` | `M16` | Production hardening: PostgreSQL 16 adapter cutover, login IP rate limiter (`SEC-001`), TOTP MFA (`SEC-006`), and encrypted backup restore drill. | `WP-001..006` | Gate G9 Readiness Audit passed |
| `WP-008` | `M17` | Owner review of `OD-02` financial limits and controlled Live Capital authorization (`G10`). | `WP-007` | Owner sign-off + `"AUTHORIZE LIVE CAPITAL"` |
