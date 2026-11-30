# Capital.com Broker Integration Specification

**Document ID:** ATP-BRK-001  
**Document Title:** Capital.com REST & WebSocket Integration Specification (All 23 Areas)  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (Core Operations `IMPLEMENTED` in `src/server/capitalAdapter.ts`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Broker Integration Architect  
**Owner:** Project Owner  
**Source Baseline:** Official Capital.com API Docs (`https://open-api.capital.com/`), Stage 1 `ATP-BRK-001` v1.0.0  
**Related Documents:** `ATP-BRK-CONTRACT-001`, `ATP-BRK-RECON-001`, `ATP-MD-001`, `ATP-EXEC-001`, `ATP-EVR-001`  
**Dependencies:** `ATP-SAD-001`, `ATP-SRS-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 1.0.0 | 2026-11-30 | Broker Integration Architect | Initial endpoints, limits, and confirmation sequence diagram. |
| 2.0.0 | 2026-11-30 | Broker Integration Architect | Added all 23 integration areas, verification classifications, auth sequence, unknown outcome rules, and explicit capability exclusions. |

---

## 1. Authoritative Source & Verification Classification

Primary Reference: `https://open-api.capital.com/` (Inspected baseline captured in `ATP-EVR-001`).

| Capability Area | Classification | Official Capital.com Endpoint / Mechanism | ATHEER Handling & Status |
|---|---|---|---|
| 1. Demo Host | `VERIFIED FACT` | `https://demo-api-capital.backend-capital.com` | Default isolated host (`IMPLEMENTED`) |
| 2. Live Host | `VERIFIED FACT` | `https://api-capital.backend-capital.com` | Owner-gated host (`IMPLEMENTED`) |
| 3. WebSocket Host | `VERIFIED FACT` | `wss://api-streaming-capital.backend-capital.com/connect` | Live tick subscription (`IMPLEMENTED`) |
| 4. RSA Encryption Key | `VERIFIED FACT` | `GET /api/v1/session/encryptionKey` (`X-CAP-API-KEY`) | Returns SPKI DER key + `timeStamp` (`IMPLEMENTED`) |
| 5. Session Auth | `VERIFIED FACT` | `POST /api/v1/session` (`encryptedPassword: true`) | Extracts `CST` + `X-SECURITY-TOKEN` headers (`IMPLEMENTED`) |
| 6. Session Keepalive | `VERIFIED FACT` | `GET /api/v1/ping` (10-min expiry) | Automated 8-minute REST + WS ping (`IMPLEMENTED`) |
| 7. Account Discovery | `VERIFIED FACT` | `GET /api/v1/accounts` | Syncs balance, available, profitLoss, currency (`IMPLEMENTED`) |
| 8. Account Switching | `VERIFIED FACT` | `PUT /api/v1/session` (`{ accountId }`) | Switches active account & forces WS reconnect (`IMPLEMENTED`) |
| 9. Market Search & Spec | `VERIFIED FACT` | `GET /api/v1/markets?searchTerm=...`, `/markets/{epic}` | Dynamic discovery (`IMPLEMENTED`) |
| 10. Historical OHLC | `VERIFIED FACT` | `GET /api/v1/prices/{epic}?resolution=...&max<=1000` | Max 1,000 bars/req (`IMPLEMENTED`) |
| 11. WS Quote Stream | `VERIFIED FACT` | `destination: "marketData.subscribe"` (max 40 Epics) | Hard 40-Epic cap enforced (`IMPLEMENTED`) |
| 12. Position Create | `VERIFIED FACT` | `POST /api/v1/positions` (Market CFD) | Queued `>= 120ms`, returns `{ dealReference }` (`IMPLEMENTED`) |
| 13. Working Order Create | `VERIFIED FACT` | `POST /api/v1/workingorders` (LIMIT / STOP) | Queued `>= 120ms`, returns `{ dealReference }` (`IMPLEMENTED`) |
| 14. Deal Confirmation | `VERIFIED FACT` | `GET /api/v1/confirms/{dealReference}` | Mandatory post-submit fill/reject check (`IMPLEMENTED`) |
| 15. Position Modify | `VERIFIED FACT` | `PUT /api/v1/positions/{dealId}` (`stopLevel`, `profitLevel`) | Protective SL/TP updates (`IMPLEMENTED`) |
| 16. Position Close | `VERIFIED FACT` | `DELETE /api/v1/positions/{dealId}` | Queued `>= 120ms`, followed by reconcile (`IMPLEMENTED`) |
| 17. Positions & Working Orders | `VERIFIED FACT` | `GET /api/v1/positions`, `GET /api/v1/workingorders` | Used by reconciliation & L3 E-Stop (`IMPLEMENTED` / `SPECIFIED`) |
| 18. Working Order Cancel/Edit | `VERIFIED FACT` | `DELETE /api/v1/workingorders/{dealId}` / `PUT` | `SPECIFIED` for OMS cancellation & Level 3 E-Stop |
| 19. Rate Limits | `VERIFIED FACT` | `10 req/s` REST; `1 req/s` `POST /session`; `1 order / 0.1s`; `1,000 Demo orders/hr` | Sliding-window + `120ms` queue + hourly counter (`IMPLEMENTED`) |
| 20. Read-Only API Keys | `UNVERIFIED / UNSUPPORTED` | Capital.com single API key carries trading privileges | Mitigated by server-only key vault & owner auth |
| 21. Full Level 2 Depth | `UNVERIFIED / UNSUPPORTED` | Only Top-of-Book `bid` / `ofr` documented in WS quotes | ATHEER assumes Top-of-Book spread only; no L2 DOM |
| 22. Server-to-Server Order Idempotency Header | `UNVERIFIED / UNSUPPORTED` | No native `Idempotency-Key` header documented on `POST /positions` | Mitigated by `SUBMISSION_UNKNOWN` + reconciliation (`ADR-013`) |
| 23. Server Time | `VERIFIED FACT` | `GET /api/v1/time` | Exposed via `POST /api/v1/broker/time` (`IMPLEMENTED`) |

---

## 2. Broker Authentication Sequence Diagram

```mermaid
sequenceDiagram
    participant GW as ATHEER Broker Adapter
    participant MEM as Server Memory Vault
    participant CAP as Capital.com REST
    participant WS as Capital.com WebSocket

    GW->>MEM: Load Demo/Live API Key + Identifier + Password
    GW->>CAP: GET /api/v1/session/encryptionKey (X-CAP-API-KEY)
    CAP-->>GW: { encryptionKey (DER SPKI), timeStamp }
    GW->>GW: RSA-PKCS1 Encrypt base64(password|timeStamp)
    GW->>CAP: POST /api/v1/session (encryptedPassword: true)
    CAP-->>GW: 200 OK + Headers [CST, X-SECURITY-TOKEN]
    GW->>MEM: Store CST & X-SECURITY-TOKEN (RAM Only)
    GW->>CAP: GET /api/v1/accounts
    CAP-->>GW: Account balances, available margin, currency
    GW->>WS: Connect wss://api-streaming-capital.backend-capital.com/connect
    GW->>WS: marketData.subscribe (<= 40 Epics + CST + X-SECURITY-TOKEN)
    loop Every 8 Minutes
        GW->>CAP: GET /api/v1/ping
        GW->>WS: destination: ping
    end
```

## 3. Mandatory Order Confirmation & Unknown Outcome Recovery

```mermaid
sequenceDiagram
    participant GW as Execution Gateway
    participant CAP as Capital.com REST
    participant DB as Ledger DB

    GW->>DB: INSERT orders (status = SUBMISSION_PENDING)
    GW->>CAP: POST /api/v1/positions (via >=120ms queue)
    alt Timeout / Socket Reset / 5xx Ambiguous
        GW->>DB: UPDATE status = SUBMISSION_UNKNOWN (NO AUTO-RETRY)
        GW->>CAP: Reconcile GET /api/v1/positions & /workingorders
        alt Matching Deal Found
            GW->>DB: UPDATE status = FILLED / ACCEPTED
        else Confirmed Absent After Grace Window
            GW->>DB: UPDATE status = MANUAL_REVIEW (Operator Alert)
        end
    else dealReference Returned
        CAP-->>GW: { dealReference }
        GW->>DB: UPDATE status = SUBMITTED
        GW->>CAP: GET /api/v1/confirms/{dealReference}
        alt dealStatus == ACCEPTED
            GW->>DB: UPDATE status = FILLED / ACCEPTED + dealId
            GW->>CAP: GET /api/v1/positions (Reconcile)
        else dealStatus == REJECTED
            GW->>DB: UPDATE status = REJECTED + reason
        end
    end
```
