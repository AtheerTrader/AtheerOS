# Infrastructure, Deployment & CI/CD Specification

**Document ID:** ATP-OPS-001  
**Document Title:** Infrastructure Topology, Runtime Environments & CI/CD Pipeline  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (V1 Local/Container Dev Runtime `IMPLEMENTED`; Cloud Run + PG Production & CI/CD `SPECIFIED`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Infrastructure & DevOps Architect  
**Owner:** Project Owner  
**Source Baseline:** `ATP-DEP-001`, `package.json`, `.env.example`  
**Related Documents:** `ATP-MON-001`, `ATP-BKP-001`, `ATP-DEP-001`, `ATP-SEC-001`  
**Dependencies:** `ATP-DEP-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Infrastructure Architect | Defined 4-tier environment isolation, CI/CD Pipeline diagram, Deployment Topology diagram, and rollback rules. |

---

## 1. Environment Matrix

| Environment | Purpose | Database | Broker Target | Secret Injection |
|---|---|---|---|---|
| **Development** | Local build & UI iteration (`npm run dev`) | Local SQLite WAL (`data/atheer.db`) | Disconnected or Demo Sandbox | Local `.env` (gitignored) |
| **Test / CI** | Automated unit, contract, and mock-broker suite | Ephemeral temp SQLite `:memory:` / file | `MockBrokerAdapter` | CI dummy test secrets |
| **Demo Integration** | End-to-end Gate G8 validation | Persistent SQLite WAL or staging PG | Capital.com **Demo** only | Runtime secret vars (`CAPITAL_DEMO_*`) |
| **Production (G9/G10)** | Owner live trading (Live disabled until G10) | Managed PostgreSQL 16 (TLS + PITR) | Capital.com **Demo** + Owner-Gated **Live** | Cloud Secret Manager |

## 2. CI/CD Pipeline Diagram

```mermaid
flowchart LR
    COMMIT["Git Commit / PR"] --> LINT["1. TypeScript Check (tsc --noEmit) & Audit (bun audit)"]
    LINT --> UNIT["2. Unit & Contract Tests (Quant, Risk, OMS, MockBroker)"]
    UNIT --> BUILD["3. Production Bundle Build (vite build)"]
    BUILD --> SCAN["4. Bundle Secret Scan (Zero API Keys in dist/)"]
    SCAN --> STAGE["5. Deploy Demo Staging Container"]
    STAGE --> GATE{"Gate G8/G9 Checks Passed?"}
    GATE -- "Yes (Manual Owner Approval)" --> PROD["6. Deploy Production (Live Disabled by Default)"]
```

## 3. Deployment Topology Diagram

```mermaid
flowchart TB
    DNS["HTTPS / WSS Load Balancer (TLS 1.3)"]
    CONTAINER["Single-Leader Container (min=1, max=1, Port 3000)"]
    SM["Secret Manager (GEMINI_API_KEY, PASSCODE, SESSION_SECRET, CAPITAL_*)"]
    PG[("Managed PostgreSQL 16 (Private VPC, Automated Backups)")]
    CAP["Capital.com API (Demo / Live)"]

    DNS --> CONTAINER
    SM -.->|"Env Injection"| CONTAINER
    CONTAINER <-->|"SSL Verify-Full"| PG
    CONTAINER <-->|"HTTPS / WSS"| CAP
```
