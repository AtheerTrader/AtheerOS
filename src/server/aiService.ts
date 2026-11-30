import crypto from 'node:crypto';
import { GoogleGenAI, Type } from '@google/genai';
import { appendAuditEvent, db } from './db.ts';
import type { MarketRegimeSnapshot } from './quantEngine.ts';
import type { BrokerEnvironment } from './types.ts';

export interface AiScenarioReport {
  id: string;
  epic: string;
  environment: BrokerEnvironment;
  regime: string;
  bias: 'BULLISH' | 'BEARISH' | 'NEUTRAL' | 'DEFENSIVE';
  confidenceLabel: 'LOW' | 'MEDIUM' | 'HIGH';
  summary: string;
  scenarios: Array<{
    title: string;
    condition: string;
    implication: string;
  }>;
  riskWarnings: string[];
  modelName: string;
  advisoryOnly: true;
  createdAt: string;
}

export async function generateMarketContextAnalysis(params: {
  epic: string;
  symbol: string;
  environment: BrokerEnvironment;
  currentPrice: number;
  spreadPct: number;
  regimeSnapshot: MarketRegimeSnapshot;
  openPositionsCount: number;
  dailyLossPct: number;
}): Promise<AiScenarioReport> {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured in environment secrets. Set GEMINI_API_KEY in Settings > Secrets to enable AI Intelligence analysis.'
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const modelName = 'gemini-4-hydrogen';
  const prompt = [
    `Analyze the current quantitative snapshot for ${params.symbol} (Capital.com Epic: ${params.epic}) in ${params.environment} mode.`,
    `Latest Price: ${params.currentPrice}, Spread: ${params.spreadPct.toFixed(4)}%.`,
    `Deterministic Regime: ${params.regimeSnapshot.regime}.`,
    `Indicators: EMA20=${params.regimeSnapshot.ema20?.toFixed(4) ?? 'N/A'}, EMA50=${params.regimeSnapshot.ema50?.toFixed(4) ?? 'N/A'}, RSI14=${params.regimeSnapshot.rsi14?.toFixed(2) ?? 'N/A'}, ADX14=${params.regimeSnapshot.adx14?.toFixed(2) ?? 'N/A'}, ATR14=${params.regimeSnapshot.atr14?.toFixed(4) ?? 'N/A'}, Z-Score=${params.regimeSnapshot.zScore?.toFixed(2) ?? 'N/A'}.`,
    `Portfolio context: ${params.openPositionsCount} open positions, daily loss ${params.dailyLossPct.toFixed(2)}%.`,
    `Provide disciplined, objective risk-first scenario analysis. Never promise profits or guarantee market direction. Never output exact order sizes.`,
  ].join('\n');

  const response = await ai.models.generateContent({
    model: modelName,
    contents: prompt,
    config: {
      systemInstruction:
        'You are the ATHEER Trading Pro AI Intelligence analyst. You provide structured, risk-first quantitative market context and scenario analysis. You are strictly advisory and never authorize orders or promise profits.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          bias: {
            type: Type.STRING,
            description: 'One of BULLISH, BEARISH, NEUTRAL, DEFENSIVE',
          },
          confidenceLabel: {
            type: Type.STRING,
            description: 'One of LOW, MEDIUM, HIGH',
          },
          summary: {
            type: Type.STRING,
            description: 'Concise technical market context summary (2-3 sentences)',
          },
          scenarios: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                condition: { type: Type.STRING },
                implication: { type: Type.STRING },
              },
            },
          },
          riskWarnings: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
      },
    },
  });

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText) as {
    bias?: string;
    confidenceLabel?: string;
    summary?: string;
    scenarios?: Array<{ title: string; condition: string; implication: string }>;
    riskWarnings?: string[];
  };

  const bias = (
    ['BULLISH', 'BEARISH', 'NEUTRAL', 'DEFENSIVE'].includes(parsed.bias || '')
      ? parsed.bias
      : 'NEUTRAL'
  ) as AiScenarioReport['bias'];

  const confidenceLabel = (
    ['LOW', 'MEDIUM', 'HIGH'].includes(parsed.confidenceLabel || '')
      ? parsed.confidenceLabel
      : 'MEDIUM'
  ) as AiScenarioReport['confidenceLabel'];

  const report: AiScenarioReport = {
    id: crypto.randomUUID(),
    epic: params.epic,
    environment: params.environment,
    regime: params.regimeSnapshot.regime,
    bias,
    confidenceLabel,
    summary: parsed.summary || 'Quantitative regime evaluated.',
    scenarios: Array.isArray(parsed.scenarios) ? parsed.scenarios.slice(0, 4) : [],
    riskWarnings: Array.isArray(parsed.riskWarnings) ? parsed.riskWarnings.slice(0, 5) : [],
    modelName,
    advisoryOnly: true,
    createdAt: new Date().toISOString(),
  };

  db.prepare(
    `INSERT INTO ai_analyses (
      id, epic, environment, regime, bias, confidence_label, summary,
      scenarios_json, risk_warnings_json, model_name, advisory_only, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    report.id,
    report.epic,
    report.environment,
    report.regime,
    report.bias,
    report.confidenceLabel,
    report.summary,
    JSON.stringify(report.scenarios),
    JSON.stringify(report.riskWarnings),
    report.modelName,
    1,
    report.createdAt
  );

  appendAuditEvent({
    actor: 'AI_SERVICE',
    action: 'AI_MARKET_ANALYSIS_GENERATED',
    entityType: 'AI_ANALYSIS',
    entityId: report.id,
    environment: params.environment,
    correlationId: report.id,
    result: 'INFO',
    metadata: {
      epic: params.epic,
      modelName,
      regime: report.regime,
      bias: report.bias,
      advisoryOnly: true,
    },
  });

  return report;
}
