# ATHEER Trading Pro — Implementation Gap Register and Prioritization

## 1. Document Control

| Field | Value |
|---|---|
| **Document ID** | `ATP-GAP-REG-001` |
| **Document Title** | Implementation Gap Register and Prioritization — ATHEER Trading Pro |
| **Project Name** | ATHEER Trading Pro |
| **Version** | `1.0.0` |
| **Status** | `PENDING_OWNER_APPROVAL` |
| **Classification** | `CONFIDENTIAL — INTERNAL ENGINEERING & OWNER GOVERNANCE` |
| **Authoring Role** | Principal Software Architect, Chief Systems Engineer & Quantitative Trading Systems Architect |
| **Creation Date** | `2026-11-30` |
| **Last Updated Date** | `2026-11-30` |
| **Repository URL** | `https://github.com/AtheerTrader/AtheerOS` |
| **Reviewed Branch** | `main` |
| **Historical Audit Baseline Commit SHA** | `9ecaf20c0ae70001e2a87de8595d99c39b1a1462` (`docs: align engineering baseline to stage 3 readiness`) |
| **Current Repository State Commit SHA** | `9ecaf20c0ae70001e2a87de8595d99c39b1a1462` |
| **Related Documents** | `ATP-AUD-IND-001` (`ATP-INDEPENDENT-ENGINEERING-AUDIT.md`), `ATP-REC-PLAN-001` (`ATP-ENGINEERING-RECOVERY-AND-CONTINUITY-PLAN.md`), `ATHEER-ENGINEERING-DOCUMENTATION/15-APPROVAL-AND-READINESS/Stage-3-Gap-Analysis-and-Remediation.md` (`ATP-S3-GAP-001`), `ATHEER-ENGINEERING-DOCUMENTATION/14-IMPLEMENTATION/Engineering-Backlog.md` (`ATP-BACKLOG-001`) |
| **Approval Authority** | Project Owner (`OWNER_DECISION_REQUIRED`) |

### Revision History

| Version | Date | Author | Status | Summary of Changes |
|---|---|---|---|---|
| `1.0.0` | `2026-11-30` | Principal Software Architect | `PENDING_OWNER_APPROVAL` | Consolidated all verified code, security, persistence, execution, testing, operational, and governance gaps at commit `9ecaf20c` (`GAP-001`–`GAP-021`), revalidating prior baseline gaps `GAP-001`–`GAP-003`. |

### Formal Owner Review & Approval Record (`OWNER_DECISION_REQUIRED`)

| Approval Field | Recorded Value |
|---|---|
| **Owner Decision** | `PENDING` (`APPROVE` / `APPROVE WITH CONDITIONS` / `REJECT`) |
| **Approval Scope** | Authoritative Implementation Gap Register (`ATP-GAP-REG-001` v1.0.0) |
| **Approved Version** | `PENDING` |
| **Approval Date** | `PENDING` |
| **Conditions or Reservations** | `OWNER_DECISION_REQUIRED` |
| **Owner Signature / Recorded Authorization** | `PENDING_OWNER_SIGNATURE` |

---

## 2. Purpose and Scope

This register translates every deficiency established in the Independent Engineering Audit Report (`ATP-AUD-IND-001`) into an independently tracked, prioritized, dependency-linked engineering work item (`GAP-001` through `GAP-021`).

Scope covers all gaps between ATHEER Trading Pro's intended production-grade Web-Based algorithmic trading architecture and the verified software state at `https://github.com/AtheerTrader/AtheerOS` (`main`, `9ecaf20c0ae70001e2a87de8595d99c39b1a1462`). Historical Stage 3 documentation-only items (`GAP-004`–`GAP-012` in `ATP-S3-GAP-001`, which fixed spec files prior to `9ecaf20c`) are explicitly distinguished from open code, verification, and remaining doc-contradiction gaps recorded here.

---

## 3. Relationship to the Independent Audit

```text
ATP-AUD-IND-001 (AUD-001..AUD-025)
        |
        | 1:N / N:1 Root-Cause Consolidation
        v
ATP-GAP-REG-001 (GAP-001..GAP-021)
        |
        | Assigned 100% to Executable Work Packages
        v
ATP-REC-PLAN-001 (WP-00..WP-09)
```

Every `GAP-*` entry cites its originating `AUD-*` ID(s), exact file paths/line numbers, objective acceptance criteria, verification method, and owning Work Package (`WP-*`).

---

## 4. Gap Classification Methodology

1. **Revalidation Against Actual Code**: Prior critical gaps (`GAP-001`, `GAP-002`, `GAP-003`) were re-inspected in `src/server/riskEngine.ts` and `src/server/executionGateway.ts`. Although Stage 3 documentation updated the specs, **code fixes were not implemented**, so all three remain `Open`.
2. **Mandatory Coverage Verification**: All 19 mandatory investigation domains (Strategy Orchestrator, Demo acceptance, OMS, Position lifecycle, Reconciliation, PostgreSQL migration, Automated tests, CI workflows, Contract/Concurrency/Recovery testing, Security hardening, Bootstrap protection, MFA, Rate limiting, Session revocation, Market data recovery, Secrets management, Observability) were audited and explicitly mapped.
3. **Zero Schedule Dilution**: Capital-protection and security blockers are rated `P0` regardless of Demo delivery convenience.

---

## 5. Severity Definitions

| Severity | Definition |
|---|---|
| **Critical** | Directly threatens capital safety, allows undetected/duplicated leveraged exposure, exposes authentication/live authorization to compromise, or leaves core execution/QA unverified. |
| **High** | Breaks required risk rules, core trading automation, OMS/position state integrity, broker resilience, database migration parity, observability, or authoritative governance status. |
| **Medium** | Causes localized calculation skew, missing secondary UI/API workflows, configuration rigidity, or incomplete operational hygiene without immediate capital-loss exposure. |
| **Low** | Performance optimization or minor developer/bundle hygiene issue. |

---

## 6. Priority Definitions

| Priority | Definition |
|---|---|
| **P0** | Immediate security, capital-protection, data-integrity, or execution-safety blocker. Must be resolved before Demo automation, public exposure, or Production promotion. |
| **P1** | Required for reliable Capital.com Demo trading (`G8`), complete OMS/Strategy lifecycle, and baseline governance accuracy. |
| **P2** | Required for Gate `G9` production-grade operational maturity, PostgreSQL 16 cutover, and observability. |
| **P3** | Enhancement, optimization, or non-blocking UX/bundle improvement. |

---

## 7. Implementation Status Definitions

| Status | Meaning |
|---|---|
| **Open** | Deficiency verified in repository at `9ecaf20c`; implementation or verification not started. |
| **In Progress** | Remediation actively underway with partial code/tests committed. |
| **Blocked** | Cannot execute closure verification until an upstream gap or Owner decision (`ASM-02`, `OD-01`, `OD-02`) is fulfilled. |
| **Resolved** | Implementation complete AND automated/empirical acceptance criteria passed with recorded commit + evidence. |
| **Accepted Risk** | Explicitly documented risk accepted in writing by Project Owner (`OWNER_DECISION_REQUIRED`). |

---

## 8. Master Gap Register

