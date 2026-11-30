# Runtime Architecture Specification

**Document ID:** ATP-RUN-001  
**Document Title:** Runtime, Concurrency, Streaming & Background Worker Architecture  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (Core Server Runtime `IMPLEMENTED`; Orchestrator & Startup Recovery Sweep `SPECIFIED`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Chief Systems Architect  
**Owner:** Project Owner  
**Source Baseline:** `ATP-SAD-001`, `ATP-COMP-001`  
**Related Documents:** `ATP-SAD-001`, `ATP-COMP-001`, `ATP-DEP-001`, `ATP-BRK-001`  
**Dependencies:** `ATP-SAD-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Chief Systems Architect | Defined Node.js single-process event-loop concurrency model, queues, scheduled timers, streaming fan-out, and failure isolation. |

---

## 1. Runtime Process Boundary

ATHEER V1 runs inside a single Node.js (`v22+` / `tsx server.ts`) process hosting:
1. **HTTP Server (`http.Server`)** bound to `0.0.0.0:3000`.
2. **Express REST API** (`/api/v1/*`) + Vite Dev Middleware (dev) or `dist/` static assets (prod).
3. **Internal WebSocket Server (`/ws/stream`)** authenticating connected owner browser tabs.
4. **Synchronous SQLite WAL Driver (`node:sqlite` `DatabaseSync`)** providing ACID single-writer serialization with zero external network hops.
5. **Capital.com Upstream WebSocket Client & REST Fetch Pool**.

## 2. Runtime Architecture Diagram

```mermaid
flowchart TB
    subgraph NODE["Node.js Process (Port 3000)"]
        EVT["Event Loop (Express + ws)"]
        QUEUE["Serialized Order Queue (120ms Floor)"]
        RPS["Sliding-Window Rate Limiter (10 RPS)"]
        PING["Keepalive Scheduler (8-Min Interval)"]
        ORCH["Strategy Runner Loop (Closed-Bar Trigger - Target M6)"]
        RECON_JOB["Reconciliation & Snapshot Scheduler (60s - Target M6)"]
        MEM["In-Memory Vault (CST, SecurityToken, Quote Cache)"]
        SQLITE["SQLite WAL Synchronous Handle (data/atheer.db)"]
    end

    CLIENT["Owner Browser Tab(s)"]
    CAP_REST["Capital.com REST"]
    CAP_WS["Capital.com WS"]
    GEM["Gemini API"]

    CLIENT <-->|"HTTP + /ws/stream"| EVT
    EVT --> QUEUE --> RPS --> CAP_REST
    PING --> RPS
    CAP_WS -->|"Tick Quotes"| MEM --> EVT
    ORCH --> EVT
    RECON_JOB --> RPS
    EVT --> SQLITE
    EVT -->|"Bounded 15s Timeout"| GEM
```

## 3. Concurrency, Queues & Resource Management

| Mechanism | Purpose | Configuration / Constraint | Implementation Status |
|---|---|---|---|
| Serialized Execution Queue (`orderQueue`) | Prevent concurrent `POST /positions`, `POST /workingorders`, `DELETE /positions` violating Capital.com `1 order / 0.1s` limit | Promise-chain mutex enforcing `>= 120 ms` gap between order calls | `IMPLEMENTED` |
| REST Sliding Window (`requestTimestamps`) | Prevent HTTP `429` under general `10 req/s` cap | Filters timestamps `< 1000 ms`; delays oldest + `10 ms` buffer when `len >= 10` | `IMPLEMENTED` |
| Keepalive Interval (`pingTimer`) | Prevent Capital.com 10-minute session idle timeout | `480,000 ms` (8 min) calling `GET /api/v1/ping` + WS `ping` | `IMPLEMENTED` |
| Frontend Snapshot Poll + Live Push | Prevent missed state mutations while avoiding REST polling storms | `/ws/stream` real-time push + `15,000 ms` `/api/v1/state` reconcile poll | `IMPLEMENTED` |
| Background Strategy Runner | Evaluate `AUTO_DEMO` strategies on closed bars | Bar-close timer (`60s` / candle boundary) gated by `emergencyStopLevel === 0` | `SPECIFIED` (Milestone M6) |
| Startup Recovery Sweep | Detect orphaned `SUBMISSION_PENDING`/`SUBMISSION_UNKNOWN` orders on crash restart | Executes once inside `startServer()` before opening trading | `SPECIFIED` (Milestone M6) |

## 4. Failure Isolation Rules

1. **AI Timeout / Outage**: `aiService.ts` errors are caught in `POST /api/v1/ai/analyze` (`502`); Risk Engine, Execution Gateway, and Emergency Stop continue operating unaffected.
2. **WebSocket Disconnect**: Marks cached quotes stale / halts fresh quote timestamps; Risk Engine fails closed automatically (`maxDataAgeMs`) while REST Emergency Stop Level 4 remains capable of closing open positions.
3. **Uncaught Promise Rejections in Queues**: `this.orderQueue = run.catch(() => undefined)` prevents one failed order call from permanently poisoning subsequent queued Emergency Stop or closure operations.
4. **Memory Ceiling**: Backtest result arrays cap returned trades (`<= 120`) and equity curve points (`<= 250`); `/api/v1/state` bounds recent orders (`50`), positions (`50`), risk assessments (`30`), and audit events (`60`).
