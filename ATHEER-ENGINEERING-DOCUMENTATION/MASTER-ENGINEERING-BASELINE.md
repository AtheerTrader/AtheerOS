# Master Engineering Baseline Manifest Reference

**Document ID:** ATP-BLN-001  
**Document Title:** ATHEER Trading Pro Unified Engineering Baseline (Stage 1 + Remediated Stage 2 + Stage 3)  
**Version:** 3.0.0  
**Stage:** Stage 3 (Engineering Readiness Review & Final Baseline Approval)  
**Status:** READY FOR FINAL OWNER REVIEW (Gates G1–G5 PASSED; Pending Gate G6 Owner Approval)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Chief Systems Architect & Engineering Governance Lead  
**Owner:** Project Owner  
**Source Baseline:** `ATP-S1B-001`, `ATP-XCM-001`, `ATP-S3-AUD-001`, `ATP-S3-GAP-001`  
**Related Documents:** `MASTER-INDEX.md`, `ATP-ERR-001`, `ATP-MANIFEST-001`, `ATP-OWNER-APP-001`, `ATP-S3C-001`  
**Dependencies:** All Remediated Stage 1, Stage 2 & Stage 3 Documents  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Chief Systems Architect | Unified Stage 1 architectural foundation and Stage 2 detailed implementation contracts into single authoritative baseline manifest. |
| 3.0.0 | 2026-11-30 | Chief Systems Architect | Stage 3 Final Baseline (`ATP-BLN-001 v3.0.0`): Incorporated Stage 3 remediations (`GAP-001..012`), Deliverable R4 DoD, and SHA-256 verified `ATP-MANIFEST-001` pending Gate G6 Owner Approval. |

---

## 1. Governing Architectural Invariants

1. **Platform**: Web-Based Modular Monolith (`server.ts`, TypeScript, React 19, Tailwind CSS v4, TradingView Lightweight Charts).
2. **Broker & Data**: Capital.com exclusive V1 REST (`demo-api-capital.backend-capital.com` / `api-capital.backend-capital.com`) + WebSocket (`wss://api-streaming-capital.backend-capital.com/connect`, max 40 Epics, `10 req/s`, `1 order/0.1s`, `1 POST /session/s`, `10m` idle TTL with `8m` keepalive).
3. **Persistence**: SQLite WAL (`node:sqlite`, `data/atheer.db`) in V1 with verified PostgreSQL 16 `NUMERIC(18,8)` parity DDL (`ATP-MIG-001`) for Gate G9.
4. **Safety**: All manual, strategy, and AI-assisted intents must traverse `COMP-RISK` (`evaluateTradingIntent()`) and `COMP-EXEC` (`executeApprovedOrder()`). Live execution stays disabled by default (`allow_live_execution = 0`) until Gate G10 Owner Authorization.
5. **AI Authority**: Server-side `@google/genai` strictly `advisoryOnly = true` (`ADR-009`) with zero execution imports.

## 2. Implementation vs Specification Boundary

- **Already Implemented in V1 Foundation (`IMPLEMENTED`)**: Auth (`auth.ts`), SQLite WAL core schema (`db.ts`), Capital.com Demo/Live REST+WS adapter (`capitalAdapter.ts`), Deterministic Risk Engine (`riskEngine.ts`), Quant indicators & backtester (`quantEngine.ts`), Execution Gateway & Emergency Stop L0/1/2/4 (`executionGateway.ts`), Advisory AI (`aiService.ts`), Docs viewer/ZIP (`docsService.ts`), and 8-tab Workstation (`src/components/*`).
- **Specified for Post-G6 Delivery Work Packages (`WP-001..WP-008`)**:
  - `WP-001`: Live Capital.com Demo 33-step verification (`ATP-DEMO-001`, awaiting Owner Demo credentials `ASM-02`).
  - `WP-002`: Automated Vitest/Node unit & contract suite covering all 68 `TC-*` offline/mock cases (`ATP-TST-002`).
  - `WP-003`: SQL Migration `001` extension tables (`order_events`, `executions`, `position_events`, `reconciliation_records`, `portfolio_snapshots`, `market_candles`, `notifications`).
  - `WP-004`: Automated closed-bar `StrategyOrchestrator` loop, candle bar deduplication, consecutive-loss L1 circuit breaker, and startup `SUBMISSION_UNKNOWN` sweep.
  - `WP-005`: Critical Stage 3 Risk Engine hardening (`GAP-001` multi-currency `FX_{q->a}` + fail-closed `CURRENCY_MISMATCH_BLOCKED`, `GAP-002` unresolved `SUBMISSION_UNKNOWN`/`*_UNKNOWN` exposure lock, `GAP-003` `maxDrawdownPct`, exposure cap, `minStopDistancePct`, `sizeIncrement` step divisibility) + L3 working-order cancellation.
  - `WP-006`: `API-024`, `API-027`, and `SCR-015..017` UI panels.
  - `WP-007` (Gate G9): PostgreSQL 16 cutover (`OD-01`), login IP rate limiter, TOTP MFA, correlation JSON logs, and backup/restore drill.
  - `WP-008` (Gate G10): Owner confirmation of Live limits (`OD-02`) and explicit `"AUTHORIZE LIVE CAPITAL"` sign-off.
