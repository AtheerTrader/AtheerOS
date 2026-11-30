# Stage 1 Baseline Reference & Inventory

**Document ID:** ATP-S1B-001  
**Document Title:** Stage 1 Baseline Reference & Inventory  
**Version:** 2.0.0  
**Stage:** Stage 2 (Baseline Verification)  
**Status:** VERIFIED  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Chief Systems Architect & Engineering Governance Lead  
**Owner:** Project Owner  
**Source Baseline:** Stage 1 Documentation Package & Repository State  
**Related Documents:** `ATP-VIS-001`, `ATP-PRD-001`, `ATP-SRS-001`, `ATP-SAD-001`, `ATP-ADR-001`, `ATP-S2R-001`  
**Dependencies:** None (Entry Gate for Stage 2)  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Chief Systems Architect | Formal inventory of Stage 1 documents, preserved identifiers, and unresolved owner gates prior to Stage 2 specification work. |

---

## 1. Purpose

This document establishes the authoritative **Stage 1 Documentation Baseline** inventory inspected prior to executing Stage 2 Detailed Engineering Specifications. In accordance with Stage 2 Engineering Mandate §2.1–§2.3, no Stage 1 architectural mandate, programming language selection, database direction, broker boundary, or requirement identifier is silently altered.

## 2. Stage 1 Document Inventory & Verification Status

| Document ID | File Path | Title | Stage 1 Status | Verification Finding |
|---|---|---|---|---|
| `ATP-VIS-001` | `00-FOUNDATION/Project-Vision.md` | Project Vision, Product Definition & Engineering Governance | `APPROVED` (Drafted & Baselined) | Defines Web-Based mandate, Capital.com exclusivity, Demo/Live isolation, centralized fail-closed Risk Engine, and Gates G1–G10. |
| `ATP-PRD-001` | `01-PRODUCT/PRD.md` | Product Requirements Document | `APPROVED` (Drafted & Baselined) | Defines `PO-001..PO-009`, initial instrument universe (`GOLD`, `OIL_CRUDE`, `OIL_BRENT`, `SILVER`, extensible), and 3 operating modes. |
| `ATP-SRS-001` | `02-REQUIREMENTS/SRS.md` | Software Requirements Specification (Initial) | `APPROVED` (Initial Stage 1) | Defines `FR-001..FR-016` and `NFR-001..NFR-006`. Requires Stage 2 expansion to 19-attribute testable specs. |
| `ATP-SAD-001` | `03-ARCHITECTURE/SAD.md` | Software Architecture Document (Foundational) | `APPROVED` (Initial Stage 1) | Establishes Web-Based Modular Monolith (`server.ts`, React SPA, SQLite WAL) and Demo/Live isolation flow. |
| `ATP-ADR-001` | `03-ARCHITECTURE/ADR/ADR-Register.md` | Architecture Decision Register | `APPROVED` (`ADR-001..ADR-011`) | Captures core stack, persistence, Capital.com exclusivity, Unified Execution Gateway, Risk Engine, AI advisory boundary, and Live gate. |
| `ATP-DBD-001` | `04-DATABASE/Database-Design.md` | Database Design Specification (Initial) | `APPROVED` (Initial Stage 1) | Defines SQLite WAL V1 foundation & core ERD. Requires full Stage 2 Data Dictionary, physical DDL, and PostgreSQL parity path. |
| `ATP-API-001` | `05-API/API-Specification.md` | API Contract Specification (Initial) | `APPROVED` (Initial Stage 1) | Summarizes `/api/v1/*` routes and `/ws/stream`. Requires full per-endpoint contracts, schemas, and error envelopes. |
| `ATP-OAS-001` | `05-API/OpenAPI.yaml` | OpenAPI 3.1 Stub | `VERIFIED` (Partial Stub) | Covered 6 endpoints only; requires expansion to full endpoint catalog. |
| `ATP-BRK-001` | `06-BROKER-INTEGRATION/Capital-Com-Integration.md` | Capital.com Integration Spec (Initial) | `APPROVED` (Initial Stage 1) | Captures verified endpoints/limits; requires full adapter contract, all 23 integration areas, and unverified capability disclosures. |
| `ATP-TRD-001` | `07-TRADING-ENGINE/Trading-Engine-and-OMS.md` | Trading Engine & OMS (Initial) | `APPROVED` (Initial Stage 1) | Initial OMS/Position state diagrams & indicator list; requires Market Data, Quant math, Strategy rules, Backtesting, and Execution Gateway specs. |
| `ATP-RSK-001` | `08-RISK-ENGINE/Risk-Engine-Specification.md` | Risk Engine Spec (Initial) | `APPROVED` (Initial Stage 1) | Core formulas & 5-level Emergency Stop; requires 9-layer evaluation, CFD unit normalization, and formal authorization token contract. |
| `ATP-AI-001` | `09-AI-ENGINE/AI-Architecture.md` | AI Architecture (Initial) | `APPROVED` (Initial Stage 1) | Server-side `@google/genai` advisory-only boundary; requires model lifecycle, feature contracts, drift/fallback, and governance. |
| `ATP-SEC-001` | `11-SECURITY/Security-and-Threat-Model.md` | Security & Threat Model (Initial) | `APPROVED` (Initial Stage 1) | Core controls and 5 threat rows; requires full STRIDE/asset Threat Model, RBAC, secrets lifecycle, and incident response. |
| `ATP-TST-001` | `12-QUALITY-ASSURANCE/Testing-and-Demo-Cycle.md` | Testing & Demo Cycle (Initial) | `APPROVED` (Initial Stage 1) | Lists `T-001..T-011` and 8-step summary; requires full multi-level test strategy, structured test cases, and 33-step Demo lifecycle spec. |
| `ATP-ROAD-001` | `14-IMPLEMENTATION/Implementation-Roadmap.md` | Implementation Roadmap (Initial) | `APPROVED` (Initial Stage 1) | High-level phase graph & DoD; requires 17-milestone breakdown, work packages, and backlog structure. |
| `ATP-ERR-001` | `15-APPROVAL-AND-READINESS/Engineering-Readiness-Review.md` | Stage 1/3 Review (Initial) | `VERIFIED` (Preliminary) | Summarizes initial checks; Gate G6 (`READY FOR OWNER SIGN-OFF`), G8 (`PENDING LIVE CREDENTIAL TEST`), G10 (`DISABLED`). |
| `ATP-REG-001` | `16-REGISTERS/Project-Registers.md` | Project Registers (Initial) | `VERIFIED` (Initial Stage 1) | `RSK-01..04`, `ASM-01..03`, `OD-01..02`. |

