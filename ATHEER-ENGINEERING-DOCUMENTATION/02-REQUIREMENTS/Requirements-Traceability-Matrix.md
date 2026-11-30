# Requirements Traceability Matrix (RTM)

**Document ID:** ATP-RTM-001  
**Document Title:** Master Requirements Traceability Matrix  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** VERIFIED (Spec-to-Contract Traceability)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Engineering Governance Lead  
**Owner:** Project Owner  
**Source Baseline:** `ATP-PRD-001`, `ATP-SRS-FR-001`, `ATP-SRS-NFR-001`  
**Related Documents:** `ATP-SAD-001`, `ATP-DBD-001`, `ATP-API-001`, `ATP-TST-002`, `ATP-XCM-001`  
**Dependencies:** `ATP-SRS-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Engineering Governance Lead | Full bi-directional matrix mapping `PO-*` -> Requirement -> Subsystem -> DB -> API -> Security -> Test Case -> Status. |

---

## 1. End-to-End Traceability Matrix

| Req ID | Requirement Summary | Priority | Source | Component | Spec Doc | DB Impact | API Impact | Security Impact | Test ID | Acceptance Criteria | Status |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `FR-001` | Owner auth & HMAC Bearer session | CRITICAL | `PO-009` | `COMP-AUTH` | `ATP-SRS-FR-001` | `owner_auth` | `API-002..004` | `scrypt` + RAM token | `TC-SEC-001,002` | Unauth returns 401; valid login returns Bearer | `IMPLEMENTED` |
| `FR-002` | Capital.com Demo RSA + WS connect | CRITICAL | `PO-001` | `COMP-BROKER` | `ATP-BRK-001` | `broker_connections`, `trading_accounts` | `API-007` | Secrets in RAM only | `TC-INT-001,002` | Demo CST + WS quote stream active | `IMPLEMENTED` |
| `FR-003` | Demo/Live isolation & owner gate | CRITICAL | `PO-001` | `COMP-BROKER`, `COMP-RISK` | `ATP-RSK-001` | `risk_policies`, `system_settings` | `API-006,007,016` | Default LIVE blocked | `TC-RSK-010`, `TC-SEC-004` | 403 until `AUTHORIZE LIVE CAPITAL` | `IMPLEMENTED` |
| `FR-004` | Server-only broker secret isolation | CRITICAL | `PO-001` | `COMP-BROKER`, `COMP-AI` | `ATP-SEC-001` | `identifier_masked` | All APIs | Zero client secrets | `TC-SEC-003` | Zero secrets in bundle/HTTP/logs | `IMPLEMENTED` |
| `FR-005` | Account sync & active switching | CRITICAL | `PO-007` | `COMP-BROKER` | `ATP-BRK-001` | `trading_accounts` | `API-010` | Env-scoped account IDs | `TC-INT-003` | Equity/margin accurate & WS reconnects | `IMPLEMENTED` |
| `FR-006` | Instrument discovery & 40-Epic cap | CRITICAL | `PO-002` | `COMP-MD`, `COMP-BROKER` | `ATP-MD-001` | `instruments` | `API-011,012` | Query encoded | `TC-MD-002`, `TC-INT-004` | 41st subscription rejected (400) | `IMPLEMENTED` |
| `FR-007` | Historical OHLC & indicators | HIGH | `PO-003` | `COMP-QUANT`, `COMP-MD` | `ATP-QNT-001` | `market_candles` (Target) | `API-013` | Explicit dataSource tag | `TC-QNT-001..005` | Matches math vectors within `1e-6` | `IMPLEMENTED` |
| `FR-008` | Fail-closed Risk Evaluation | CRITICAL | `PO-006` | `COMP-RISK` | `ATP-RSK-001` | `trading_intents`, `risk_assessments` | `API-014` | Non-bypassable gate | `TC-RSK-001..010` | Missing/stale/excessive risk -> `REJECTED` | `IMPLEMENTED` |
| `FR-009` | Unified Gateway & Idempotency | CRITICAL | `PO-005` | `COMP-EXEC`, `COMP-OMS` | `ATP-TRD-001` | `orders` (`client_order_id`) | `API-017` | Bound to valid token | `TC-ORD-001,002` | Replay returns cached order, 0 dupe POSTs | `IMPLEMENTED` |
| `FR-010` | Mandatory `/confirms/{dealRef}` check | CRITICAL | `PO-005` | `COMP-EXEC`, `COMP-BROKER` | `ATP-BRK-001` | `orders` | `API-017` | Rejects unconfirmed fills | `TC-ORD-003,004` | `ACCEPTED` -> `FILLED`, `REJECTED` -> `REJECTED` | `IMPLEMENTED` |
| `FR-011` | `SUBMISSION_UNKNOWN` timeout guard | CRITICAL | `PO-005` | `COMP-EXEC`, `COMP-RECON` | `ATP-TRD-001` | `orders` | `API-017,020` | Blocks blind auto-retry | `TC-ORD-005` | Timeout leaves `SUBMISSION_UNKNOWN` | `IMPLEMENTED` |
| `FR-012` | Position reconciliation & external close | CRITICAL | `PO-007` | `COMP-RECON`, `COMP-POS` | `ATP-BRK-RECON-001` | `positions` | `API-020` | Broker-authoritative sync | `TC-POS-001,002` | Missing broker deal marks `CLOSED` | `IMPLEMENTED` |
| `FR-013` | 5-Level Emergency Stop controls | CRITICAL | `PO-006` | `COMP-EXEC`, `COMP-RISK` | `ATP-RSK-EMG-001` | `risk_policies`, `strategies` | `API-015` | Immediate kill switch | `TC-RSK-009` | L>=1 pauses strats, L>=2 blocks orders | `IMPLEMENTED` (L3 `SPECIFIED`) |
| `FR-014` | Strategy config & backtesting | HIGH | `PO-004` | `COMP-STRAT`, `COMP-QUANT` | `ATP-STRAT-001` | `strategies` | `API-021,022` | E-stop blocks enabling | `TC-QNT-006,007` | Deterministic metrics, no look-ahead | `IMPLEMENTED` |
| `FR-015` | Advisory AI scenario analysis | HIGH | `PO-008` | `COMP-AI` | `ATP-AI-001` | `ai_analyses` | `API-023` | `advisoryOnly=true`, no secrets | `TC-AI-001,002` | Valid JSON schema, zero exec authority | `IMPLEMENTED` |
| `FR-016` | Immutable audit ledger | CRITICAL | `PO-009` | `COMP-AUDIT`, `COMP-DB` | `ATP-DBD-001` | `audit_events` | `API-005` | Append-only, zero secrets | `TC-AUD-001` | Correlated records for all critical actions | `IMPLEMENTED` |
| `FR-017` | Position SL/TP modify & close | CRITICAL | `PO-007` | `COMP-POS`, `COMP-BROKER` | `ATP-POS-001` | `positions` | `API-018,019` | Env & auth checked | `TC-POS-003,004` | Broker SL/TP updated & reconciled | `IMPLEMENTED` |
| `FR-018` | Auto Strategy Orchestrator runner | HIGH | `PO-004,005` | `COMP-ORCH` | `ATP-ORCH-001` | `trading_intents` | WS `signal` | Routes via `COMP-RISK` | `TC-STRAT-001` | Closed bar triggers deterministic intent | `SPECIFIED` |
| `FR-019` | `order_events` & `executions` log | HIGH | `PO-005,009` | `COMP-OMS`, `COMP-DB` | `ATP-OMS-001` | `order_events`, `executions` | `API-005` | Atomic tx transitions | `TC-OMS-001,002` | Illegal transitions rejected | `SPECIFIED` |
| `FR-020` | Persistent reconciliation log | HIGH | `PO-007,009` | `COMP-RECON`, `COMP-DB` | `ATP-BRK-RECON-001` | `reconciliation_records` | `API-020` | Drift detection alert | `TC-POS-002` | Drift creates record & alert | `SPECIFIED` |
| `FR-021` | Persistent notifications & WS push | MEDIUM | `PO-009` | `COMP-NOTIF`, `COMP-WSS` | `ATP-UI-001` | `notifications` | `API-024`, WS | Non-blocking dispatch | `TC-UI-005` | Critical alerts render & ack | `SPECIFIED` |
| `FR-022` | Docs viewer & ZIP export | MEDIUM | `PO-009` | `COMP-DOCS` | `ATP-SEC-001` | N/A | `API-025,026` | Path confinement | `TC-DOC-001` | Zip builds cleanly; `../` fails | `IMPLEMENTED` |
| `FR-023` | Portfolio snapshots & analytics | MEDIUM | `PO-007` | `COMP-ANALYTICS` | `ATP-DBD-001` | `portfolio_snapshots` | `API-027` | Strict Demo/Live split | `TC-ANA-001` | Zero NaN & env-isolated P&L | `SPECIFIED` |
| `FR-024` | Broker server time & skew check | MEDIUM | `PO-001` | `COMP-BROKER` | `ATP-BRK-001` | N/A | `API-009` | Owner auth proxy | `TC-INT-005` | Returns Capital.com serverTime | `IMPLEMENTED` |
| `NFR-001` | Risk latency `< 50 ms` p95 | CRITICAL | `PO-006` | `COMP-RISK` | `ATP-SRS-NFR-001` | Indexed SQLite | `API-014` | Fast fail-closed | `TC-PERF-001` | 1,000-run p95 < 50 ms | `IMPLEMENTED` |
| `NFR-002` | Zero-secret client/log isolation | CRITICAL | `ADR-010` | `COMP-API`, `COMP-BROKER` | `ATP-SEC-001` | Masked only | All | Zero client secrets | `TC-SEC-003` | Static + dynamic scan clean | `IMPLEMENTED` |
| `NFR-003` | Exact decimal financial precision | CRITICAL | `ADR-005` | `COMP-DB`, `COMP-RISK` | `ATP-DBD-001` | `TEXT`/`NUMERIC(18,8)` | JSON numbers/str | Exact floor rounding | `TC-DB-002` | Zero float drift on size/P&L | `IMPLEMENTED` |
| `NFR-004` | Capital.com 10 RPS & 120ms floor | CRITICAL | `PO-001` | `COMP-BROKER` | `ATP-BRK-001` | N/A | N/A | Prevents 429 lockout | `TC-INT-006` | 20 burst calls respect caps | `IMPLEMENTED` |
| `NFR-005` | 8-min keepalive & WS backoff | HIGH | `PO-001` | `COMP-BROKER`, `COMP-MD` | `ATP-BRK-001` | N/A | `/ws/stream` | Stale quote flag | `TC-INT-007` | Survives 12m idle + recovers WS | `IMPLEMENTED` (backoff `SPECIFIED`) |
| `NFR-006` | Fail-closed safety invariant | CRITICAL | `ADR-008` | `COMP-RISK`, `COMP-EXEC` | `ATP-RSK-001` | `risk_assessments` | `API-014,017` | Rejects degraded state | `TC-RSK-002..010` | Zero orders on degraded state | `IMPLEMENTED` |
| `SEC-001` | Brute-force login rate limiting (5 fails/15m) | HIGH | `ATP-SEC-001` | `COMP-API`, `COMP-AUTH` | `ATP-SRS-NFR-001` | `audit_events` | `API-004` | IP lockout + audit | `TC-SEC-005` | 6th invalid login returns 429 (`WP-007`) | `SPECIFIED` |
| `SEC-002` | Strict Zod input schema validation | CRITICAL | `ATP-SEC-001` | `COMP-API` | `ATP-SRS-NFR-001` | All tables | All `/api/v1/*` | Rejects malformed DTO | `TC-API-002` | Bad payload returns `400 VALIDATION_ERROR` | `IMPLEMENTED` |
| `SEC-003` | Parameterized SQL & zero SQL concatenation | CRITICAL | `ATP-SEC-001` | `COMP-DB` | `ATP-SRS-NFR-001` | All tables | All `/api/v1/*` | Bound `?`/`$1` params | `TC-SEC-006` | SQLi payloads treated as literal strings | `IMPLEMENTED` |
| `SEC-004` | Documentation path-traversal confinement | HIGH | `ATP-SEC-001` | `COMP-DOCS` | `ATP-SRS-NFR-001` | N/A | `API-025,026` | `DOCS_ROOT + sep` | `TC-SEC-006` | `../` paths fail with `404 DOC_NOT_FOUND` | `IMPLEMENTED` |
| `SEC-005` | XSS-safe SVG & Markdown rendering | HIGH | `ATP-SEC-001` | `COMP-UI` | `ATP-SRS-NFR-001` | N/A | N/A | `DOMParser` only | `TC-SEC-007` | Script tags in Markdown/SVG never execute | `IMPLEMENTED` |
| `SEC-006` | Re-auth / TOTP MFA gate for Live activation | CRITICAL | `ATP-SEC-001` | `COMP-AUTH`, `COMP-RISK` | `ATP-SRS-NFR-001` | `risk_policies` | `API-016` | Phrase + TOTP (`G9`) | `TC-SEC-004` | Unauthorized caller cannot toggle Live | `IMPLEMENTED` (TOTP `WP-007`) |
| `RSK-REQ-001` | Instrument contract & FX currency guard | CRITICAL | `PO-006` | `COMP-RISK`, `COMP-DB` | `ATP-RSK-MATH-001` | `instruments` | `API-014` | Fail-closed on FX gap | `TC-RSK-011` | Cross-currency uses FX rate or fails closed | `SPECIFIED` (`WP-005`) |
| `RSK-REQ-002` | Mandatory Stop-Loss & min stop distance | CRITICAL | `PO-006` | `COMP-RISK` | `ATP-RSK-001` | `trading_intents` | `API-014` | Non-zero valid SL | `TC-RSK-004,014` | Zero/wrong-side/too-tight SL rejected | `IMPLEMENTED` (dist `WP-005`) |
| `RSK-REQ-003` | Instrument exposure & peak drawdown cap | HIGH | `PO-006` | `COMP-RISK` | `ATP-RSK-MATH-001` | `portfolio_snapshots` | `API-014` | Caps concentration | `TC-RSK-012,015` | Exceeding exposure or drawdown rejected | `SPECIFIED` (`WP-005`) |
| `RSK-REQ-004` | Consecutive-loss automated circuit breaker | MEDIUM | `PO-006` | `COMP-RISK`, `COMP-ORCH` | `ATP-RSK-001` | `risk_policies` | `API-015` | Auto Level 1 pause | `TC-RSK-013` | 3 consecutive losses pause auto-strategies | `SPECIFIED` (`WP-004`) |
| `RSK-REQ-005` | Market status & volatility spike guard | HIGH | `PO-006` | `COMP-RISK`, `COMP-MD` | `ATP-RSK-001` | `instruments` | `API-014` | Blocks `EDITS_ONLY` | `TC-RSK-008` | `CLOSED`/`EDITS_ONLY` or >3x ATR rejected | `IMPLEMENTED` (ATR `WP-005`) |
| `INT-REQ-001` | Normalized broker error taxonomy | HIGH | `PO-001` | `COMP-BROKER` | `ATP-BRK-CONTRACT-001` | N/A | `API-007..020` | Secret-free errors | `TC-INT-008` | Capital.com codes map deterministically | `SPECIFIED` (`WP-002`) |
| `INT-REQ-002` | Broker-independent `IBrokerAdapter` interface | HIGH | `PO-001,002` | `COMP-BROKER` | `ATP-BRK-CONTRACT-001` | N/A | Internal | Mock isolation in CI | `TC-CNT-001` | `MockBrokerAdapter` satisfies contract | `SPECIFIED` (`WP-002`) |
| `INT-REQ-003` | Historical bar deduplication & gap guard | HIGH | `PO-002` | `COMP-MD` | `ATP-MD-001` | `market_candles` | `API-013` | Rejects NaN/out-of-order | `TC-MD-003` | Duplicate bars deduplicated monotonically | `SPECIFIED` (`WP-004`) |
| `OPS-REQ-001` | Structured JSON logs & correlation IDs | HIGH | `PO-009` | `COMP-OBS`, `COMP-API` | `ATP-MON-001` | `audit_events` | All `/api/v1/*` | Zero secret logging | `TC-OPS-001` | Single `correlationId` traces full flow | `SPECIFIED` (`WP-007`) |
| `OPS-REQ-002` | Health & readiness probes | HIGH | `PO-009` | `COMP-API`, `COMP-OBS` | `ATP-MON-001` | DB ping | `API-001` | Secret-free telemetry | `TC-OPS-002` | `/system/health` returns `200` `< 50 ms` | `IMPLEMENTED` |
| `OPS-REQ-003` | Backup & recovery (`RPO <= 24h, RTO <= 30m`) | HIGH | `PO-009` | `COMP-DB`, `COMP-OPS` | `ATP-BKP-001` | Full DB dump | N/A | KMS encrypted dump | `TC-OPS-003` | Restore drill matches row counts 100% | `SPECIFIED` (`WP-007`) |
| `OPS-REQ-004` | Startup recovery & unknown-order sweep | CRITICAL | `PO-005,009` | `COMP-EXEC`, `COMP-RECON` | `ATP-BRK-RECON-001` | `orders` | `API-020` | Blocks blind retry | `TC-ORD-006` | Boot sweep reconciles/flags unknown orders | `SPECIFIED` (`WP-004`) |
