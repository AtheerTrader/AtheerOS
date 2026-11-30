# ATHEER Trading Pro — Release and Approval Register

## 1. Document Control

| Field | Value |
|---|---|
| **Document ID** | `ATP-GOV-REG-001` |
| **Document Title** | Official Release and Five-Gate Approval Register |
| **Version** | `1.0.0` |
| **Status** | `ACTIVE_GOVERNANCE_REGISTER` |
| **Approval Authority** | Project Owner & Engineering Governance Lead |
| **Last Updated** | `2026-11-30` |

---

## 2. Authoritative Release Registry

| Release ID | Scope / Artifact Set | Baseline / Code Ref | Gate Mapping | Current Status | Approving Authority | Approval Timestamp |
|---|---|---|---|---|---|---|
| `ATP-BLN-001 v3.0.0` | Stage 1–3 Engineering Documentation (`74` SHA-256 verified files + Manifest) | `ATHEER-ENGINEERING-DOCUMENTATION/` | **Gate 1 (G6)** | `PENDING_OWNER_APPROVAL` | Project Owner | `PENDING` |
| `ATP-AUD-IND-001 v1.0.0` | Independent Audit, Gap Register (`GAP-001..021`) & Recovery Plan (`WP-00..09`) | `ATHEER-AUDIT-AND-CONTINUITY/` | **Gate 1–2 Governance** | `PENDING_OWNER_APPROVAL` | Project Owner | `PENDING` |
| `ATP-REL-RISK-001` | Owner-Configurable Capital (`100`), Leverage (`1:200`), Daily Loss/DD (`10%`), Versioning & `GAP-001..003` Hardening | `src/server/{db,riskEngine,executionGateway,capitalAdapter}.ts`, `server.ts`, `RiskCenterView.tsx`, `tests/riskPolicy.test.ts` | **Gate 2 Partial (`WP-04` Core)** | `IMPLEMENTED_AND_TESTED` (`8/8` Vitest, `tsc`, `vite build` pass; full Gate 2 open) | Chief Systems Engineer (Tech) / Owner (Gate 2) | `2026-11-30` (Test Verified) |
| `ATP-GOV-PKG-001 v1.0.0` | Official 5-Gate Approval, Implementation, Demo, Production & Live Authorization Framework (`12` docs) | `ATHEER-GOVERNANCE-FRAMEWORK/` | **Gates 1–5** | `ISSUED_FOR_OWNER_GOVERNANCE` | Project Owner | `PENDING` |
| `ATP-DEMO-REL-001` | Complete Capital.com Demo End-to-End Lifecycle Release | Pending `WP-01..WP-05` + `ASM-02` | **Gate 3 (G8)** | `NOT_EXECUTED_BLOCKED` | QA Lead + Project Owner | `PENDING` |
| `ATP-PROD-REL-001` | Production Non-Trading Deployment Release (PG16 + MFA + Observability) | Pending `WP-07..WP-08` + `OD-01` | **Gate 4 (G9)** | `NOT_READY (HOLD)` | Chief Systems Engineer + Project Owner | `PENDING` |
| `ATP-LIVE-AUTH-001` | Bound Live Real-Capital Authorization (`OD-02` + `live_authorizations`) | `ATHEER-Owner-Authorization-Record.md` | **Gate 5 (G10)** | `DISABLED_BY_DEFAULT` | Project Owner Exclusively | `PENDING` |

---

## 3. Five-Gate Status Summary (`2026-11-30`)

| Gate | Name | Status | Blocking Items | Auto-Progression? |
|---|---|---|---|---|
| **Gate 1** | Owner Approval | `PENDING_OWNER_APPROVAL` | Owner review & signature on `ATP-BLN-001 v3.0.0` (`ATP-OWNER-APP-001`) | **NO** |
| **Gate 2** | Implementation | `IN_PROGRESS` | `StrategyOrchestrator` (`GAP-004`), OMS modify/close (`GAP-006`), WS reconnect (`GAP-007`), CI (`GAP-009`), Auth MFA/rate-limit (`GAP-012`), PG16 (`GAP-008`), Observability (`GAP-017`) | **NO** |
| **Gate 3** | Demo Acceptance | `NOT_EXECUTED_BLOCKED` | Gate 1 + Gate 2 completion + Owner Demo credentials (`ASM-02`) | **NO** |
| **Gate 4** | Production Readiness | `NOT_READY (HOLD)` | Gate 3 pass + `WP-07` Security + `WP-08` PG16/PITR/Load/Soak drills | **NO** |
| **Gate 5** | Live Authorization | `DISABLED_BY_DEFAULT` | All 12 Gate 5 prerequisites + explicit signed Owner authorization + `"AUTHORIZE LIVE CAPITAL"` | **NO** |

---

## 4. Owner-Reserved Decisions Ledger

| Decision ID | Description | Target Gate | Current State |
|---|---|---|---|
| `OD-03` | Formal Baseline Approval (`ATP-BLN-001 v3.0.0`) | **Gate 1** | `PENDING` |
| `ASM-02` | Supply isolated Capital.com Demo API credentials | **Gate 3** | `PENDING` |
| `OD-01` | Production cloud region & managed PostgreSQL 16 cutover timing | **Gate 4** | `PENDING` |
| `OD-02` | Authoritative Live trading capital, base currency, leverage, daily loss, drawdown, instruments & strategies | **Gate 5** | `PENDING` *(Default `100` / `1:200` / `10%` / `10%` / empty currency)* |
