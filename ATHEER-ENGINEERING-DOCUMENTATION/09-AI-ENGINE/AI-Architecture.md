# AI Intelligence Architecture & Model Lifecycle Specification

**Document ID:** ATP-AI-001  
**Document Title:** Bounded AI Intelligence Architecture, Model Registry & Drift Controls  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (`aiService.ts` Server-Side Gemini Integration `IMPLEMENTED`; ML Registry/Drift Telemetry `SPECIFIED`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** AI Systems Architect  
**Owner:** Project Owner  
**Source Baseline:** `src/server/aiService.ts`, `ADR-009`, Stage 1 `ATP-AI-001` v1.0.0  
**Related Documents:** `ATP-AI-INF-001`, `ATP-AI-GOV-001`, `ATP-QNT-001`, `ATP-RSK-001`  
**Dependencies:** `ATP-SAD-001`, `ATP-QNT-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 1.0.0 | 2026-11-30 | AI Systems Architect | Stage 1 initial advisory data-flow diagram. |
| 2.0.0 | 2026-11-30 | AI Systems Architect | Added AI Inference Architecture & Decision Boundary Mermaid diagrams, model registry metadata, drift detection, and fallback rules. |

---

## 1. AI Inference Architecture Diagram

```mermaid
flowchart TB
    CANDLES["Validated Market Data / Labeled Sandbox"] --> QUANT["quantEngine.ts (EMA, RSI, ATR, ADX, Z-Score)"]
    QUANT --> CTX["Sanitized Prompt Context Builder (No Secrets)"]
    CTX -->|"Server-Side Only (GEMINI_API_KEY)"| GEM["@google/genai (gemini-4-hydrogen)"]
    GEM --> SCHEMA["Strict JSON responseSchema Validator"]
    SCHEMA --> PERSIST["INSERT ai_analyses (advisory_only = 1)"]
    PERSIST --> UI["AI Intelligence Center (Owner View)"]
```

## 2. AI-to-Trading Decision Boundary Diagram

```mermaid
flowchart LR
    AI["AI Advisory Output (Regime / Bias / Scenarios / Risk Warnings)"]
    BOUNDARY{{"MANDATORY ARCHITECTURAL BOUNDARY"}}
    OWNER["Owner / Strategy Review"]
    RISK["Centralized Risk Engine (Deterministic)"]
    EXEC["Unified Execution Gateway"]
    CAP["Capital.com Broker"]

    AI -.->|"Advisory Read-Only"| OWNER
    AI -.-x|"FORBIDDEN DIRECT PATH"| EXEC
    AI -.-x|"FORBIDDEN DIRECT PATH"| CAP
    OWNER -->|"Explicit Intent (if accepted)"| RISK -->|"APPROVED"| EXEC --> CAP
```

## 3. Model Registry, Lifecycle & Drift Governance (`SPECIFIED`)

1. **Active V1 Model**: `gemini-4-hydrogen` accessed exclusively via server-side `@google/genai` SDK (`User-Agent: aistudio-build`).
2. **Model Metadata Tracked**: `model_name` persisted on every `ai_analyses` row; target model registry tracks `modelId`, `version`, `promptTemplateHash`, `schemaVersion`, and `evaluationStatus`.
3. **Supported Use Cases**: Market regime explanation, volatility & scenario framing (`BULLISH`/`BEARISH`/`RANGE`), anomaly/spread warnings, and position-monitoring context.
4. **Drift & Accuracy Monitoring (`SPECIFIED`)**: Compare AI `bias` label (`BULLISH`/`BEARISH`/`NEUTRAL`) over 4h/24h horizons against subsequent realized market movement (`ai_analyses` post-hoc scorecard) and flag degraded reliability without tuning financial risk limits.
5. **Unavailable / Invalid AI Fallback**: If `GEMINI_API_KEY` is absent, provider times out (`> 15s`), or JSON fails schema parse, endpoint returns `502 AI_ANALYSIS_FAILED` while deterministic quantitative indicators, Risk Engine, manual trading, and automated strategies continue operating without interruption.