| Gap ID | Title | Domain | Severity | Priority | Status | Originating `AUD-*` | Target `WP-*` | Owner Decision |
|---|---|---|---|---|---|---|---|---|
| `GAP-001` | Currency Conversion Safety (`FX_{q->a}` & `CURRENCY_MISMATCH_BLOCKED`) | Risk Engine | `Critical` | `P0` | `Open` | `AUD-001` | `WP-04` | `Not Required` |
| `GAP-002` | Unresolved Order & `*_UNKNOWN` Position Exposure Locks | Risk & Execution | `Critical` | `P0` | `Open` | `AUD-002`, `AUD-016` | `WP-04`, `WP-03` | `Not Required` |
| `GAP-003` | Incomplete Risk Enforcement (`Drawdown`, `Exposure`, `minStop`, `Step`, `DailyLoss`, `E-Stop L3/L5`) | Risk & Execution | `High` | `P0` | `Open` | `AUD-006`, `AUD-009` | `WP-04` | `Not Required` |
| `GAP-004` | Automated Strategy Orchestrator (`COMP-ORCH`), Bar Dedupe & 3-Loss L1 Breaker | Strategy & Quant | `High` | `P1` | `Open` | `AUD-007` | `WP-03` | `Not Required` |
| `GAP-005` | Capital.com Demo End-to-End Acceptance (`ATP-DEMO-001` / Gate `G8`) | Broker & QA | `Critical` | `P1` | `Blocked` | `AUD-005` | `WP-05` | `Required` (`ASM-02`) |
| `GAP-006` | Position Modify/Close OMS State Tracking & Periodic Reconciliation Loop | OMS & Position Mgmt | `High` | `P1` | `Open` | `AUD-008`, `AUD-009`, `AUD-016` | `WP-03` | `Not Required` |
| `GAP-007` | `IBrokerAdapter`, `MockBrokerAdapter`, WS Reconnect, Timeouts & `1 req/s` Session Limit | Capital.com & Market Data | `High` | `P1` | `Open` | `AUD-010` | `WP-02` | `Not Required` |
| `GAP-008` | SQLite Migration `001` Parity (`7` Missing Tables, `13` Indexes) & Event Writers | Database & Persistence | `High` | `P1` | `Open` | `AUD-011` | `WP-02` | `Not Required` |
| `GAP-009` | Automated Test Infrastructure (`Vitest`) & CI/CD Workflows (`.github/workflows`) | Testing & CI/CD | `Critical` | `P0` | `Open` | `AUD-003`, `AUD-023` | `WP-01` | `Not Required` |
| `GAP-010` | Deterministic Fixed-Point / Decimal Financial Arithmetic | Risk & Precision | `High` | `P0` | `Open` | `AUD-013` | `WP-04` | `Not Required` |
| `GAP-011` | Missing UI Screens (`SCR-015..017`), Endpoints (`API-024,027`), SL/TP & Exposure Inputs | UI & API | `Medium` | `P1` | `Open` | `AUD-018` | `WP-06` | `Not Required` |
| `GAP-012` | MACD Signal-Line Warm-Up Zero-Coercion Bias | Quantitative Engine | `Medium` | `P2` | `Open` | `AUD-019` | `WP-03` | `Not Required` |
| `GAP-013` | Auth Rate Limiting, TOTP MFA, Session Revocation (`jti`), Fail-Fast Secret & WS Ticket Auth | Application Security | `Critical` | `P0` | `Open` | `AUD-004` | `WP-07` | `Not Required` |
| `GAP-014` | PostgreSQL 16 Production Adapter, Migration Ledger & Verified Backup/Restore Drill | Database & Infrastructure | `High` | `P2` | `Open` | `AUD-012` | `WP-08` | `Required` (`OD-01`) |
| `GAP-015` | Owner Bootstrap Protection, `/broker/time` Zod Validation & HTTP Security Headers | Application Security | `High` | `P0` | `Open` | `AUD-014` | `WP-07` | `Not Required` |
| `GAP-016` | Structured JSON Correlation Logging, Live DB Health Probe (`503`) & Metrics | Operational Observability | `High` | `P2` | `Open` | `AUD-017` | `WP-08` | `Not Required` |
| `GAP-017` | Baseline Governance Contradictions (`G7`, `66 vs 68` TCs, RTM Overclaims, Manifest SHA) | Documentation & Governance | `High` | `P1` | `Open` | `AUD-015`, `AUD-020`, `AUD-025` | `WP-00` | `Required` (`G6`) |
| `GAP-018` | AI Model Configuration Externalization, Real `dailyLossPct` Context & Error Isolation Tests | AI Governance | `Medium` | `P2` | `Open` | `AUD-021` | `WP-06` | `Not Required` |
| `GAP-019` | Production Secrets Management & Broker Credential Memory Purge on Disconnect | Security & Secrets | `Medium` | `P2` | `Open` | `AUD-022` | `WP-07` | `Not Required` |
| `GAP-020` | Dedicated Contract, Concurrency (`BEGIN IMMEDIATE` Mutex), & Crash-Recovery Verification | QA & Concurrency | `High` | `P1` | `Open` | `AUD-023` | `WP-01`, `WP-04`, `WP-08` | `Not Required` |
| `GAP-021` | Frontend Bundle Code-Splitting (`mermaid`/`elk` Lazy Dynamic Import) | Performance / UI | `Low` | `P3` | `Open` | `AUD-024` | `WP-06` | `Not Required` |

---

## 9. Detailed Gap Specifications

### `GAP-001` — Currency Conversion Safety
| Field | Value |
|---|---|
| **Gap ID** | `GAP-001` |
| **Title** | Currency Conversion Safety (`FX_{q->a}` Normalization & `CURRENCY_MISMATCH_BLOCKED`) |
| **Domain** | Centralized Risk Engine (`COMP-RISK`) |
| **Severity** | `Critical` |
| **Priority** | `P0` |
| **Status** | `Open` |
| **Evidence Classification** | `Verified` |
| **Evidence** | `src/server/riskEngine.ts:90-143, 250-290`; `ATP-S3-GAP-001:27` |
| **Current Condition** | `evaluateTradingIntent()` computes `calculatedRiskAmount = input.requestedSize * stopDistance` and `estimatedNotional = input.requestedSize * referencePrice` without reading `accountRow.currency` or `instrument.quote_currency`. |
| **Expected Condition** | Whenever `instrument.quote_currency !== accountRow.currency`, Risk Engine resolves a fresh (`<= maxDataAgeMs`) FX conversion rate `FX_{q->a}` (e.g., `EURUSD` or inverse `1 / bid`) or fails closed with `CURRENCY_MISMATCH_BLOCKED`. |
| **Root Cause** | V1 MVP implicitly assumed USD-denominated accounts trading USD-quoted CFDs (`GOLD`, `OIL_CRUDE`, `US500`); Stage 3 remediated spec (`ATP-RSK-001` §4.9) was not backported into code. |
| **Impact** | Misprices monetary risk and required margin on non-USD accounts or cross-quoted CFDs (`USDJPY`, `EURGBP`) by up to ~150x. |
| **Dependencies** | None (`WP-02` quote infrastructure assists live FX pair lookup) |
| **Remediation** | Implement `resolveQuoteToAccountFxRate(quoteCurrency, accountCurrency, maxDataAgeMs)` in `riskEngine.ts`; normalize `calculatedRiskAmount`, `recommendedMaxSize`, and `requiredMargin`; reject with rule `CURRENCY_MISMATCH_BLOCKED` on missing/stale FX quote. |
| **Acceptance Criteria** | (1) `USD` account trading `USD` CFD passes with `FX=1.0`; (2) `EUR` account trading `USD` CFD normalizes risk using fresh `EURUSD`; (3) Cross-currency trade with missing or stale FX quote returns `decision='REJECTED'` (`CURRENCY_MISMATCH_BLOCKED`). |
| **Verification Method** | Automated Vitest unit suite (`TC-RSK-011`) asserting exact mathematical normalization and fail-closed rejection. |
| **Related Audit Finding** | `AUD-001` |
| **Related Requirement** | `RSK-REQ-001`, `NFR-006`, `ADR-008` |
| **Owner Decision** | `Not Required` |
| **Closure Evidence** | Pending (`WP-04` PR + passing `TC-RSK-011` CI artifact) |

### `GAP-002` — Unresolved Order Exposure
| Field | Value |
|---|---|
| **Gap ID** | `GAP-002` |
| **Title** | Unresolved Order & `*_UNKNOWN` Position Exposure Controls (`SUBMISSION_UNKNOWN`, `RECONCILING`, `OPENING_UNKNOWN`, `MODIFY_UNKNOWN`, `CLOSE_UNKNOWN`) |
| **Domain** | Risk Engine & Execution Gateway (`COMP-RISK`, `COMP-EXEC`, `COMP-RECON`) |
| **Severity** | `Critical` |
| **Priority** | `P0` |
| **Status** | `Open` |
| **Evidence Classification** | `Verified` |
| **Evidence** | `src/server/riskEngine.ts:307-313`; `src/server/executionGateway.ts:6-101, 245-298`; `server.ts:49, 954-974` |
| **Current Condition** | Concurrency query counts only `('OPEN', 'OPENING', 'MODIFYING')`. Neither `riskEngine.ts` nor `executionGateway.ts` checks `orders` for `'SUBMISSION_PENDING'`, `'SUBMITTED'`, `'SUBMISSION_UNKNOWN'`, or `'RECONCILING'` on `(account_id, epic)`. `reconcilePositions()` overwrites status unconditionally to `'OPEN'`. No startup unknown sweep runs. |
| **Expected Condition** | (1) Count `'OPENING_UNKNOWN'`, `'MODIFY_UNKNOWN'`, `'CLOSE_UNKNOWN'` and pending `orders` toward exposure/concurrency limits; (2) Fail closed (`REJECTED` in risk + `409 UNRESOLVED_ORDER_EXPOSURE` in execution) whenever any unresolved order or `*_UNKNOWN` position exists on `(account_id, epic)`; (3) Run startup recovery sweep on server boot (`OPS-REQ-004`). |
| **Root Cause** | V1 built happy-path upsert reconciliation and deferred unknown-state locking (`ATP-S3-GAP-001:28`). |
| **Impact** | Transient broker network timeout allows duplicate orders and untracked exposure accumulation. |
| **Dependencies** | `GAP-008` (reconciliation & event tables) |
| **Remediation** | Update `riskEngine.ts` query + add `UNRESOLVED_EXPOSURE_LOCK` rule; enforce `409 UNRESOLVED_ORDER_EXPOSURE` in `executeApprovedOrder()`; preserve `MODIFY_UNKNOWN`/`CLOSE_UNKNOWN`/`MANUAL_REVIEW` reconciliation state transitions; add startup sweep. |
| **Acceptance Criteria** | Simulated timeout -> `SUBMISSION_UNKNOWN` -> second intent on same Epic fails with `UNRESOLVED_ORDER_EXPOSURE` until broker reconciliation settles order/position state. |
| **Verification Method** | Automated tests (`TC-ORD-005`, `TC-ORD-006`, concurrency test) + restart recovery test. |
| **Related Audit Finding** | `AUD-002`, `AUD-016` |
| **Related Requirement** | `FR-008`, `FR-012`, `NFR-006`, `OPS-REQ-004`, `ADR-013` |
| **Owner Decision** | `Not Required` |
| **Closure Evidence** | Pending (`WP-03` + `WP-04` PR + passing `TC-ORD-005,006`) |

