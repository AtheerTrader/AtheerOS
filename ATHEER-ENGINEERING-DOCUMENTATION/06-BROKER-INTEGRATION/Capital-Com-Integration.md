# Capital.com Broker Integration Specification

**Document ID:** ATP-BRK-001  
**Version:** 1.0.0  
**Status:** APPROVED  
**Date:** 2026-11-30  

## 1. Official Endpoints & Limits

| Item | Verified Specification | ATHEER Enforcement |
|---|---|---|
| Demo REST | `https://demo-api-capital.backend-capital.com` | Default environment |
| Live REST | `https://api-capital.backend-capital.com` | Owner-gated (`allowLiveExecution`) |
| WebSocket | `wss://api-streaming-capital.backend-capital.com/connect` | Automatic reconnect & keepalive |
| General REST Limit | 10 requests / second / user | Central sliding-window rate limiter |
| Order Creation Rate | 1 request per 0.1 seconds | Serialized execution queue (`120 ms` floor) |
| WS Subscription Cap | Max 40 Epics per subscription | Hard cap in `POST /instruments/subscribe` |
| Session Timeout | 10 min inactivity | Automatic `GET /api/v1/ping` every 8 min |
| Historical Limit | Max 1,000 bars / request | Capped in `getHistoricalPrices()` |

## 2. Mandatory Order Confirmation Workflow

```mermaid
sequenceDiagram
    participant UI as Workstation / Strategy
    participant RISK as Centralized Risk Engine
    participant GW as Execution Gateway
    participant CAP as Capital.com REST

    UI->>RISK: POST /api/v1/risk/evaluate
    RISK-->>UI: APPROVED (assessmentId, expiresAt)
    UI->>GW: POST /api/v1/orders (idempotencyKey)
    GW->>CAP: POST /api/v1/positions
    alt Network Timeout / Ambiguous
        GW->>GW: Mark SUBMISSION_UNKNOWN (No Auto-Retry)
    else Deal Reference Returned
        CAP-->>GW: { dealReference }
        GW->>CAP: GET /api/v1/confirms/{dealReference}
        CAP-->>GW: { dealStatus: ACCEPTED | REJECTED, dealId }
        GW->>CAP: GET /api/v1/positions (Reconcile)
    end
```
