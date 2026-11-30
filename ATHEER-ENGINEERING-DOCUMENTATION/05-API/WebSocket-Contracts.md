# WebSocket & Streaming Contracts Specification

**Document ID:** ATP-WS-001  
**Document Title:** Internal WebSocket Stream (`/ws/stream`) & Event Contracts  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (`snapshot` & `quote` frames `IMPLEMENTED`; `notification`/`order_update` `SPECIFIED`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** API Architect  
**Owner:** Project Owner  
**Source Baseline:** `server.ts`, `src/App.tsx`, `ATP-API-001`  
**Related Documents:** `ATP-API-001`, `05-API/Event-Schemas/trading-events.schema.json`  
**Dependencies:** `ATP-SAD-001`, `ATP-AUTH`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | API Architect | Documented `/ws/stream` handshake, close codes, frame schemas, sequencing, stale detection, reconnection, and backpressure. |

---

## 1. Connection & Authentication Contract

- **Endpoint**: `wss://<host>/ws/stream?token=<HMAC-SHA256-Bearer-Token>`
- **Handshake Verification**: `server.ts` calls `verifySessionToken(token)` on upgrade connection.
  - Invalid/expired token immediately closes socket with WebSocket close code **`4001`** (`Unauthorized`).
- **Initial Snapshot**: Upon valid connection, server pushes `{ "type": "snapshot", "quotes": MarketQuote[], "diagnostics": BrokerDiagnostics }`.

## 2. Outbound Server-to-Client Frame Schemas

| Frame `type` | Trigger | Payload Fields | Status |
|---|---|---|---|
| `snapshot` | Initial WS connect | `quotes: MarketQuote[]`, `diagnostics` | `IMPLEMENTED` |
| `quote` | Upstream Capital.com tick normalized | `quote: { epic, symbol, bid, ask, mid, spread, spreadPct, brokerTimestamp, receivedAt, source, stale }` | `IMPLEMENTED` |
| `order_update` | OMS state change | `orderId, status, epic, brokerDealReference, brokerDealId, updatedAt, seq` | `SPECIFIED` |
| `position_update` | Position open/modify/reconcile | `positionId, brokerDealId, epic, status, unrealizedPnl, stopLoss, takeProfit, seq` | `SPECIFIED` |
| `notification` | Risk rejection, E-Stop, drift alert | `id, severity, category, title, message, correlationId, createdAt` | `SPECIFIED` |
| `heartbeat` | 30s idle keepalive | `serverTimeUtc` | `SPECIFIED` |

## 3. Reliability, Ordering, Stale & Backpressure Controls

1. **Duplicate / Out-of-Order Handling**: Browser merges incoming `quote` by `epic` only when `new Date(incoming.receivedAt) >= new Date(existing.receivedAt)`.
2. **Stale Detection**: Risk Engine validates `Date.now() - receivedAt <= maxDataAgeMs` independently on server; browser additionally flags quotes stale if no frame arrives within `maxDataAgeMs`.
3. **Reconnect & Resubscription**: On `/ws/stream` unexpected close, browser reconnects with exponential backoff (`1s..30s`) while polling `/api/v1/state` every `15s` as authoritative state backup. Upstream Capital.com WS reconnect automatically re-emits `marketData.subscribe` for up to 40 persisted `instruments WHERE subscribed = 1`.
4. **Backpressure**: Server checks `socket.readyState === WebSocket.OPEN` and drops older non-critical quote ticks per `epic` if `socket.bufferedAmount > 65536` bytes (`SPECIFIED` guard), ensuring `order_update` and `notification` frames remain unblocked.