### `GAP-003` — Incomplete Risk Enforcement
| Field | Value |
|---|---|
| **Gap ID** | `GAP-003` |
| **Title** | Incomplete Risk Enforcement (`maxDrawdownPct`, `maxInstrumentExposurePct`, `minStopDistancePct`, `sizeIncrement`, `dailyLossPct`, Emergency Stop L3/L5) |
| **Domain** | Centralized Risk Engine & Emergency Controls (`COMP-RISK`, `COMP-EXEC`) |
| **Severity** | `High` |
| **Priority** | `P0` |
| **Status** | `Open` |
| **Evidence Classification** | `Verified` |
| **Evidence** | `src/server/riskEngine.ts:199-243, 257-267, 326`; `src/server/executionGateway.ts:323-366` |
| **Current Condition** | `maxDrawdownPct` (`E_peak`), `maxInstrumentExposurePct`, `minStopDistancePct`, and `sizeIncrement` step divisibility are ignored; `dailyLossPct` resets after realized losses (`(balance - equity)/balance`); Emergency Stop L3 (cancel working orders) and L5 (disconnect transport) are absent. |
| **Expected Condition** | Full enforcement of all 9+ risk layers using persisted `portfolio_snapshots` (`E_peak` and `day_start_balance`), exact step divisibility (`requestedSize % sizeIncrement === 0`), minimum stop distance, single-instrument notional cap, and full L0–L5 Emergency Stop execution. |
| **Root Cause** | Spec definitions in `ATP-RSK-001` & `ATP-RSK-MATH-001` were deferred from V1 core (`WP-005`). |
| **Impact** | Excessive single-symbol concentration, broker invalid-size rejections, unbounded intraday realized losses, and lingering working orders during L3 Emergency Stop. |
| **Dependencies** | `GAP-001`, `GAP-007` (working order cancel method), `GAP-008` (`portfolio_snapshots` table), `GAP-010` (Decimal math) |
| **Remediation** | Implement all missing checks in `riskEngine.ts`, compute `dailyLossPct` from UTC day-start baseline in `portfolio_snapshots`, implement `cancelWorkingOrder()` loop at E-Stop L3 and full disconnect/halt at L5. |
| **Acceptance Criteria** | `100%` pass on `TC-RSK-001..015` including drawdown breach, exposure cap breach, `0.15` non-increment rejection, `minStopDistancePct` rejection, realized intraday loss lock, and L3 working-order cancellation. |
| **Verification Method** | Automated Vitest suite (`TC-RSK-001..015`). |
| **Related Audit Finding** | `AUD-006`, `AUD-009` |
| **Related Requirement** | `FR-008`, `FR-013`, `RSK-REQ-002`, `RSK-REQ-003` |
| **Owner Decision** | `Not Required` |
| **Closure Evidence** | Pending (`WP-04`) |

### `GAP-004` — Strategy Orchestrator & Market Data Dedupe Completion
| Field | Value |
|---|---|
| **Gap ID** | `GAP-004` |
| **Title** | Missing Runtime Strategy Orchestrator (`COMP-ORCH`), Candle Bar Dedupe & Consecutive-Loss L1 Circuit Breaker |
| **Domain** | Strategy Engine & Market Data (`COMP-ORCH`, `COMP-MD`) |
| **Severity** | `High` |
| **Priority** | `P1` |
| **Status** | `Open` |
| **Evidence Classification** | `Verified` |
| **Evidence** | `src/server/quantEngine.ts:256`; `server.ts:694-749` |
| **Current Condition** | Enabling `AUTO_DEMO` sets a DB flag only; no closed-bar execution loop, candle persistence/dedupe (`market_candles`), conflict `HOLD` resolver, or 3-loss L1 circuit breaker runs. |
| **Expected Condition** | `StrategyOrchestrator` subscribes to closed candles, deduplicates `(epic, resolution, timestamp_utc)`, evaluates enabled strategies, resolves multi-strategy conflicts to `HOLD`, submits intents strictly via `evaluateTradingIntent()` -> `executeApprovedOrder()`, and enforces 3-consecutive-loss E-Stop Level 1 (`RSK-REQ-004`). |
| **Root Cause** | Scheduled post-V1 (`WP-004`). |
| **Impact** | Automated algorithmic Demo trading is non-functional. |
| **Dependencies** | `GAP-002`, `GAP-003`, `GAP-007`, `GAP-008` |
| **Remediation** | Implement `src/server/strategyOrchestrator.ts`, candle persistence/dedupe, conflict resolver, and consecutive-loss tracker tied to `executions`/`positions` closures. |
| **Acceptance Criteria** | Closed-bar signal triggers `riskEngine` + `executionGateway` once per bar; opposite signals yield `HOLD`; 3 consecutive losses raise E-Stop L1 and emit notification. |
| **Verification Method** | `TC-STRAT-001`, `TC-MD-003`, `TC-RSK-013`. |
| **Related Audit Finding** | `AUD-007` |
| **Related Requirement** | `FR-010`, `RSK-REQ-004`, `INT-REQ-003` |
| **Owner Decision** | `Not Required` |
| **Closure Evidence** | Pending (`WP-03`) |

### `GAP-005` — Capital.com Demo End-to-End Acceptance (`Gate G8`)
| Field | Value |
|---|---|
| **Gap ID** | `GAP-005` |
| **Title** | Unverified Live Capital.com Demo Trading Lifecycle (`ATP-DEMO-001`) |
| **Domain** | Broker Integration & E2E Acceptance (`COMP-BRK`, `ATP-DEMO-001`) |
| **Severity** | `Critical` |
| **Priority** | `P1` |
| **Status** | `Blocked` |
| **Evidence Classification** | `Unverified` |
| **Evidence** | `Engineering-Readiness-Review.md:90`; `src/server/capitalAdapter.ts:217-841` |
| **Current Condition** | Zero live requests executed against Capital.com Demo REST or WebSocket APIs. |
| **Expected Condition** | Full 33-step `ATP-DEMO-001` cycle (auth, connect, quote stream, Risk approve, MARKET order fill, `/confirms`, SL/TP modify, manual close, reconcile, restart recovery, E-Stop) passes on Capital.com Demo with redacted evidence log. |
| **Root Cause** | Pending Owner Capital.com Demo credentials (`ASM-02`) and completion of `WP-01..WP-04` safety fixes. |
| **Impact** | Live Capital.com API field behaviors remain unproven. |
| **Dependencies** | `GAP-001`, `GAP-002`, `GAP-003`, `GAP-006`, `GAP-007`, `GAP-009`, Owner `ASM-02` |
| **Remediation** | Execute `WP-05` verification harness against live Capital.com Demo once Owner supplies sandbox credentials. |
| **Acceptance Criteria** | `33/33` `ATP-DEMO-001` steps verified, zero unintended open Demo positions remaining, evidence logged. |
| **Verification Method** | `TC-DEMO-001`, `TC-INT-001..003,005`. |
| **Related Audit Finding** | `AUD-005` |
| **Related Requirement** | `FR-004..012`, `FR-024`, `INT-REQ-001..003` |
| **Owner Decision** | `Required` (Provision Demo API key/identifier/password — `ASM-02`) |
| **Closure Evidence** | Pending (`WP-05` + `ASM-02`) |

