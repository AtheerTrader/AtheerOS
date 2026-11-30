# Project Registers (Risk, Assumptions, Open Decisions & Stage 2 Progress)

**Document ID:** ATP-REG-001  
**Document Title:** Master Project Registers (Risks, Assumptions, Open Decisions & Stage 2 Progress)  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** VERIFIED  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Engineering Governance Lead  
**Owner:** Project Owner  
**Source Baseline:** Stage 1 `ATP-REG-001` v1.0.0  
**Related Documents:** `ATP-EVR-001`, `ATP-XCM-001`, `ATP-S2C-001`, `ATP-S2A-001`  
**Dependencies:** `ATP-S1B-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 1.0.0 | 2026-11-30 | Engineering Governance Lead | Stage 1 `RSK-01..04`, `ASM-01..03`, `OD-01..02`. |
| 2.0.0 | 2026-11-30 | Engineering Governance Lead | Preserved Stage 1 entries and expanded with Stage 2 risks, assumptions, open decisions, and Stage 2 Workstream Progress Register. |

---

## 1. Risk Register

| ID | Risk | Severity | Mitigation | Owner | Status |
|---|---|---|---|---|---|
| `RSK-01` | Capital.com API key carries trading privileges (no read-only key) | HIGH | Server-side credential isolation, owner auth, Emergency Stop, Demo default | Architect | `MITIGATED` |
| `RSK-02` | Network timeout during order creation (`POST /positions`) | CRITICAL | `SUBMISSION_UNKNOWN` state prevents blind retry; reconciliation resolves state (`ADR-013`) | Architect | `MITIGATED` |
| `RSK-03` | Stale market data causing mispriced entries | HIGH | `maxDataAgeMs` check in Risk Engine fails closed | Architect | `MITIGATED` |
| `RSK-04` | Unintended Live trading activation | CRITICAL | Default `allow_live_execution = 0` + explicit `"AUTHORIZE LIVE CAPITAL"` phrase | Owner | `MITIGATED` |
| `RSK-05` | Multi-currency CFD cross-rate omission when trading non-USD account | HIGH | Stage 2 `FX_{q->a}` conversion rule (`RSK-REQ-001`) failing closed if rate missing | Architect | `SPECIFIED (WP-005)` |
| `RSK-06` | Multi-instance split-brain WS subscriptions & rate-limit breach | HIGH | Single-leader container topology (`min=1, max=1` per `ADR-015`) | Ops Lead | `SPECIFIED (G9)` |

## 2. Assumptions Register

| ID | Assumption | Status | Verification Impact |
|---|---|---|---|
| `ASM-01` | Capital.com remains the exclusive V1 broker and market data provider | `APPROVED` | Governs V1 adapter & data models |
| `ASM-02` | Owner supplies valid Capital.com Demo credentials for Gate G8 verification | `OPEN` | Blocks live Demo execution evidence until provided |
| `ASM-03` | Initial priority instruments are `GOLD`, `OIL_CRUDE`, `OIL_BRENT`, `SILVER` | `APPROVED` | Seeded in `instruments` |
| `ASM-04` | Default risk policy thresholds (`1%` trade, `3%` daily, `8%` drawdown) act as conservative technical defaults prior to owner review | `PROVISIONAL` | Must be explicitly confirmed before Gate G10 (`OD-02`) |

## 3. Open Decisions Register

| ID | Decision | Owner | Target Gate | Status |
|---|---|---|---|---|
| `OD-01` | Production cloud region & managed PostgreSQL 16 cutover timing | Project Owner | Gate G9 | `DEFERRED TO G9` |
| `OD-02` | Authoritative Live capital allocation, max leverage, and daily loss ceiling | Project Owner | Gate G10 | `OWNER_DECISION_REQUIRED` |
| `OD-03` | Formal owner sign-off on Stage 1 + Stage 2 Engineering Baseline | Project Owner | Gate G6 / Stage 3 | `OWNER_DECISION_REQUIRED` |

## 4. Stage 2 Workstream Progress Register

| Workstream | Subject | Document Deliverable(s) | Status |
|---|---|---|---|
| Entry Gate | Stage 1 Baseline & Stage 2 Readiness | `ATP-S1B-001`, `ATP-S2R-001` | `COMPLETED` |
| A | Complete SRS & Traceability | `ATP-SRS-001`, `ATP-SRS-FR-001`, `ATP-SRS-NFR-001`, `ATP-RTM-001` | `COMPLETED` |
| B | Detailed SAD, Component, Runtime, Deployment, Tech, ADRs | `ATP-SAD-001`, `ATP-COMP-001`, `ATP-RUN-001`, `ATP-DEP-001`, `ATP-TECH-001`, `ATP-ADR-001` | `COMPLETED` |
| C | Database Conceptual, Logical, Physical, ERD, Dictionary, SQL | `ATP-DBD-001`, `ATP-CDM-001`, `ATP-LDM-001`, `ATP-PDM-001`, `ATP-DIC-001`, `ATP-IDX-001`, `ATP-MIG-001` | `COMPLETED` |
| D | REST API, OpenAPI 3.1, Errors, WS & Event JSON Schema | `ATP-API-001`, `ATP-OAS-001`, `ATP-ERRC-001`, `ATP-WS-001`, `trading-events.schema.json` | `COMPLETED` |
| E | Capital.com Integration, `IBrokerAdapter`, Reconciliation | `ATP-BRK-001`, `ATP-BRK-CONTRACT-001`, `ATP-BRK-RECON-001` | `COMPLETED` |
| F–G, J–L | Market Data, Quant, Indicators, Strategy, Backtest, Exec, OMS, Position | `ATP-MD-001`, `ATP-QNT-001`, `ATP-IND-001`, `ATP-STRAT-001`, `ATP-BKT-001`, `ATP-EXEC-001`, `ATP-OMS-001`, `ATP-POS-001`, `ATP-TRD-001` | `COMPLETED` |
| H–I | Centralized Risk Engine, Formulas, Auth Contract, Emergency, AI | `ATP-RSK-001`, `ATP-RSK-MATH-001`, `ATP-RSK-AUTH-001`, `ATP-RSK-EMG-001`, `ATP-AI-001`, `ATP-AI-INF-001`, `ATP-AI-GOV-001` | `COMPLETED` |
| M–O | UI/UX, 18-Screen Inventory, Security, Threat Model, Infra, Monitoring, Backup | `ATP-UI-001`, `ATP-UI-SCR-001`, `ATP-SEC-001`, `ATP-TM-001`, `ATP-OPS-001`, `ATP-MON-001`, `ATP-BKP-001` | `COMPLETED` |
| P–Q + Closeout | Testing Strategy, Test Cases, 33-Step Demo, Roadmap, Backlog, Consistency, Completion & Acceptance | `ATP-TST-STRAT-001`, `ATP-TST-002`, `ATP-DEMO-001`, `ATP-ROAD-001`, `ATP-BACKLOG-001`, `ATP-XCM-001`, `ATP-S2C-001`, `ATP-S2A-001` | `COMPLETED` (Pending Owner Acceptance) |
