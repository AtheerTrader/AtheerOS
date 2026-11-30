# Implementation Roadmap, Phase Plan & Definition of Done

**Document ID:** ATP-ROAD-001  
**Document Title:** Cumulative Vertical Implementation Roadmap (Phases 1–9, Milestones M1–M17) & Deliverable R4 Definition of Done  
**Version:** 3.0.0  
**Stage:** Stage 3 (Engineering Readiness & Delivery Governance)  
**Status:** PASSED (Technical Review; Pending G6) — `M1–M5, M7–M12, M14–M15` V1 Core `IMPLEMENTED`; `WP-001..WP-008` Scheduled  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Chief Systems Architect & Engineering Delivery Lead  
**Owner:** Project Owner  
**Source Baseline:** Stage 1 `ATP-ROAD-001` v1.0.0, Stage 2 §16, Stage 3 §22 (Deliverable R4)  
**Related Documents:** `ATP-BACKLOG-001`, `ATP-ERR-001`, `ATP-DEMO-001`, `ATP-S3-GAP-001`  
**Dependencies:** All Remediated Stage 1–3 Specifications  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 1.0.0 | 2026-11-30 | Chief Systems Architect | Stage 1 high-level phase roadmap & DoD. |
| 2.0.0 | 2026-11-30 | Chief Systems Architect | Expanded into all 17 vertical milestones (`M1..M17`) with honest V1 implementation tracking. |
| 3.0.0 | 2026-11-30 | Chief Systems Architect | Stage 3 Remediation (`GAP-011`): Mapped governance 9-Phase sequence (`Phase 1..Phase 9`) <-> `M1..M17` <-> `WP-001..008`, and codified formal **Deliverable R4 Definition of Done**. |

---

## 1. Milestone Dependency Graph (`M1`–`M17`)

```mermaid
flowchart LR
    M1["M1: Platform Foundation"] --> M2["M2: Auth & Accounts"]
    M2 --> M3["M3: Capital.com Demo Connect"]
    M3 --> M4["M4: Instrument Discovery"]
    M4 --> M5["M5: Market Data & Validation"]
    M5 --> M6["M6: Quant Infrastructure"]
    M6 --> M7["M7: Strategy Framework"]
    M5 --> M8["M8: Centralized Risk Engine"]
    M8 --> M9["M9: Execution Gateway"]
    M9 --> M10["M10: OMS"]
    M10 --> M11["M11: Position Mgmt"]
    M11 --> M12["M12: Reconciliation"]
    M7 & M12 --> M13["M13: Complete Demo Lifecycle (G8)"]
    M6 & M13 --> M14["M14: AI Intelligence"]
    M13 & M14 --> M15["M15: Web Workstation"]
    M15 --> M16["M16: Production Hardening (G9)"]
    M16 --> M17["M17: Owner Live Auth (G10)"]
```

---

## 2. Authoritative 9-Phase Implementation Sequence (Stage 3 §22 Alignment)

