import type { Candle, OrderSide, StrategyConfig } from './types.ts';

export function computeSMA(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (period <= 0) return out;
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

export function computeEMA(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (period <= 0 || values.length < period) return out;
  const k = 2 / (period + 1);
  let seed = 0;
  for (let i = 0; i < period; i++) seed += values[i];
  let prev = seed / period;
  out[period - 1] = prev;
  for (let i = period; i < values.length; i++) {
    prev = values[i] * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

export function computeRSI(closes: number[], period = 14): (number | null)[] {
  const out: (number | null)[] = new Array(closes.length).fill(null);
  if (closes.length <= period) return out;

  let gainSum = 0;
  let lossSum = 0;
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gainSum += diff;
    else lossSum += -diff;
  }

  let avgGain = gainSum / period;
  let avgLoss = lossSum / period;
  out[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);

  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    out[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return out;
}

export function computeATR(candles: Candle[], period = 14): (number | null)[] {
  const out: (number | null)[] = new Array(candles.length).fill(null);
  if (candles.length <= period) return out;
  const trs: number[] = [candles[0].high - candles[0].low];
  for (let i = 1; i < candles.length; i++) {
    const prevClose = candles[i - 1].close;
    const tr = Math.max(
      candles[i].high - candles[i].low,
      Math.abs(candles[i].high - prevClose),
      Math.abs(candles[i].low - prevClose)
    );
    trs.push(tr);
  }

  let atr = 0;
  for (let i = 0; i < period; i++) atr += trs[i];
  atr /= period;
  out[period - 1] = atr;

  for (let i = period; i < candles.length; i++) {
    atr = (atr * (period - 1) + trs[i]) / period;
    out[i] = atr;
  }
  return out;
}

export function computeBollingerBands(closes: number[], period = 20, stdMult = 2) {
  const mid = computeSMA(closes, period);
  const upper: (number | null)[] = new Array(closes.length).fill(null);
  const lower: (number | null)[] = new Array(closes.length).fill(null);

  for (let i = period - 1; i < closes.length; i++) {
    const mean = mid[i]!;
    let variance = 0;
    for (let j = i - period + 1; j <= i; j++) {
      const d = closes[j] - mean;
      variance += d * d;
    }
    const sd = Math.sqrt(variance / period);
    upper[i] = mean + stdMult * sd;
    lower[i] = mean - stdMult * sd;
  }
  return { upper, mid, lower };
}

export function computeMACD(closes: number[], fast = 12, slow = 26, signalPeriod = 9) {
  const emaFast = computeEMA(closes, fast);
  const emaSlow = computeEMA(closes, slow);
  const macdLine: (number | null)[] = closes.map((_, i) =>
    emaFast[i] !== null && emaSlow[i] !== null ? emaFast[i]! - emaSlow[i]! : null
  );

  const validMacd = macdLine.map((v) => v ?? 0);
  const signalRaw = computeEMA(validMacd, signalPeriod);
  const signalLine = macdLine.map((v, i) => (v !== null ? signalRaw[i] : null));
  const histogram = macdLine.map((v, i) =>
    v !== null && signalLine[i] !== null ? v - signalLine[i]! : null
  );
  return { macdLine, signalLine, histogram };
}

export function computeADX(candles: Candle[], period = 14): (number | null)[] {
  const out: (number | null)[] = new Array(candles.length).fill(null);
  if (candles.length < period * 2) return out;

  const tr: number[] = [0];
  const plusDM: number[] = [0];
  const minusDM: number[] = [0];

  for (let i = 1; i < candles.length; i++) {
    const upMove = candles[i].high - candles[i - 1].high;
    const downMove = candles[i - 1].low - candles[i].low;
    plusDM.push(upMove > downMove && upMove > 0 ? upMove : 0);
    minusDM.push(downMove > upMove && downMove > 0 ? downMove : 0);
    tr.push(
      Math.max(
        candles[i].high - candles[i].low,
        Math.abs(candles[i].high - candles[i - 1].close),
        Math.abs(candles[i].low - candles[i - 1].close)
      )
    );
  }

  let smTR = 0;
  let smPlus = 0;
  let smMinus = 0;
  for (let i = 1; i <= period; i++) {
    smTR += tr[i];
    smPlus += plusDM[i];
    smMinus += minusDM[i];
  }

  const dx: number[] = new Array(candles.length).fill(0);
  for (let i = period; i < candles.length; i++) {
    if (i > period) {
      smTR = smTR - smTR / period + tr[i];
      smPlus = smPlus - smPlus / period + plusDM[i];
      smMinus = smMinus - smMinus / period + minusDM[i];
    }
    const plusDI = smTR > 0 ? (100 * smPlus) / smTR : 0;
    const minusDI = smTR > 0 ? (100 * smMinus) / smTR : 0;
    const denom = plusDI + minusDI;
    dx[i] = denom > 0 ? (100 * Math.abs(plusDI - minusDI)) / denom : 0;
  }

  let adx = 0;
  for (let i = period; i < period * 2; i++) adx += dx[i];
  adx /= period;
  out[period * 2 - 1] = adx;

  for (let i = period * 2; i < candles.length; i++) {
    adx = (adx * (period - 1) + dx[i]) / period;
    out[i] = adx;
  }
  return out;
}

export interface MarketRegimeSnapshot {
  regime:
    | 'TRENDING_UP'
    | 'TRENDING_DOWN'
    | 'RANGE_BOUND'
    | 'HIGH_VOLATILITY'
    | 'LOW_VOLATILITY';
  ema20: number | null;
  ema50: number | null;
  rsi14: number | null;
  adx14: number | null;
  atr14: number | null;
  atrPct: number | null;
  macdHistogram: number | null;
  bbUpper: number | null;
  bbLower: number | null;
  zScore: number | null;
}

export function analyzeMarketRegime(candles: Candle[]): MarketRegimeSnapshot {
  const closes = candles.map((c) => c.close);
  const ema20 = computeEMA(closes, 20);
  const ema50 = computeEMA(closes, 50);
  const rsi14 = computeRSI(closes, 14);
  const atr14 = computeATR(candles, 14);
  const adx14 = computeADX(candles, 14);
  const bb = computeBollingerBands(closes, 20, 2);
  const macd = computeMACD(closes);

  const last = candles.length - 1;
  const lastClose = closes[last] ?? 0;
  const e20 = ema20[last] ?? null;
  const e50 = ema50[last] ?? null;
  const r14 = rsi14[last] ?? null;
  const a14 = atr14[last] ?? null;
  const x14 = adx14[last] ?? null;
  const hist = macd.histogram[last] ?? null;
  const atrPct = a14 !== null && lastClose > 0 ? (a14 / lastClose) * 100 : null;

  let zScore: number | null = null;
  if (closes.length >= 20) {
    const slice = closes.slice(-20);
    const mean = slice.reduce((a, b) => a + b, 0) / slice.length;
    const sd = Math.sqrt(
      slice.reduce((acc, v) => acc + (v - mean) ** 2, 0) / slice.length
    );
    zScore = sd > 0 ? (lastClose - mean) / sd : 0;
  }

  let regime: MarketRegimeSnapshot['regime'] = 'RANGE_BOUND';
  if (atrPct !== null && atrPct > 1.2) {
    regime = 'HIGH_VOLATILITY';
  } else if (x14 !== null && x14 >= 22 && e20 !== null && e50 !== null) {
    regime = e20 > e50 ? 'TRENDING_UP' : 'TRENDING_DOWN';
  } else if (atrPct !== null && atrPct < 0.2) {
    regime = 'LOW_VOLATILITY';
  }

  return {
    regime,
    ema20: e20,
    ema50: e50,
    rsi14: r14,
    adx14: x14,
    atr14: a14,
    atrPct,
    macdHistogram: hist,
    bbUpper: bb.upper[last] ?? null,
    bbLower: bb.lower[last] ?? null,
    zScore,
  };
}

export interface StrategySignal {
  strategyId: string;
  side: OrderSide | null;
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  rationale: string;
}

export function evaluateStrategyAtBar(
  strategy: StrategyConfig,
  candles: Candle[],
  index: number
): StrategySignal | null {
  if (index < 55 || index >= candles.length) return null;
  const windowCandles = candles.slice(0, index + 1);
  const closes = windowCandles.map((c) => c.close);
  const bar = candles[index];
  const atrArr = computeATR(windowCandles, strategy.params.atrPeriod || 14);
  const atr = atrArr[index];
  if (!atr || atr <= 0) return null;

  const slMult = strategy.params.slAtrMultiplier || 1.5;
  const tpMult = strategy.params.tpAtrMultiplier || 3.0;

  if (strategy.family === 'TREND_FOLLOWING') {
    const fast = computeEMA(closes, strategy.params.fastEma || 20);
    const slow = computeEMA(closes, strategy.params.slowEma || 50);
    const adx = computeADX(windowCandles, 14);
    const fNow = fast[index];
    const fPrev = fast[index - 1];
    const sNow = slow[index];
    const sPrev = slow[index - 1];
    const adxNow = adx[index];
    if (
      fNow === null ||
      fPrev === null ||
      sNow === null ||
      sPrev === null ||
      adxNow === null
    ) {
      return null;
    }
    if (adxNow < (strategy.params.adxThreshold || 22)) return null;

    if (fPrev <= sPrev && fNow > sNow) {
      return {
        strategyId: strategy.id,
        side: 'BUY',
        entryPrice: bar.close,
        stopLoss: Number((bar.close - atr * slMult).toFixed(4)),
        takeProfit: Number((bar.close + atr * tpMult).toFixed(4)),
        rationale: `EMA(${strategy.params.fastEma}) crossed above EMA(${strategy.params.slowEma}) with ADX=${adxNow.toFixed(1)}`,
      };
    }
    if (fPrev >= sPrev && fNow < sNow) {
      return {
        strategyId: strategy.id,
        side: 'SELL',
        entryPrice: bar.close,
        stopLoss: Number((bar.close + atr * slMult).toFixed(4)),
        takeProfit: Number((bar.close - atr * tpMult).toFixed(4)),
        rationale: `EMA(${strategy.params.fastEma}) crossed below EMA(${strategy.params.slowEma}) with ADX=${adxNow.toFixed(1)}`,
      };
    }
  }

  if (strategy.family === 'BREAKOUT') {
    const lookback = strategy.params.lookbackBars || 20;
    const prevSlice = windowCandles.slice(index - lookback, index);
    const highest = Math.max(...prevSlice.map((c) => c.high));
    const lowest = Math.min(...prevSlice.map((c) => c.low));
    const prevAtr = atrArr[index - 5];
    const expanding = prevAtr ? atr > prevAtr * (strategy.params.atrExpansionFactor || 1.1) : true;
    if (!expanding) return null;

    if (bar.close > highest) {
      return {
        strategyId: strategy.id,
        side: 'BUY',
        entryPrice: bar.close,
        stopLoss: Number((bar.close - atr * slMult).toFixed(4)),
        takeProfit: Number((bar.close + atr * tpMult).toFixed(4)),
        rationale: `Close broke above ${lookback}-bar high (${highest.toFixed(2)}) on expanding ATR`,
      };
    }
    if (bar.close < lowest) {
      return {
        strategyId: strategy.id,
        side: 'SELL',
        entryPrice: bar.close,
        stopLoss: Number((bar.close + atr * slMult).toFixed(4)),
        takeProfit: Number((bar.close - atr * tpMult).toFixed(4)),
        rationale: `Close broke below ${lookback}-bar low (${lowest.toFixed(2)}) on expanding ATR`,
      };
    }
  }

  if (strategy.family === 'MEAN_REVERSION') {
    const bb = computeBollingerBands(
      closes,
      strategy.params.bbPeriod || 20,
      strategy.params.bbStdDev || 2.0
    );
    const rsi = computeRSI(closes, strategy.params.rsiPeriod || 14);
    const upper = bb.upper[index];
    const lower = bb.lower[index];
    const r = rsi[index];
    if (upper === null || lower === null || r === null) return null;

    if (bar.close < lower && r <= (strategy.params.rsiOversold || 30)) {
      return {
        strategyId: strategy.id,
        side: 'BUY',
        entryPrice: bar.close,
        stopLoss: Number((bar.close - atr * slMult).toFixed(4)),
        takeProfit: Number((bar.close + atr * tpMult).toFixed(4)),
        rationale: `Oversold mean reversion: close < lower BB and RSI=${r.toFixed(1)}`,
      };
    }
    if (bar.close > upper && r >= (strategy.params.rsiOverbought || 70)) {
      return {
        strategyId: strategy.id,
        side: 'SELL',
        entryPrice: bar.close,
        stopLoss: Number((bar.close + atr * slMult).toFixed(4)),
        takeProfit: Number((bar.close - atr * tpMult).toFixed(4)),
        rationale: `Overbought mean reversion: close > upper BB and RSI=${r.toFixed(1)}`,
      };
    }
  }

  return null;
}

export interface BacktestTrade {
  entryTime: string;
  exitTime: string;
  side: OrderSide;
  entryPrice: number;
  exitPrice: number;
  size: number;
  pnl: number;
  exitReason: 'TAKE_PROFIT' | 'STOP_LOSS' | 'END_OF_SERIES';
}

export interface BacktestResult {
  strategyId: string;
  epic: string;
  dataSourceLabel: string;
  barsEvaluated: number;
  initialEquity: number;
  finalEquity: number;
  totalReturnPct: number;
  totalTrades: number;
  winRatePct: number;
  profitFactor: number;
  maxDrawdownPct: number;
  equityCurve: Array<{ time: string; equity: number }>;
  trades: BacktestTrade[];
}

export function runHistoricalBacktest(params: {
  strategy: StrategyConfig;
  epic: string;
  candles: Candle[];
  dataSourceLabel: string;
  initialEquity?: number;
  riskPerTradePct?: number;
  spreadPoints?: number;
}): BacktestResult {
  const initialEquity = params.initialEquity ?? 10_000;
  const riskPct = params.riskPerTradePct ?? 1.0;
  const spread = params.spreadPoints ?? 0.3;

  let equity = initialEquity;
  let peakEquity = initialEquity;
  let maxDrawdownPct = 0;

  let openTrade: {
    side: OrderSide;
    entryTime: string;
    entryPrice: number;
    stopLoss: number;
    takeProfit: number;
    size: number;
  } | null = null;

  const trades: BacktestTrade[] = [];
  const equityCurve: Array<{ time: string; equity: number }> = [];

  for (let i = 55; i < params.candles.length; i++) {
    const bar = params.candles[i];

    if (openTrade) {
      let exitPrice: number | null = null;
      let exitReason: BacktestTrade['exitReason'] | null = null;

      if (openTrade.side === 'BUY') {
        if (bar.low <= openTrade.stopLoss) {
          exitPrice = openTrade.stopLoss;
          exitReason = 'STOP_LOSS';
        } else if (bar.high >= openTrade.takeProfit) {
          exitPrice = openTrade.takeProfit;
          exitReason = 'TAKE_PROFIT';
        }
      } else {
        if (bar.high >= openTrade.stopLoss) {
          exitPrice = openTrade.stopLoss;
          exitReason = 'STOP_LOSS';
        } else if (bar.low <= openTrade.takeProfit) {
          exitPrice = openTrade.takeProfit;
          exitReason = 'TAKE_PROFIT';
        }
      }

      if (exitPrice !== null && exitReason !== null) {
        const rawPnl =
          openTrade.side === 'BUY'
            ? (exitPrice - openTrade.entryPrice) * openTrade.size
            : (openTrade.entryPrice - exitPrice) * openTrade.size;
        const netPnl = rawPnl - spread * openTrade.size;
        equity += netPnl;
        trades.push({
          entryTime: openTrade.entryTime,
          exitTime: bar.timestamp,
          side: openTrade.side,
          entryPrice: openTrade.entryPrice,
          exitPrice,
          size: openTrade.size,
          pnl: Number(netPnl.toFixed(2)),
          exitReason,
        });
        openTrade = null;
      }
    }

    if (!openTrade) {
      const sig = evaluateStrategyAtBar(params.strategy, params.candles, i);
      if (sig && sig.side) {
        const stopDist = Math.abs(sig.entryPrice - sig.stopLoss);
        if (stopDist > 0) {
          const riskBudget = equity * (riskPct / 100);
          const size = Math.max(0.1, Math.floor((riskBudget / stopDist) * 10) / 10);
          openTrade = {
            side: sig.side,
            entryTime: bar.timestamp,
            entryPrice: sig.entryPrice,
            stopLoss: sig.stopLoss,
            takeProfit: sig.takeProfit,
            size,
          };
        }
      }
    }

    if (equity > peakEquity) peakEquity = equity;
    const dd = peakEquity > 0 ? ((peakEquity - equity) / peakEquity) * 100 : 0;
    if (dd > maxDrawdownPct) maxDrawdownPct = dd;
    equityCurve.push({ time: bar.timestamp, equity: Number(equity.toFixed(2)) });
  }

  if (openTrade && params.candles.length > 0) {
    const lastBar = params.candles[params.candles.length - 1];
    const rawPnl =
      openTrade.side === 'BUY'
        ? (lastBar.close - openTrade.entryPrice) * openTrade.size
        : (openTrade.entryPrice - lastBar.close) * openTrade.size;
    const netPnl = rawPnl - spread * openTrade.size;
    equity += netPnl;
    trades.push({
      entryTime: openTrade.entryTime,
      exitTime: lastBar.timestamp,
      side: openTrade.side,
      entryPrice: openTrade.entryPrice,
      exitPrice: lastBar.close,
      size: openTrade.size,
      pnl: Number(netPnl.toFixed(2)),
      exitReason: 'END_OF_SERIES',
    });
  }

  const wins = trades.filter((t) => t.pnl > 0);
  const losses = trades.filter((t) => t.pnl <= 0);
  const grossWin = wins.reduce((acc, t) => acc + t.pnl, 0);
  const grossLoss = Math.abs(losses.reduce((acc, t) => acc + t.pnl, 0));

  return {
    strategyId: params.strategy.id,
    epic: params.epic,
    dataSourceLabel: params.dataSourceLabel,
    barsEvaluated: params.candles.length,
    initialEquity,
    finalEquity: Number(equity.toFixed(2)),
    totalReturnPct: Number((((equity - initialEquity) / initialEquity) * 100).toFixed(2)),
    totalTrades: trades.length,
    winRatePct: trades.length > 0 ? Number(((wins.length / trades.length) * 100).toFixed(1)) : 0,
    profitFactor:
      grossLoss > 0 ? Number((grossWin / grossLoss).toFixed(2)) : grossWin > 0 ? 99.9 : 0,
    maxDrawdownPct: Number(maxDrawdownPct.toFixed(2)),
    equityCurve,
    trades,
  };
}

/**
 * Generates an explicitly-labeled deterministic historical benchmark OHLC dataset
 * strictly for offline Backtest Sandbox verification when Capital.com is disconnected.
 * Never represented as live broker market data.
 */
export function generateBenchmarkBacktestCandles(epic: string, bars = 240): Candle[] {
  const basePrice =
    epic === 'GOLD'
      ? 2640
      : epic === 'OIL_CRUDE'
      ? 71.5
      : epic === 'OIL_BRENT'
      ? 75.2
      : epic === 'SILVER'
      ? 31.2
      : 100;
  const vol = basePrice * 0.004;
  let price = basePrice;
  const candles: Candle[] = [];
  const startMs = Date.now() - bars * 3600_000;

  let seed = epic.split('').reduce((a, ch) => a + ch.charCodeAt(0), 0);
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < bars; i++) {
    const wave = Math.sin(i / 14) * vol * 0.65;
    const noise = (nextRand() - 0.5) * vol * 1.4;
    const open = price;
    const close = Math.max(basePrice * 0.5, open + wave + noise);
    const high = Math.max(open, close) + nextRand() * vol * 0.8;
    const low = Math.min(open, close) - nextRand() * vol * 0.8;
    price = close;
    candles.push({
      timestamp: new Date(startMs + i * 3600_000).toISOString(),
      open: Number(open.toFixed(4)),
      high: Number(high.toFixed(4)),
      low: Number(low.toFixed(4)),
      close: Number(close.toFixed(4)),
      volume: Math.round(500 + nextRand() * 2000),
    });
  }
  return candles;
}
