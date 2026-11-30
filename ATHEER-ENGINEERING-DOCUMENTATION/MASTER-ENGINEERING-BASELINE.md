# Master Engineering Baseline Manifest

**Document ID:** ATP-BLN-001  
**Document Title:** ATHEER Trading Pro Unified Engineering Baseline (Stage 1 + Stage 2)  
**Version:** 2.0.0  
**Stage:** Stage 2 (Completion Baseline)  
**Status:** UNDER REVIEW (Ready for Stage 3 Readiness Audit & Owner Baseline Approval)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Chief Systems Architect & Engineering Governance Lead  
**Owner:** Project Owner  
**Source Baseline:** `ATP-S1B-001`, `ATP-XCM-001`, `ATP-S2C-001`  
**Related Documents:** `MASTER-INDEX.md`, `ATP-S2A-001`, `ATP-ERR-001`  
**Dependencies:** All Stage 2 Documents  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Chief Systems Architect | Unified Stage 1 architectural foundation and Stage 2 detailed implementation contracts into single authoritative baseline manifest. |

---

## 1. Governing Architectural Invariants

1. **Platform**: Web-Based Modular Monolith (`server.ts`, TypeScript, React 19, Tailwind CSS v4, TradingView Lightweight Charts).
2. **Broker & Data**: Capital.com exclusive V1 REST (`demo-api-capital.backend-capital.com` / `api-capital.backend-capital.com`) + WebSocket (`wss://api-streaming-capital.backend-capital.com/connect`, max 40 Epics).
3. **Persistence**: SQLite WAL (`node:sqlite`, `data/atheer.db`) in V1 with PostgreSQL 16 `NUMERIC(18,8)` parity DDL (`ATP-MIG-001`) for Gate G9.
4. **Safety**: All manual, strategy, and AI-assisted intents must traverse `COMP-RISK` (`evaluateTradingIntent()`) and `COMP-EXEC` (`executeApprovedOrder()`). Live execution stays disabled by default until Gate G10 Owner Authorization.
5. **AI Authority**: Server-side `@google/genai` (`gemini-4-hydrogen`) strictly `advisoryOnly = true` (`ADR-009`).

## 2. Implementation vs Specification Boundary

- **Already Implemented in V1 Foundation (`IMPLEMENTED`)**: Auth (`auth.ts`), SQLite WAL core schema (`db.ts`), Capital.com Demo/Live REST+WS adapter (`capitalAdapter.ts`), Deterministic Risk Engine (`riskEngine.ts`), Quant indicators & backtester (`quantEngine.ts`), Execution Gateway & Emergency Stop L0/1/2/4 (`executionGateway.ts`), Advisory AI (`aiService.ts`), Docs viewer/ZIP (`docsService.ts`), and 8-tab Workstation (`src/components/*`).
- **Specified for Next Delivery Milestones (`SPECIFIED`)**: SQL Migration `001` extension tables (`order_events`, `executions`, `position_events`, `reconciliation_records`, `portfolio_snapshots`, `market_candles`, `notifications`), automated `StrategyOrchestrator` loop, startup `SUBMISSION_UNKNOWN` sweep, multi-currency FX conversion `FX_{q->a}`, Level 3 working-order cancel, `SCR-015..017` UI sub-views, TOTP MFA, PostgreSQL 16 cutover, and CI unit/contract test suite (`WP-001..WP-008`).
