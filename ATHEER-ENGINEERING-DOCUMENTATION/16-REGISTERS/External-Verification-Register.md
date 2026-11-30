# External Integration Verification Register

**Document ID:** ATP-EVR-001  
**Document Title:** Capital.com & External Dependency Fact Verification Register  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** VERIFIED  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Broker Integration & Governance Lead  
**Owner:** Project Owner  
**Source Baseline:** `https://open-api.capital.com/`, Stage 1 Assessment  
**Related Documents:** `ATP-BRK-001`, `ATP-BRK-CONTRACT-001`, `ATP-REG-001`  
**Dependencies:** `ATP-S1B-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Broker Integration Lead | Consolidated verification classifications for all external broker, AI, and runtime claims. |

---

## 1. Classification Key
`VERIFIED FACT` | `ENGINEERING RECOMMENDATION` | `PROPOSED DECISION` | `ASSUMPTION` | `UNVERIFIED CAPABILITY` | `OWNER DECISION REQUIRED`

## 2. Capital.com & External Capability Matrix

| Ext ID | External Capability / Constraint | Official Source | Verification Status | Engineering Impact on ATHEER |
|---|---|---|---|---|
| `EXT-01` | Demo REST `https://demo-api-capital.backend-capital.com` & Live REST `https://api-capital.backend-capital.com` | `open-api.capital.com` | `VERIFIED FACT` | Strict host isolation (`ADR-006`). |
| `EXT-02` | WebSocket `wss://api-streaming-capital.backend-capital.com/connect` | `open-api.capital.com` | `VERIFIED FACT` | Streaming quotes capped at `40` Epics. |
| `EXT-03` | RSA-PKCS1 encrypted login via `/api/v1/session/encryptionKey` -> `POST /api/v1/session` returning `CST` & `X-SECURITY-TOKEN` | `open-api.capital.com` | `VERIFIED FACT` | Implemented in `capitalAdapter.ts`; 10m idle timeout mitigated by 8m `/ping`. |
| `EXT-04` | General REST limit `10 req/s`; Session creation `1 req/s`; Order creation `1 per 0.1s`; Demo creations `1,000/hr`; Historical candles `<= 1,000/req` | `open-api.capital.com` | `VERIFIED FACT` | Enforced via sliding-window limiter, `120ms` queue, and hourly counter. |
| `EXT-05` | Mandatory `GET /api/v1/confirms/{dealReference}` to confirm `ACCEPTED`/`REJECTED` & retrieve `dealId` | `open-api.capital.com` | `VERIFIED FACT` | Implemented in `executionGateway.ts`. |
| `EXT-06` | Read-only Capital.com API key mode | `open-api.capital.com` | `UNVERIFIED CAPABILITY` (Not offered; keys hold trade perms) | Strictly isolated on server; never exposed to browser (`RSK-01`). |
| `EXT-07` | Full Level 2 order book depth via Capital.com WebSocket | `open-api.capital.com` | `UNVERIFIED CAPABILITY` (Only Top-of-Book `bid`/`ofr` documented) | Strategies rely on Top-of-Book spread and OHLC candles only. |
| `EXT-08` | Native server-side `Idempotency-Key` header on `POST /api/v1/positions` | `open-api.capital.com` | `UNVERIFIED CAPABILITY` | Timeout transitions to `SUBMISSION_UNKNOWN` without blind retry (`ADR-013`). |
| `EXT-09` | Live Demo End-to-End Order Execution with Owner Credentials | Owner Demo Account | `OWNER DECISION REQUIRED` (`ASM-02` / Gate G8) | Code ready; live credential test pending owner credentials. |
| `EXT-10` | `@google/genai` server-side structured `responseSchema` with `gemini-4-hydrogen` | Google GenAI SDK | `VERIFIED FACT` | Advisory-only analysis (`advisoryOnly = true`). |
