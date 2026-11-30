# Technology Selection Report & Implementation Guide

**Document ID:** ATP-TECH-001  
**Document Title:** Technology Evaluation, Justification & Trade-Off Analysis  
**Version:** 2.0.1  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** PASSED (Technical Review; Pending Gate G6 Owner Approval)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Chief Systems Architect  
**Owner:** Project Owner  
**Source Baseline:** `ATP-ADR-001` (`ADR-001..ADR-011`)  
**Related Documents:** `ATP-SAD-001`, `ATP-DBD-001`, `ATP-ADR-001`  
**Dependencies:** `ATP-S1B-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Chief Systems Architect | Materialized missing `Technology-Selection.md` referenced in Stage 1 index with explicit rationale, alternatives, and risks per governance §5. |
| 2.0.1 | 2026-11-30 | Chief Systems Architect | Stage 3 Governance Remediation (`GAP-008`): Replaced premature `APPROVED` label with `PASSED (Technical Review; Pending Gate G6 Owner Approval)`. |

---

## 1. Governing Selection Criteria

Every technology choice in ATHEER Trading Pro is evaluated strictly against: functional suitability for CFD trading, execution determinism, latency, secret isolation, type safety, operational simplicity for a single-owner private platform, and long-term maintainability.

## 2. Technology Stack Decisions & Alternatives Considered

| Domain | Selected Technology | Technical Justification | Alternatives Considered | Trade-Offs & Mitigations |
|---|---|---|---|---|
| **Language** | TypeScript (Strict) across Frontend & Backend | Shared domain contracts (`BrokerEnvironment`, `RiskAssessmentResult`, `OrderStatus`) prevent frontend/backend drift and catch numeric/enum mismatches at compile time. | Python + TypeScript split; Go backend | Python splits domain types; single TS codebase maximizes continuity while preserving clean math modules (`quantEngine.ts`). |
| **Frontend UI** | React 19 + Vite + Tailwind CSS v4 | Component modularity, responsive dark workstation styling, zero-runtime CSS overhead, strict RAM-only auth token state. | Next.js SSR; Angular | SSR adds unneeded server-render complexity for a private authenticated trading workstation. |
| **Charting** | TradingView `lightweight-charts` v5 | Hardware-accelerated canvas candlestick, overlay EMA/BB lines, crosshair price inspection with minimal memory footprint. | Chart.js; Recharts; embedded external iframe widgets | Standard SVG chart libraries stall on tick-updated OHLC series; `lightweight-charts` renders smoothly. |
| **Backend Runtime** | Node.js `22+` + Express 4 + `ws` | Native `node:sqlite`, `node:crypto` (`scrypt`, RSA-PKCS1, HMAC), mature WebSocket client/server support, single-process deterministic risk-to-execution path. | Fastify; NestJS; multi-service Kafka architecture | NestJS/Kafka introduce boilerplate and distributed failure modes unjustified for single-owner throughput. |
| **Validation** | Zod v4 | Runtime schema parsing and strict type inference at REST edges before business logic runs. | Manual `if` checks; Joi | Zero external codegen step; declarative bounds (`min`, `max`, `uuid`). |
| **Database (V1)** | SQLite WAL (`node:sqlite` `DatabaseSync`) | Zero daemon overhead, ACID WAL transactions, sub-millisecond reads for Risk Engine (`< 50 ms` p95), zero native C++ build friction on Node 22. | Embedded DuckDB; immediate external Postgres | SQLite lacks horizontal multi-writer scaling; mitigated by keeping single active trading instance and providing PostgreSQL 16 parity DDL (`ADR-012`) for Gate G9. |
| **Database (Target G9)** | PostgreSQL 16 | Strict `NUMERIC(18,8)` fixed-decimal arithmetic, native partitioning, PITR backups, row-level constraints for institutional Live operation. | MySQL; MongoDB | Requires managed DB instance; justified strictly at Gate G9/G10 production readiness. |
| **AI SDK** | `@google/genai` (Server-side only) | Official Google GenAI TypeScript SDK supporting deterministic `responseSchema` JSON outputs and keeping `GEMINI_API_KEY` off browser. | Direct raw REST calls; browser SDK | Browser SDKs expose API keys and encourage unguarded client prompts. |
| **Docs & Diagrams** | Markdown + `mermaid` v12 (`DOMParser` sanitized) + `jszip` | Version-controlled plain-text specs directly renderable inside workstation and exportable as offline ZIP bundle. | PDF-only docs; external wiki | Diffable in Git; `DOMParser` eliminates SVG XSS risks. |
