# Complete End-to-End Capital.com Demo Trading Lifecycle Specification (33 Steps)

**Document ID:** ATP-DEMO-001  
**Document Title:** 33-Step End-to-End Capital.com Demo Trading Lifecycle & Acceptance Specification  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (Core Runtime Implemented; Live Credential Gate G8 `PENDING OWNER DEMO CREDENTIALS`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Chief Systems Architect & QA Lead  
**Owner:** Project Owner  
**Source Baseline:** Stage 2 Master Prompt §5.17, `ATP-TST-001`, `ATP-EXEC-001`  
**Related Documents:** `ATP-BRK-001`, `ATP-RSK-001`, `ATP-OMS-001`, `ATP-POS-001`, `ATP-TST-002`  
**Dependencies:** All Workstreams A–P  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Chief Systems Architect | Defined complete 33-step Demo trading lifecycle with component, I/O, interface, state transition, failure/recovery, audit, verification, and Mermaid sequence diagram. |

---

## 1. End-to-End Demo Trading Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    participant OWN as Owner / Strategy
    participant AUTH as auth.ts
    participant BRK as capitalAdapter.ts
    participant MD as Market Data & Quant
    participant RISK as riskEngine.ts
    participant GW as executionGateway.ts
    participant CAP as Capital.com Demo API/WS
    participant DB as SQLite / PG Ledger

    OWN->>AUTH: Login -> Bearer Token
    OWN->>BRK: Connect Demo (POST /api/v1/broker/connect)
    BRK->>CAP: encryptionKey + RSA POST /session
    CAP-->>BRK: CST + X-SECURITY-TOKEN
    BRK->>CAP: GET /accounts & /markets
    BRK->>CAP: WS Subscribe <= 40 Epics (GOLD, OIL_CRUDE)
    CAP-->>MD: Streaming Bid/Ask + GET /prices Candles
    MD->>MD: Validate Freshness -> Indicators -> Strategy Signal
    MD->>RISK: evaluateTradingIntent()
    RISK->>DB: Persist trading_intents & risk_assessments (APPROVED 60s)
    RISK-->>OWN: Assessment Token
    OWN->>GW: POST /api/v1/orders (idempotencyKey)
    GW->>DB: INSERT orders (SUBMISSION_PENDING)
    GW->>CAP: POST /api/v1/positions (120ms queue)
    CAP-->>GW: { dealReference }
    GW->>CAP: GET /api/v1/confirms/{dealReference}
    CAP-->>GW: { dealStatus: ACCEPTED, dealId }
    GW->>CAP: GET /api/v1/positions (Reconcile -> OPEN)
    Note over OWN,CAP: Continuous Monitoring & Protective SL/TP Updates
    OWN->>GW: Close Position (DELETE /positions/{dealId})
    GW->>CAP: Close + Confirm + Reconcile -> CLOSED + Realized PnL
    GW->>DB: Immutable audit_events Trail
```

---

## 2. Complete 33-Step Lifecycle Engineering Matrix

| # | Lifecycle Step | Component | Input -> Output | Interface / Endpoint | State Transition | Failure -> Recovery | Audit & Verification |
|---|---|---|---|---|---|---|---|
| 1 | Connect Capital.com Demo | `COMP-BROKER` | Demo host select -> `DEMO` mode active | `POST /api/v1/broker/connect` | `DISCONNECTED -> CONNECTING` | Missing creds -> `502` + prompt creds | `BROKER_CONNECT_FAILED` / `TC-INT-001` |
| 2 | Authenticate | `COMP-BROKER` | `apiKey, id, pass` -> RSA encrypted auth | `GET /encryptionKey`, `POST /session` | `CONNECTING -> AUTHENTICATING` | HTTP 401 -> clear creds & fail closed | Audit `BROKER_CONNECT_FAILED` / `TC-INT-002` |
| 3 | Establish Valid Session | `COMP-BROKER` | Headers `CST`, `X-SECURITY-TOKEN` -> RAM session + 8m ping | RAM Vault + `GET /ping` | `AUTHENTICATING -> CONNECTED` | Missing headers -> abort connect | `BROKER_CONNECTED` / `TC-INT-001` |
| 4 | Retrieve Account Info | `COMP-BROKER` | Session headers -> `accounts[]` | `GET /api/v1/accounts` | Upsert `trading_accounts` | API fail -> block Risk Engine | Account sync test `TC-INT-003` |
| 5 | Retrieve Currency & Margin | `COMP-BROKER`, `COMP-DB` | Account payload -> `currency, balance, available, equity` | `syncAccounts()` | Populate margin metrics | Equity `<=0` -> fail closed | `ACCOUNT_STATE_VALIDITY` / `TC-RSK-002` |
| 6 | Discover Eligible Instruments | `COMP-BROKER` | Search `"GOLD"` / `"OIL"` -> matching Epics | `GET /api/v1/markets` | Seed/read `instruments` | Search error -> `502` | `TC-INT-004` |
| 7 | Retrieve Instrument Specs | `COMP-BROKER`, `COMP-DB` | Epic -> `minSize, increment, marginRate, status` | `GET /api/v1/markets/{epic}` | Store `TRADEABLE` & limits | Unknown Epic -> Risk rejects | `TC-RSK-004` |
| 8 | Establish Market-Data Subs | `COMP-MD` | `subscribed=1` list -> WS `marketData.subscribe` | `POST /instruments/subscribe` | `subscribedCount <= 40` | 41st Epic -> `400` cap | `TC-INT-004` |
| 9 | Validate Incoming Prices | `COMP-MD` | WS `{bid, ofr, ts}` -> `MarketQuote` | `latestQuotes` cache | `quality = VALID \| STALE` | Crossed/NaN dropped; stale flagged | `TC-RSK-005` |
| 10 | Build / Retrieve Candles | `COMP-MD` | `epic, resolution` -> UTC sorted `Candle[]` | `GET /api/v1/prices/{epic}` | Finalized bars `<= 1000` | Disconnected -> explicit empty | `TC-MD-003` |
| 11 | Calculate Technical Indicators | `COMP-QUANT` | `Candle[]` -> EMA, RSI, ATR, BB, MACD, ADX | `quantEngine.ts` | Pure in-memory vectors | `<55` bars -> safe `null` | `TC-QNT-001..005` |
| 12 | Evaluate Strategy | `COMP-STRAT` | Finalized bar + indicators -> `StrategySignal \| null` | `evaluateStrategyAtBar()` | Bar-close deduplication | Insufficient warmup -> `null` | `TC-STRAT-001` |
| 13 | Generate Trading Decision | `COMP-ORCH` / `COMP-UI` | Signal / manual ticket -> candidate intent | `TradingIntentInput` | Conflict check (`HOLD` on oppose) | Opposing signals -> cancel both | `STRATEGY_CONFLICT` audit |
| 14 | Validate Decision | `COMP-API` | JSON payload -> Zod validated input | `POST /api/v1/risk/evaluate` | Schema valid | Invalid numbers -> `400` | `TC-API-002` |
| 15 | Submit Risk Evaluation | `COMP-RISK` | `TradingIntentInput` -> 9-layer checks | `evaluateTradingIntent()` | `CREATED -> RISK_PENDING` | Any missing metric -> `REJECTED` | `RISK_ASSESSMENT_*` |
| 16 | Calculate Authorized Quantity | `COMP-RISK` | $E, r, D, \Delta Q$ -> $Q_{\text{allowed}}$ | `floorToIncrement()` | Check $Q_{\text{req}} \le Q_{\text{allowed}}$ | Over-budget -> `REJECTED` | `TC-RSK-003` |
| 17 | Create Order Intent | `COMP-RISK`, `COMP-DB` | Validated intent -> `trading_intents` + 60s `risk_assessments` | SQLite/PG commit | `RISK_PENDING -> RISK_APPROVED` | DB write fail -> abort | `TC-RSK-001` |
| 18 | Validate Execution Auth | `COMP-EXEC` | `intentId, assessmentId, idempotencyKey` -> verified | `POST /api/v1/orders` | `RISK_APPROVED -> SUBMISSION_PENDING` | Expired (`>60s`) -> `403` | `TC-ORD-007` |
| 19 | Submit Order | `COMP-EXEC`, `COMP-BROKER` | Enqueued `submitOrder()` -> `POST /positions` | `120ms` order queue | `SUBMISSION_PENDING -> SUBMITTED` | Timeout -> `SUBMISSION_UNKNOWN` | `TC-ORD-002,005` |
| 20 | Receive Broker Ack | `COMP-BROKER` | HTTP 200 -> `{ dealReference }` | Capital.com REST | Persist `broker_deal_reference` | 4xx/5xx -> fail/unknown | `TC-ORD-003` |
| 21 | Resolve Uncertain Outcomes | `COMP-EXEC`, `COMP-RECON` | `SUBMISSION_UNKNOWN` -> reconcile check | `GET /positions`, `/workingorders` | `SUBMISSION_UNKNOWN -> RECONCILING` | Unmatched -> `MANUAL_REVIEW` | `TC-ORD-005,006` |
| 22 | Process Execution Updates | `COMP-EXEC` | `dealReference` -> `dealStatus` | `GET /confirms/{dealReference}` | `SUBMITTED -> FILLED \| REJECTED` | Timeout -> `RECONCILING` | `ORDER_CONFIRMED` |
| 23 | Process Partial/Complete Fills | `COMP-OMS` | `confirm.level, size, dealId` -> fill record | `orders` + `executions` (`SPEC`) | `FILLED` / `PARTIALLY_FILLED` | Rejected -> `REJECTED` + reason | `TC-ORD-004` |
| 24 | Create / Update Position | `COMP-POS`, `COMP-RECON` | Broker `/positions` -> local `positions` | `reconcilePositions()` | `OPENING -> OPEN` | Sync timeout -> `OPENING_UNKNOWN` | `BROKER_POSITIONS_RECONCILED` |
| 25 | Monitor Position | `COMP-UI`, `COMP-MD` | Live WS `bid`/`ofr` + UPL -> mark-to-market | `/ws/stream` + `/state` | Continuous UPL update | WS drop -> REST poll fallback | `TC-UI-001` |
| 26 | Manage Protective Orders | `COMP-POS` | Updated `stopLoss`/`takeProfit` -> broker deal | `POST /positions/:dealId/modify` | `OPEN -> MODIFYING -> OPEN` | Broker reject -> `502`, retain old SL | `TC-POS-003` |
| 27 | Evaluate Exit Conditions | `COMP-STRAT` / `COMP-UI` | SL/TP hit, strategy exit, or manual exit | Strategy / Owner action | Trigger close | E-Stop L4 -> force close all | `TC-RSK-009` |
| 28 | Close Position | `COMP-POS`, `COMP-BROKER` | `dealId` -> `DELETE /api/v1/positions/{dealId}` | `POST /positions/:dealId/close` | `OPEN -> CLOSING` | Timeout -> `CLOSE_UNKNOWN` | `POSITION_CLOSE_REQUESTED` |
| 29 | Confirm Closure | `COMP-RECON` | Re-query `/positions` -> deal absent | `reconcilePositions()` | `CLOSING -> CLOSED` | Still open -> revert to `OPEN` | `TC-POS-001` |
| 30 | Reconcile Internal & Broker | `COMP-RECON` | `/positions` + `/accounts` -> converged state | `POST /api/v1/reconciliation/run` | Record `reconciliation_records` | Drift -> `MANUAL_REVIEW` alert | `TC-POS-002` |
| 31 | Calculate Realized P&L | `COMP-POS`, `COMP-ANALYTICS` | Broker settled balance delta + exit fill | `executions` / `trading_accounts` | Persist `realized_pnl` | Missing exit price -> sync from acct | `TC-ANA-001` |
| 32 | Persist All Events | `COMP-DB`, `COMP-AUDIT` | Intent, Risk, Order, Position, Audit rows | SQLite WAL / PG ACID tx | Append-only commit | Write error aborts operation | `TC-AUD-001` |
| 33 | Produce Auditable Record | `COMP-AUDIT`, `COMP-UI` | Correlated `correlationId` trace | `OrdersAuditView.tsx` | Complete lifecycle viewable | N/A (read-only) | **Gate G8 Demo Acceptance** |

## 3. Gate G8 Demo Acceptance Criteria

Gate G8 passes **ONLY** when live execution against Capital.com Demo produces verifiable evidence of:
1. Authenticated Demo session (`CST`) + live WebSocket quotes on `GOLD` and `OIL_CRUDE`.
2. Risk Engine rejection test (negative case) + Risk Engine approval test.
3. Confirmed Demo `BUY` or `SELL` order via `/api/v1/confirms/{dealReference}`.
4. Protective SL/TP modification + full closure + `reconcilePositions()` convergence + correlated `audit_events`.
