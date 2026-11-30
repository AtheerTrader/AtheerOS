# Strategy Engine & Signal Conflict Resolution Specification

**Document ID:** ATP-STRAT-001  
**Document Title:** Strategy Framework, Gold/Oil Strategy Specs & Conflict Resolution  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (Evaluation Rules `IMPLEMENTED`; Automated Loop `SPECIFIED` Milestone M6)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Algorithmic Trading Engineer  
**Owner:** Project Owner  
**Source Baseline:** `src/server/db.ts`, `src/server/quantEngine.ts`  
**Related Documents:** `ATP-QNT-001`, `ATP-BKT-001`, `ATP-RSK-001`, `ATP-EXEC-001`  
**Dependencies:** `ATP-QNT-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Algorithmic Trading Engineer | Specified strategy lifecycle, Gold & Oil production research specs, conflict resolution, and failure safety. |

---

## 1. Strategy Lifecycle Diagram

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> BACKTESTED: Historical Simulation
    BACKTESTED --> DISABLED: Seeded / Registered (enabled=0)
    DISABLED --> ADVISORY_ACTIVE: Owner Enables (mode=ADVISORY)
    DISABLED --> AUTO_DEMO_ACTIVE: Owner Enables (mode=AUTO_DEMO & EStop=0)
    ADVISORY_ACTIVE --> AUTO_DEMO_ACTIVE: Owner Mode Switch
    AUTO_DEMO_ACTIVE --> PAUSED_ESTOP: Emergency Stop Level >= 1
    ADVISORY_ACTIVE --> DISABLED: Owner Disable
    AUTO_DEMO_ACTIVE --> DISABLED: Owner Disable
    PAUSED_ESTOP --> DISABLED: Reset Required Before Re-Enable
```

## 2. Strategy Evaluation Flow Diagram

```mermaid
flowchart TD
    BAR["Finalized Closed Candle Event (epic, timeframe, ts)"] --> ELIG{"Strategy enabled & epic eligible & EStop == 0?"}
    ELIG -- "No" --> SKIP["Skip Evaluation"]
    ELIG -- "Yes" --> DEDUPE{"Already evaluated (strategyId, epic, ts)?"}
    DEDUPE -- "Yes" --> SKIP
    DEDUPE -- "No" --> EVAL["evaluateStrategyAtBar(strategy, candles[0..i], i)"]
    EVAL --> SIG{"Signal Generated?"}
    SIG -- "No" --> SKIP
    SIG -- "Yes" --> CONFLICT["Conflict & Existing-Position Check"]
    CONFLICT -- "Blocked / Opposing" --> LOG_HOLD["Log Conflict HOLD in Audit"]
    CONFLICT -- "Clear" --> RISK["Submit TradingIntent to Risk Engine"]
```

## 3. Initial Approved Research Strategies (Gold & Oil CFDs)

| Strategy ID | Family | Eligible Epics | Timeframe | Entry & Filter Rules | SL / TP Formula | Status |
|---|---|---|---|---|---|---|
| `strat-ema-adx-trend` | `TREND_FOLLOWING` | `GOLD`, `OIL_CRUDE` | `HOUR` | `EMA(20)` crosses `EMA(50)` AND `ADX(14) >= 22` | `SL = 1.5 * ATR(14)`, `TP = 3.0 * ATR(14)` (`RR = 2.0`) | `IMPLEMENTED` (Rules); `DISABLED` by default |
| `strat-atr-breakout` | `BREAKOUT` | `OIL_CRUDE`, `OIL_BRENT`, `GOLD` | `MINUTE_15` | Close breaks 20-bar High/Low AND `ATR(t) > ATR(t-5) * 1.25` | `SL = 1.4 * ATR(14)`, `TP = 2.8 * ATR(14)` (`RR = 2.0`) | `IMPLEMENTED` (Rules); `DISABLED` by default |
| `strat-bb-rsi-reversion` | `MEAN_REVERSION` | `GOLD`, `SILVER` | `MINUTE_15` | `Close < BB_Lower(20,2) & RSI(14) <= 30` (BUY) or `> BB_Upper & RSI >= 70` (SELL) | `SL = 1.2 * ATR(14)`, `TP = 2.0 * ATR(14)` (`RR = 1.67`) | `IMPLEMENTED` (Rules); `DISABLED` by default |

*Governance Note*: All strategies ship with `enabled = false` and `mode = 'ADVISORY'` until explicitly tested on Demo and activated by the Project Owner.

## 4. Strategy Conflict Resolution Matrix

| Condition | Deterministic Resolution |
|---|---|
| Two enabled strategies emit **opposite** sides (`BUY` and `SELL`) on the same `epic` within the same evaluation cycle | **BOTH CANCELLED (`HOLD`)** — emit `STRATEGY_CONFLICT_DETECTED` audit event. |
| Two enabled strategies emit **same** side on the same `epic` | Accept higher-priority / first strategy intent only; suppress duplicate to avoid stacked exposure. |
| Open `OPEN` position already exists on `epic` | Suppress new same-direction entry in V1 (`allowPyramiding = false`). |
| Signal age exceeds `maxDataAgeMs` or candle close is stale | Signal discarded (`SIGNAL_STALE`) before Risk Engine submission. |
| Risk Engine rejects (`maxConcurrentPositions`, `maxDailyLossPct`, etc.) | Strategy stays enabled (`ADVISORY`/`AUTO_DEMO`) unless consecutive-loss circuit breaker trips; rejection audited. |
| Broker disconnected or Emergency Stop >= 1 | All strategy execution halted immediately (`enabled` set to `0` on E-Stop). |
