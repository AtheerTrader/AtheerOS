# Software Architecture Document (SAD)

**Document ID:** ATP-SAD-001  
**Version:** 1.0.0  
**Status:** APPROVED  
**Date:** 2026-11-30  

## 1. Architectural Style

ATHEER Trading Pro uses a **Web-Based Modular Monolith** (`server.ts` + Express + WebSocket + Vite/React) with strict internal domain module boundaries (`auth`, `capitalAdapter`, `riskEngine`, `quantEngine`, `executionGateway`, `aiService`, `db`). This eliminates distributed microservice failure modes while keeping broker connectivity, risk authorization, and execution strictly separated.

## 2. High-Level System Architecture

```mermaid
flowchart TB
    OWNER["Project Owner Browser (React + TradingView Charts)"]
    API["Express REST Gateway (/api/v1/*)"]
    WSS["Internal WebSocket Stream (/ws/stream)"]
    AUTH["Owner Auth & HMAC Session Guard"]

    subgraph CORE["Core Trading Domains"]
        MD["Capital.com Market Data Adapter"]
        QUANT["Quantitative & Strategy Engine"]
        RISK["Centralized Deterministic Risk Engine"]
        EXEC["Unified Execution Gateway & OMS"]
        RECON["Position Reconciliation Service"]
        AI["AI Context Service (Gemini Advisory)"]
    end

    DB[("SQLite WAL Ledger (data/atheer.db)")]
    CAP["Capital.com REST & WebSocket API"]

    OWNER -->|"Bearer Auth"| AUTH --> API
    OWNER <-->|"Authenticated Stream"| WSS
    API --> MD
    API --> QUANT
    API --> RISK
    API --> EXEC
    API --> AI
    QUANT --> RISK
    RISK -->|"APPROVED + ExpiresAt"| EXEC
    EXEC --> CAP
    CAP --> RECON --> DB
    MD <--> CAP
    MD --> WSS
    EXEC --> DB
    RISK --> DB
```

## 3. Demo / Live Environment Separation

```mermaid
flowchart LR
    SEL["Owner Environment Switch"]
    SUSP["1. Suspend New Orders & Disconnect WS"]
    GATE{"2. Target == LIVE?"}
    CHK{"3. Owner Live Auth Flag?"}
    DEMO_EP["demo-api-capital.backend-capital.com"]
    LIVE_EP["api-capital.backend-capital.com"]
    BLOCK["403 Forbidden (Fail Closed)"]

    SEL --> SUSP --> GATE
    GATE -- "No (DEMO)" --> DEMO_EP
    GATE -- "Yes (LIVE)" --> CHK
    CHK -- "False" --> BLOCK
    CHK -- "True" --> LIVE_EP
```
