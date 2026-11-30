# Quantitative Engine Specification

**Document ID:** ATP-QNT-001  
**Document Title:** Quantitative Processing Framework & Market Regime Specification  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** IMPLEMENTED (`src/server/quantEngine.ts`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Quantitative Trading Systems Architect  
**Owner:** Project Owner  
**Source Baseline:** `src/server/quantEngine.ts`, `ATP-PRD-001` (`PO-003`)  
**Related Documents:** `ATP-IND-001`, `ATP-STRAT-001`, `ATP-BKT-001`, `ATP-MD-001`  
**Dependencies:** `ATP-MD-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Quantitative Trading Systems Architect | Documented quantitative pipeline, warm-up rules, regime classifier, and reproducibility standards. |

---

## 1. Quantitative Processing Pipeline

```mermaid
flowchart LR
    RAW["Validated Finalized Candles (UTC Sorted)"] --> CHECK{"len >= WarmUp (55 bars)?"}
    CHECK -- "No" --> NULL["Return null Signals / Warmup State"]
    CHECK -- "Yes" --> IND["Compute EMA20, EMA50, RSI14, ATR14, BB(20,2), MACD(12,26,9), ADX14, Z-Score20"]
    IND --> REG["Deterministic Regime Classifier"]
    REG --> STRAT["Strategy Evaluator (Window 0..i Only)"]
    REG --> AI["Read-Only Context for Advisory AI"]
```

## 2. Computational Conventions

1. **Pure Determinism**: Every function in `src/server/quantEngine.ts` is stateless and pure (`f(candles, params) -> outputs`). Zero random numbers or wall-clock lookups inside indicator/signal evaluation.
2. **Minimum Warm-Up Horizon**:
   - `SMA(p)` / `BB(p)`: `p` bars (`20`).
   - `EMA(p)`: `p` bars (`50` for slow EMA).
   - `RSI(14)` / `ATR(14)`: `15` bars (initial seed + Wilder smoothing).
   - `ADX(14)`: `2 * 14 = 28` bars.
   - `MACD(12,26,9)`: `26 + 9 - 1 = 34` bars.
   - **Strategy Composite Guard**: `index >= 55` ensures EMA(50), ADX(14), ATR(14), BB(20), and MACD(12,26,9) have converged beyond initial warm-up transients.
3. **Zero Missing-Data Interpolation Fabrication**: Gaps are preserved/backfilled from Capital.com historical bars rather than silently linearly interpolated; insufficient series return `null` indicator entries cleanly.

## 3. Deterministic Market Regime Classifier (`analyzeMarketRegime`)

Given last bar `n-1` (`lastClose`, `ema20`, `ema50`, `atr14`, `adx14`) and `atrPct = (atr14 / lastClose) * 100`:

| Condition (Evaluated in Strict Priority Order) | Classified `regime` | Operational Guidance |
|---|---|---|
| `atrPct !== null && atrPct > 1.2` | `HIGH_VOLATILITY` | Widen stops or reduce risk; avoid tight mean reversion |
| `adx14 >= 22 && ema20 !== null && ema50 !== null && ema20 > ema50` | `TRENDING_UP` | Favor long trend/breakout setups |
| `adx14 >= 22 && ema20 !== null && ema50 !== null && ema20 <= ema50` | `TRENDING_DOWN` | Favor short trend/breakout setups |
| `atrPct !== null && atrPct < 0.2` | `LOW_VOLATILITY` | Breakout compression watch; avoid overtrading |
| Otherwise | `RANGE_BOUND` | Favor BB/RSI mean reversion |
