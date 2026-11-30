# Architecture Decision Register (ADR-001 to ADR-020)

**Document ID:** ATP-ADR-001  
**Document Title:** Architecture Decision Register (`ADR-001` through `ADR-020`)  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** APPROVED (`ADR-001..011` Stage 1 Preserved; `ADR-012..020` Stage 2 Detailed Decisions)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Chief Systems Architect  
**Owner:** Project Owner  
**Source Baseline:** Stage 1 `ATP-ADR-001` v1.0.0  
**Related Documents:** `ATP-SAD-001`, `ATP-TECH-001`, `ATP-DBD-001`, `ATP-BRK-001`, `ATP-RSK-001`  
**Dependencies:** `ATP-S1B-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 1.0.0 | 2026-11-30 | Chief Systems Architect | Initial Stage 1 baseline decisions `ADR-001..011`. |
| 2.0.0 | 2026-11-30 | Chief Systems Architect | Preserved `ADR-001..011` verbatim and formalized Stage 2 architectural decisions `ADR-012..020`. |

---

## 1. Preserved Stage 1 Architecture Decisions (`ADR-001` to `ADR-011`)

| ADR | Decision | Selected Option | Status | Rationale |
|---|---|---|---|---|
| `ADR-001` | Platform Model | Fully Web-Based | `APPROVED` | Cross-platform browser workstation; macOS native frozen |
| `ADR-002` | Frontend Stack | TypeScript + React 19 + Tailwind CSS v4 | `APPROVED` | Strict typing and rapid workstation UI precision |
| `ADR-003` | Charting Library | TradingView Lightweight Charts | `APPROVED` | Institutional candlestick & indicator rendering |
| `ADR-004` | Backend Runtime | TypeScript + Express + `ws` (`server.ts`) | `APPROVED` | Shared contracts, single-process transactional safety |
| `ADR-005` | Persistence (V1) | SQLite WAL (`node:sqlite`) with PostgreSQL-ready schema | `APPROVED` | Zero external DB daemon overhead with ACID WAL transactions |
| `ADR-006` | Broker Integration | Capital.com Official REST & WebSocket APIs only | `APPROVED` | Per binding owner directive |
| `ADR-007` | Execution Architecture | Unified Execution Gateway (`executionGateway.ts`) | `APPROVED` | Prevents manual/strategy/AI bypass |
| `ADR-008` | Risk Boundary | Independent Fail-Closed Risk Engine (`riskEngine.ts`) | `APPROVED` | Capital protection priority |
| `ADR-009` | AI Authority | Server-side `@google/genai` advisory only | `APPROVED` | Prevents unconstrained LLM order submission |
| `ADR-010` | Secret Protection | Server-memory tokens & `process.env` only | `APPROVED` | Zero browser credential exposure |
| `ADR-011` | Live Trading Gate | Disabled by default; owner phrase confirmation required | `APPROVED` | Prevents accidental real-capital loss |

---

## 2. Stage 2 Detailed Engineering Decisions (`ADR-012` to `ADR-020`)

| ADR | Decision | Selected Option | Alternatives Considered | Status | Justification & Consequences |
|---|---|---|---|---|---|
| `ADR-012` | Dual-Target Financial Decimal Parity | SQLite V1 string-encoded exact decimals (`TEXT`) paired with PostgreSQL `NUMERIC(18,8)` migration DDL (`001_initial_sqlite_and_pg.sql`) | IEEE-754 `REAL`/`DOUBLE` columns; SQLite-only forever | `PROPOSED` (Implemented in SQLite V1; PG DDL Specified) | Prevents binary float rounding drift on balances/sizes while maintaining zero-friction local V1 execution and seamless Gate G9 PostgreSQL cutover. |
| `ADR-013` | `SUBMISSION_UNKNOWN` Non-Retry Policy | Persist `SUBMISSION_UNKNOWN` on broker network/5xx uncertainty; forbid blind automatic retries until broker reconciliation confirms state | Blind exponential retry on HTTP 5xx/timeout | `APPROVED` (Implemented) | Capital.com `POST /positions` lacks an external client-idempotency header; blind retry risks double exposure. |
| `ADR-014` | Ephemeral Bound Risk Authorization Tokens | `RiskAssessmentResult` binds to exact `trading_intent_id` with strict `60s` TTL (`expiresAt`) verified inside `executeApprovedOrder()` | Stateless UI pre-check or unbounded approval tokens | `APPROVED` (Implemented) | Ensures market price/margin/emergency-stop validity cannot drift indefinitely between Risk check and Execution. |
| `ADR-015` | Single-Leader Active Runtime Topology | Limit automated execution and broker WS session ownership to max `1` active trading container instance | Multi-replica horizontal auto-scaling of stateful WS/order queue | `PROPOSED` | Prevents split-brain `CST` invalidation, duplicate 40-Epic subscriptions, and concurrent order-rate violations. |
| `ADR-016` | Broker-Independent Adapter Contract (`IBrokerAdapter`) | Abstract all broker interactions behind `IBrokerAdapter` TypeScript interface (`ATP-BRK-CONTRACT-001`) | Coupling domain modules directly to Capital.com JSON payloads | `PROPOSED` | Enables deterministic mock-broker unit/contract testing in CI and preserves V2 multi-broker extensibility without rewriting Risk/OMS. |
| `ADR-017` | Closed-Bar Deterministic Strategy Trigger | Automated strategies evaluate strictly on **finalized closed candles** (`barClose <= now`), keyed by `(strategyId, epic, candleTimestamp)` | Intrabar tick-by-tick strategy re-evaluation | `PROPOSED` | Eliminates intrabar repainting, signal flickering, and runaway duplicate order intents on noisy ticks. |
| `ADR-018` | In-Memory React Bearer Session Storage | Hold HMAC-SHA256 owner session token exclusively in React memory (`useState`); forbid `localStorage`/`sessionStorage` | Cookie-only auth without CSRF defense; `localStorage` JWT | `APPROVED` (Implemented) | Protects against persistent XSS token theft and simplifies iFrame compatibility (re-login required on full page reload). |
| `ADR-019` | Strict Separation of Benchmark Simulation vs Live Data | Explicitly tag offline generated backtest/AI series as `OFFLINE BENCHMARK SERIES (NON-LIVE)` / `BENCHMARK_SANDBOX`; forbid Risk Engine consumption | Seamless fallback to synthetic quotes when disconnected | `APPROVED` (Implemented) | Prevents synthetic prices from ever disguising disconnected broker state or authorizing real orders. |
| `ADR-020` | Conservative Same-Bar SL/TP Backtest Ordering | When a single simulated historical OHLC bar spans both Stop-Loss and Take-Profit, assume **Stop-Loss triggers first** | Optimistic TP-first assumption | `APPROVED` (Implemented) | Avoids artificially inflated backtest profit factors and enforces realistic risk modeling. |
