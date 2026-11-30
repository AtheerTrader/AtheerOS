# Engineering Work-Package Backlog Structure

**Document ID:** ATP-BACKLOG-001  
**Document Title:** Prioritized Stage 3-Remediated Engineering Work Packages (`WP-001` to `WP-008`)  
**Version:** 2.1.0  
**Stage:** Stage 3 (Engineering Readiness & Delivery Governance)  
**Status:** PASSED (Technical Review; Pending G6)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Engineering Delivery Lead  
**Owner:** Project Owner  
**Source Baseline:** `ATP-ROAD-001`  
**Related Documents:** `ATP-ROAD-001`, `ATP-RTM-001`, `ATP-TST-002`, `ATP-S3-GAP-001`  
**Dependencies:** `ATP-ROAD-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Engineering Delivery Lead | Structured actionable work packages closing the gap between V1 Core Foundation and Gate G8/G9/G10 production readiness. |
| 2.1.0 | 2026-11-30 | Engineering Delivery Lead | Stage 3 Remediation (`GAP-001..005`): Explicitly folded `GAP-001` (FX cross-rate fail-closed guard), `GAP-002` (`*_UNKNOWN` concurrency & order lock), and `GAP-003` (`maxDrawdownPct`, exposure cap, `minStopDistancePct`, step divisibility) into `WP-005` and updated test bindings. |

---

## 1. Active Work Packages (Ordered by Vertical Priority)

| WP ID | Milestone / Phase | Work Package Scope | Dependencies | Verification Criteria (DoD) |
|---|---|---|---|---|
| `WP-001` | `M3, M13` / Phase 2, 8 | Execute Gate G8 end-to-end Capital.com Demo credential verification (`ATP-DEMO-001`). | Owner Demo API creds (`ASM-02`), Gate G6 | Recorded 33-step Demo buy/modify/close/reconcile evidence (`TC-DEMO-001`, `TC-INT-001..003,005`) |
| `WP-002` | `M6, M8, M9` / Phase 2–4 | Add automated Vitest/Node unit & contract suite (`MockBrokerAdapter`) executing all `TC-RSK-001..010`, `TC-QNT-001..007`, `TC-ORD-001..005,007`, `TC-INT-004,006,008`, `TC-CNT-001`, `TC-API-002`, `TC-AUD-001`, `TC-PERF-001`. | `M1`, `M8`, `M9` | 100% pass in CI (`<50ms` risk p95; zero secret leaks) |
| `WP-003` | `M1, M10, M11, M12` / Phase 1, 5 | Apply SQL Migration `001` extension tables (`order_events`, `executions`, `position_events`, `reconciliation_records`, `portfolio_snapshots`, `market_candles`, `notifications`) + wire OMS/Position/Reconcile writers. | `M1` | Migration dry-run + `TC-OMS-001,002`, `TC-POS-002`, `TC-DB-002` pass |
| `WP-004` | `M5, M7, M10` / Phase 3, 5, 6 | Implement closed-bar background `StrategyOrchestrator` loop (`COMP-ORCH`), candle bar deduplication (`INT-REQ-003`), consecutive-loss L1 circuit breaker (`RSK-REQ-004`), and startup `SUBMISSION_UNKNOWN` recovery sweep (`OPS-REQ-004`). | `WP-003` | `TC-STRAT-001`, `TC-MD-003`, `TC-RSK-013`, `TC-ORD-006` pass |
| `WP-005` | `M8, M9, M12` / Phase 4 | **Critical Stage 3 Risk Hardening (`GAP-001..003`)**: Implement multi-currency `FX_{q->a}` conversion with fail-closed `CURRENCY_MISMATCH_BLOCKED` (`GAP-001`), unresolved `SUBMISSION_UNKNOWN`/`RECONCILING` order & `*_UNKNOWN` position lock (`GAP-002`), `maxDrawdownPct` (`E_peak`), `maxInstrumentExposurePct`, `minStopDistancePct`, `sizeIncrement` step divisibility (`GAP-003`), and Level 3 E-Stop working-order cancellation (`DELETE /workingorders/{dealId}`). | `WP-003` | `TC-RSK-011`, `TC-RSK-012`, `TC-RSK-014`, `TC-RSK-015`, `TC-ORD-005` pass |
| `WP-006` | `M15` / Phase 7 | Implement `API-024` (`/notifications`), `API-027` (`/reports/performance`), `SCR-015` Notifications Center drawer, `SCR-016` Performance Analytics sub-tab, and `SCR-017` Settings panel. | `WP-003` | `TC-UI-001`, `TC-UI-005`, `TC-ANA-001` pass |
| `WP-007` | `M16` / Phase 9 (G9) | Production hardening: PostgreSQL 16 adapter cutover (`OD-01`), login IP rate limiter (`SEC-001`), TOTP MFA (`SEC-006`), structured correlation logging (`OPS-REQ-001`), and encrypted backup restore drill (`OPS-REQ-003`). | `WP-001..006` | `TC-SEC-004,005`, `TC-OPS-001,003` + Gate G9 Readiness Audit passed |
| `WP-008` | `M17` / Phase 9 (G10) | Owner review of `OD-02` financial limits and controlled Live Capital authorization (`ATP-LIVE-001`). | `WP-007` | Owner written sign-off + `"AUTHORIZE LIVE CAPITAL"` + TOTP |
