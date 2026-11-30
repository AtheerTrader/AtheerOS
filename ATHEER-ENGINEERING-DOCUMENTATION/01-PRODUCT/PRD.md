# Product Requirements Document (PRD)

**Document ID:** ATP-PRD-001  
**Document Title:** Product Requirements Document (PRD)  
**Version:** 1.0.1  
**Stage:** Stage 1 (Preserved Baseline — Under Stage 3 / G6 Owner Review)  
**Status:** PASSED (Technical Review; Pending Gate G6 Owner Approval)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Chief Systems Architect & Product Lead  
**Owner:** Project Owner  
**Source Baseline:** `ATP-VIS-001`  
**Related Documents:** `ATP-SRS-001`, `ATP-RTM-001`, `ATP-OWNER-APP-001`  
**Dependencies:** `ATP-VIS-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 1.0.0 | 2026-11-30 | Chief Systems Architect | Initial Stage 1 PRD (`PO-001..PO-009`). |
| 1.0.1 | 2026-11-30 | Engineering Governance Lead | Stage 3 metadata & Gate G6 honesty alignment (`CHG-008`); all objectives preserved verbatim. |

---

## 1. Product Objectives

| ID | Objective | Expected Outcome |
|---|---|---|
| PO-001 | Capital.com Broker Connectivity | Authenticated Demo and Live REST + WebSocket integration |
| PO-002 | Real-Time Market Intelligence | Continuous quote streaming (up to 40 Epics) and historical OHLC sync |
| PO-003 | Quantitative Analysis | Deterministic EMA, SMA, RSI, MACD, ATR, Bollinger Bands, ADX, Regime Detection |
| PO-004 | Strategy Management | Configurable Trend, Breakout, and Mean Reversion strategies with backtesting |
| PO-005 | Automated & Manual Execution | Unified Execution Gateway with mandatory risk authorization |
| PO-006 | Centralized Risk Management | Deterministic pre-trade limits, position sizing, and 5-level Emergency Stop |
| PO-007 | Position Lifecycle & Reconciliation | Real-time P&L, SL/TP modification, and broker state reconciliation |
| PO-008 | AI Intelligence (Advisory) | Structured market regime and scenario analysis with zero execution authority |
| PO-009 | Auditability | Append-only audit event ledger and state recovery |

## 2. Initial Instrument Universe

- **High Priority**: Gold Spot CFD (`GOLD`), US Crude Oil CFD (`OIL_CRUDE`), Brent Crude Oil CFD (`OIL_BRENT`)
- **Medium Priority**: Silver Spot CFD (`SILVER`)
- **Extensible**: Forex (`EURUSD`), Indices (`US100`) discovered dynamically via `GET /api/v1/markets`.

## 3. Product Operating Modes

1. **Manual Trading**: Owner submits order intent -> Risk Engine evaluates -> Execution Gateway submits to Capital.com -> Mandatory `/confirms/{dealReference}` check.
2. **Algorithmic Trading**: Enabled strategy evaluates validated candles -> Generates structured `TradingIntent` -> Risk Engine evaluates -> Execution Gateway submits.
3. **AI-Assisted Analysis**: Gemini `gemini-4-hydrogen` evaluates quantitative indicators + regime -> Produces advisory scenarios & risk warnings (never submits broker orders).

## 4. Product Ecosystem Diagram

```mermaid
flowchart TB
    subgraph WORKSTATION["ATHEER Web Workstation"]
        DASH["Trading Dashboard & Charts"]
        TICKET["Unified Order Ticket"]
        STRAT_UI["Strategy & Backtest Lab"]
        RISK_UI["Risk Center & Emergency Stop"]
        AI_UI["AI Intelligence Center"]
    end

    subgraph CORE["ATHEER Server Core"]
        RISK["Central Risk Engine"]
        OMS["OMS & Execution Gateway"]
        QUANT["Quant & Strategy Engine"]
        RECON["Broker Reconciliation"]
    end

    CAP["Capital.com Demo / Live"]

    DASH --> OMS
    TICKET --> RISK
    STRAT_UI --> QUANT --> RISK
    AI_UI -.->|"Advisory Only"| TICKET
    RISK -->|"APPROVED"| OMS --> CAP
    CAP --> RECON --> OMS
```
