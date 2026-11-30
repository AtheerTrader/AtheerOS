# Centralized Risk Engine Specification

**Document ID:** ATP-RSK-001  
**Version:** 1.0.0  
**Status:** APPROVED  
**Date:** 2026-11-30  

## 1. Fail-Closed Mandate

The Risk Engine (`src/server/riskEngine.ts`) is an independent, deterministic, mandatory safety boundary. If account state, instrument metadata, or live market quotes are missing or stale, the Risk Engine **fails closed** (`REJECTED`).

## 2. Risk Evaluation Pipeline

```mermaid
flowchart TD
    INTENT["Trading Intent (Manual / Strategy / AI-Assisted)"]
    ESTOP{"Emergency Stop < Level 2?"}
    LIVE{"Environment == LIVE?"}
    AUTH{"Owner Live Auth == TRUE?"}
    DATA{"Broker Connected & Quote Fresh?"}
    SL{"Stop-Loss Valid & RR >= Min?"}
    SIZE["Compute R = E * r and Q_allowed"]
    MARGIN["Check Margin & Concurrent Positions"]
    APPROVED["APPROVED (60s Expiry Token)"]
    REJECTED["REJECTED + Immutable Audit Log"]

    INTENT --> ESTOP
    ESTOP -- No --> REJECTED
    ESTOP -- Yes --> LIVE
    LIVE -- No --> DATA
    LIVE -- Yes --> AUTH
    AUTH -- No --> REJECTED
    AUTH -- Yes --> DATA
    DATA -- No --> REJECTED
    DATA -- Yes --> SL
    SL -- No --> REJECTED
    SL -- Yes --> SIZE --> MARGIN
    MARGIN -- Pass --> APPROVED
    MARGIN -- Fail --> REJECTED
```

## 3. Mathematical Position Sizing

- Maximum monetary risk budget: $R = E \times r$ (where $E$ is account equity, $r$ is `maxRiskPerTradePct / 100`).
- Stop distance per unit: $D = |Entry - SL|$.
- Raw position size: $Q_{raw} = R / D$.
- Broker-aligned allowed quantity: $Q_{allowed} = \lfloor Q_{raw} / \Delta Q \rfloor \times \Delta Q$.
- Reward-to-risk ratio:
  - BUY: $RR = (TP - Entry) / (Entry - SL)$
  - SELL: $RR = (Entry - TP) / (SL - Entry)$

## 4. 5-Level Emergency Stop Architecture

| Level | Operational Effect |
|---|---|
| Level 0 | Nominal operation |
| Level 1 | Pause all automated strategy intents |
| Level 2 | Disable all new manual and automated order submissions |
| Level 3 | Block orders & cancel eligible pending working orders |
| Level 4 | Request controlled closure of open positions on Capital.com |
| Level 5 | Full trading suspension requiring explicit owner reset |
