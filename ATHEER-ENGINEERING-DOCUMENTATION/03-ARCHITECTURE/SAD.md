# Software Architecture Document (SAD)

**Document ID:** ATP-SAD-001  
**Document Title:** Detailed Software Architecture Document  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (Stage 1 Architecture Preserved; V1 Modular Monolith IMPLEMENTED)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Chief Systems Architect  
**Owner:** Project Owner  
**Source Baseline:** `ATP-VIS-001`, `ATP-PRD-001`, `ATP-ADR-001`, Stage 1 `ATP-SAD-001` v1.0.0  
**Related Documents:** `ATP-COMP-001`, `ATP-RUN-001`, `ATP-DEP-001`, `ATP-TECH-001`, `ATP-ADR-001`  
**Dependencies:** `ATP-SRS-001`, `ATP-S2R-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 1.0.0 | 2026-11-30 | Chief Systems Architect | Stage 1 foundational SAD, High-Level System & Demo/Live diagrams. |
| 2.0.0 | 2026-11-30 | Chief Systems Architect | Added logical layers, communication taxonomy, Frontend Architecture, Backend Architecture, and cross-references to Component/Runtime/Deployment volumes. |

---

## 1. Architectural Style & Justification

ATHEER Trading Pro implements a **Web-Based Modular Monolith** (`server.ts` + Express + `ws` + React 19 SPA) enforcing strict in-process module boundaries (`auth`, `capitalAdapter`, `riskEngine`, `quantEngine`, `executionGateway`, `aiService`, `docsService`, `db`).

- **Why Modular Monolith (Preserved from `ADR-004`)**: Eliminates distributed consensus overhead, serialization latency, and network-partition failure modes between Risk Evaluation and Execution Submission, while keeping `IBrokerAdapter`, Risk, Quant, and AI cleanly decoupled behind typed interfaces for future extraction only if scale demands it.

## 2. Logical Layers & System Boundaries

1. **Presentation Layer (Browser SPA)**: React 19 + TypeScript + Tailwind CSS v4 + TradingView Lightweight Charts. Holds zero broker secrets and zero execution authority.
2. **API & Streaming Edge Layer (`server.ts`)**: Express REST `/api/v1/*` with Zod validation, `requireOwnerAuth`, and `/ws/stream` WebSocket fan-out.
3. **Domain Orchestration & Safety Layer**: Quantitative Engine (`quantEngine.ts`), Strategy Framework, Centralized Risk Engine (`riskEngine.ts`), Unified Execution Gateway (`executionGateway.ts`), OMS, and Position Reconciliation.
4. **Advisory Intelligence Layer (`aiService.ts`)**: Server-side `@google/genai` integration constrained by JSON Schema and `advisoryOnly: true`.
5. **Broker Connectivity Layer (`capitalAdapter.ts`)**: Rate-limited, queue-serialized Capital.com REST + WebSocket adapter.
6. **Persistence & Audit Layer (`db.ts`)**: SQLite WAL V1 (`data/atheer.db`) with PostgreSQL `NUMERIC(18,8)` parity DDL (`ATP-DBD-001`).

## 3. Complete System Architecture Diagram

```mermaid
flowchart TB
    OWNER["Project Owner Browser (React 19 + Lightweight Charts)"]
    API["Express REST Gateway (/api/v1/*)"]
    WSS["Internal WebSocket Stream (/ws/stream)"]
    AUTH["Owner Auth & HMAC Session Guard (auth.ts)"]

    subgraph CORE["ATHEER Core Trading Domains (server.ts Modular Monolith)"]
        MD["Market Data & Capital.com Stream Adapter"]
        QUANT["Quantitative & Strategy Engine (quantEngine.ts)"]
        RISK["Centralized Fail-Closed Risk Engine (riskEngine.ts)"]
        EXEC["Unified Execution Gateway & OMS (executionGateway.ts)"]
        RECON["Broker Reconciliation & Position Sync"]
        AI["Advisory AI Service (aiService.ts)"]
        DOCS["Documentation Repository Service (docsService.ts)"]
    end

    DB[("SQLite WAL Ledger / Target PostgreSQL")]
    CAP["Capital.com REST & WebSocket API (Demo / Live)"]
    GEMINI["Gemini API (@google/genai Server-Side)"]

    OWNER -->|"HTTPS + Bearer Auth"| AUTH --> API
    OWNER <-->|"Authenticated WSS"| WSS
    API --> MD
    API --> QUANT
    API --> RISK
    API --> EXEC
    API --> AI
    API --> DOCS
    QUANT -->|"TradingIntent"| RISK
    RISK -->|"APPROVED (60s Token)"| EXEC
    EXEC -->|"Serialized Queue >=120ms"| MD
    MD <-->|"CST / X-SECURITY-TOKEN"| CAP
    CAP --> RECON --> DB
    MD --> WSS
    EXEC --> DB
    RISK --> DB
    AI <-->|"Server Key Only"| GEMINI
```

## 4. Backend Layered Architecture Diagram

```mermaid
flowchart LR
    subgraph EDGE["HTTP / WS Edge"]
        ZOD["Zod Input Validation"]
        GUARD["requireOwnerAuth (HMAC-SHA256)"]
    end

    subgraph APP["Application & Domain Core"]
        RISK["riskEngine.ts (Authoritative Boundary)"]
        EXEC["executionGateway.ts (Idempotent Gateway)"]
        QUANT["quantEngine.ts (Indicators & Backtest)"]
        AI["aiService.ts (Advisory Schema)"]
    end

    subgraph INFRA["Infrastructure Adapters"]
        CAP["capitalAdapter.ts (10 RPS / 120ms Queue / 40 WS Cap)"]
        SQL["db.ts (SQLite WAL + Parameterized Queries)"]
    end

    ZOD --> GUARD --> RISK --> EXEC --> CAP
    GUARD --> QUANT
    GUARD --> AI
    EXEC --> SQL
    RISK --> SQL
    CAP --> SQL
```

## 5. Frontend Workstation Architecture Diagram

```mermaid
flowchart TB
    MEM["React Auth State (Bearer Token in RAM Only)"]
    APICLIENT["src/lib/api.ts (Bearer Header Injector)"]
    WSCLIENT["App.tsx WebSocket Listener (/ws/stream)"]
    STATE["WorkstationState Store (15s Snapshot + Live Quotes)"]

    subgraph VIEWS["Workspace Navigation Tabs (App.tsx)"]
        V1["WorkstationView (Chart + Order Ticket + Positions)"]
        V2["MarketsView (Search + 40-Epic Subscription)"]
        V3["StrategiesView (Config + Backtest Lab)"]
        V4["RiskCenterView (Limits + 5-Level E-Stop + Live Gate)"]
        V5["AiIntelligenceView (Advisory Scenarios)"]
        V6["OrdersAuditView (Orders + Risk Logs + Audit Trail)"]
        V7["BrokerConnectionView (Demo/Live Session + Accounts)"]
        V8["DocsRepositoryView (Safe DOMParser Mermaid + ZIP)"]
    end

    MEM --> APICLIENT --> STATE
    MEM --> WSCLIENT --> STATE
    STATE --> V1 & V2 & V3 & V4 & V5 & V6 & V7 & V8
```

## 6. Demo / Live Environment Isolation Diagram

```mermaid
flowchart LR
    SEL["Owner Environment Switch (POST /api/v1/broker/environment)"]
    SUSP["1. Disconnect Active Broker WS & Clear Quote Cache"]
    GATE{"2. Target == LIVE?"}
    CHK{"3. allowLiveExecution && liveAuthorizedByOwner?"}
    DEMO_EP["demo-api-capital.backend-capital.com"]
    LIVE_EP["api-capital.backend-capital.com"]
    BLOCK["403 LIVE_NOT_AUTHORIZED (Fail Closed)"]

    SEL --> SUSP --> GATE
    GATE -- "No (DEMO)" --> DEMO_EP
    GATE -- "Yes (LIVE)" --> CHK
    CHK -- "False" --> BLOCK
    CHK -- "True" --> LIVE_EP
```

## 7. Synchronous vs Asynchronous Interaction Boundaries

| Operation | Communication Model | Timeout / SLA | Failure Mode |
|---|---|---|---|
| Risk Evaluation (`evaluateTradingIntent`) | Synchronous in-process + SQLite WAL read/write | `< 50 ms` p95 | Fail closed (`REJECTED`) |
| Order Execution (`POST /api/v1/orders`) | Synchronous HTTP wrapping serialized async queue (`>= 120 ms`) | `10,000 ms` broker timeout | `SUBMISSION_UNKNOWN` (never blind retry) |
| Live Market Quotes | Asynchronous Capital.com WebSocket -> EventEmitter -> `/ws/stream` | `maxDataAgeMs` (default `15,000 ms`) | Quote flagged `stale: true`; Risk Engine rejects |
| Keepalive Ping | Background `setInterval` (`480,000 ms` / 8 min) | `5,000 ms` | Logs error; marks disconnected on 401 |
| AI Advisory Analysis | Asynchronous server HTTP call to Gemini API | `15,000 ms` | Returns `502`; zero impact on Risk/Execution |
