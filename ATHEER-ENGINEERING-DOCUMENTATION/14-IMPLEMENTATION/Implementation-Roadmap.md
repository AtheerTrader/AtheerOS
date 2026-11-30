# Implementation Roadmap & 17-Milestone Program

**Document ID:** ATP-ROAD-001  
**Document Title:** Cumulative Vertical Implementation Roadmap (Milestones M1–M17) & Definition of Done  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (`M1–M5, M7–M12, M14–M15` V1 Core `IMPLEMENTED`; `M6, M13, M16–M17` Pending Verification/Hardening)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Chief Systems Architect & Engineering Delivery Lead  
**Owner:** Project Owner  
**Source Baseline:** Stage 1 `ATP-ROAD-001` v1.0.0, Stage 2 §16  
**Related Documents:** `ATP-BACKLOG-001`, `ATP-ERR-001`, `ATP-DEMO-001`  
**Dependencies:** All Stage 2 Subsystem Specs  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 1.0.0 | 2026-11-30 | Chief Systems Architect | Stage 1 high-level phase roadmap & DoD. |
| 2.0.0 | 2026-11-30 | Chief Systems Architect | Expanded into all 17 vertical milestones (Platform Foundation through Owner Live Authorization) with honest V1 implementation tracking. |

---

## 1. Milestone Dependency Graph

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

## 2. 17-Milestone Engineering Breakdown

| ID | Milestone | Objective & Core Deliverables | Dependencies | Acceptance & Verification | Current Status |
|---|---|---|---|---|---|
| `M1` | Platform Foundation | Express + Vite + TypeScript + SQLite WAL (`db.ts`, `server.ts`) | Stage 2 Baseline | `tsc --noEmit`, `vite build`, `/system/health` 200 | `IMPLEMENTED` |
| `M2` | Auth & Account Mgmt | `scrypt` claim/login, HMAC Bearer tokens (`auth.ts`), `trading_accounts` | `M1` | Unauth 401; valid Bearer 200 (`TC-SEC-001,002`) | `IMPLEMENTED` |
| `M3` | Capital.com Demo Connect | RSA encryption, `CST`/`X-SECURITY-TOKEN` vault, 8m ping, 10 RPS (`capitalAdapter.ts`) | `M2` | Live Demo `/session` & `/time` (`TC-INT-001`) | `IMPLEMENTED` (Live credential run pending) |
| `M4` | Instrument Discovery | `GET /markets`, Gold/Oil seeds, 40-Epic WS cap | `M3` | 41st sub blocked (`400`) (`TC-INT-004`) | `IMPLEMENTED` |
| `M5` | Market Data & Validation | WS quote cache, `/prices` OHLC, quality/staleness rules | `M4` | Stale/crossed tick dropped; dedupe (`TC-MD-003`) | `IMPLEMENTED` (Cache) / `SPECIFIED` (Dedupe) |
| `M6` | Quantitative Infra | SMA, EMA, RSI, ATR, BB, MACD, ADX, Regime (`quantEngine.ts`) | `M5` | Vector parity `<1e-6` (`TC-QNT-001..005`) | `IMPLEMENTED` (Test suite `SPECIFIED`) |
| `M7` | Strategy Framework | Trend/Breakout/Reversion rules, backtester, auto-bar runner | `M6` | Zero look-ahead + conflict `HOLD` (`TC-STRAT-001`) | Rules `IMPLEMENTED`; Auto loop `SPECIFIED` |
| `M8` | Centralized Risk Engine | 9-layer fail-closed `evaluateTradingIntent()` + 60s token | `M5` | `TC-RSK-001..010`, `<50ms` p95 | `IMPLEMENTED` (FX norm `SPECIFIED`) |
| `M9` | Execution Gateway | `executeApprovedOrder()`, `client_order_id` idempotency, `120ms` queue | `M8` | Duplicate key -> 0 extra POSTs (`TC-ORD-002`) | `IMPLEMENTED` |
| `M10` | OMS | 14-state machine, `/confirms/{dealRef}`, `SUBMISSION_UNKNOWN`, `order_events` | `M9` | Timeout -> `SUBMISSION_UNKNOWN` (`TC-ORD-005`) | Core `IMPLEMENTED`; `order_events` `SPECIFIED` |
| `M11` | Position Management | Open, SL/TP modify, manual close, P&L, `position_events` | `M10` | Modify & close reflected on broker (`TC-POS-003,004`) | Core `IMPLEMENTED`; `position_events` `SPECIFIED` |
| `M12` | Broker Reconciliation | `reconcilePositions()`, external close detection, `reconciliation_records` | `M11` | External exit -> local `CLOSED` (`TC-POS-001,002`) | Core `IMPLEMENTED`; `reconciliation_records` `SPECIFIED` |
| `M13` | Complete Demo Lifecycle | Full 33-step automated & manual Capital.com Demo cycle | `M7`, `M12` | Recorded Demo run passing `ATP-DEMO-001` | `PENDING GATE G8` (Awaiting Owner Demo Creds) |
| `M14` | AI Intelligence | Server-side `@google/genai` `advisoryOnly=true` analysis | `M6`, `M13` | Schema valid; 0 execution privilege (`TC-AI-001`) | `IMPLEMENTED` |
| `M15` | Professional Workstation | 8-tab React SPA covering `SCR-001..018` safety controls | `M13`, `M14` | All safety banners & 2-step ticket verified | Core `IMPLEMENTED`; `SCR-015..017` `SPECIFIED` |
| `M16` | Production Hardening | PostgreSQL 16 cutover, TOTP MFA, IP rate limits, CI/CD & backups | `M15` | Security pen/vuln checks + PITR restore drill | `SPECIFIED` (Gate G9) |
| `M17` | Owner Live Authorization | Controlled real-money Capital.com Live activation (`ATP-LIVE-001`) | `M16` | Owner-approved risk policy + `"AUTHORIZE LIVE CAPITAL"` | `DISABLED / OWNER-GATED` (Gate G10) |