### `GAP-006` — OMS Completeness, Position Lifecycle & Periodic Reconciliation
| Field | Value |
|---|---|
| **Gap ID** | `GAP-006` |
| **Title** | Position Modify/Close Bypass Execution Gateway, Missing Working-Order Cancel, and Missing Periodic Reconciliation Loop |
| **Domain** | Order & Position Management (`COMP-EXEC`, `COMP-OMS`, `COMP-POS`, `COMP-RECON`) |
| **Severity** | `High` |
| **Priority** | `P1` |
| **Status** | `Open` |
| **Evidence Classification** | `Verified` |
| **Evidence** | `server.ts:610-669`; `src/server/executionGateway.ts:234-366`; `src/server/capitalAdapter.ts:624` |
| **Current Condition** | `/positions/:dealId/modify` and `/close` call `capitalAdapter` directly; no `MODIFYING`/`CLOSING`/`*_UNKNOWN` transitions, `/confirms` verification, `cancelWorkingOrder()`, or periodic connected reconciliation timer exist. |
| **Expected Condition** | All position modifications, closures, and working-order cancellations traverse `executionGateway.ts` with full state transitions (`MODIFYING`, `MODIFY_UNKNOWN`, `CLOSING`, `CLOSE_UNKNOWN`), `/confirms/{dealReference}`, `order_events`/`position_events`/`reconciliation_records` inserts, and scheduled `60s` connected reconciliation. |
| **Root Cause** | V1 scoped gateway pattern solely to entry order creation. |
| **Impact** | Ambiguous modify/close errors desynchronize local positions from broker state. |
| **Dependencies** | `GAP-007`, `GAP-008` |
| **Remediation** | Add `modifyTrackedPosition()`, `closeTrackedPosition()`, `cancelTrackedWorkingOrder()`, and background reconciliation interval in `executionGateway.ts`; route `server.ts` endpoints through them. |
| **Acceptance Criteria** | Modify/close timeout transitions position to `MODIFY_UNKNOWN`/`CLOSE_UNKNOWN`, writes event rows, blocks new conflicting orders (`GAP-002`), and resolves cleanly via next reconciliation pass. |
| **Verification Method** | `TC-OMS-001`, `TC-OMS-002`, `TC-POS-001..004`. |
| **Related Audit Finding** | `AUD-008`, `AUD-009`, `AUD-016` |
| **Related Requirement** | `FR-009`, `FR-011`, `FR-012`, `OPS-REQ-004` |
| **Owner Decision** | `Not Required` |
| **Closure Evidence** | Pending (`WP-03`) |

### `GAP-007` — Capital.com Adapter Resilience, `IBrokerAdapter`, & Market Data Recovery
| Field | Value |
|---|---|
| **Gap ID** | `GAP-007` |
| **Title** | Missing `IBrokerAdapter` / `MockBrokerAdapter`, WS Reconnect/Backoff, `fetch` Timeout, Crossed-Quote Drop, & `1 req/s` Session Throttle |
| **Domain** | Broker Integration & Market Data (`COMP-BRK`, `COMP-MD`) |
| **Severity** | `High` |
| **Priority** | `P1` |
| **Status** | `Open` |
| **Evidence Classification** | `Verified` |
| **Evidence** | `src/server/capitalAdapter.ts:42-188, 262-280, 418-495` |
| **Current Condition** | Concrete singleton only; no `1 req/s` throttle on `POST /session`; `fetch` has no `AbortSignal.timeout`; no `401` session reset or `429` exponential backoff; WS `close` sets `wsConnected = false` with no reconnect or stale marking; crossed quotes (`ask < bid`) are clamped rather than dropped. |
| **Expected Condition** | Clean `IBrokerAdapter` contract with `CapitalComAdapter` and deterministic `MockBrokerAdapter`; `1 req/s` session limiter; `10s` `AbortSignal.timeout`; `401` invalidation; `429` backoff; WS exponential backoff reconnect + automatic stale flag marking on disconnect; crossed-quote drop + audit event. |
| **Root Cause** | V1 adapter built directly for interactive happy-path use prior to CI mock harnesses (`WP-002`). |
| **Impact** | Unrecoverable WS disconnects, hung HTTP requests, and inability to inject deterministic broker faults in CI. |
| **Dependencies** | None |
| **Remediation** | Define `src/server/brokerInterface.ts`, refactor `CapitalComAdapter` to implement it, implement `src/server/mockBrokerAdapter.ts`, and harden HTTP/WS resilience. |
| **Acceptance Criteria** | `MockBrokerAdapter` satisfies full `IBrokerAdapter` parity; WS disconnect marks cached quotes stale and reconnects with backoff; `11th` RPS and `2nd` `/session` call within 1s are queued; `ask < bid` frame dropped. |
| **Verification Method** | `TC-INT-004,006,007,008`, `TC-MD-001,002`. |
| **Related Audit Finding** | `AUD-010` |
| **Related Requirement** | `INT-REQ-001`, `INT-REQ-002`, `ATP-BRK-CONTRACT-001` |
| **Owner Decision** | `Not Required` |
| **Closure Evidence** | Pending (`WP-02`) |

### `GAP-008` — Database Migration `001` Runtime Parity & Event Tables
| Field | Value |
|---|---|
| **Gap ID** | `GAP-008` |
| **Title** | SQLite Runtime Creates `13` vs `20` Migration `001` Tables, `0` Custom Indexes, and Lacks Event Writers |
| **Domain** | Database & Persistence (`COMP-DB`) |
| **Severity** | `High` |
| **Priority** | `P1` |
| **Status** | `Open` |
| **Evidence Classification** | `Verified` |
| **Evidence** | `src/server/db.ts:25-228`; `04-DATABASE/SQL-Migrations/001_initial_sqlite_and_pg.sql` |
| **Current Condition** | Runtime initializes `13` tables without `order_events`, `executions`, `position_events`, `reconciliation_records`, `portfolio_snapshots`, `market_candles`, `notifications`, or the `13` Migration `001` indexes. |
| **Expected Condition** | `initDatabase()` executes versioned Migration `001` cleanly (`schema_migrations` tracked) yielding `20` tables + `13` indexes, with runtime helper writers invoked across OMS, Position, Reconciliation, Risk (`E_peak`), Market Data, and Notifications. |
| **Root Cause** | Migration `001` was authored in Stage 2/3 specs (`WP-003`) without updating `db.ts`. |
| **Impact** | Missing audit/event granularity and missing `portfolio_snapshots` needed for drawdown/daily loss controls. |
| **Dependencies** | None |
| **Remediation** | Update `db.ts` to run `001_initial_sqlite_and_pg.sql` SQLite-compatible DDL + `schema_migrations`, and expose typed repository writers. |
| **Acceptance Criteria** | Clean startup + existing `data/atheer.db` upgrade yields all 20 tables + 13 indexes without data loss; order/position/reconcile actions populate event rows. |
| **Verification Method** | `TC-DB-001`, `TC-DB-002`, `TC-OMS-001,002`, `TC-POS-002`. |
| **Related Audit Finding** | `AUD-011` |
| **Related Requirement** | `ADR-012`, `FR-012`, `FR-021` |
| **Owner Decision** | `Not Required` |
| **Closure Evidence** | Pending (`WP-02`) |

### `GAP-009` — Automated Test Infrastructure & CI Workflows
| Field | Value |
|---|---|
| **Gap ID** | `GAP-009` |
| **Title** | Absence of Vitest/Supertest Automated Test Runner, `npm test` Script, and `.github/workflows/ci.yml` |
| **Domain** | Quality Assurance & CI/CD |
| **Severity** | `Critical` |
| **Priority** | `P0` |
| **Status** | `Open` |
| **Evidence Classification** | `Verified` |
| **Evidence** | `package.json`; `ATHEER-ENGINEERING-DOCUMENTATION/12-QUALITY-ASSURANCE/Test-Cases.md` |
| **Current Condition** | `0` automated test files; `0` CI workflow files; `63/68` `TC-*` unexecuted. |
| **Expected Condition** | Vitest + Supertest suite (`npm test`) executing unit, API integration, security, quant parity, Risk `<50ms` p95 benchmark, and Migration `001` dry-run checks, gated automatically on every push/PR via `.github/workflows/ci.yml`. |
| **Root Cause** | Deferred post-Stage-3 (`WP-002`). |
| **Impact** | Zero regression shield; Gate `G7` cannot be verified or maintained across coding sessions. |
| **Dependencies** | None (`WP-02..WP-04` expand test coverage across newly hardened modules) |
| **Remediation** | Install `vitest` and `supertest`, add `test` & `test:ci` scripts in `package.json`, scaffold `.github/workflows/ci.yml` (`lint`, `build`, `test`, `dist/` secret scan), and author initial suite covering existing V1 core + placeholders tied to `WP-02..WP-04`. |
| **Acceptance Criteria** | `npm run lint`, `npm test`, `npm run build`, and `dist/` secret check execute cleanly in CI and pass `100%` of active offline `TC-*` tests. |
| **Verification Method** | CI workflow execution log + JUnit summary report. |
| **Related Audit Finding** | `AUD-003`, `AUD-023` |
| **Related Requirement** | `NFR-001`, `Implementation-Roadmap.md` §4 DoD |
| **Owner Decision** | `Not Required` |
| **Closure Evidence** | Pending (`WP-01`) |