## 3. Preserved Stage 1 Decisions & Identifiers

The following Stage 1 foundations are **binding** across all Stage 2 specifications:

1. **Product Objectives**: `PO-001` through `PO-009`.
2. **Requirements Identifiers**: `FR-001` through `FR-016` and `NFR-001` through `NFR-006` (extended without renumbering).
3. **Architecture Decisions**: `ADR-001` through `ADR-011` (Web-Based Modular Monolith, React 19 + Tailwind CSS v4, TradingView Lightweight Charts, Express + `ws` on TypeScript, SQLite WAL for V1 with PostgreSQL-ready parity, Capital.com exclusive V1 broker, Unified Execution Gateway, Fail-Closed Risk Engine, Advisory-Only Server-Side Gemini AI, Server-Memory Secret Isolation, Disabled-by-Default Live Gate).
4. **Repository Reality**: A working V1 codebase exists (`server.ts`, `src/server/*`, `src/components/*`). Stage 2 specifications accurately distinguish `IMPLEMENTED` V1 capabilities from `SPECIFIED` Stage 2 target extensions without silently rewriting Stage 1 choices.

## 4. Missing Stage 1 Artifacts & Unresolved Owner Gates Identified

1. **Missing Reference Files Listed in Stage 1 Master Index**: `Requirements-Traceability-Matrix.md`, `Technology-Selection.md`, `10-USER-INTERFACE/UI-UX-Specification.md`, `13-INFRASTRUCTURE/*`, `Approved-Baseline-Manifest.md`, `Live-Trading-Authorization.md`. (Resolved during Stage 2 by producing all required files cleanly.)
2. **Unresolved Owner-Reserved Decisions**:
   - `OD-01`: Production cloud region & managed PostgreSQL cutover timing (`DEFERRED TO G9`).
   - `OD-02`: Authoritative Live capital allocation, max leverage, and max daily loss ceiling (`OWNER_DECISION_REQUIRED` prior to Gate G10).
   - `ASM-02`: Owner Capital.com Demo credentials required for Gate G8 end-to-end verification (`OPEN`).
   - Formal Owner Sign-off on Gate G6 (`READY FOR OWNER SIGN-OFF`, **not yet signed by Project Owner**).
