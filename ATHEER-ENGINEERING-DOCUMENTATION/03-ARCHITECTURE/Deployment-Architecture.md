# Deployment Architecture Specification

**Document ID:** ATP-DEP-001  
**Document Title:** Deployment & Environment Isolation Architecture  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (V1 Container Runtime `IMPLEMENTED`; Cloud Run + Managed PostgreSQL Target `SPECIFIED` for Gate G9)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Chief Systems Architect & Infrastructure Lead  
**Owner:** Project Owner  
**Source Baseline:** `ATP-SAD-001`, `ATP-ADR-001` (`ADR-004`, `ADR-005`)  
**Related Documents:** `ATP-OPS-001`, `ATP-RUN-001`, `ATP-SEC-001`  
**Dependencies:** `ATP-SAD-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Chief Systems Architect | Defined V1 single-container deployment and Stage 2 target Cloud Run + managed PostgreSQL production topology. |

---

## 1. Deployment Evolution Strategy (V1 -> Production G9)

Consistent with Stage 2 §5.2 ("avoid distributed services or microservices without a justified requirement"), ATHEER uses a single-container web deployment model across all environments while migrating persistence from local SQLite WAL (V1/Demo) to managed PostgreSQL 16 prior to Live Capital authorization (Gate G9/G10).

## 2. Deployment Architecture Diagram

```mermaid
flowchart LR
    subgraph INTERNET["Owner Access"]
        BROWSER["Owner Browser (TLS 1.3)"]
    end

    subgraph HOSTING["ATHEER Runtime Host (Port 3000)"]
        PROXY["HTTPS / WSS Ingress"]
        APP["ATHEER Modular Monolith (Express + Vite Static dist/ + ws)"]
        SECRETS["Runtime Env Secrets (GEMINI_API_KEY, PASSCODE, CAPITAL_*)"]
        V1DB[("V1: SQLite WAL (data/atheer.db)")]
        PRODDB[("Target G9: Managed PostgreSQL 16 (TLS + Encrypted Disk)")]
    end

    subgraph EXTERNAL["External Providers"]
        CAP_DEMO["Capital.com Demo API & WSS"]
        CAP_LIVE["Capital.com Live API & WSS (Owner-Gated)"]
        GEMINI["Google Gemini API"]
    end

    BROWSER <-->|"HTTPS + WSS"| PROXY --> APP
    SECRETS -.->|"Injected at Boot"| APP
    APP <-->|"V1 / Demo"| V1DB
    APP <-.->|"Target Prod G9"| PRODDB
    APP <-->|"Default Environment"| CAP_DEMO
    APP <-.->|"Gate G10 Only"| CAP_LIVE
    APP <-->|"Advisory AI"| GEMINI
```

## 3. Infrastructure Component Mapping

| Layer | V1 Current Implementation (`IMPLEMENTED`) | Target Production (Gate G9, `SPECIFIED`) |
|---|---|---|
| Frontend Serving | Vite dev middleware (`NODE_ENV !== production`) or `express.static('dist')` | Pre-built `npm run build` static bundle served by Express behind TLS ingress |
| Backend Service | Single Node.js `tsx server.ts` process on port `3000` | Single container instance (`min=1`, `max=1` active trading leader to prevent split-brain WS/order queues) |
| Database | SQLite WAL file `data/atheer.db` (`PRAGMA foreign_keys = ON`) | Managed PostgreSQL 16 with SSL `require`, PITR snapshots, and `NUMERIC(18,8)` schema |
| Cache / Pub-Sub | In-process `Map<string, MarketQuote>` & `Set<QuoteListener>` | Remains in-process while single leader instance; Redis unnecessary in V1 |
| Secrets Management | Process `env` (`ATHEER_OWNER_PASSCODE`, `GEMINI_API_KEY`, `CAPITAL_*`) + RAM vault | Cloud Secret Manager injected as runtime env vars; zero secrets in repo/DB |
| Monitoring & Backup | `audit_events` + `/api/v1/system/health` | Structured JSON logs + cloud alerting + automated encrypted daily DB backups |