| Delivery Phase | Phase Name | Mapped Milestones | Mapped Work Packages | Exit Gate | Current Status |
|---|---|---|---|---|---|
| **Phase 1** | Foundation, Auth & Database Schema | `M1`, `M2` | `V1 Core`, `WP-003` (Migration `001`) | Schema + Auth Verified (`TC-SEC-001,002`, `TC-DB-002`) | V1 `IMPLEMENTED`; `WP-003` Pending |
| **Phase 2** | Capital.com Broker Integration | `M3`, `M4` | `V1 Core`, `WP-001`, `WP-002` (`MockBrokerAdapter`) | `IBrokerAdapter` parity + rate/session tests (`TC-INT-001..008`) | V1 `IMPLEMENTED`; Live Demo `G8` Pending |
| **Phase 3** | Market Data & Technical Indicators | `M5`, `M6` | `V1 Core`, `WP-002`, `WP-004` (bar dedupe) | Vector parity `<1e-6` + dedupe (`TC-QNT-001..005`, `TC-MD-003`) | Core `IMPLEMENTED`; Test Suite Pending |
| **Phase 4** | Risk Engine & Execution Safety | `M8`, `M9` | `V1 Core`, `WP-002`, `WP-005` (`GAP-001..003`) | All `TC-RSK-001..015` & `TC-ORD-002,007` pass `<50ms` p95 | Core `IMPLEMENTED`; `GAP-001..003` in `WP-005` |
| **Phase 5** | Trading Engine, OMS & Reconciliation | `M10`, `M11`, `M12` | `V1 Core`, `WP-003`, `WP-004` (startup sweep) | 14-state OMS + unknown recovery (`TC-ORD-005,006`, `TC-POS-001..004`) | Core `IMPLEMENTED`; Event Tables in `WP-003` |
| **Phase 6** | Strategy Engine & Backtesting | `M7` | `V1 Core`, `WP-002`, `WP-004` (`COMP-ORCH`) | Closed-bar loop + conflict `HOLD` + zero look-ahead (`TC-STRAT-001`, `TC-QNT-006,007`) | Rules/Backtest `IMPLEMENTED`; Loop in `WP-004` |
| **Phase 7** | AI Decision Support & Web Workstation | `M14`, `M15` | `V1 Core`, `WP-006` (`SCR-015..017`, `API-024,027`) | Strict advisory JSON + all 18 screens (`TC-AI-001,002`, `TC-UI-001,005`, `TC-ANA-001`) | Core `IMPLEMENTED`; `WP-006` Pending |
| **Phase 8** | End-to-End Capital.com Demo Verification | `M13` | `WP-001` (`ATP-DEMO-001`) | Recorded 33-step Demo lifecycle (`TC-DEMO-001`) | `PENDING GATE G8` (Awaiting Owner Demo Creds `ASM-02`) |
| **Phase 9** | Production Hardening & Owner Live Gate | `M16`, `M17` | `WP-007` (`G9`), `WP-008` (`G10`) | PostgreSQL 16 + TOTP MFA + PITR drill (`G9`), then Owner Live Sign-off (`G10`) | `SPECIFIED / DISABLED BY DEFAULT` |

---

## 3. Complete 17-Milestone Engineering Breakdown

| ID | Milestone | Objective & Core Deliverables | Dependencies | Acceptance & Verification | Current Status |
|---|---|---|---|---|---|
| `M1` | Platform Foundation | Express + Vite + TypeScript + SQLite WAL (`db.ts`, `server.ts`) | Baseline Sign-off (`G6`) | `tsc --noEmit`, `vite build`, `/system/health` 200 | `IMPLEMENTED` (V1 Core) |
| `M2` | Auth & Account Mgmt | `scrypt` claim/login, HMAC Bearer tokens (`auth.ts`), `trading_accounts` | `M1` | Unauth 401; valid Bearer 200 (`TC-SEC-001,002`) | `IMPLEMENTED` |
| `M3` | Capital.com Demo Connect | RSA encryption, `CST`/`X-SECURITY-TOKEN` vault, 8m ping, 10 RPS (`capitalAdapter.ts`) | `M2` | Live Demo `/session` & `/time` (`TC-INT-001,005`) | `IMPLEMENTED` (Live credential run pending `G8`) |
| `M4` | Instrument Discovery | `GET /markets`, Gold/Oil seeds, 40-Epic WS cap | `M3` | 41st sub blocked (`400`) (`TC-INT-004`) | `IMPLEMENTED` |
| `M5` | Market Data & Validation | WS quote cache, `/prices` OHLC, quality/staleness rules | `M4` | Stale/crossed tick dropped; dedupe (`TC-MD-002,003`) | `IMPLEMENTED` (Cache) / `SPECIFIED` (Dedupe `WP-004`) |
| `M6` | Quantitative Infra | SMA, EMA, RSI, ATR, BB, MACD, ADX, Regime (`quantEngine.ts`) | `M5` | Vector parity `<1e-6` (`TC-QNT-001..005`) | `IMPLEMENTED` (CI test suite in `WP-002`) |
| `M7` | Strategy Framework | Trend/Breakout/Reversion rules, backtester, auto-bar runner | `M6` | Zero look-ahead + conflict `HOLD` (`TC-STRAT-001`) | Rules `IMPLEMENTED`; Auto loop `SPECIFIED` (`WP-004`) |
| `M8` | Centralized Risk Engine | 9-layer fail-closed `evaluateTradingIntent()` + 60s token | `M5` | `TC-RSK-001..015`, `<50ms` p95 (`TC-PERF-001`) | Core `IMPLEMENTED`; `GAP-001..003` in `WP-005` |
| `M9` | Execution Gateway | `executeApprovedOrder()`, `client_order_id` idempotency, `120ms` queue | `M8` | Duplicate key -> 0 extra POSTs (`TC-ORD-001,002,007`) | `IMPLEMENTED` (`GAP-002` lock in `WP-005`) |
| `M10` | OMS | 14-state machine, `/confirms/{dealRef}`, `SUBMISSION_UNKNOWN`, `order_events` | `M9` | Timeout -> `SUBMISSION_UNKNOWN` (`TC-ORD-005,006`, `TC-OMS-001,002`) | Core `IMPLEMENTED`; `order_events` in `WP-003` |
| `M11` | Position Management | Open, SL/TP modify, manual close, P&L, `position_events` | `M10` | Modify & close reflected on broker (`TC-POS-003,004`) | Core `IMPLEMENTED`; `position_events` in `WP-003` |
| `M12` | Broker Reconciliation | `reconcilePositions()`, external close detection, `reconciliation_records` | `M11` | External exit -> local `CLOSED` (`TC-POS-001,002`) | Core `IMPLEMENTED`; `reconciliation_records` in `WP-003` |
| `M13` | Complete Demo Lifecycle | Full 33-step automated & manual Capital.com Demo cycle | `M7`, `M12` | Recorded Demo run passing `ATP-DEMO-001` (`TC-DEMO-001`) | `PENDING GATE G8` (Awaiting Owner Demo Creds `ASM-02`) |
| `M14` | AI Intelligence | Server-side `@google/genai` `advisoryOnly=true` analysis | `M6`, `M13` | Schema valid; 0 execution privilege (`TC-AI-001,002`) | `IMPLEMENTED` |
| `M15` | Professional Workstation | 8-tab React SPA covering `SCR-001..018` safety controls | `M13`, `M14` | All safety banners & 2-step ticket verified (`TC-UI-001,005`) | Core `IMPLEMENTED`; `SCR-015..017` in `WP-006` |
| `M16` | Production Hardening | PostgreSQL 16 cutover, TOTP MFA, IP rate limits, CI/CD & backups | `M15` | Security checks + PITR restore drill (`TC-SEC-005`, `TC-OPS-001..003`) | `SPECIFIED` (Gate G9 `WP-007`) |
| `M17` | Owner Live Authorization | Controlled real-money Capital.com Live activation (`ATP-LIVE-001`) | `M16` | Owner-approved `OD-02` policy + `"AUTHORIZE LIVE CAPITAL"` (`TC-SEC-004`) | `DISABLED / OWNER-GATED` (Gate G10 `WP-008`) |

