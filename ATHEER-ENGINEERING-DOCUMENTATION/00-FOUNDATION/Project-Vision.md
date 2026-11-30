# Project Vision, Product Definition & Engineering Governance

**Document ID:** ATP-VIS-001  
**Document Title:** Project Vision, Product Definition & Engineering Governance  
**Version:** 1.0.1  
**Stage:** Stage 1 (Preserved Baseline — Under Stage 3 / G6 Owner Review)  
**Status:** PASSED (Technical Review; Pending Gate G6 Owner Approval)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Chief Systems Architect  
**Owner:** Project Owner  
**Source Baseline:** Master Project Instructions & Governance  
**Related Documents:** `ATP-PRD-001`, `ATP-S1B-001`, `ATP-OWNER-APP-001`  
**Dependencies:** None  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 1.0.0 | 2026-11-30 | Chief Systems Architect | Initial Stage 1 Project Vision and binding mandates. |
| 1.0.1 | 2026-11-30 | Engineering Governance Lead | Stage 3 metadata & Gate G6 honesty alignment (`CHG-008`); core mandates preserved verbatim. |

---

## 1. Official Platform Definition

**ATHEER Trading Pro** is a private, owner-controlled, fully **Web-Based** algorithmic CFD trading platform engineered to analyze financial markets, generate quantitative trading decisions, enforce centralized risk controls, execute authorized buy/sell orders through **Capital.com**, and reconcile open positions continuously.

### Binding Architectural Mandates

1. **Web-Based Architecture**: Previous native macOS designs are frozen and non-binding.
2. **Capital.com Exclusive Broker & Market Data Provider (V1)**: Uses Capital.com official REST and WebSocket APIs for Demo and Live environments. No second broker, no separate read-only API requirement, no external Level 2 order book assumptions.
3. **Strict Environment Separation**: Demo (`https://demo-api-capital.backend-capital.com`) and Live (`https://api-capital.backend-capital.com`) operate with isolated credentials, sessions, accounts, and records.
4. **Centralized Fail-Closed Risk Engine**: No manual action, strategy signal, or AI output may bypass risk validation.
5. **Owner Authority Over Live Capital**: Live trading remains disabled by default until explicit owner authorization (Gate G10).

## 2. System Context Diagram

```mermaid
flowchart LR
    OWNER["Project Owner (Browser)"]
    ATHEER["ATHEER Trading Pro Web Platform"]
    CAP_REST["Capital.com REST API (Demo / Live)"]
    CAP_WS["Capital.com WebSocket Stream"]
    AI["Server-Side Gemini AI (Advisory Only)"]

    OWNER <-->|"HTTPS + Bearer Auth + WSS"| ATHEER
    ATHEER <-->|"Encrypted Session (CST / X-SECURITY-TOKEN)"| CAP_REST
    CAP_WS -->|"Live Quotes & OHLC (Max 40 Epics)"| ATHEER
    ATHEER <-->|"Structured Context -> Advisory Scenarios"| AI
```

## 3. Approval Gates (G1–G10)

| Gate | Scope | Current Status |
|---|---|---|
| G1 | Product Foundation | PASSED |
| G2 | Requirements Baseline | PASSED |
| G3 | Architecture Baseline | PASSED |
| G4 | Detailed Specifications | PASSED |
| G5 | Engineering Readiness Review | PASSED |
| G6 | Owner Baseline Approval | READY FOR OWNER SIGN-OFF |
| G7 | Implementation Acceptance | IMPLEMENTED (Foundation & Demo Core) |
| G8 | Demo Trading Acceptance | PENDING LIVE CREDENTIAL TEST |
| G9 | Production Readiness | PENDING |
| G10 | Live Trading Authorization | DISABLED (OWNER-GATED) |
