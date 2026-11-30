# Standardized Error Contracts Specification

**Document ID:** ATP-ERRC-001  
**Document Title:** API Error Envelope, Canonical Error Codes & Recovery Semantics  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (`IMPLEMENTED` core envelope in `server.ts`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** API Architect  
**Owner:** Project Owner  
**Source Baseline:** `server.ts`, `ATP-API-001`  
**Related Documents:** `ATP-API-001`, `ATP-OAS-001`, `ATP-BRK-001`  
**Dependencies:** `ATP-API-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | API Architect | Standardized HTTP error envelope, canonical error code dictionary, and client retryability rules. |

---

## 1. Standard Error Envelope

Every `4xx` / `5xx` REST response returns JSON conforming to:

```json
{
  "error": "EXECUTION_BLOCKED",
  "message": "Risk assessment expired. Re-evaluate risk before submission.",
  "correlationId": "optional-uuid-v4"
}
```

## 2. Canonical Error Code Matrix

| Error Code | HTTP Status | Retryable? | Root Cause & Required Caller Action |
|---|---|---|---|
| `VALIDATION_ERROR` | `400` | No | Zod schema failure; fix input fields before resubmission. |
| `CONFIRMATION_REQUIRED` | `400` | No | Missing exact phrase `"AUTHORIZE LIVE CAPITAL"`. |
| `SUBSCRIPTION_LIMIT_REACHED` | `400` | No | Capital.com 40-Epic WS cap reached; unsubscribe an unused Epic first. |
| `BROKER_DISCONNECTED` | `400` | After connect | Connect Capital.com session before reconciliation/historical fetch. |
| `NO_MARKET_DATA` | `400` | After connect / flag | No live market data and benchmark fallback not opted in. |
| `UNAUTHORIZED` | `401` | Re-login | Missing, malformed, or expired Bearer token. |
| `INVALID_CREDENTIALS` | `401` | No | Owner passcode mismatch. |
| `LIVE_NOT_AUTHORIZED` | `403` | No | Live trading disabled until owner Gate G10 authorization. |
| `EXECUTION_BLOCKED` | `403` | Re-evaluate risk | Expired/rejected/missing Risk Assessment or Emergency Stop >= 2. |
| `EMERGENCY_STOP_ACTIVE` | `403` | After owner reset | Strategy enable blocked while Emergency Stop >= 1. |
| `NOT_FOUND` / `DOC_NOT_FOUND` | `404` | No | Unknown strategy ID or invalid/traversal document path. |
| `ALREADY_CLAIMED` | `409` | No | Owner passcode already configured; use `/auth/login`. |
| `RATE_LIMITED` | `429` | Backoff | Auth or Capital.com rate limit exceeded. |
| `BROKER_CONNECTION_FAILED` | `502` | Check creds | Capital.com `/session` handshake failed. |
| `HISTORICAL_DATA_FAILED` | `502` | Backoff | Capital.com `/prices` request failed. |
| `AI_ANALYSIS_FAILED` | `502` | Optional retry | Server Gemini API call unavailable or timed out. |
| `RECONCILIATION_FAILED` | `502` | Retry safe | Capital.com `/positions` or `/accounts` sync failed. |
