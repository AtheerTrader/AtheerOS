# Structured Threat Model (`TH-001` to `TH-012`)

**Document ID:** ATP-TM-001  
**Document Title:** ATHEER Trading Pro Threat Model & Mitigation Verification Matrix  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Cybersecurity Architect  
**Owner:** Project Owner  
**Source Baseline:** `ATP-SEC-001`, `Security-and-Threat-Model.md`  
**Related Documents:** `ATP-SEC-001`, `ATP-TST-002`  
**Dependencies:** `ATP-SEC-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Cybersecurity Architect | Formalized 12-threat STRIDE matrix covering execution bypass, replay, environment confusion, credential theft, and injection. |

---

## 1. Threat Register & Verification Matrix

| Threat ID | Threat Scenario | Affected Assets | Attack Surface | Likelihood | Impact | Mitigation | Residual Risk | Verification Method |
|---|---|---|---|---|---|---|---|---|
| `TH-001` | Unauthorized order submission bypassing Risk Engine | Capital, Positions | Internal routes / compromised UI | Medium | **CRITICAL** | `executeApprovedOrder()` requires valid unexpired `APPROVED` row in `risk_assessments` bound to `tradingIntentId`. | Low | `TC-ORD-007` |
| `TH-002` | Capital.com API key / `CST` exfiltration via browser | Broker Account | Client JS / DevTools / XSS | Medium | **CRITICAL** | Secrets never leave server RAM / `process.env`; DB stores masked ID only. | Very Low | `TC-SEC-003` |
| `TH-003` | Demo/Live environment confusion causing unintended real-money trade | Live Capital | UI environment switch / API call | Medium | **CRITICAL** | Live disabled by default (`allow_live_execution=0`); requires `AUTHORIZE LIVE CAPITAL` phrase + session disconnect on switch. | Low | `TC-RSK-010`, `TC-SEC-004` |
| `TH-004` | Duplicate order execution via network replay or timeout retry | Capital, Margin | `POST /api/v1/orders` | High | **CRITICAL** | `UNIQUE(client_order_id)` idempotency + `SUBMISSION_UNKNOWN` non-retry rule (`ADR-013`). | Very Low | `TC-ORD-002`, `TC-ORD-005` |
| `TH-005` | Stale/manipulated quote triggering mispriced entry | Capital | WS feed / disconnect | Medium | **HIGH** | Server `maxDataAgeMs` fail-closed check + `ask>=bid` validation. | Low | `TC-RSK-005` |
| `TH-006` | Unbounded AI prompt output triggering dangerous trade | Capital | Gemini LLM output | Medium | **HIGH** | Strict `responseSchema`, `advisoryOnly=true`, zero execution imports in `aiService.ts`. | Very Low | `TC-AI-001`, `TC-AI-002` |
| `TH-007` | Owner Bearer token theft via XSS | Owner Session | Browser DOM / SVG | Low | **HIGH** | Token held in React RAM only; Mermaid parsed via `DOMParser` (zero `dangerouslySetInnerHTML`). | Very Low | `TC-SEC-007` |
| `TH-008` | Brute-force owner passcode guessing | Owner Auth | `POST /api/v1/auth/login` | Medium | **HIGH** | `scrypt` slow KDF + audit logging (`IMPLEMENTED`); IP lockout `5/15m` (`SPECIFIED` `SEC-001`). | Low | `TC-SEC-005` |
| `TH-009` | SQL Injection via market/strategy/order inputs | SQLite / PG DB | REST inputs | Low | **HIGH** | Zod validation + 100% bound `?` SQL parameters. | Very Low | `TC-SEC-006` |
| `TH-010` | Path traversal reading server source or `.env` | Host Filesystem | `GET /api/v1/docs/file` | Low | **HIGH** | `path.resolve` strictly confined to `DOCS_ROOT + path.sep`. | Very Low | `TC-SEC-006` |
| `TH-011` | Runaway strategy loop exhausting Demo/Live rate limits | Broker Session | `COMP-ORCH` loop | Medium | **MEDIUM** | Closed-bar deduplication + `120ms` queue + `10 RPS` limiter + Emergency Stop L1. | Low | `TC-INT-006` |
| `TH-012` | Audit log tampering concealing unauthorized activity | Governance Trail | DB / API | Low | **HIGH** | Zero `UPDATE`/`DELETE` endpoints on `audit_events`; PG role permissions restrict to `INSERT`/`SELECT`. | Very Low | `TC-AUD-001` |
