import React, { useEffect, useRef } from 'react';
import {
  CandlestickSeries,
  ColorType,
  createChart,
  LineSeries,
  type IChartApi,
  type Time,
} from 'lightweight-charts';
import type { Candle } from '../types/atheer';

interface CandlestickChartProps {
  candles: Candle[];
  ema20: (number | null)[];
  ema50: (number | null)[];
  stopLoss?: number | null;
  takeProfit?: number | null;
  darkMode: boolean;
}

export const CandlestickChart: React.FC<CandlestickChartProps> = ({
  candles,
  ema20,
  ema50,
  stopLoss,
  takeProfit,
  darkMode,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || candles.length === 0) return;

    const chart = createChart(el, {
      width: el.clientWidth,
      height: 360,
      layout: {
        background: {
          type: ColorType.Solid,
          color: darkMode ? '#0f172a' : '#ffffff',
        },
        textColor: darkMode ? '#94a3b8' : '#475569',
        fontFamily: 'JetBrains Mono, monospace',
      },
      grid: {
        vertLines: { color: darkMode ? '#1e293b' : '#f1f5f9' },
        horzLines: { color: darkMode ? '#1e293b' : '#f1f5f9' },
      },
      rightPriceScale: {
        borderColor: darkMode ? '#1e293b' : '#e2e8f0',
      },
      timeScale: {
        borderColor: darkMode ? '#1e293b' : '#e2e8f0',
        timeVisible: true,
      },
    });

    chartRef.current = chart;

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#16a34a',
      downColor: '#dc2626',
      borderVisible: false,
      wickUpColor: '#16a34a',
      wickDownColor: '#dc2626',
    });

    const formattedCandles = candles.map((c) => ({
      time: Math.floor(new Date(c.timestamp).getTime() / 1000) as Time,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    }));

    candleSeries.setData(formattedCandles);

    if (stopLoss && stopLoss > 0) {
      candleSeries.createPriceLine({
        price: stopLoss,
        color: '#dc2626',
        lineWidth: 1,
        lineStyle: 2,
        axisLabelVisible: true,
        title: 'SL',
      });
    }

    if (takeProfit && takeProfit > 0) {
      candleSeries.createPriceLine({
        price: takeProfit,
        color: '#16a34a',
        lineWidth: 1,
        lineStyle: 2,
        axisLabelVisible: true,
        title: 'TP',
      });
    }

    const ema20Series = chart.addSeries(LineSeries, {
      color: '#f59e0b',
      lineWidth: 1,
      priceLineVisible: false,
    });
    const ema20Data = candles
      .map((c, idx) =>
        ema20[idx] !== null
          ? {
              time: Math.floor(new Date(c.timestamp).getTime() / 1000) as Time,
              value: ema20[idx]!,
            }
          : null
      )
      .filter((d): d is { time: Time; value: number } => d !== null);
    ema20Series.setData(ema20Data);

    const ema50Series = chart.addSeries(LineSeries, {
      color: '#38bdf8',
      lineWidth: 1,
      priceLineVisible: false,
    });
    const ema50Data = candles
      .map((c, idx) =>
        ema50[idx] !== null
          ? {
              time: Math.floor(new Date(c.timestamp).getTime() / 1000) as Time,
              value: ema50[idx]!,
            }
          : null
      )
      .filter((d): d is { time: Time; value: number } => d !== null);
    ema50Series.setData(ema50Data);

    chart.timeScale().fitContent();

    const handleResize = () => {
      if (containerRef.current) {
        chart.applyOptions({ width: containerRef.current.clientWidth });
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
      chartRef.current = null;
    };
  }, [candles, ema20, ema50, stopLoss, takeProfit, darkMode]);

  return <div ref={containerRef} className="w-full h-[360px]" />;
};
