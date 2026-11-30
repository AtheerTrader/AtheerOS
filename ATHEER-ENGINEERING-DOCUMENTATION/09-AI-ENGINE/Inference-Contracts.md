# AI Inference Contracts Specification

**Document ID:** ATP-AI-INF-001  
**Document Title:** Structured AI Input Features & Advisory Output Contracts  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** IMPLEMENTED (`src/server/aiService.ts` + `server.ts` `/api/v1/ai/analyze`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** AI Systems Architect  
**Owner:** Project Owner  
**Source Baseline:** `src/server/aiService.ts`  
**Related Documents:** `ATP-AI-001`, `ATP-AI-GOV-001`, `ATP-API-001`  
**Dependencies:** `ATP-AI-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | AI Systems Architect | Documented exact feature input DTO, Gemini JSON responseSchema, validity/limitations metadata, and audit persistence. |

---

## 1. Inference Request Context Contract (`AiContextInput`)

- `epic`: Capital.com instrument identifier (`GOLD`, `OIL_CRUDE`, etc.)
- `symbol`: Human-readable symbol (`XAU/USD`, `WTI/USD`)
- `environment`: `'DEMO' | 'LIVE'`
- `currentPrice`: Current validated price
- `spreadPct`: Bid/Ask spread percentage
- `regimeSnapshot`: Deterministic `EMA20`, `EMA50`, `RSI14`, `ADX14`, `ATR14`, `ATR%`, `MACD Histogram`, `BB Upper/Lower`, `Z-Score20`
- `openPositionsCount`: Count of `OPEN` positions
- `dailyLossPct`: Current daily loss metric

## 2. Structured Advisory Output Contract (`AiAnalysisReport`)

| Field | Type / Enum | Purpose |
|---|---|---|
| `id` | UUID v4 | Unique inference record identifier |
| `modelName` | String (`gemini-4-hydrogen`) | Model provenance |
| `epic`, `environment`, `createdAt` | Strings | Target instrument, isolated env, UTC timestamp |
| `regime` | String | Synthesized market state classification |
| `bias` | `'BULLISH' \| 'BEARISH' \| 'NEUTRAL'` | Directional lean (advisory only) |
| `confidenceLabel` | `'LOW' \| 'MEDIUM' \| 'HIGH'` | Qualitative uncertainty label (never guarantees profit) |
| `summary` | String | Concise technical regime synthesis |
| `scenarios` | `string[]` | Conditional scenario plans (e.g., invalidation levels) |
| `riskWarnings` | `string[]` | Volatility, spread, or event caveats |
| `advisoryOnly` | `true` (literal) | Hard-enforced non-execution flag |
