# Project Registers (Risk, Assumptions, Open Decisions & Program Progress)

**Document ID:** ATP-REG-001  
**Document Title:** Master Project Registers (Risks, Assumptions, Open Decisions & Stage 2/3 Progress)  
**Version:** 3.0.0  
**Stage:** Stage 3 (Engineering Readiness Review & Final Baseline Approval)  
**Status:** VERIFIED (Technical Review; Pending Gate G6 Owner Approval)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Engineering Governance Lead  
**Owner:** Project Owner  
**Source Baseline:** Stage 1 `ATP-REG-001` v1.0.0  
**Related Documents:** `ATP-EVR-001`, `ATP-XCM-001`, `ATP-S3-AUD-001`, `ATP-S3-GAP-001`, `ATP-ERR-001`  
**Dependencies:** `ATP-S1B-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 1.0.0 | 2026-11-30 | Engineering Governance Lead | Stage 1 `RSK-01..04`, `ASM-01..03`, `OD-01..02`. |
| 2.0.0 | 2026-11-30 | Engineering Governance Lead | Preserved Stage 1 entries and expanded with Stage 2 risks, assumptions, open decisions, and Stage 2 Workstream Progress Register. |
| 3.0.0 | 2026-11-30 | Engineering Governance Lead | Recorded Stage 3 Workstreams `A..R` completion, `GAP-001..003` residual risk/work-package tracking, and Gate G6 Owner Decision alignment. |

---

## 1. Risk Register

| ID | Risk | Severity | Mitigation | Owner | Status |
|---|---|---|---|---|---|
| `RSK-01` | Capital.com API key carries trading privileges (no read-only key) | HIGH | Server-side credential isolation, owner auth, Emergency Stop, Demo default | Architect | `MITIGATED` |
| `RSK-02` | Network timeout during order creation (`POST /positions`) | CRITICAL | `SUBMISSION_UNKNOWN` state prevents blind retry; reconciliation resolves state (`ADR-013`) + `WP-005` exposure lock (`GAP-002`) | Architect | `MITIGATED (WP-005 Lock Scheduled)` |
| `RSK-03` | Stale market data causing mispriced entries | HIGH | `maxDataAgeMs` check in Risk Engine fails closed | Architect | `MITIGATED` |
| `RSK-04` | Unintended Live trading activation | CRITICAL | Default `allow_live_execution = 0` + explicit `"AUTHORIZE LIVE CAPITAL"` phrase | Owner | `MITIGATED` |
| `RSK-05` | Multi-currency CFD cross-rate omission when trading non-USD account | HIGH | Stage 3 fail-closed `CURRENCY_MISMATCH_BLOCKED` specification (`GAP-001`); live FX lookup scheduled in `WP-005` | Risk Architect | `SPEC REMEDIATED (WP-005)` |
| `RSK-06` | Multi-instance split-brain WS subscriptions & rate-limit breach | HIGH | Single-leader container topology (`min=1, max=1` per `ADR-015`) | Ops Lead | `SPECIFIED (G9)` |

## 2. Assumptions Register

| ID | Assumption | Status | Verification Impact |
|---|---|---|---|
| `ASM-01` | Capital.com remains the exclusive V1 broker and market data provider | `PASSED (Pending G6)` | Governs V1 adapter & data models |
| `ASM-02` | Owner supplies valid Capital.com Demo credentials for Gate G8 verification | `OPEN` | Blocks live Demo execution evidence (`WP-001`) until provided |
| `ASM-03` | Initial priority instruments are `GOLD`, `OIL_CRUDE`, `OIL_BRENT`, `SILVER` | `PASSED (Pending G6)` | Seeded in `instruments` |
| `ASM-04` | Default risk policy thresholds (`1%` trade, `3%` daily, `8%` drawdown) act as conservative technical defaults prior to owner review | `PROVISIONAL` | Must be explicitly confirmed before Gate G10 (`OD-02`) |

## 3. Open Decisions Register

| ID | Decision | Owner | Target Gate | Status |
|---|---|---|---|---|
| `OD-01` | Production cloud region & managed PostgreSQL 16 cutover timing | Project Owner | Gate G9 | `DEFERRED TO G9` |
| `OD-02` | Authoritative Live capital allocation, max leverage, and daily loss ceiling | Project Owner | Gate G10 | `OWNER_DECISION_REQUIRED` |
| `OD-03` | Formal owner sign-off on unified Stage 1 + Stage 2 + Stage 3 Engineering Baseline (`ATP-BLN-001 v3.0.0`) | Project Owner | Gate G6 / Stage 3 | `OWNER_DECISION_REQUIRED` |

## 4. Program Workstream Progress Register (Stage 2 & Stage 3)

| Stage / Workstream | Subject | Document Deliverable(s) | Status |
|---|---|---|---|
| Stage 2 Entry | Stage 1 Baseline & Stage 2 Readiness | `ATP-S1B-001`, `ATP-S2R-001` | `COMPLETED` |
| Stage 2 (`A–Q`) | Complete Detailed Engineering Specifications | `02-REQUIREMENTS/*` through `14-IMPLEMENTATION/*`, `ATP-XCM-001`, `ATP-S2C-001`, `ATP-S2A-001` | `COMPLETED` |
| Stage 3 (`A–O`) | Independent Audits Across All 15 Technical Workstreams | `ATP-S3-AUD-001` | `COMPLETED` |
| Stage 3 (`P–Q`) | Consolidated Gap Analysis (`GAP-001..012`), Remediation (`CHG-008..014`) & ADR Closure | `ATP-S3-GAP-001`, Remediated Specs (`v2.1.0`/`v3.0.0`) | `COMPLETED` |
| Stage 3 (`R`) | Readiness Review, SHA-256 Baseline Manifest, Unfilled Owner Approval & Completion Report | `ATP-ERR-001` (`v3.0.0`), `ATP-MANIFEST-001`, `ATP-OWNER-APP-001`, `ATP-S3C-001` | `READY FOR FINAL OWNER REVIEW` |