### `GAP-010` — Deterministic Fixed-Point / Decimal Financial Arithmetic
| Field | Value |
|---|---|
| **Gap ID** | `GAP-010` |
| **Title** | IEEE-754 Float Arithmetic in Financial Risk, Lot Increment & Margin Calculations |
| **Domain** | Quantitative & Risk Math (`COMP-RISK`, `COMP-DB`) |
| **Severity** | `High` |
| **Priority** | `P0` |
| **Status** | `Open` |
| **Evidence Classification** | `Verified` |
| **Evidence** | `src/server/riskEngine.ts:10-15, 250-337`; `src/server/db.ts:80-96` |
| **Current Condition** | Native JS `number` floating-point arithmetic with `1e-9`/`1e-6` tolerances; `risk_policies` stores rates as SQLite `REAL`. |
| **Expected Condition** | Exact decimal arithmetic (`decimal.js` or BigInt micro-units) for `stopDistance`, `riskBudget`, `floorToIncrement`, `sizeIncrement` modulo divisibility, margin calculation, and monetary P&L. |
| **Root Cause** | V1 speed-of-delivery choice without decimal library. |
| **Impact** | Floating-point precision edge cases (`0.1 + 0.2`, `0.3 / 0.1 = 2.9999999999999996`) can reject valid lots or misround boundaries. |
| **Dependencies** | None |
| **Remediation** | Install `decimal.js`, refactor `riskEngine.ts` and monetary helpers to `Decimal` (`ROUND_FLOOR` for max lot size, exact `.mod(sizeIncrement).isZero()` step check). |
| **Acceptance Criteria** | Decimal boundary suite (`0.1`, `0.01`, `0.3`, `2640.12 - 2640.02`) produces zero binary float drift. |
| **Verification Method** | `TC-RSK-003`, `TC-RSK-014` decimal trap vectors. |
| **Related Audit Finding** | `AUD-013` |
| **Related Requirement** | `NFR-003`, `ATP-RSK-MATH-001` |
| **Owner Decision** | `Not Required` |
| **Closure Evidence** | Pending (`WP-04`) |

### `GAP-011` — Missing UI Screens (`SCR-015`–`017`) & Endpoints (`API-024`, `API-027`)
| Field | Value |
|---|---|
| **Gap ID** | `GAP-011` |
| **Title** | Unimplemented `API-024` (`/notifications`), `API-027` (`/reports/performance`), `SCR-015..017`, SL/TP Edit UI, and `maxInstrumentExposurePct` Input |
| **Domain** | Backend API & React Workstation (`COMP-API`, `COMP-UI`) |
| **Severity** | `Medium` |
| **Priority** | `P1` |
| **Status** | `Open` |
| **Evidence Classification** | `Verified` |
| **Evidence** | `server.ts`; `src/components/RiskCenterView.tsx:26-36, 147-250`; `src/components/WorkstationView.tsx:687-749` |
| **Current Condition** | Endpoints and UI views exist only in `OpenAPI.yaml` and `Screen-Inventory.md`; trader cannot edit SL/TP or `maxInstrumentExposurePct` via UI. |
| **Expected Condition** | Full parity with `OpenAPI.yaml` (`27/27` endpoints) and `Screen-Inventory.md` (`18/18` screens), including Notification drawer, Performance Analytics view, Settings panel, Risk exposure form input, and Workstation SL/TP modify modal. |
| **Root Cause** | Deferred to `WP-006`. |
| **Impact** | Incomplete operator visibility and manual position management controls. |
| **Dependencies** | `GAP-006` (tracked modify), `GAP-008` (`notifications` table) |
| **Remediation** | Implement routes in `server.ts` + React views/modals in `src/components/`. |
| **Acceptance Criteria** | All 27 OpenAPI endpoints respond per schema; all 18 `SCR-*` panels accessible and functional via UI. |
| **Verification Method** | `TC-UI-001`, `TC-UI-005`, `TC-ANA-001`. |
| **Related Audit Finding** | `AUD-018` |
| **Related Requirement** | `FR-018`, `FR-021`, `ATP-API-001` |
| **Owner Decision** | `Not Required` |
| **Closure Evidence** | Pending (`WP-06`) |

### `GAP-012` — MACD Signal-Line Warm-Up Bias
| Field | Value |
|---|---|
| **Gap ID** | `GAP-012` |
| **Title** | `computeMACD` Coerces Leading Warm-Up `null` Values to `0` Before Signal EMA |
| **Domain** | Quantitative Engine (`COMP-QNT`) |
| **Severity** | `Medium` |
| **Priority** | `P2` |
| **Status** | `Open` |
| **Evidence Classification** | `Verified` |
| **Evidence** | `src/server/quantEngine.ts:108-110` |
| **Current Condition** | `macdLine.map((v) => v ?? 0)` injects 25 zeroes into `computeEMA`, distorting early signal/histogram values (`bars 25..33+`). |
| **Expected Condition** | Slice `macdLine.slice(slowPeriod - 1)` containing only non-null MACD points before calling `computeEMA(..., signalPeriod)` and prepend `slowPeriod - 1` `null` entries. |
| **Root Cause** | Shortcut alignment helper in `quantEngine.ts`. |
| **Impact** | Signal-line divergence from canonical TA-Lib / TradingView math during early chart warm-up. |
| **Dependencies** | `GAP-009` (test suite for parity assertion) |
| **Remediation** | Refactor `computeMACD` slice alignment (`quantEngine.ts:105-120`). |
| **Acceptance Criteria** | `computeMACD` matches canonical reference within `< 1e-6` across all bars after warm-up (`slowPeriod + signalPeriod - 2`). |
| **Verification Method** | `TC-QNT-004` golden-vector unit test. |
| **Related Audit Finding** | `AUD-019` |
| **Related Requirement** | `FR-006`, `NFR-003` |
| **Owner Decision** | `Not Required` |
| **Closure Evidence** | Pending (`WP-03`) |

### `GAP-013` — Auth Rate Limiting, MFA, Session Revocation & WS Ticket Auth
| Field | Value |
|---|---|
| **Gap ID** | `GAP-013` |
| **Title** | Missing Login Rate Limiting, TOTP MFA (`SEC-006`), Server-Side `jti` Revocation, Fail-Fast Production Secret, Constant-Time Env Passcode Hash, & WS Ticket Auth |
| **Domain** | Application Security (`COMP-AUTH`, `COMP-API`) |
| **Severity** | `Critical` |
| **Priority** | `P0` |
| **Status** | `Open` |
| **Evidence Classification** | `Verified` |
| **Evidence** | `src/server/auth.ts:5-149`; `server.ts:93-125, 456-485, 927-933`; `src/App.tsx:242-245` |
| **Current Condition** | Unlimited login attempts; ephemeral random session secret fallback; raw length leak in env passcode comparison; no `POST /auth/logout` `jti` revocation; no TOTP MFA for Live authorization; `/ws/stream?token=` exposes Bearer token in URL query string. |
| **Expected Condition** | (1) Crash/refuse boot in `NODE_ENV=production` if `ATHEER_SESSION_SECRET` missing/weak; (2) Hash/HMAC env passcode before `timingSafeEqual`; (3) Rate-limit `/auth/login` (`5 fails / 15m` -> `429` + audit); (4) Persist revoked `jti` (`POST /auth/logout`); (5) Require TOTP MFA (`SEC-006`) on Live authorization & live connect; (6) Issue short-lived single-use WS ticket (`POST /api/v1/auth/ws-ticket`) instead of passing long-lived JWT/HMAC in query URL. |
| **Root Cause** | Security hardening controls were deferred to Gate `G9` (`WP-007`), leaving local-only security posture. |
| **Impact** | Exposing the server outside `localhost` risks brute-force login, un-revocable token hijacking, and single-factor Live authorization. |
| **Dependencies** | `GAP-009` |
| **Remediation** | Harden `src/server/auth.ts`, add `revoked_sessions` / `rate_limits` / TOTP secret storage, update `App.tsx` Lock Session & WS handshake. |
| **Acceptance Criteria** | `429` on 6th bad login; `401` on revoked token after logout; Live auth rejects without valid 6-digit TOTP; production boot fails without explicit 32+ byte secret; WS refuses reused/expired ticket. |
| **Verification Method** | `TC-SEC-004`, `TC-SEC-005` + custom security test suite. |
| **Related Audit Finding** | `AUD-004` |
| **Related Requirement** | `SEC-001`, `SEC-002`, `SEC-006`, `TH-001`, `TH-003` |
| **Owner Decision** | `Not Required` (TOTP enrollment occurs operationally with Owner at `G9`) |
| **Closure Evidence** | Pending (`WP-07`) |

### `GAP-014` — PostgreSQL 16 Production Adapter & Backup/Restore Drill
| Field | Value |
|---|---|
| **Gap ID** | `GAP-014` |
| **Title** | Missing PostgreSQL 16 Driver (`pg`), Dialect Abstraction, `schema_migrations`, & Tested PITR/Backup Restore Drill |
| **Domain** | Database & Production Infrastructure (`COMP-DB`, `13-INFRASTRUCTURE`) |
| **Severity** | `High` |
| **Priority** | `P2` |
| **Status** | `Open` |
| **Evidence Classification** | `Verified` |
| **Evidence** | `package.json`; `src/server/db.ts:1-24`; `13-INFRASTRUCTURE/Backup-Recovery.md` |
| **Current Condition** | Synchronous `node:sqlite` hardcoded; zero `pg` support or backup/restore scripts. |
| **Expected Condition** | Async repository layer supporting SQLite WAL (dev/CI) and PostgreSQL 16 (`pg` + `NUMERIC(18,8)` + SSL + migration runner) when `DATABASE_URL` is configured, plus scripted encrypted backup and tested restore drill achieving `RPO <= 24h`, `RTO <= 30m`. |
| **Root Cause** | Deferred to Gate `G9` (`WP-007` / `OD-01`). |
| **Impact** | Blocks cloud production deployment (`G9`). |
| **Dependencies** | `GAP-008`, Owner `OD-01` (cloud region / managed PG choice) |
| **Remediation** | Implement `DbClient` adapter (`sqlite` + `pg`), refactor synchronous DB calls cleanly where async is needed, write backup/restore scripts and execute `TC-OPS-003` drill. |
| **Acceptance Criteria** | Migration `001` & full test suite pass against PostgreSQL 16 container; restore drill recovers synthetic trades within `RTO <= 30m`. |
| **Verification Method** | PG16 CI integration job + `TC-OPS-003` drill report. |
| **Related Audit Finding** | `AUD-012` |
| **Related Requirement** | `ADR-012`, `OPS-REQ-003`, `OD-01` |
| **Owner Decision** | `Required` (`OD-01` target cloud region & managed PG selection) |
| **Closure Evidence** | Pending (`WP-08`) |

