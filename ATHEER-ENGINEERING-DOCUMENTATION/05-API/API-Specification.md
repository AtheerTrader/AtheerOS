# API Contract Specification (REST & Communication Governance)

**Document ID:** ATP-API-001  
**Document Title:** Internal REST API & Communication Engineering Specification  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (`API-001..023,025,026` IMPLEMENTED in `server.ts`; `API-024,027` SPECIFIED)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** API Architect  
**Owner:** Project Owner  
**Source Baseline:** `server.ts`, Stage 1 `ATP-API-001` v1.0.0  
**Related Documents:** `ATP-OAS-001`, `ATP-ERRC-001`, `ATP-WS-001`, `ATP-SEC-001`  
**Dependencies:** `ATP-SRS-001`, `ATP-DBD-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 1.0.0 | 2026-11-30 | API Architect | Stage 1 endpoint summary table. |
| 2.0.0 | 2026-11-30 | API Architect | Full `API-001..027` specifications covering auth, headers, schemas, idempotency, rate limits, audit hooks, pagination, and correlation rules. |

---

## 1. Cross-Cutting API Engineering Standards

1. **Versioning**: All internal endpoints are prefixed `/api/v1/`. Breaking contract changes require `/api/v2/`.
2. **Authentication**: Public routes are strictly `GET /system/health`, `GET /auth/status`, `POST /auth/claim`, and `POST /auth/login`. Every other `/api/v1/*` route enforces `Authorization: Bearer <HMAC-SHA256-token>` via `requireOwnerAuth`.
3. **Request Validation**: Express JSON limit `1mb`; all inputs parsed via strict `zod` schemas (`400 VALIDATION_ERROR` on mismatch).
4. **Correlation & Tracing**: Target middleware binds `X-Correlation-Id` (UUID v4) onto request context and propagates to `audit_events.correlation_id`.
5. **Pagination / Filtering / Sorting (List Endpoints & Target Extensions)**: Standard query params `?limit=50&offset=0&environment=DEMO|LIVE&sort=desc`.
6. **Timeout & Retry Policy**: Browser requests use `15s` client timeout (`30s` for AI/Backtests). **Never automatically retry** `POST /api/v1/orders` without reusing the exact `idempotencyKey` (`client_order_id`).
7. **Distinction Rule**: Every endpoint below is an **internal ATHEER backend contract** proxying/isolating Capital.com REST APIs (`ATP-BRK-001`).

---

## 2. Complete Endpoint Catalog (`API-001` to `API-027`)

| API ID | Method & Path | Auth | Idempotency | Rate Limit | Audit Event | Req Mapping | Status |
|---|---|---|---|---|---|---|---|
| `API-001` | `GET /api/v1/system/health` | Public | Safe | 60 req/m | None | `OPS-REQ-002` | `IMPLEMENTED` |
| `API-002` | `GET /api/v1/auth/status` | Public | Safe | 30 req/m | None | `FR-001` | `IMPLEMENTED` |
| `API-003` | `POST /api/v1/auth/claim` | Public (Bootstrap) | One-time `409` | 5 req/15m (`SPEC`) | `OWNER_CLAIMED` (`SPEC`) | `FR-001` | `IMPLEMENTED` |
| `API-004` | `POST /api/v1/auth/login` | Public (Passcode) | Safe | 5 fail/15m (`SEC-001`) | `OWNER_LOGIN_*` | `FR-001` | `IMPLEMENTED` |
| `API-005` | `GET /api/v1/state` | Bearer Owner | Safe | 30 req/m | None | `FR-005,016` | `IMPLEMENTED` |
| `API-006` | `POST /api/v1/broker/environment` | Bearer Owner | Idempotent state set | 10 req/m | `ENVIRONMENT_SWITCHED` | `FR-003` | `IMPLEMENTED` |
| `API-007` | `POST /api/v1/broker/connect` | Bearer Owner | Safe reconnect | 5 req/m | `BROKER_CONNECTED` / `FAILED` | `FR-002,003` | `IMPLEMENTED` |
| `API-008` | `POST /api/v1/broker/disconnect` | Bearer Owner | Idempotent | 10 req/m | None (`SPEC`: `DISCONNECTED`) | `FR-002` | `IMPLEMENTED` |
| `API-009` | `POST /api/v1/broker/time` | Bearer Owner | Safe | 10 req/m | None | `FR-024` | `IMPLEMENTED` |
| `API-010` | `POST /api/v1/broker/switch-account` | Bearer Owner | Idempotent | 10 req/m | None (`SPEC`: `ACCOUNT_SWITCHED`) | `FR-005` | `IMPLEMENTED` |
| `API-011` | `GET /api/v1/markets/search` | Bearer Owner | Safe | Broker 10 RPS | None | `FR-006` | `IMPLEMENTED` |
| `API-012` | `POST /api/v1/instruments/subscribe` | Bearer Owner | Idempotent | 20 req/m | None | `FR-006` | `IMPLEMENTED` |
| `API-013` | `GET /api/v1/market-data/candles` | Bearer Owner | Safe | Broker 10 RPS | None | `FR-007` | `IMPLEMENTED` |
| `API-014` | `POST /api/v1/risk/evaluate` | Bearer Owner | Creates new `intent`+`assessment` | 60 req/m | `RISK_ASSESSMENT_*` | `FR-008` | `IMPLEMENTED` |
| `API-015` | `POST /api/v1/risk/emergency-stop` | Bearer Owner | Idempotent state escalation | Unthrottled | `EMERGENCY_STOP_ACTIVATED` | `FR-013` | `IMPLEMENTED` |
| `API-015B` | `PUT /api/v1/risk/policy` | Bearer Owner | Idempotent | 10 req/m | `RISK_POLICY_UPDATED` | `FR-008` | `IMPLEMENTED` |
| `API-016` | `POST /api/v1/risk/authorize-live` | Bearer Owner + Phrase | Idempotent | 5 req/15m | `LIVE_TRADING_*` | `FR-003` | `IMPLEMENTED` |
| `API-017` | `POST /api/v1/orders` | Bearer Owner | **Strict `idempotencyKey` (UUID)** | Broker `>=120ms` queue | `ORDER_*` | `FR-009,010,011` | `IMPLEMENTED` |
| `API-018` | `POST /api/v1/positions/:dealId/modify` | Bearer Owner | Idempotent target SL/TP | Broker 10 RPS | Audit on reconcile | `FR-017` | `IMPLEMENTED` |
| `API-019` | `POST /api/v1/positions/:dealId/close` | Bearer Owner | Guarded by queue | Broker `>=120ms` queue | `POSITION_CLOSE_REQUESTED` | `FR-017` | `IMPLEMENTED` |
| `API-020` | `POST /api/v1/reconciliation/run` | Bearer Owner | Safe idempotent sync | 10 req/m | `BROKER_POSITIONS_RECONCILED` | `FR-012,020` | `IMPLEMENTED` |
| `API-021` | `PUT /api/v1/strategies/:id` | Bearer Owner | Idempotent | 20 req/m | `STRATEGY_UPDATED` | `FR-014` | `IMPLEMENTED` |
| `API-022` | `POST /api/v1/backtests/run` | Bearer Owner | Deterministic pure compute | 10 req/m | None | `FR-014` | `IMPLEMENTED` |
| `API-023` | `POST /api/v1/ai/analyze` | Bearer Owner | Creates new `ai_analyses` | 10 req/m | None (`SPEC`: `AI_ANALYZED`) | `FR-015` | `IMPLEMENTED` |
| `API-024` | `GET /api/v1/notifications`, `POST /api/v1/notifications/:id/read` | Bearer Owner | Idempotent read mark | 30 req/m | None | `FR-021` | `SPECIFIED` |
| `API-025` | `GET /api/v1/docs/tree`, `GET /api/v1/docs/file` | Bearer Owner | Safe | 60 req/m | None | `FR-022` | `IMPLEMENTED` |
| `API-026` | `GET /api/v1/docs/download-zip` | Bearer Owner | Safe | 5 req/m | None | `FR-022` | `IMPLEMENTED` |
| `API-027` | `GET /api/v1/reports/performance` | Bearer Owner | Safe | 20 req/m | None | `FR-023` | `SPECIFIED` |

---

## 3. Detailed High-Criticality Payload Contracts

### 3.1 `API-014` — `POST /api/v1/risk/evaluate`
- **Request Headers**: `Authorization: Bearer <token>`, `Content-Type: application/json`
- **Request Body**: `{ accountId: string, epic: string, strategyId?: string | null, source?: 'MANUAL'|'STRATEGY'|'AI_ASSISTED', side: 'BUY'|'SELL', orderType?: 'MARKET'|'LIMIT'|'STOP', requestedSize: number (>0), entryPrice?: number (>0), stopLoss: number (>0), takeProfit?: number (>0) }`
- **Response `200 OK`**: `RiskAssessmentResult` (`id`, `tradingIntentId`, `decision: 'APPROVED'|'REJECTED'`, `recommendedMaxSize`, `calculatedRiskAmount`, `calculatedRiskPct`, `rewardRiskRatio`, `projectedMarginUtilizationPct`, `checks[]`, `reasons[]`, `expiresAt`, `createdAt`).
- **Errors**: `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`.

### 3.2 `API-017` — `POST /api/v1/orders`
- **Request Headers**: `Authorization: Bearer <token>`, `Content-Type: application/json`
- **Request Body**: `{ tradingIntentId: uuid, riskAssessmentId: uuid, idempotencyKey: uuid }`
- **Idempotency**: Lookup `orders WHERE client_order_id = idempotencyKey`. If found, returns cached `{ orderId, status, brokerDealReference, brokerDealId, rejectionReason }` immediately with zero Capital.com calls.
- **Response `200 OK`**: `{ orderId, status: 'FILLED'|'ACCEPTED'|'REJECTED'|'SUBMISSION_UNKNOWN'|'RECONCILING', brokerDealReference, brokerDealId, rejectionReason }`.
- **Errors**: `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 EXECUTION_BLOCKED` (missing/expired/rejected assessment, Emergency Stop >= 2, Live unauthorized).

### 3.3 `API-015` & `API-016` — Safety & Live Authorization
- `POST /api/v1/risk/emergency-stop`: `{ level: 0..5, reason: string (1..240) }` -> `{ level, actionsExecuted, policy }`.
- `POST /api/v1/risk/authorize-live`: `{ authorize: boolean, confirmationPhrase?: string }`. If `authorize === true`, `confirmationPhrase` must equal `"AUTHORIZE LIVE CAPITAL"`, else `400 CONFIRMATION_REQUIRED`.
