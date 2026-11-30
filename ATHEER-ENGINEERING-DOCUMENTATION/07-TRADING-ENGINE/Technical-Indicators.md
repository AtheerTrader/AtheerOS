# Technical Indicators Mathematical Specification

**Document ID:** ATP-IND-001  
**Document Title:** Mathematical Specifications & Test Vectors for Approved Technical Indicators  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** IMPLEMENTED (`src/server/quantEngine.ts`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Quantitative Trading Systems Architect  
**Owner:** Project Owner  
**Source Baseline:** `src/server/quantEngine.ts`  
**Related Documents:** `ATP-QNT-001`, `ATP-STRAT-001`, `ATP-TST-002`  
**Dependencies:** `ATP-QNT-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Quantitative Trading Systems Architect | Formalized mathematical formulas, warm-up rules, edge cases, and reference test vectors for all 8 implemented indicators. |

---

## 1. Approved Indicator Suite

Every indicator is justified directly by the three active strategy families (`TREND_FOLLOWING`, `BREAKOUT`, `MEAN_REVERSION`) and regime classification.

### 1.1 Simple Moving Average (`SMA`) & Rolling Z-Score
- **Formula**: $\text{SMA}_t(P) = \frac{1}{P} \sum_{k=t-P+1}^{t} C_k$, for $t \ge P - 1$ (`null` for $t < P - 1$).
- **Z-Score (20)**: $Z_t = \frac{C_t - \mu_{20}}{\sigma_{20}}$ where $\sigma_{20} = \sqrt{\frac{1}{20}\sum (C_k - \mu_{20})^2}$; returns `0` if $\sigma_{20} = 0$.
- **Test Vector**: `SMA([10, 12, 14, 16], 2)` -> `[null, 11, 13, 15]`.

### 1.2 Exponential Moving Average (`EMA`)
- **Formula**: $\alpha = \frac{2}{P + 1}$. Seed at $t = P - 1$: $\text{EMA}_{P-1} = \frac{1}{P}\sum_{k=0}^{P-1} C_k$. For $t \ge P$: $\text{EMA}_t = \alpha C_t + (1 - \alpha)\text{EMA}_{t-1}$.
- **Edge Case**: Returns all `null` if `values.length < P` or `P <= 0`.
- **Test Vector**: `EMA([10, 12, 14, 16], 2)` -> $\alpha = 2/3$; `[null, 11, 13.0, 15.0]`.

### 1.3 Relative Strength Index (`RSI`, Wilder Smoothing, $P = 14$)
- **Formula**: $\Delta_i = C_i - C_{i-1}$, $G_i = \max(\Delta_i, 0)$, $L_i = \max(-\Delta_i, 0)$.
  - Seed ($t = P$): $\overline{G}_P = \frac{1}{P}\sum_{i=1}^{P} G_i$, $\overline{L}_P = \frac{1}{P}\sum_{i=1}^{P} L_i$.
  - Wilder update ($t > P$): $\overline{G}_t = \frac{\overline{G}_{t-1}(P-1) + G_t}{P}$, $\overline{L}_t = \frac{\overline{L}_{t-1}(P-1) + L_t}{P}$.
  - $\text{RSI}_t = 100$ if $\overline{L}_t = 0$, else $100 - \frac{100}{1 + \overline{G}_t / \overline{L}_t}$.
- **Edge Case**: Monotonically rising prices ($\overline{L}_t = 0$) clamp cleanly to `100` (no division by zero).

### 1.4 Average True Range (`ATR`, Wilder Smoothing, $P = 14$)
- **True Range**: $TR_0 = H_0 - L_0$; for $i \ge 1$: $TR_i = \max(H_i - L_i, |H_i - C_{i-1}|, |L_i - C_{i-1}|)$.
- **Smoothing**: Seed $\text{ATR}_{P-1} = \frac{1}{P}\sum_{i=0}^{P-1} TR_i$; for $t \ge P$: $\text{ATR}_t = \frac{\text{ATR}_{t-1}(P-1) + TR_t}{P}$.
- **Purpose**: Dynamic Stop-Loss ($1.2\text{–}1.5 \times \text{ATR}$) and Take-Profit ($2.0\text{–}3.0 \times \text{ATR}$) distance for Gold & Oil CFDs.

### 1.5 Bollinger Bands (`BB`, $P = 20, k = 2.0$)
- **Formula**: $\text{Mid}_t = \text{SMA}_t(P)$, $\sigma_t = \sqrt{\frac{1}{P}\sum_{j=t-P+1}^{t} (C_j - \text{Mid}_t)^2}$, $\text{Upper}_t = \text{Mid}_t + k\sigma_t$, $\text{Lower}_t = \text{Mid}_t - k\sigma_t$.

### 1.6 MACD ($12, 26, 9$)
- **Formula**: $\text{MACD}_t = \text{EMA}_t(12) - \text{EMA}_t(26)$ (for $t \ge 25$); Signal Line = $\text{EMA}(9)$ of MACD series; Histogram = $\text{MACD}_t - \text{Signal}_t$.

### 1.7 Average Directional Index (`ADX`, $P = 14$)
- **Directional Movement**: $+DM_i = \max(H_i - H_{i-1}, 0)$ if $H_i - H_{i-1} > L_{i-1} - L_i$ else $0$; symmetric for $-DM_i$.
- **Wilder Smoothed Sums**: $smTR, sm(+DM), sm(-DM)$ initialized over $1..P$, updated via $S_t = S_{t-1} - S_{t-1}/P + X_t$.
- **DI & DX**: $+DI = 100 \frac{sm(+DM)}{smTR}$, $-DI = 100 \frac{sm(-DM)}{smTR}$, $DX_t = 100 \frac{|+DI - -DI|}{+DI + -DI}$ (0 if denom 0).
- **ADX**: First value at $2P - 1$ equals mean of $DX_{P..2P-1}$; smoothed thereafter via $\text{ADX}_t = \frac{\text{ADX}_{t-1}(P-1) + DX_t}{P}$.
- **Test Vector Guard**: Returns all `null` if `candles.length < 2 * P`.