### `GAP-015` — Owner Bootstrap Protection, `/broker/time` Validation & Security Headers
| Field | Value |
|---|---|
| **Gap ID** | `GAP-015` |
| **Title** | Unprotected First-Caller `/auth/claim`, Unvalidated `/broker/time` Body, & Missing Express Security Headers |
| **Domain** | Application Security (`COMP-API`, `COMP-AUTH`) |
| **Severity** | `High` |
| **Priority** | `P0` |
| **Status** | `Open` |
| **Evidence Classification** | `Verified` |
| **Evidence** | `server.ts:51-91, 273-274`; `src/server/auth.ts:40-62` |
| **Current Condition** | Anyone reaching `/api/v1/auth/claim` first claims ownership if `ATHEER_OWNER_PASSCODE` is unset; `/broker/time` skips Zod; no `helmet` / CSP / HSTS headers. |
| **Expected Condition** | Require `ATHEER_BOOTSTRAP_TOKEN` header/body proof (or loopback/pre-configured passcode) before `/auth/claim` succeeds in production; validate `/broker/time` via Zod `z.object({ environment: z.enum(['DEMO', 'LIVE']) })`; enforce `helmet` CSP + `X-Content-Type-Options: nosniff` + `X-Frame-Options: DENY`. |
| **Root Cause** | Localhost first-run UX prioritized over hostile-network hardening. |
| **Impact** | First-caller cloud takeover vulnerability (`TH-001`) and missing browser security headers. |
| **Dependencies** | None |
| **Remediation** | Install `helmet`, add `ATHEER_BOOTSTRAP_TOKEN` guard to `/auth/claim`, add Zod schema to `/broker/time`. |
| **Acceptance Criteria** | Remote claim without valid bootstrap token returns `403`; malformed `/broker/time` returns `400 VALIDATION_ERROR`; HTTP responses carry strict security headers. |
| **Verification Method** | Supertest security assertions. |
| **Related Audit Finding** | `AUD-014` |
| **Related Requirement** | `SEC-001`, `SEC-002`, `TH-001` |
| **Owner Decision** | `Not Required` |
| **Closure Evidence** | Pending (`WP-07`) |

### `GAP-016` — Operational Observability, Correlation Logs & Live Health Probe
| Field | Value |
|---|---|
| **Gap ID** | `GAP-016` |
| **Title** | Missing Structured JSON Logger, `X-Correlation-Id` Middleware, DB-Probing `/system/health` (`503`), & Metrics |
| **Domain** | Operational Infrastructure (`COMP-OBS`) |
| **Severity** | `High` |
| **Priority** | `P2` |
| **Status** | `Open` |
| **Evidence Classification** | `Verified` |
| **Evidence** | `server.ts:55-62, 972-977`; `13-INFRASTRUCTURE/Monitoring.md` |
| **Current Condition** | Static `200 OK` health endpoint; plain `console.log`/`error`; zero correlation ID propagation; zero metrics. |
| **Expected Condition** | `GET /api/v1/system/health` executes `SELECT 1` and returns `503` if DB unavailable; `X-Correlation-Id` assigned per request and passed into `audit_events`/structured JSON logs (`pino` with secret redaction); `/metrics` (auth-gated) exposes latency/order/risk counters. |
| **Root Cause** | Deferred to Gate `G9` (`WP-007`). |
| **Impact** | Poor incident diagnostics and blind orchestrator liveness probes. |
| **Dependencies** | `GAP-014` (supports both SQLite & PG probe) |
| **Remediation** | Implement `src/server/logger.ts`, correlation middleware, live health DB check, and Prometheus metrics registry. |
| **Acceptance Criteria** | Simulated DB outage returns `503` on `/system/health`; logs emit valid JSON with `correlationId` and zero credential leakage. |
| **Verification Method** | `TC-OPS-001`, `TC-OPS-002`. |
| **Related Audit Finding** | `AUD-017` |
| **Related Requirement** | `OPS-REQ-001`, `OPS-REQ-002` |
| **Owner Decision** | `Not Required` |
| **Closure Evidence** | Pending (`WP-08`) |

### `GAP-017` — Documentation Status Contradictions & Governance Alignment
| Field | Value |
|---|---|
| **Gap ID** | `GAP-017` |
| **Title** | Contradictory Gate `G7` Status (`Project-Vision.md:62` vs `Engineering-Readiness-Review.md:89`), `Test-Cases.md:20` Count (`66` vs `68`), RTM/API Overclaims, & Manifest `N/A` Commit |
| **Domain** | Engineering Governance & Documentation |
| **Severity** | `High` |
| **Priority** | `P1` |
| **Status** | `Open` |
| **Evidence Classification** | `Verified` |
| **Evidence** | `Project-Vision.md:62`; `Engineering-Readiness-Review.md:89`; `Test-Cases.md:20`; `Approved-Baseline-Manifest.md:26`; `API-Specification.md:43`; `Requirements-Traceability-Matrix.md` |
| **Current Condition** | Baseline contains conflicting `G7` completion assertions, a `"66"` vs `68` test count typo, premature `IMPLEMENTED` marks on `FR-008..012` / `API-004` (`5 fail/15m`), and `N/A` commit reference in Manifest. (Preserved untouched during this read-only audit per §18.) |
| **Expected Condition** | Upon Owner approval of `WP-00`, synchronize `G7 = IN_PROGRESS (Blocked on WP-01..WP-04)`, `Test-Cases.md` count `= 68`, RTM/API split status (`CORE_IMPLEMENTED / PARTIAL`), and Manifest SHA/Commit (`9ecaf20c`+). |
| **Root Cause** | Rapid Stage 1->2->3 documentation iterations prior to final Git commit & independent code audit. |
| **Impact** | Misleads stakeholders on true Gate `G7` verification status. |
| **Dependencies** | Owner authorization (`G6` / `WP-00`) to amend protected baseline docs |
| **Remediation** | Execute `WP-00` targeted baseline errata / amendment commit after Owner approval of this audit package. |
| **Acceptance Criteria** | Cross-document audit script passes `0` gate/count/status contradictions and regenerated `Approved-Baseline-Manifest.md` matches HEAD SHA-256 `100%`. |
| **Verification Method** | Automated cross-document consistency script + SHA-256 manifest verifier. |
| **Related Audit Finding** | `AUD-015`, `AUD-020`, `AUD-025` |
| **Related Requirement** | Prompt §21, `Implementation-Roadmap.md` §4 DoD |
| **Owner Decision** | `Required` (Authorization required before editing protected baseline / `Approved-Baseline-Manifest.md`) |
| **Closure Evidence** | Pending (`WP-00`) |

### `GAP-018` — AI Model Externalization, Context Accuracy & Failure Isolation Tests
| Field | Value |
|---|---|
| **Gap ID** | `GAP-018` |
| **Title** | Hardcoded Unverified `gemini-4-hydrogen` Model Alias, Static `dailyLossPct: 0`, and Missing `TC-AI-001,002` Tests |
| **Domain** | AI Advisory Engine (`COMP-AI`) |
| **Severity** | `Medium` |
| **Priority** | `P2` |
| **Status** | `Open` |
| **Evidence Classification** | `Verified` / `Unverified` |
| **Evidence** | `src/server/aiService.ts:52`; `server.ts:872` |
| **Current Condition** | Model ID hardcoded; `dailyLossPct` always `0`; zero mocked Gemini error/malformed-JSON tests. |
| **Expected Condition** | `process.env.GEMINI_MODEL` configurable with verified default; real `dailyLossPct` computed from `portfolio_snapshots`; automated unit tests proving `502` fail-safe isolation and `advisoryOnly=true` enforcement. |
| **Root Cause** | V1 AI endpoint created prior to `portfolio_snapshots` and test suite. |
| **Impact** | Rigid model configuration and understated drawdown warnings in AI prompt context. |
| **Dependencies** | `GAP-003` (true `dailyLossPct` helper), `GAP-009` |
| **Remediation** | Parameterize `GEMINI_MODEL`, pass real `dailyLossPct`, add `TC-AI-001`/`002` tests. |
| **Acceptance Criteria** | Malformed Gemini response returns `502` with zero trading side effects; live/mock prompt includes real account daily loss. |
| **Verification Method** | `TC-AI-001`, `TC-AI-002`. |
| **Related Audit Finding** | `AUD-021` |
| **Related Requirement** | `FR-017`, `ADR-009` |
| **Owner Decision** | `Not Required` |
| **Closure Evidence** | Pending (`WP-06`) |

