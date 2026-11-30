# Software Requirements Specification (SRS) — Master Overview

**Document ID:** ATP-SRS-001  
**Document Title:** Software Requirements Specification (Master Overview & Index)  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (Stage 1 `FR-001..016` & `NFR-001..006` Preserved & Expanded)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Chief Systems Architect & Requirements Lead  
**Owner:** Project Owner  
**Source Baseline:** `ATP-VIS-001`, `ATP-PRD-001`, Stage 1 `ATP-SRS-001` v1.0.0  
**Related Documents:** `ATP-SRS-FR-001`, `ATP-SRS-NFR-001`, `ATP-RTM-001`  
**Dependencies:** `ATP-S1B-001`, `ATP-S2R-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 1.0.0 | 2026-11-30 | Chief Systems Architect | Stage 1 baseline requirements `FR-001..FR-016` and `NFR-001..NFR-006`. |
| 2.0.0 | 2026-11-30 | Chief Systems Architect | Converted SRS into Master Requirements Package referencing detailed 19-attribute specifications (`ATP-SRS-FR-001`, `ATP-SRS-NFR-001`) and full RTM (`ATP-RTM-001`). |

---

## 1. Stage 2 Requirements Architecture

To maintain strict traceability without renumbering any Stage 1 identifier, the Stage 2 SRS is structured across three synchronized documents:

1. **This Master Overview (`ATP-SRS-001`)**: Summary catalog, status classification, and cross-cutting constraints.
2. **Detailed Functional Requirements (`02-REQUIREMENTS/Functional-Requirements.md`, `ATP-SRS-FR-001`)**: Full 19-attribute engineering contracts for `FR-001` through `FR-024`.
3. **Detailed Non-Functional & Safety Requirements (`02-REQUIREMENTS/Non-Functional-Requirements.md`, `ATP-SRS-NFR-001`)**: Full specifications for `NFR-001..006`, `SEC-001..006`, `RSK-REQ-001..005`, `INT-REQ-001..003`, and `OPS-REQ-001..004`.
4. **Requirements Traceability Matrix (`02-REQUIREMENTS/Requirements-Traceability-Matrix.md`, `ATP-RTM-001`)**: End-to-end mapping from `PO-*` -> Requirement -> Component -> DB -> API -> Test Case -> Status.

## 2. Preserved Stage 1 Requirements Summary (`FR-001`–`FR-016`, `NFR-001`–`NFR-006`)

| ID | Title | Priority | Implementation Status | Detailed Spec |
|---|---|---|---|---|
| `FR-001` | Owner Auth & HMAC Bearer Session | CRITICAL | `IMPLEMENTED` | `ATP-SRS-FR-001 §2` |
| `FR-002` | Capital.com Demo REST + WS Connectivity | CRITICAL | `IMPLEMENTED` | `ATP-SRS-FR-001 §2` |
| `FR-003` | Isolated Live Connectivity & Owner Gate | CRITICAL | `IMPLEMENTED` | `ATP-SRS-FR-001 §2` |
| `FR-004` | Server-Only Secret Isolation | CRITICAL | `IMPLEMENTED` | `ATP-SRS-FR-001 §2` |
| `FR-005` | Account Discovery, Margin & Switching | CRITICAL | `IMPLEMENTED` | `ATP-SRS-FR-001 §2` |
| `FR-006` | Instrument Discovery & 40-Epic WS Cap | CRITICAL | `IMPLEMENTED` | `ATP-SRS-FR-001 §2` |
| `FR-007` | Historical OHLC (<=1000) & Indicators | HIGH | `IMPLEMENTED` | `ATP-SRS-FR-001 §2` |
| `FR-008` | Centralized Fail-Closed Risk Engine | CRITICAL | `IMPLEMENTED` | `ATP-SRS-FR-001 §2` |
| `FR-009` | Unified Execution Gateway & Idempotency | CRITICAL | `IMPLEMENTED` | `ATP-SRS-FR-001 §2` |
| `FR-010` | Mandatory `/confirms/{dealReference}` Check | CRITICAL | `IMPLEMENTED` | `ATP-SRS-FR-001 §2` |
| `FR-011` | `SUBMISSION_UNKNOWN` No-Blind-Retry Guard | CRITICAL | `IMPLEMENTED` | `ATP-SRS-FR-001 §2` |
| `FR-012` | Position Reconciliation & External Closure | CRITICAL | `IMPLEMENTED` | `ATP-SRS-FR-001 §2` |
| `FR-013` | 5-Level Emergency Stop Hierarchy | CRITICAL | `IMPLEMENTED` (L0,1,2,4); `SPECIFIED` (L3 working-order cancel) | `ATP-SRS-FR-001 §2` |
| `FR-014` | Strategy Config & Historical Backtesting | HIGH | `IMPLEMENTED` | `ATP-SRS-FR-001 §2` |
| `FR-015` | Bounded Advisory AI Analysis | HIGH | `IMPLEMENTED` | `ATP-SRS-FR-001 §2` |
| `FR-016` | Append-Only Audit Event Ledger | CRITICAL | `IMPLEMENTED` | `ATP-SRS-FR-001 §2` |
| `FR-017` | Position SL/TP Modification & Closure | CRITICAL | `IMPLEMENTED` | `ATP-SRS-FR-001 §2` |
| `FR-018` | Automated Strategy Runner & Conflict Resolution | HIGH | `SPECIFIED` | `ATP-SRS-FR-001 §2` |
| `FR-019` | `order_events` & `executions` Event Trail | HIGH | `SPECIFIED` | `ATP-SRS-FR-001 §2` |
| `FR-020` | Persistent Reconciliation Discrepancy Log | HIGH | `SPECIFIED` | `ATP-SRS-FR-001 §2` |
| `FR-021` | Real-Time Risk & Execution Notifications | MEDIUM | `SPECIFIED` (config `IMPLEMENTED`) | `ATP-SRS-FR-001 §2` |
| `FR-022` | Documentation Explorer & ZIP Export | MEDIUM | `IMPLEMENTED` | `ATP-SRS-FR-001 §2` |
| `FR-023` | Portfolio Snapshots & Performance Reports | MEDIUM | `SPECIFIED` | `ATP-SRS-FR-001 §2` |
| `FR-024` | Capital.com Server Time & Drift Check | MEDIUM | `IMPLEMENTED` | `ATP-SRS-FR-001 §2` |

## 3. Extended Stage 2 Requirement Families

- **Non-Functional Performance & Reliability (`NFR-001`..`NFR-006`)**: Preserved intact from Stage 1 (`ATP-SRS-NFR-001 §1`).
- **Security Requirements (`SEC-001`..`SEC-006`)**: Rate limiting, Zod input schema, SQL parameterization, path confinement, XSS-safe SVG rendering, Live MFA/re-auth gate (`ATP-SRS-NFR-001 §2`).
- **Financial Safety & Risk Requirements (`RSK-REQ-001`..`RSK-REQ-005`)**: Multi-currency contract normalization, mandatory stop-loss, instrument exposure & drawdown caps, consecutive-loss breaker, session/volatility guard (`ATP-SRS-NFR-001 §3`).
- **Integration & Operational Requirements (`INT-REQ-001`..`003`, `OPS-REQ-001`..`004`)**: Normalized error codes, `IBrokerAdapter`, candle deduplication, correlation tracing, probes, backup/restore, startup recovery (`ATP-SRS-NFR-001 §4`).