---

## 4. Deliverable R4 — Authoritative Definition of Done (DoD)

No milestone (`M1–M17`) or work package (`WP-001–WP-008`) may be marked `VERIFIED` or `COMPLETED` unless ALL applicable Definition of Done gates below pass with recorded evidence:

1. **Code & Type Safety**: `npm run lint` (`tsc --noEmit`) and `npm run build` succeed with zero TypeScript errors and zero unvalidated `any` leaks at REST/adapter boundaries.
2. **Risk & Execution Invariants**: Zero order-submission routes bypass `evaluateTradingIntent()` (`COMP-RISK`) and `executeApprovedOrder()` (`COMP-EXEC`); fail-closed checks verified against `ATP-RSK-001`.
3. **Database & Migration Integrity**: Schema changes provide idempotent DDL parity in `04-DATABASE/SQL-Migrations/` for both SQLite WAL and PostgreSQL 16 (`ADR-012`), verified via dry-run migration check.
4. **Automated Test Verification**: All mapped `TC-*` tests for the milestone execute and pass (`100%` pass rate for `CRITICAL` Risk, Execution, and Security tests) without unverified mocks masking real contract failures.
5. **Security & Secret Hygiene**: Client bundle (`dist/`) scan confirms zero secrets (`GEMINI_API_KEY`, broker passwords, `CST`, `X-SECURITY-TOKEN`, HMAC signing keys); Zod input schemas and `?`/`$1` parameterized queries cover 100% of new endpoints.
6. **Documentation & Traceability Synchronization**: `ATP-RTM-001`, `OpenAPI.yaml`, `MASTER-INDEX.md`, and `DOCUMENTATION-CHANGELOG.md` reflect the exact implemented state (`IMPLEMENTED` vs `SPECIFIED`), never overclaiming execution status.
7. **Live Capital Protection Gate**: Live execution remains strictly disabled by default (`allow_live_execution = 0`) across Phases 1–8; Gate G8 Demo Acceptance (`ATP-DEMO-001`) and Gate G9 Hardening must pass before Gate G10 Owner Authorization (`OD-02`) may be requested.