### `GAP-019` — Production Secrets Management & Broker Credential Memory Purge
| Field | Value |
|---|---|
| **Gap ID** | `GAP-019` |
| **Title** | `CapitalComAdapter.disconnect()` Retains Credentials in RAM; `.env.example` & Secret-Manager Guidance Incomplete |
| **Domain** | Security & Secrets (`COMP-BRK`, `11-SECURITY`) |
| **Severity** | `Medium` |
| **Priority** | `P2` |
| **Status** | `Open` |
| **Evidence Classification** | `Verified` |
| **Evidence** | `src/server/capitalAdapter.ts:43, 377-393`; `.env.example` |
| **Current Condition** | `disconnect()` retains `this.credentials[env]` in RAM; `.env.example` lists only `GEMINI_API_KEY` and `APP_URL`. |
| **Expected Condition** | Clear UI-supplied credentials from RAM on explicit disconnect (`purgeCredentials = true`), document all required env vars safely in `.env.example` (no secrets), and verify production secret-manager injection in Gate `G9` runbook. |
| **Root Cause** | UX convenience to allow reconnect without re-typing creds. |
| **Impact** | Extended credential dwell time in server process memory. |
| **Dependencies** | `GAP-007` |
| **Remediation** | Purge non-env credentials on `POST /broker/disconnect` (keeping env-sourced vault distinct), update `.env.example`. |
| **Acceptance Criteria** | After `disconnect()`, UI-injected credentials return `hasSessionCredentials: false` and cannot reconnect without re-entry. |
| **Verification Method** | Unit test on `CapitalComAdapter.disconnect()`. |
| **Related Audit Finding** | `AUD-022` |
| **Related Requirement** | `SEC-003`, `TH-004` |
| **Owner Decision** | `Not Required` |
| **Closure Evidence** | Pending (`WP-07`) |

### `GAP-020` — Contract, Concurrency & Crash-Recovery Verification Suites
| Field | Value |
|---|---|
| **Gap ID** | `GAP-020` |
| **Title** | Absence of Broker Contract Validation, Concurrent Risk/Execution Locking (`BEGIN IMMEDIATE`), and Crash-Recovery Tests |
| **Domain** | Testing, Concurrency & Reliability (`COMP-RISK`, `COMP-EXEC`, `COMP-BRK`) |
| **Severity** | `High` |
| **Priority** | `P1` |
| **Status** | `Open` |
| **Evidence Classification** | `Verified` |
| **Evidence** | `src/server/executionGateway.ts:6-232`; `src/server/riskEngine.ts:17-404` |
| **Current Condition** | No per-account execution mutex/`BEGIN IMMEDIATE` lock between `riskEngine` check and `orders` insert; no Zod validation on Capital.com response schemas; no concurrency or crash-recovery test harness. |
| **Expected Condition** | Account-scoped async mutex / DB transaction serialization prevents concurrent TOCTOU breaches of `maxConcurrentPositions` or `maxInstrumentExposurePct`; Capital.com responses validated with Zod; automated contract, `Promise.all` concurrency, and mid-submit crash-recovery tests pass. |
| **Root Cause** | Single-user sequential assumption during V1 implementation. |
| **Impact** | Simultaneous multi-strategy or double-click intents can race past position count or exposure caps. |
| **Dependencies** | `GAP-002`, `GAP-007`, `GAP-009` |
| **Remediation** | Add per-account mutex in `riskEngine`/`executionGateway`, add Zod response parsers in `capitalAdapter.ts`, and write contract, concurrency, and recovery test suites. |
| **Acceptance Criteria** | 10 concurrent `Promise.all` BUY orders with `maxConcurrentPositions = 2` result in at most `2` broker submissions and `8` clean rejections; malformed broker payload triggers safe `502`/reject. |
| **Verification Method** | Automated concurrency, contract, and restart-recovery suites (`TC-CNT-001`, `TC-ORD-005..007`). |
| **Related Audit Finding** | `AUD-023` |
| **Related Requirement** | `NFR-002`, `NFR-006`, `RSK-REQ-003` |
| **Owner Decision** | `Not Required` |
| **Closure Evidence** | Pending (`WP-01` scaffolding, `WP-04` mutex/tests, `WP-08` PG soak) |

### `GAP-021` — Frontend Production Bundle Optimization (`mermaid` Lazy Load)
| Field | Value |
|---|---|
| **Gap ID** | `GAP-021` |
| **Title** | Static `mermaid` Import Inflates Main JS Bundle to `1,562.50 kB` |
| **Domain** | Frontend Performance (`COMP-UI`) |
| **Severity** | `Low` |
| **Priority** | `P3` |
| **Status** | `Open` |
| **Evidence Classification** | `Verified` |
| **Evidence** | `vite build` output (`1,562.50 kB` main chunk, `1,502.50 kB` `elk` chunk); `src/components/DocsRepositoryView.tsx` |
| **Current Condition** | `mermaid` bundled eagerly into initial load chunk. |
| **Expected Condition** | `DocsRepositoryView.tsx` loads `mermaid` dynamically (`import('mermaid')`) only when viewing docs containing Mermaid fences. |
| **Root Cause** | Top-level static ES import in `DocsRepositoryView.tsx`. |
| **Impact** | Unnecessary initial payload size (~1.5 MB). |
| **Dependencies** | None |
| **Remediation** | Refactor to `const mermaid = (await import('mermaid')).default` inside render effect + lazy-route `DocsRepositoryView`. |
| **Acceptance Criteria** | Main production bundle size `< 500 kB` (excluding lazy docs/chart chunks); Mermaid diagrams still render in Docs tab. |
| **Verification Method** | `npm run build` chunk report. |
| **Related Audit Finding** | `AUD-024` |
| **Related Requirement** | `NFR-001` |
| **Owner Decision** | `Not Required` |
| **Closure Evidence** | Pending (`WP-06`) |

---

## 10. Dependency and Blocker Analysis

```mermaid
flowchart TD
    G17["GAP-017 (P1): Gov/Doc Alignment (WP-00)"] --> G09["GAP-009 (P0): Vitest + CI Foundation (WP-01)"]
    G09 --> G07["GAP-007 (P1): IBrokerAdapter + Mock + WS Reconnect (WP-02)"]
    G09 --> G08["GAP-008 (P1): Migration 001 20 Tables + Event Writers (WP-02)"]
    G07 & G08 --> G06["GAP-006 (P1): Modify/Close OMS + Periodic Reconcile (WP-03)"]
    G07 & G08 --> G04["GAP-004 (P1): StrategyOrchestrator + Bar Dedupe (WP-03)"]
    G08 --> G01["GAP-001 (P0): FX Conversion & Mismatch Block (WP-04)"]
    G08 --> G02["GAP-002 (P0): Unresolved Order / Unknown Pos Lock (WP-04)"]
    G01 & G02 & G07 --> G03["GAP-003 (P0): Full Risk Rules + E-Stop L3/L5 (WP-04)"]
    G09 --> G10["GAP-010 (P0): Decimal Financial Math (WP-04)"]
    G09 --> G20["GAP-020 (P1): Contract/Concurrency/Recovery Tests (WP-01/04/08)"]
    G01 & G02 & G03 & G04 & G06 & G10 & G20 --> G05["GAP-005 (P1/Crit): Gate G8 Demo Acceptance (WP-05, Needs ASM-02)"]
    G06 & G08 --> G11["GAP-011 (P1): SCR-015..017, API-024/027, SL/TP UI (WP-06)"]
    G03 & G09 --> G18["GAP-018 (P2): AI Context/Model Hardening (WP-06)"]
    G09 --> G13["GAP-013 (P0 Prod): Rate Limit, MFA, jti Revoke, WS Ticket (WP-07)"]
    G09 --> G15["GAP-015 (P0 Prod): Bootstrap Guard, Headers, Zod (WP-07)"]
    G07 --> G19["GAP-019 (P2): Secret Purge & .env.example (WP-07)"]
    G08 & G13 & G15 --> G14["GAP-014 (P2): PostgreSQL 16 + PITR Drill (WP-08, Needs OD-01)"]
    G14 --> G16["GAP-016 (P2): JSON Logs, 503 Health Probe, Metrics (WP-08)"]
    G05 & G13 & G14 & G15 & G16 & G19 --> G10_GATE["Gate G10: Owner Live Auth (WP-09, Needs OD-02)"]
```

