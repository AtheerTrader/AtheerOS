# Stage 3 Consolidated Gap Analysis, Remediation & ADR Closure Report

**Document ID:** ATP-S3-GAP-001  
**Document Title:** Consolidated Engineering Issue Register, Corrective Actions, Residual Risks & ADR Closure (Workstreams P & Q)  
**Version:** 3.0.0  
**Stage:** Stage 3 (Engineering Readiness Review & Final Baseline Approval)  
**Status:** VERIFIED (Technical Review; Pending Gate G6 Owner Approval)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Chief Systems Architect & Engineering Governance Lead  
**Owner:** Project Owner  
**Source Baseline:** Stage 3 Master Prompt §20–§21 (Workstreams P & Q)  
**Related Documents:** `ATP-S3-AUD-001`, `ATP-ERR-001`, `ATP-LOG-001`, `ATP-ADR-001`, `ATP-REG-001`  
**Dependencies:** `ATP-S3-AUD-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 3.0.0 | 2026-11-30 | Chief Systems Architect | Consolidated all 12 findings (`GAP-001..GAP-012`), executed Stage 3 document remediations (`CHG-008..CHG-014`), tracked `WP-002..007` code follow-ups, and finalized ADR/Dependency/Residual Risk registers. |

---

## 1. Consolidated Engineering Gap Register (`GAP-001` to `GAP-012`)

| Issue ID | Severity | Title & Technical Finding | Affected Artifacts | Remediation Executed / Assigned | Resolution Status |
|---|---|---|---|---|---|
| `GAP-001` | **CRITICAL** | `riskEngine.ts` V1 assumes `FX_{q->a} = 1.0`; lacked explicit fail-closed `CURRENCY_MISMATCH_BLOCKED` specification until live FX lookup ships. | `ATP-RSK-001`, `ATP-RSK-MATH-001`, `ATP-RSK-AUTH-001`, `src/server/riskEngine.ts` | Updated `ATP-RSK-001`, `ATP-RSK-MATH-001`, `ATP-RSK-AUTH-001` to require fail-closed `CURRENCY_MISMATCH_BLOCKED` whenever `quoteCurrency !== accountCurrency` without a fresh FX quote (`CHG-009`). Code enforcement scheduled in `WP-005` (`TC-RSK-011`). | **SPEC REMEDIATED** (`WP-005` Code Scheduled) |
| `GAP-002` | **CRITICAL** | `riskEngine.ts` concurrency query (`'OPEN','OPENING','MODIFYING'`) omits `OPENING_UNKNOWN`, `MODIFY_UNKNOWN`, `CLOSE_UNKNOWN`, and `executionGateway.ts` does not block duplicate entry on `(account_id, epic)` while `SUBMISSION_UNKNOWN`/`RECONCILING` orders exist. | `ATP-RSK-001`, `ATP-RSK-AUTH-001`, `ATP-BACKLOG-001`, `src/server/riskEngine.ts`, `executionGateway.ts` | Added Fail-Closed Rule #10 in `ATP-RSK-001` and `409 UNRESOLVED_ORDER_EXPOSURE` binding rule in `ATP-RSK-AUTH-001` + `OpenAPI.yaml` (`CHG-009`). Code enforcement scheduled in `WP-005` (`TC-ORD-005,006`). | **SPEC REMEDIATED** (`WP-005` Code Scheduled) |
| `GAP-003` | **HIGH** | `maxDrawdownPct` (`E_peak`), `maxInstrumentExposurePct`, `minStopDistancePct`, and `sizeIncrement` step divisibility exist in schema/spec headers but are not yet enforced in V1 `riskEngine.ts`. | `ATP-RSK-001`, `ATP-RSK-MATH-001`, `ATP-TST-002`, `ATP-BACKLOG-001` | Added explicit §5 V1 vs `WP-005` matrix in `ATP-RSK-001`, exact formulas in `ATP-RSK-MATH-001`, and tests `TC-RSK-012,014,015` in `ATP-TST-002` (`CHG-009`). Code scheduled in `WP-005`. | **SPEC REMEDIATED** (`WP-005` Code Scheduled) |
| `GAP-004` | **HIGH** | `05-API/OpenAPI.yaml` lacked `API-024` (`/notifications`, `/notifications/{id}/read`), `API-027` (`/reports/performance`), and full reusable `components.schemas`. | `05-API/OpenAPI.yaml`, `ATP-API-001` | Expanded `OpenAPI.yaml` to `v2.1.0` covering all 27 contracts and full schemas (`CHG-010`). | **RESOLVED** |
| `GAP-005` | **HIGH** | `12-QUALITY-ASSURANCE/Test-Cases.md` defined only 14 collapsed rows while `RTM` & `Threat-Model.md` referenced 62+ unique `TC-*` IDs. | `12-QUALITY-ASSURANCE/Test-Cases.md` | Expanded `Test-Cases.md` (`v2.1.0`) to define all **68** unique `TC-*` IDs 1-to-1 with objective, steps, expected & actual results (`CHG-011`). | **RESOLVED** |
| `GAP-006` | **HIGH** | Capital.com `POST /api/v1/session` documented `1 req/s` rate limit missing from `ATP-BRK-001` & `ATP-EVR-001`. | `ATP-BRK-001`, `ATP-EVR-001` | Verified via `open-api.capital.com` and added `1 req/s` rule to `Capital-Com-Integration.md` & `External-Verification-Register.md` (`CHG-008`). | **RESOLVED** |
| `GAP-007` | **MEDIUM** | Duplicate Document ID `ATP-SEC-001` shared by `Security-Architecture.md` and `Security-and-Threat-Model.md`. | `11-SECURITY/Security-and-Threat-Model.md`, `MASTER-INDEX.md` | Reassigned Stage 1 summary ID to `ATP-SEC-BASE` (`v1.0.1`) (`CHG-008`). | **RESOLVED** |
| `GAP-008` | **MEDIUM** | Premature `APPROVED` status strings existed on un-signed baseline documents prior to Gate G6 Owner Approval. | `Project-Vision.md`, `PRD.md`, `Security-and-Threat-Model.md`, `Testing-and-Demo-Cycle.md`, `Technology-Selection.md`, `ADR-Register.md` | Replaced premature `APPROVED` strings with `PASSED (Technical Review; Pending Gate G6 Owner Approval)` across all affected files (`CHG-008`, `CHG-012`). | **RESOLVED** |
| `GAP-009` | **MEDIUM** | `Requirements-Traceability-Matrix.md` collapsed 18 `SEC/RSK/INT/OPS` requirements into 4 grouped rows; `Non-Functional-Requirements.md` Change History had `INT-REQ-001..005` typo. | `02-REQUIREMENTS/Requirements-Traceability-Matrix.md`, `Non-Functional-Requirements.md` | Unrolled RTM into 48 individual 1-to-1 rows and corrected `INT-REQ-001..003` (`CHG-008`). | **RESOLVED** |
| `GAP-010` | **MEDIUM** | Seven docs lacked full §23.2 metadata headers (`Project-Vision.md`, `PRD.md`, `Security-and-Threat-Model.md`, `Testing-and-Demo-Cycle.md`, `README.md`, `MASTER-INDEX.md`, `Engineering-Readiness-Review.md`). | All 7 documents | Added full §23.2 metadata headers to all 7 files (`CHG-008`, `CHG-012`, `CHG-013`). | **RESOLVED** |
| `GAP-011` | **MEDIUM** | `Implementation-Roadmap.md` needed explicit mapping to the 9-Phase sequence (§22) and formal **Deliverable R4 — Definition of Done**. | `14-IMPLEMENTATION/Implementation-Roadmap.md`, `Engineering-Backlog.md` | Updated `Implementation-Roadmap.md` (`v3.0.0`) with Phase 1–9 table and formal 7-point Definition of Done (`CHG-012`). | **RESOLVED** |
| `GAP-012` | **LOW** | Missing formal Stage 3 audit, gap/remediation, SHA-256 Baseline Manifest, unfilled Owner Approval Record, and Stage 3 Completion Report. | `15-APPROVAL-AND-READINESS/*`, `MASTER-*`, `16-REGISTERS/*` | Authored `ATP-S3-AUD-001`, `ATP-S3-GAP-001`, `ATP-ERR-001` (`v3.0.0`), `ATP-MANIFEST-001`, `ATP-OWNER-APP-001`, `ATP-S3C-001` (`CHG-013`, `CHG-014`). | **RESOLVED** |

### Issue Statistics Summary
- **Total Consolidated Findings**: **12** (`2` CRITICAL, `4` HIGH, `5` MEDIUM, `1` LOW, `0` INFORMATIONAL).
- **Documentation & Specification Status**: **12 / 12 Remediated in Specifications** (`9` fully `RESOLVED` at doc+code/verify level; `3` [`GAP-001..003`] have specifications remediated and target V1 code hardening explicitly scheduled in `WP-005` prior to non-USD/multi-symbol/Production Gate G9).
- **Open Blocking Documentation Contradictions**: **0**.

---

## 2. Residual Risk & Unresolved Decision Report

| Item ID | Classification | Description | Owner | Target Gate | Impact on Implementation Start |
|---|---|---|---|---|---|
| `OD-03` | Strategic / Governance | Formal Project Owner sign-off on unified Stage 1 + 2 + 3 Engineering Baseline (`ATP-BLN-001` `v3.0.0`). | Project Owner | **Gate G6** | **Required** to authorize formal baseline lock (`Owner-Approval-Record.md`). |
| `ASM-02` | Operational / Verification | Supply Capital.com **Demo** API key, identifier, and password for Gate G8 live Demo cycle. | Project Owner | **Gate G8** | Blocks live Demo run (`WP-001`); does **NOT** block `WP-002..006` offline/mock engineering. |
| `OD-01` | Technical / Infrastructure | Target cloud region and managed PostgreSQL 16 cutover window (`ADR-012`). | Project Owner | **Gate G9** | Deferred cleanly to Gate G9 (`WP-007`). |
| `OD-02` | Financial Safety | Authoritative Live capital allocation, max leverage, daily loss limit, and drawdown limit. | Project Owner | **Gate G10** | Live capital remains **DISABLED** by default (`allow_live_execution = 0`). |
| `RSK-05` | Residual Risk | Multi-currency FX risk normalization (`FX_{q->a}`) when trading non-USD CFDs. | Risk Architect | `WP-005` | Mitigated in spec via fail-closed `CURRENCY_MISMATCH_BLOCKED`; code required in `WP-005` before non-USD epics. |

---

## 3. ADR Closure & Dependency Report (`ADR-001` to `ADR-020`)

- **V1 Implemented ADRs (`ADR-001, 002, 004, 005, 006, 007, 008, 009, 010, 013, 014, 017, 019`)**: Verified aligned between specifications and `server.ts` / `src/server/*` implementation; status `PASSED (Pending G6)` or `PASSED (Implemented)`.
- **Target `WP-004`–`WP-007` / Gate G9 ADRs (`ADR-012, 015, 016, 018, 020`)**: Closed to `PASSED (Target WP-*/G9)` with no unresolved architectural disagreements.
- **Owner-Reserved ADR (`ADR-011`)**: Strictly retained as `REQUIRES OWNER APPROVAL (G10)` — Live Capital remains disabled until explicit Owner sign-off.
- **Technical Dependency Audit (`ATP-DEP-REG-001`)**: Verified all runtime/dev packages in `package.json` cleanly compile (`tsc --noEmit` + `vite build`) and carry `0` known audit vulnerabilities (`npm/bun audit`).
