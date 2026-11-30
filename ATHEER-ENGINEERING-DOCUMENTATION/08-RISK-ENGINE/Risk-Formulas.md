# Risk Mathematical Specifications & CFD Sizing Equations

**Document ID:** ATP-RSK-MATH-001  
**Document Title:** Mathematical Risk Formulas, Units, Currency Normalization & Edge Cases  
**Version:** 2.1.0  
**Stage:** Stage 2 / Stage 3 Remediated  
**Status:** PASSED (Technical Review; Pending G6) — Core USD Equations `IMPLEMENTED`; FX Cross-Rate, Step-Divisibility & Peak Equity `SPECIFIED` (`WP-005`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Quantitative Risk Architect  
**Owner:** Project Owner  
**Source Baseline:** `src/server/riskEngine.ts`, `ATP-RSK-001`  
**Related Documents:** `ATP-RSK-001`, `ATP-RSK-AUTH-001`, `ATP-DIC-001`  
**Dependencies:** `ATP-RSK-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Quantitative Risk Architect | Formalized all 9 financial risk equations, variable units, floor rounding rules, CFD contract specifics, and edge cases. |
| 2.1.0 | 2026-11-30 | Quantitative Risk Architect | Stage 3 Remediation (`GAP-001`, `GAP-003`): Added fail-closed `CURRENCY_MISMATCH_BLOCKED` invariant when `quoteCurrency !== accountCurrency` without live FX rate, plus explicit V1 vs `WP-005` enforcement notes for step divisibility and `E_peak`. |

---

## 1. Variables & Units Table

| Symbol | Variable | Unit | Source |
|---|---|---|---|
| $E$ | Account Equity (`balance + profitLoss`) | Account Currency (`USD`, etc.) | `trading_accounts.equity` |
| $A$ | Available Free Margin | Account Currency | `trading_accounts.available` |
| $M_{\text{used}}$ | Currently Used Margin (`max(0, E - A)`) | Account Currency | `trading_accounts.used_margin` |
| $r$ | Max Risk Per Trade Fraction (`maxRiskPerTradePct / 100`) | Dimensionless (`[0.001..0.05]`) | `risk_policies` |
| $P_{\text{ref}}$ | Reference Entry Price (`entryPrice` or `ask` for BUY / `bid` for SELL) | Quote Currency / Unit | `MarketQuote` / Intent |
| $SL, TP$ | Stop-Loss & Take-Profit Levels | Quote Currency / Unit | `TradingIntentInput` |
| $Q_{\text{req}}$ | Requested Order Size | Broker CFD Units / Contracts | `TradingIntentInput` |
| $Q_{\min}, \Delta Q$ | Minimum Deal Size & Step Increment | Broker CFD Units | `instruments` |
| $m_{\text{rate}}$ | Margin Rate Fraction (`marginRatePct / 100`) | Dimensionless | `instruments.margin_rate_pct` |
| $FX_{q \to a}$ | Conversion rate from Instrument Quote Currency to Account Currency | Account / Quote | `1.0` when `quoteCurrency === accountCurrency`; live FX quote otherwise (`SPECIFIED` `WP-005`). **Fail-Closed Rule (`GAP-001`)**: If `quoteCurrency !== accountCurrency` and no live fresh FX rate is present, Risk Engine MUST return `REJECTED` (`CURRENCY_MISMATCH_BLOCKED`) rather than assuming `1.0`. |

---

## 2. Exact Mathematical Formulas

### 2.1 Monetary Risk Budget ($R$) & Stop Distance ($D$)
$$R = E \times r$$
$$D = |P_{\text{ref}} - SL|$$

### 2.2 Risk-Adjusted Maximum Allowed Quantity ($Q_{\text{allowed}}$)
Per-unit risk in account currency:
$$U_{\text{risk}} = D \times FX_{q \to a}$$
Raw safe size and broker-increment floor rounding (preventing upward rounding over budget):
$$Q_{\text{raw}} = \begin{cases} \frac{R}{U_{\text{risk}}} & \text{if } U_{\text{risk}} > 0 \\ 0 & \text{if } U_{\text{risk}} \le 0 \end{cases}$$
$$Q_{\text{allowed}} = \left\lfloor \frac{Q_{\text{raw}}}{\Delta Q} + 10^{-9} \right\rfloor \times \Delta Q \quad \text{(formatted to } 6 \text{ decimal places)}$$
- **Edge Cases**:
  1. If $Q_{\text{allowed}} < Q_{\min}$ or $Q_{\text{req}} > Q_{\text{allowed}}$, trade is `REJECTED` (`MAX_RISK_PER_TRADE`).
  2. **Step-Size Divisibility (`GAP-003`, `WP-005`)**: `Q_req` must satisfy $\left| \frac{Q_{\text{req}}}{\Delta Q} - \text{round}\left(\frac{Q_{\text{req}}}{\Delta Q}\right) \right| \le 10^{-6}$ (`SIZE_INCREMENT_INVALID`); `minStopDistancePct` requires $D / P_{\text{ref}} \times 100 \ge \text{minStopDistancePct}$ (`MIN_STOP_DISTANCE`).

### 2.3 Actual Monetary & Percentage Trade Risk
$$\text{RiskAmount} = Q_{\text{req}} \times D \times FX_{q \to a}$$
$$\text{RiskPct} = \begin{cases} \frac{\text{RiskAmount}}{E} \times 100 & \text{if } E > 0 \\ 100 & \text{if } E \le 0 \end{cases}$$

### 2.4 Reward-to-Risk Ratio ($RR$)
- Validated whenever `takeProfit` is provided (`> 0`):
$$RR = \begin{cases} \frac{TP - P_{\text{ref}}}{P_{\text{ref}} - SL} & \text{BUY (requires } TP > P_{\text{ref}} > SL > 0\text{)} \\ \frac{P_{\text{ref}} - TP}{SL - P_{\text{ref}}} & \text{SELL (requires } SL > P_{\text{ref}} > TP > 0\text{)} \end{cases}$$
- **Constraint**: Requires $RR \ge \text{minRewardRiskRatio}$ (default `1.5`).

### 2.5 Notional Exposure & Margin Utilization
$$\text{Notional}_{\text{acct}} = Q_{\text{req}} \times P_{\text{ref}} \times FX_{q \to a}$$
$$\text{RequiredMargin} = \text{Notional}_{\text{acct}} \times m_{\text{rate}}$$
$$\text{ProjectedMarginUtilPct} = \frac{M_{\text{used}} + \text{RequiredMargin}}{E} \times 100$$
- **Rejection Rule**: Fails if $\text{RequiredMargin} > A$ OR $\text{ProjectedMarginUtilPct} > \text{maxMarginUtilizationPct}$.

### 2.6 Daily Loss & Peak Drawdown
$$\text{DailyLossPct} = \begin{cases} \frac{\text{Balance}_{\text{dayStart}} - E}{\text{Balance}_{\text{dayStart}}} \times 100 & \text{if } E < \text{Balance}_{\text{dayStart}} \\ 0 & \text{otherwise} \end{cases}$$
$$\text{DrawdownPct} = \begin{cases} \frac{E_{\text{peak}} - E}{E_{\text{peak}}} \times 100 & \text{if } E < E_{\text{peak}} \\ 0 & \text{otherwise} \end{cases}$$
*(V1 `IMPLEMENTED` uses settled `balance` as daily reference; `WP-005` adds intraday high-watermark $E_{\text{peak}}$ enforcement via `portfolio_snapshots`, single-instrument exposure cap $\text{Notional}_{\text{epic}} / E \le \text{maxInstrumentExposurePct}$, and `maxDrawdownPct` gating — `GAP-003`.)*

### 2.7 Instrument-Specific Capital.com CFD Worked Examples (Provisional Defaults, $E = \$10,000, r = 1\% \implies R = \$100$)
1. **Gold Spot CFD (`GOLD`)**: $Q_{\min} = 0.1, \Delta Q = 0.1, m_{\text{rate}} = 5\%$, Entry `$2,640.00`, SL `$2,625.00` ($D = \$15.00$).
   - $Q_{\text{raw}} = 100 / 15 = 6.6667 \implies Q_{\text{allowed}} = 6.6$ units.
   - Required Margin for $6.6$ units $= 6.6 \times 2640 \times 0.05 = \$871.20$ (`8.71%` utilization).
2. **US Crude Oil CFD (`OIL_CRUDE`)**: $Q_{\min} = 1.0, \Delta Q = 1.0, m_{\text{rate}} = 10\%$, Entry `$71.50`, SL `$70.10` ($D = \$1.40$).
   - $Q_{\text{raw}} = 100 / 1.40 = 71.428 \implies Q_{\text{allowed}} = 71.0$ units.
   - Required Margin for $71.0$ units $= 71 \times 71.50 \times 0.10 = \$507.65$ (`5.08%` utilization).
