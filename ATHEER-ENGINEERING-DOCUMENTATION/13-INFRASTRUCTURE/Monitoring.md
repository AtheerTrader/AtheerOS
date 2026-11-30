# Monitoring, Logging, Metrics & Alerting Specification

**Document ID:** ATP-MON-001  
**Document Title:** Observability, Health Checks, Metrics & Alert Thresholds  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (`/api/v1/system/health` & `audit_events` `IMPLEMENTED`; Metrics/Alerts `SPECIFIED`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Infrastructure & SRE Lead  
**Owner:** Project Owner  
**Source Baseline:** `server.ts`, `ATP-OPS-001`  
**Related Documents:** `ATP-OPS-001`, `ATP-BKP-001`, `ATP-ERRC-001`  
**Dependencies:** `ATP-OPS-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | SRE Lead | Defined structured logging policy, RED/trading metrics, health probe contract, and alert thresholds. |

---

## 1. Logging & Tracing Policy (`OPS-REQ-001`)

- Format: Single-line structured JSON (`timestampUtc`, `level`, `correlationId`, `component`, `event`, `environment`, `latencyMs`).
- **Redaction Rule**: Never log `Authorization` headers, `CST`, `X-SECURITY-TOKEN`, `apiKey`, `password`, or `GEMINI_API_KEY`.

## 2. Critical Trading & System Metrics

| Metric | Target / Nominal | Alert Trigger |
|---|---|---|
| `atheer_risk_eval_latency_ms` (p95) | `< 50 ms` | `> 150 ms` for 5 min |
| `atheer_broker_ws_connected` | `1` when session active | `0` for `> 30 s` -> Warning notification |
| `atheer_quote_staleness_ms` | `< 5,000 ms` | `> maxDataAgeMs` (`15,000 ms`) -> Fail-closed + Alert |
| `atheer_orders_submission_unknown_total` | `0` | Any increment (`>= 1`) -> **CRITICAL Alert** |
| `atheer_reconciliation_drift_total` | `0` | Any unresolved `MANUAL_REVIEW` -> **CRITICAL Alert** |
| `atheer_capital_rest_429_total` | `0` | Any increment -> Backoff + Warning |

## 3. Health & Readiness Endpoint (`GET /api/v1/system/health`)
Returns `{ status: "OK", service: "ATHEER Trading Pro", environment: "DEMO" | "LIVE", timestamp }`; HTTP `503` if database probe fails (`SPECIFIED` PG extension).
