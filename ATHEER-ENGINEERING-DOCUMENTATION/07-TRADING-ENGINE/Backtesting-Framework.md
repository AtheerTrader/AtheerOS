# Backtesting & Validation Framework Specification

**Document ID:** ATP-BKT-001  
**Document Title:** Bias-Free Historical Simulation & Strategy Validation Specification  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** IMPLEMENTED (Core Simulator `runHistoricalBacktest`; Walk-Forward Split `SPECIFIED`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Quantitative Trading Systems Architect  
**Owner:** Project Owner  
**Source Baseline:** `src/server/quantEngine.ts`, `ADR-019`, `ADR-020`  
**Related Documents:** `ATP-STRAT-001`, `ATP-QNT-001`, `ATP-TST-002`  
**Dependencies:** `ATP-STRAT-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Quantitative Trading Systems Architect | Documented zero look-ahead contract, spread/slippage modeling, conservative SL-first ordering, and benchmark isolation. |

---

## 1. Anti-Bias & Simulation Rules

1. **Zero Look-Ahead Bias**: At bar index `i` (`i >= 55`), `evaluateStrategyAtBar()` receives `candles.slice(0, i + 1)` strictly; future bars `> i` are never visible.
2. **Conservative Same-Bar SL/TP Resolution (`ADR-020`)**: If a single bar's `[low, high]` breaches both `stopLoss` and `takeProfit`, simulation records **`STOP_LOSS` first**.
3. **Spread & Cost Deduction**: Every closed simulated trade deducts `spreadPoints * size` from gross P&L (`netPnl = rawPnl - spread * size`).
4. **Position Sizing Alignment**: Each simulated trade sizes risk budget $R = E_{\text{current}} \times r$ divided by stop distance, floored to `0.1` increment.
5. **Data Source Transparency (`ADR-019`)**:
   - Broker history mode labels output `CAPITAL.COM HISTORICAL ({timeframe})`.
   - Offline sandbox mode labels output `OFFLINE BENCHMARK SERIES (NON-LIVE)`.
6. **Disclaimer Mandate**: Backtest metrics (`totalReturnPct`, `winRatePct`, `profitFactor`, `maxDrawdownPct`) are validation diagnostics only and **never guarantee future live performance**.

## 2. Out-of-Sample & Walk-Forward Extension (`SPECIFIED`)

Before promoting a strategy from `RESEARCH` to Demo `AUTO_DEMO`, quantitative evaluation runs:
- **In-Sample / Out-of-Sample Split**: `70%` parameter calibration window / `30%` untouched validation window.
- **Rolling Walk-Forward**: 3 consecutive rolling train/test folds verifying `profitFactor >= 1.2` and `maxDrawdownPct < 10%` across varied Gold/Oil volatility regimes.
