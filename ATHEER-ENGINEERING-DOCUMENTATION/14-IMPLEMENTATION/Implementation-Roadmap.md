# Implementation Roadmap & Definition of Done

**Document ID:** ATP-ROAD-001  
**Version:** 1.0.0  
**Status:** APPROVED  
**Date:** 2026-11-30  

## 1. Dependency Flow

```mermaid
flowchart LR
    P0["Phase 0: Docs Baseline (G1-G6)"] --> P1["Phase 1: Web Platform & Auth"]
    P1 --> P2["Phase 2: Capital.com Adapter & Market Data"]
    P2 --> P3["Phase 3: Quant & Strategy Engine"]
    P2 --> P4["Phase 4: Risk Engine & Execution Gateway"]
    P3 --> P5["Phase 5: End-to-End Demo Cycle (G8)"]
    P4 --> P5
    P5 --> P6["Phase 6: AI Intelligence & Workstation"]
    P6 --> P7["Phase 7: Security & Ops Hardening (G9)"]
    P7 --> P8["Phase 8: Owner Live Authorization (G10)"]
```

## 2. Definition of Done

1. All requirements traced to code and verified endpoints.
2. Strict TypeScript compilation (`tsc --noEmit`) and production build (`vite build`) pass with zero errors.
3. No secrets in browser bundle, `localStorage`, or unencrypted database columns.
4. Every order pathway routes through `evaluateTradingIntent()` and `executeApprovedOrder()`.
5. Limitations and unverified external dependencies are explicitly disclosed.
