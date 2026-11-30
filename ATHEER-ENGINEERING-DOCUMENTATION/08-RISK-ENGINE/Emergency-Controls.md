# Emergency Controls & Live Capital Authorization Protocol

**Document ID:** ATP-RSK-EMG-001  
**Document Title:** 5-Level Emergency Stop Hierarchy & Live Capital Owner Gate (`ATP-LIVE-001`)  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (Levels 0/1/2/4 & Live Gate `IMPLEMENTED`; Level 3 Working-Order Cancel `SPECIFIED`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Financial Risk Systems Architect  
**Owner:** Project Owner  
**Source Baseline:** `src/server/executionGateway.ts`, `server.ts`, `ATP-LIVE-001`  
**Related Documents:** `ATP-RSK-001`, `ATP-ERR-001`, `ATP-UI-001`  
**Dependencies:** `ATP-RSK-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Financial Risk Systems Architect | Formalized Emergency Stop Sequence Mermaid diagram, level actions, and owner-reserved Live Capital authorization rules. |

---

## 1. Emergency Stop Sequence Diagram

```mermaid
sequenceDiagram
    participant OWNER as Owner (Top Bar / Risk Center)
    participant API as POST /api/v1/risk/emergency-stop
    participant DB as risk_policies & strategies
    participant GW as Execution Gateway / Broker Adapter
    participant CAP as Capital.com REST

    OWNER->>API: Trigger Emergency Stop (level 1..5, reason)
    API->>DB: UPDATE risk_policies SET emergency_stop_level = level
    opt level >= 1
        API->>DB: UPDATE strategies SET enabled = 0 (Pause Auto Strategies)
    end
    opt level >= 3 & Connected
        GW->>CAP: GET /workingorders -> DELETE /workingorders/{dealId}
    end
    opt level >= 4 & Connected
        GW->>CAP: GET /positions -> loop DELETE /positions/{dealId} (120ms queue)
    end
    API->>DB: INSERT audit_events (EMERGENCY_STOP_ACTIVATED)
    API-->>OWNER: { level, actionsExecuted, policy }
```

## 2. Emergency Stop Levels (0–5)

| Level | Operational Effect | Reset Authority |
|---|---|---|
| `0` | Nominal trading allowed per `RiskPolicy` | Default |
| `1` | Pauses all automated strategy intents (`strategies.enabled = 0`); manual orders still permitted | Owner action |
| `2` | Blocks **all** new manual and automated orders inside Risk Engine & Execution Gateway (`403`) | Owner action |
| `3` | Level 2 + cancels all pending Capital.com working orders (`DELETE /workingorders/{dealId}`) (`SPECIFIED`) | Owner action |
| `4` | Level 3 + sequentially closes all open Capital.com positions (`DELETE /positions/{dealId}`) (`IMPLEMENTED` loop) | Owner action + reconcile |
| `5` | Full emergency lockdown disconnecting automated loops & requiring explicit owner Risk Center reset | Explicit Owner Reset |

## 3. Owner Live Trading Authorization Gate (`ATP-LIVE-001`)

Live real-money trading (`https://api-capital.backend-capital.com`) is **hard-disabled by default** (`allow_live_execution = 0`, `live_authorized_by_owner = 0`). Enabling requires:
1. Successful completion of Gate G8 (End-to-End Demo Trading Verification).
2. Owner-defined capital & risk limits approved (`OD-02`).
3. Explicit POST to `/api/v1/risk/authorize-live` containing exact phrase `"AUTHORIZE LIVE CAPITAL"`.
4. Valid Live Capital.com server-side credentials.
