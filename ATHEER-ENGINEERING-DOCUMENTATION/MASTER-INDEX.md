# MASTER INDEX — ATHEER Trading Pro Engineering Package

**Document ID:** ATP-INDEX-001  
**Document Title:** Master Engineering Documentation Catalog & Repository Index  
**Version:** 3.0.0  
**Stage:** Stage 3 (Engineering Readiness Review & Final Baseline Approval)  
**Status:** VERIFIED (All 75 Repository Files Indexed 1-to-1; Pending Gate G6 Owner Approval)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Engineering Governance Lead  
**Owner:** Project Owner  
**Source Baseline:** `ATP-BLN-001` (`v3.0.0`)  
**Related Documents:** `MASTER-ENGINEERING-BASELINE.md`, `ATP-MANIFEST-001`, `ATP-LOG-001`  
**Dependencies:** None  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Engineering Governance Lead | Synchronized 1-to-1 index of all 70 Stage 1 & Stage 2 files on disk. |
| 3.0.0 | 2026-11-30 | Engineering Governance Lead | Added full §23.2 metadata (`GAP-010`), removed premature `APPROVED` labels (`GAP-008`), updated remediated file statuses, and indexed all 5 new Stage 3 readiness/manifest/approval deliverables (75 total files). |

---

| Stage | Document ID | Path | Title | Status |
|---|---|---|---|---|
| Root | ATP-DOC-README | `README.md` | Documentation Repository Guide | `PASSED (Pending G6)` |
| Root | ATP-BLN-001 | `MASTER-ENGINEERING-BASELINE.md` | Unified Stage 1 + 2 + 3 Engineering Baseline | `READY FOR FINAL OWNER REVIEW` |
| Root | ATP-LOG-001 | `DOCUMENTATION-CHANGELOG.md` | Documentation Change Log | `VERIFIED` |
| 1 | ATP-VIS-001 | `00-FOUNDATION/Project-Vision.md` | Project Vision & Engineering Governance | `PASSED (Pending G6)` |
| 1 | ATP-PRD-001 | `01-PRODUCT/PRD.md` | Product Requirements Document | `PASSED (Pending G6)` |
| 2 (A) | ATP-SRS-001 | `02-REQUIREMENTS/SRS.md` | Software Requirements Specification (Master) | `SPECIFIED` |
| 2 (A) | ATP-SRS-FR-001 | `02-REQUIREMENTS/Functional-Requirements.md` | Detailed Functional Requirements (`FR-001..024`) | `SPECIFIED` (`FR-001..017,022,024` `IMPLEMENTED`) |
| 2 (A) | ATP-SRS-NFR-001 | `02-REQUIREMENTS/Non-Functional-Requirements.md` | Non-Functional, Security, Risk, Integration & Ops Reqs | `SPECIFIED` (`NFR-001..006` `IMPLEMENTED`) |
| 2 (A) | ATP-RTM-001 | `02-REQUIREMENTS/Requirements-Traceability-Matrix.md` | Master Requirements Traceability Matrix (48 1-to-1 Rows) | `VERIFIED` |
| 2 (B) | ATP-SAD-001 | `03-ARCHITECTURE/SAD.md` | Detailed Software Architecture Document | `SPECIFIED` (Core `IMPLEMENTED`) |
| 2 (B) | ATP-COMP-001 | `03-ARCHITECTURE/Component-Architecture.md` | Component Architecture & Responsibility Contracts | `SPECIFIED` |
| 2 (B) | ATP-RUN-001 | `03-ARCHITECTURE/Runtime-Architecture.md` | Runtime, Concurrency & Streaming Architecture | `SPECIFIED` |
| 2 (B) | ATP-DEP-001 | `03-ARCHITECTURE/Deployment-Architecture.md` | Deployment & Environment Isolation Architecture | `SPECIFIED` |
| 2 (B) | ATP-TECH-001 | `03-ARCHITECTURE/Technology-Selection.md` | Technology Selection & Trade-Off Analysis | `PASSED (Pending G6)` |
| 2 (B) | ATP-ADR-001 | `03-ARCHITECTURE/ADR/ADR-Register.md` | Architecture Decision Register (`ADR-001..020`) | `PASSED (Pending G6)` (`ADR-011` `G10`) |
| 2 (C) | ATP-DBD-001 | `04-DATABASE/Database-Design.md` | Database Design, Full ERD & Migration Governance | `SPECIFIED` (Core `IMPLEMENTED`) |
| 2 (C) | ATP-CDM-001 | `04-DATABASE/Conceptual-Data-Model.md` | Trading Domain Conceptual Data Model | `SPECIFIED` |
| 2 (C) | ATP-LDM-001 | `04-DATABASE/Logical-Data-Model.md` | Logical Data Model & Transaction Boundaries | `SPECIFIED` |
| 2 (C) | ATP-PDM-001 | `04-DATABASE/Physical-Data-Model.md` | Physical Data Model (SQLite WAL & PG 16 Parity) | `SPECIFIED` |
| 2 (C) | ATP-DIC-001 | `04-DATABASE/Data-Dictionary.md` | Complete Database Schema & Column Dictionary | `SPECIFIED` |
| 2 (C) | ATP-IDX-001 | `04-DATABASE/Index-Strategy.md` | Query Access Patterns & Index Strategy | `SPECIFIED` |
| 2 (C) | ATP-MIG-001 | `04-DATABASE/SQL-Migrations/001_initial_sqlite_and_pg.sql` | Migration 001 (Indexes & Target Event Tables) | `VERIFIED` (Dry-run `node:sqlite`) |
| 2 (D) | ATP-API-001 | `05-API/API-Specification.md` | REST API Catalog (`API-001..027`) & Contracts | `SPECIFIED` (`API-001..023,025,026` `IMPLEMENTED`) |
| 2 (D) | ATP-OAS-001 | `05-API/OpenAPI.yaml` | OpenAPI 3.1.0 Contract Specification (`v2.1.0`) | `VERIFIED` |
| 2 (D) | ATP-ERRC-001 | `05-API/Error-Contracts.md` | Error Envelope & Canonical Error Codes | `SPECIFIED` |
| 2 (D) | ATP-WS-001 | `05-API/WebSocket-Contracts.md` | WebSocket `/ws/stream` & Frame Contracts | `SPECIFIED` |
| 2 (D) | ATP-EVT-001 | `05-API/Event-Schemas/trading-events.schema.json` | JSON Schema for Domain & Streaming Events | `VERIFIED` |
| 2 (E) | ATP-BRK-001 | `06-BROKER-INTEGRATION/Capital-Com-Integration.md` | Capital.com Integration Spec (All 23 Areas + `1 req/s` Auth) | `VERIFIED` (Core `IMPLEMENTED`) |
| 2 (E) | ATP-BRK-CONTRACT-001 | `06-BROKER-INTEGRATION/Broker-Adapter-Contract.md` | `IBrokerAdapter` Interface & Error Normalization | `SPECIFIED` |
| 2 (E) | ATP-BRK-RECON-001 | `06-BROKER-INTEGRATION/Reconciliation.md` | Account, Order & Position Reconciliation | `SPECIFIED` |
| 2 (F-L) | ATP-TRD-001 | `07-TRADING-ENGINE/Trading-Engine-and-OMS.md` | Trading Engine Master Overview | `SPECIFIED` |
| 2 (F) | ATP-MD-001 | `07-TRADING-ENGINE/Market-Data-Engine.md` | Market Data Ingestion, Normalization & Quality | `SPECIFIED` |
| 2 (G) | ATP-QNT-001 | `07-TRADING-ENGINE/Quantitative-Engine.md` | Quantitative Processing & Regime Classification | `IMPLEMENTED` |
| 2 (G) | ATP-IND-001 | `07-TRADING-ENGINE/Technical-Indicators.md` | Indicator Formulas, Edge Cases & Test Vectors | `IMPLEMENTED` |
| 2 (G) | ATP-STRAT-001 | `07-TRADING-ENGINE/Strategy-Engine.md` | Strategy Framework & Conflict Resolution | `SPECIFIED` |
| 2 (G) | ATP-BKT-001 | `07-TRADING-ENGINE/Backtesting-Framework.md` | Bias-Free Historical Simulation Specification | `IMPLEMENTED` |
| 2 (J) | ATP-EXEC-001 | `07-TRADING-ENGINE/Execution-Gateway.md` | Execution Gateway & Trading Sequences | `SPECIFIED` (Gateway `IMPLEMENTED`) |
| 2 (K) | ATP-OMS-001 | `07-TRADING-ENGINE/OMS.md` | 14-State Order Management System & Transitions | `SPECIFIED` |
| 2 (L) | ATP-POS-001 | `07-TRADING-ENGINE/Position-Management.md` | 9-State Position Lifecycle & P&L Equations | `SPECIFIED` |
| 2 (I) | ATP-RSK-001 | `08-RISK-ENGINE/Risk-Engine-Specification.md` | 9-Layer Centralized Fail-Closed Risk Engine (`v2.1.0`) | `PASSED (Pending G6)` (`WP-005` Scheduled) |
| 2 (I) | ATP-RSK-MATH-001 | `08-RISK-ENGINE/Risk-Formulas.md` | Risk Equations, Units & CFD Sizing Math (`v2.1.0`) | `PASSED (Pending G6)` (`WP-005` Scheduled) |
| 2 (I) | ATP-RSK-AUTH-001 | `08-RISK-ENGINE/Risk-Authorization-Contract.md` | Risk Decision & 60s Bound Token Contract (`v2.1.0`) | `PASSED (Pending G6)` (`WP-005` Scheduled) |
| 2 (I) | ATP-RSK-EMG-001 | `08-RISK-ENGINE/Emergency-Controls.md` | 5-Level Emergency Stop & Live Owner Gate | `SPECIFIED` |
| 2 (H) | ATP-AI-001 | `09-AI-ENGINE/AI-Architecture.md` | Bounded AI Architecture, Drift & Fallback | `SPECIFIED` |
| 2 (H) | ATP-AI-INF-001 | `09-AI-ENGINE/Inference-Contracts.md` | AI Feature Inputs & Advisory JSON Schema | `IMPLEMENTED` |
| 2 (H) | ATP-AI-GOV-001 | `09-AI-ENGINE/AI-Governance.md` | Mandatory AI Restrictions & Non-Bypass Rules | `SPECIFIED` |
| 2 (M) | ATP-UI-001 | `10-USER-INTERFACE/UI-UX-Specification.md` | Web Workstation UI/UX & 10 Safety Controls | `SPECIFIED` |
| 2 (M) | ATP-UI-SCR-001 | `10-USER-INTERFACE/Screen-Inventory.md` | Complete 18-Screen Inventory (`SCR-001..018`) | `SPECIFIED` |
| 2 (N) | ATP-SEC-001 | `11-SECURITY/Security-Architecture.md` | Defense-in-Depth Security Architecture | `SPECIFIED` |
| 1 (N) | ATP-SEC-BASE | `11-SECURITY/Security-and-Threat-Model.md` | Stage 1 Security Baseline Summary | `PASSED (Pending G6)` |
| 2 (N) | ATP-TM-001 | `11-SECURITY/Threat-Model.md` | Structured Threat Model (`TH-001..012`) | `SPECIFIED` |
| 2 (P) | ATP-TST-STRAT-001 | `12-QUALITY-ASSURANCE/Testing-Strategy.md` | 14-Level Testing & Verification Strategy | `SPECIFIED` |
| 1 (P) | ATP-TST-001 | `12-QUALITY-ASSURANCE/Testing-and-Demo-Cycle.md` | Stage 1 Initial QA Matrix (`T-001..T-011`) | `PASSED (Pending G6)` |
| 2 (P) | ATP-TST-002 | `12-QUALITY-ASSURANCE/Test-Cases.md` | Detailed Verification Test Cases (68 Individual `TC-*`) | `PASSED (Pending G6)` |
| 2 (Q) | ATP-DEMO-001 | `12-QUALITY-ASSURANCE/End-to-End-Demo-Specification.md` | 33-Step Capital.com Demo Trading Lifecycle | `SPECIFIED` |
| 2 (O) | ATP-OPS-001 | `13-INFRASTRUCTURE/Infrastructure.md` | Environments, CI/CD Pipeline & Topology | `SPECIFIED` |
| 2 (O) | ATP-MON-001 | `13-INFRASTRUCTURE/Monitoring.md` | Logging, Metrics, Health & Alerts | `SPECIFIED` |
| 2 (O) | ATP-BKP-001 | `13-INFRASTRUCTURE/Backup-Recovery.md` | Backup, RPO/RTO & Disaster Recovery | `SPECIFIED` |
| 2 | ATP-ROAD-001 | `14-IMPLEMENTATION/Implementation-Roadmap.md` | Phases 1–9, 17-Milestone Roadmap & Deliverable R4 DoD (`v3.0.0`) | `PASSED (Pending G6)` |
| 2 | ATP-BACKLOG-001 | `14-IMPLEMENTATION/Engineering-Backlog.md` | Engineering Work-Package Backlog (`WP-001..008` `v2.1.0`) | `PASSED (Pending G6)` |
| 2 Gate | ATP-S1B-001 | `15-APPROVAL-AND-READINESS/Stage-1-Baseline-Reference.md` | Stage 1 Baseline Reference & Inventory | `VERIFIED` |
| 2 Gate | ATP-S2R-001 | `15-APPROVAL-AND-READINESS/Stage-2-Readiness-Assessment.md` | Stage 2 Entry Readiness & Contradiction Check | `VERIFIED` |
| 2 Gate | ATP-S2C-001 | `15-APPROVAL-AND-READINESS/Stage-2-Completion-Report.md` | Stage 2 Completion & Consistency Report | `VERIFIED` |
| 2 Gate | ATP-S2A-001 | `15-APPROVAL-AND-READINESS/Stage-2-Acceptance.md` | Stage 2 Acceptance Record (Owner Pending) | `READY FOR FINAL OWNER REVIEW` |
| 3 | ATP-S3-AUD-001 | `15-APPROVAL-AND-READINESS/Stage-3-Audit-Package.md` | Stage 3 Independent Technical Audit Package (Workstreams A–O) | `VERIFIED` |
| 3 | ATP-S3-GAP-001 | `15-APPROVAL-AND-READINESS/Stage-3-Gap-Analysis-and-Remediation.md` | Consolidated Gap Register (`GAP-001..012`), Residual Risks & ADR Closure | `VERIFIED` |
| 3 | ATP-ERR-001 | `15-APPROVAL-AND-READINESS/Engineering-Readiness-Review.md` | Final Stage 3 Readiness Review (22 Domains & 13 Q&As, `v3.0.0`) | `READY FOR FINAL OWNER REVIEW` |
| 3 | ATP-MANIFEST-001 | `15-APPROVAL-AND-READINESS/Approved-Baseline-Manifest.md` | SHA-256 Verified Final Baseline Manifest & Change-Control Policy | `VERIFIED` |
| 3 | ATP-OWNER-APP-001 | `15-APPROVAL-AND-READINESS/Owner-Approval-Record.md` | Formal Project Owner Gate G6 Approval Record (Unfilled) | `PENDING OWNER DECISION` |
| 3 | ATP-S3C-001 | `15-APPROVAL-AND-READINESS/Stage-3-Completion-Report.md` | Formal Stage 3 Executive & Technical Completion Report (§34 A–H) | `READY FOR FINAL OWNER REVIEW` |
| Reg | ATP-EVR-001 | `16-REGISTERS/External-Verification-Register.md` | External Broker & API Verification Register (`1 req/s` Auth Added) | `VERIFIED` |
| Reg | ATP-DEP-REG-001 | `16-REGISTERS/Technical-Dependencies.md` | Runtime & Package Dependencies Register | `VERIFIED` |
| Reg | ATP-XCM-001 | `16-REGISTERS/Cross-Document-Contract-Matrix.md` | 15-Point Cross-Document Contract Matrix | `VERIFIED` |
| Reg | ATP-REG-001 | `16-REGISTERS/Project-Registers.md` | Risk, Assumptions, Open Decisions & Progress (`v3.0.0`) | `VERIFIED` |
