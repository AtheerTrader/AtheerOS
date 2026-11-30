# AI Intelligence Architecture & Governance

**Document ID:** ATP-AI-001  
**Version:** 1.0.0  
**Status:** APPROVED  
**Date:** 2026-11-30  

## 1. Strict Authority Boundary

AI services (`src/server/aiService.ts` using `@google/genai` `gemini-4-hydrogen` strictly on the server) operate purely as **advisory analytical support** (`advisoryOnly: true`). LLMs never compute authoritative order sizes, never access Capital.com credentials, and never submit orders.

## 2. AI Data Flow Diagram

```mermaid
flowchart LR
    MD["Validated Market Data & Candles"]
    QUANT["Deterministic Indicators & Regime"]
    GEMINI["Server-Side Gemini Analysis (gemini-4-hydrogen)"]
    SCHEMA["Strict JSON Response Schema"]
    AUDIT["Append-Only ai_analyses & audit_events"]
    OWNER["Owner / Strategy Review"]

    MD --> QUANT --> GEMINI --> SCHEMA --> AUDIT --> OWNER
```