- **Hard Technical Blockers for Unattended Demo (`G8`)**: `GAP-001`, `GAP-002`, `GAP-003`, `GAP-004`, `GAP-006`, `GAP-007`, `GAP-008`, `GAP-009`, `GAP-010`, `GAP-020`.
- **Hard Operational Blocker for `GAP-005` (`G8`)**: Owner provision of Capital.com Demo credentials (`ASM-02`).
- **Hard Blockers for Public / Cloud Deployment (`G9`)**: `GAP-013`, `GAP-014`, `GAP-015`, `GAP-016`, `GAP-019`, plus Owner cloud/PG decision `OD-01`.
- **Hard Gate for Live Trading (`G10`)**: `G8` + `G9` + Owner `OD-02` risk limits + TOTP MFA + `"AUTHORIZE LIVE CAPITAL"`.

---

## 11. Security and Financial Safety Gaps

- **Financial Safety (`P0`)**: `GAP-001` (Currency `FX=1.0`), `GAP-002` (Unresolved Order/Position Lock), `GAP-003` (Drawdown/Exposure/MinStop/Step/DailyLoss/E-Stop L3+L5), `GAP-010` (Decimal Arithmetic), `GAP-020` (Execution Concurrency Mutex).
- **Application Security (`P0`/`P2`)**: `GAP-013` (Rate Limit, TOTP MFA, `jti` Revocation, Fail-Fast Secret, Constant-Time Env Passcode, WS Ticket Auth), `GAP-015` (Bootstrap `/auth/claim` Guard, Security Headers, `/broker/time` Zod), `GAP-019` (Credential Heap Purge & Secrets Config).

---

## 12. Trading Execution Gaps

- `GAP-002`: Missing `SUBMISSION_UNKNOWN`/`RECONCILING`/`*_UNKNOWN` execution lock & startup sweep.
- `GAP-004`: Missing `StrategyOrchestrator` automated closed-bar execution & 3-loss L1 breaker.
- `GAP-006`: Position modify/close bypassing `executionGateway` & missing working-order cancellation (`L3`).
- `GAP-020`: Missing per-account mutex / `BEGIN IMMEDIATE` serialization between risk evaluation and order insertion.

---

## 13. Market Data Gaps

- `GAP-004`: No `market_candles` persistence or `(epic, resolution, timestamp_utc)` closed-bar deduplication.
- `GAP-007`: No WS exponential-backoff reconnect, no automatic stale marking on WS disconnect, and clamping instead of dropping crossed quotes (`ask < bid`).

---

## 14. Capital.com Integration Gaps

- `GAP-005`: Live Demo API never executed against `demo-api-capital.backend-capital.com` (`ASM-02`).
- `GAP-007`: Concrete singleton lacks `IBrokerAdapter` / `MockBrokerAdapter`, `POST /api/v1/session` `1 req/s` limiter, `AbortSignal.timeout`, `401` session invalidation, `429` retry/backoff, and `cancelWorkingOrder()`.
- `GAP-019`: `disconnect()` leaves plaintext credentials in `this.credentials` RAM.
- `GAP-020`: Missing Zod response schema validation for incoming Capital.com payloads.

---

## 15. Database and Persistence Gaps

- `GAP-008`: Runtime `db.ts` omits `7` Migration `001` tables (`order_events`, `executions`, `position_events`, `reconciliation_records`, `portfolio_snapshots`, `market_candles`, `notifications`) and all `13` explicit indexes.
- `GAP-014`: No `pg` driver, async repository abstraction, `schema_migrations` ledger, `DATABASE_URL` support, or backup/PITR drill scripts (`OD-01`).

---

## 16. Testing and CI/CD Gaps

- `GAP-009`: Zero test files, zero test runner (`vitest`/`supertest`), zero CI workflows (`.github/workflows/ci.yml`), `63/68` `TC-*` unexecuted.
- `GAP-020`: Missing Contract, Concurrency, and Crash-Recovery test suites (`TC-CNT-001`, `TC-ORD-005..007`).

---

## 17. Operational Readiness Gaps

- `GAP-016`: Static `200 OK` `/system/health` without DB `SELECT 1` probe (`503`), plain `console` logging without `X-Correlation-Id` or secret redaction, and no metrics counters.
- `GAP-014`: Missing tested backup/restore automation (`RPO <= 24h`, `RTO <= 30m`).
- `GAP-018`: Hardcoded AI model alias and `dailyLossPct: 0` context bug.

---

## 18. Documentation and Governance Gaps

- `GAP-017`: `Project-Vision.md:62` overstates `G7` as `IMPLEMENTED`; `Test-Cases.md:20` states `66` vs `68` actual rows; `Approved-Baseline-Manifest.md:26` lists `N/A` commit; `API-Specification.md:43` and `Requirements-Traceability-Matrix.md` mark unimplemented features `IMPLEMENTED`.

---

## 19. Gap Closure Verification Requirements

No `GAP-*` entry may transition from `Open` / `Blocked` to `Resolved` without:
1. Code/config committed to an audited Git commit SHA on `AtheerTrader/AtheerOS`.
2. Passing `npm run lint` (`tsc --noEmit`), `npm run build`, and `dist/` zero-secret scan.
3. Passing automated `TC-*` test assertion(s) specifically mapped in the Gap's `Verification Method` recorded in CI logs.
4. Explicit Owner sign-off recorded wherever `Owner Decision = Required` (`GAP-005`, `GAP-014`, `GAP-017`).

---

## 20. Outstanding Owner Decisions

| Decision ID | Related Gap(s) | Decision Required from Project Owner | Impact if Pending | Target Gate | Status |
|---|---|---|---|---|---|
| **`OD-AUD-01`** | All (`ATP-AUD-IND-001`, `ATP-GAP-REG-001`, `ATP-REC-PLAN-001`) | Formal Owner review & acceptance of this Audit, Gap Register, and Recovery Plan | Recovery Work Packages `WP-00..WP-09` lack formal baseline authorization | Immediate | `OWNER_DECISION_REQUIRED` |
| **`OD-03`** / **`GAP-017`** | `GAP-017` | Authorize `WP-00` errata amendment to reconcile `G7`, `68` TCs, RTM split status, and `Approved-Baseline-Manifest.md` (`9ecaf20c`) | Baseline docs retain `Project-Vision.md:62` `G7=IMPLEMENTED` contradiction | Gate `G6` | `OWNER_DECISION_REQUIRED` |
| **`ASM-02`** | `GAP-005` | Supply Capital.com **Demo** API key, identifier, and password securely at runtime | `WP-05` (`ATP-DEMO-001` 33-step live Demo verification) stays `Blocked` | Gate `G8` | `OWNER_DECISION_REQUIRED` |
| **`OD-01`** | `GAP-014` | Approve cloud hosting region and managed PostgreSQL 16 cutover window | Blocks `WP-08` Gate `G9` cloud deployment configuration | Gate `G9` | `OWNER_DECISION_REQUIRED` |
| **`OD-02`** | `WP-09` (Stage 7) | Authorize Live Capital limits (`maxLeverage`, `maxDailyLossPct`, `maxDrawdownPct`, `maxInstrumentExposurePct`), TOTP enrollment, and `"AUTHORIZE LIVE CAPITAL"` | Live Capital trading (`allow_live_execution = 0`) remains strictly `DISABLED` | Gate `G10` | `OWNER_DECISION_REQUIRED` |

---

## 21. Gap Closure Summary

| Metric | Count | Details |
|---|---|---|
| **Total Tracked Implementation Gaps** | **`21`** | `GAP-001` through `GAP-021` |
| **Open Gaps** | **`20`** | Ready for sequenced engineering execution (`WP-00`–`WP-08`) |
| **Blocked Gaps** | **`1`** | `GAP-005` (Blocked on `WP-01..04` + Owner `ASM-02` Demo credentials) |
| **Resolved Gaps (Code Verified at `9ecaf20c`)** | **`0`** | (`GAP-004..012` from `ATP-S3-GAP-001` were doc-only remediations prior to `9ecaf20c`) |
| **By Severity — Critical** | **`5`** | `GAP-001, GAP-002, GAP-005, GAP-009, GAP-013` |
| **By Severity — High** | **`11`** | `GAP-003, GAP-004, GAP-006, GAP-007, GAP-008, GAP-010, GAP-014, GAP-015, GAP-016, GAP-017, GAP-020` |
| **By Severity — Medium** | **`4`** | `GAP-011, GAP-012, GAP-018, GAP-019` |
| **By Severity — Low** | **`1`** | `GAP-021` |
| **By Priority — P0 (Immediate Safety/Security/QA Blocker)** | **`7`** | `GAP-001, GAP-002, GAP-003, GAP-009, GAP-010, GAP-013, GAP-015` |
| **By Priority — P1 (Demo & Core Completion)** | **`8`** | `GAP-004, GAP-005, GAP-006, GAP-007, GAP-008, GAP-011, GAP-017, GAP-020` |
| **By Priority — P2 (Production Maturity)** | **`5`** | `GAP-012, GAP-014, GAP-016, GAP-018, GAP-019` |
| **By Priority — P3 (Optimization)** | **`1`** | `GAP-021` |
