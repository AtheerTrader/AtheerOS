# Market Data Engine Specification

**Document ID:** ATP-MD-001  
**Document Title:** Market Data Ingestion, Normalization, Candles & Quality Controls  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (Core WS Quote Cache & Historical Mid-Candles `IMPLEMENTED`; Full Dedupe/Gap Backfill `SPECIFIED`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Quantitative Systems Architect  
**Owner:** Project Owner  
**Source Baseline:** `src/server/capitalAdapter.ts`, `ATP-PRD-001` (`PO-002`)  
**Related Documents:** `ATP-BRK-001`, `ATP-QNT-001`, `ATP-RSK-001`, `ATP-WS-001`  
**Dependencies:** `ATP-BRK-CONTRACT-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Quantitative Systems Architect | Specified ingestion pipeline, canonical quote/candle structures, validation gates, gap recovery, and retention rules. |

---

## 1. Ingestion Pipeline Diagram

```mermaid
flowchart LR
    CAP_WS["Capital.com WS (<= 40 Epics)"] --> PARSE["Frame Parser & Validator"]
    CAP_REST["Capital.com REST /prices (<= 1000 Bars)"] --> CANDLE_VAL["OHLC Mid-Price Normalizer"]
    PARSE --> QCHECK{"bid>0, ask>=bid, finite?"}
    QCHECK -- "No" --> DROP["Drop & Log Bad Tick"]
    QCHECK -- "Yes" --> CACHE["In-Memory latestQuotes Map"]
    CACHE --> FANOUT["/ws/stream Push to Browser"]
    CACHE --> RISK["Risk Engine Freshness & Spread Gate"]
    CANDLE_VAL --> DEDUPE["Deduplicate & Sort UTC Timestamps"] --> CANDLE_STORE["market_candles / Indicator Input"]
```

## 2. Market Data Validation Flow

```mermaid
flowchart TD
    IN["Incoming Tick / Candle"]
    FIN{"Finite Numbers > 0?"}
    CROSS{"Ask >= Bid?"}
    AGE{"Age <= maxDataAgeMs (15s)?"}
    SPREAD{"SpreadPct <= maxSpreadPct?"}
    JUMP{"Price Delta <= 10% Single-Tick Anomaly Cap?"}
    VALID["Mark quality = VALID -> Distribute"]
    REJECT["Mark quality = INVALID / STALE -> Block Strategy & Fail-Closed Risk"]

    IN --> FIN
    FIN -- "No" --> REJECT
    FIN -- "Yes" --> CROSS
    CROSS -- "No (Crossed Quote)" --> REJECT
    CROSS -- "Yes" --> AGE
    AGE -- "No" --> REJECT
    AGE -- "Yes" --> JUMP
    JUMP -- "No" --> REJECT
    JUMP -- "Yes" --> SPREAD
    SPREAD -- "No" --> VALID
    SPREAD -- "Yes" --> VALID
```

## 3. Canonical Market Data Contracts

### 3.1 `CanonicalQuote` (`MarketQuote` in `src/server/types.ts`)
- `instrumentId`: internal UUID (`inst-gold`)
- `brokerEpic`: Capital.com Epic (`GOLD`, `OIL_CRUDE`, `OIL_BRENT`)
- `bid`, `ask`: strictly positive finite prices; `ask >= bid`
- `mid`: `(bid + ask) / 2`
- `spread`: `max(0, ask - bid)`
- `spreadPct`: `(spread / mid) * 100`
- `brokerTimestamp`: ISO-8601 UTC from Capital.com tick (`timestamp`)
- `receivedAt`: ISO-8601 UTC server receipt clock
- `marketStatus`: `TRADEABLE | CLOSED | EDITS_ONLY | UNKNOWN`
- `dataQualityStatus`: `VALID | STALE | INVALID` (`stale: boolean` in V1)

### 3.2 `CanonicalCandle` (`Candle` in `src/server/types.ts`)
- **Construction**: Mid-price OHLC `((bid + ask) / 2)` from Capital.com `openPrice`, `highPrice`, `lowPrice`, `closePrice` + `lastTradedVolume`.
- **Timeframes Supported**: `MINUTE_5`, `MINUTE_15`, `HOUR`, `HOUR_4` (aligned strictly to UTC boundaries, e.g., `HH:00:00Z`).
- **Finalized vs Incomplete**: Strategies (`ADR-017`) evaluate only finalized closed bars (`barEndUtc <= nowUtc`). Incomplete forming bars may render on UI charts only.
- **Missing Intervals & Backfill**: On WS reconnect or gap detection (`t[i] - t[i-1] > timeframeMs`), backfill via `GET /api/v1/prices/{epic}` (`<= 1,000` bars) and deduplicate on `(epic, timeframe, timestamp)`.

## 4. Mandatory Data Quality Invariant (`FR-006`, `NFR-006`)
**A strategy or manual order MUST NEVER execute on missing, crossed, NaN, disconnected, or stale (`age > maxDataAgeMs`) market data.** Synthetic benchmark candles (`BENCHMARK_SANDBOX`) are isolated to explicit offline Backtest/AI preview modes and cannot enter `latestQuotes` or `evaluateTradingIntent()`.
