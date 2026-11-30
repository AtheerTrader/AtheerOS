# Conceptual Data Model

**Document ID:** ATP-CDM-001  
**Document Title:** Trading Domain Conceptual Data Model  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Database Architect  
**Owner:** Project Owner  
**Source Baseline:** `ATP-PRD-001`, `ATP-DBD-001`  
**Related Documents:** `ATP-LDM-001`, `ATP-PDM-001`, `ATP-DIC-001`, `ATP-DBD-001`  
**Dependencies:** `ATP-SAD-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Database Architect | Defined conceptual domain aggregates across Identity, Broker, Market Data, Quantitative, Risk, OMS, Position, AI, and Governance. |

---

## 1. Domain Entity Coverage Map

Every trading domain entity mandated by Stage 2 §5.3 is cleanly owned without redundant bloat:

1. **Identity & Settings**: Owner Identity (`owner_auth`), Role/Permission Policy (Single-Owner RBAC model in V1; `users`/`roles` ready in target schema), System & Notification Preferences (`system_settings`).
2. **Broker & Account Domain**: Broker Connections (`broker_connections`), Broker Environments (`DEMO` | `LIVE` isolation attribute), Trading Accounts & Margin Telemetry (`trading_accounts`), Portfolio & Balance Snapshots (`portfolio_snapshots`).
3. **Market Data Domain**: Instrument Specifications (`instruments`), Canonical Live Quotes (ephemeral RAM cache + snapshot), OHLC Candles (`market_candles`), Market & Connectivity Events (`audit_events` + `notifications`).
4. **Quantitative, Strategy & AI Domain**: Strategies & Versions/Configurations (`strategies`), Technical Indicator Outputs (deterministic runtime computation from candles; backtest snapshots), Trading Signals / Decisions (`trading_intents` + `source`/`strategy_id`), AI Models & Inference Records (`ai_analyses`).
5. **Risk Domain**: Risk Policies (`risk_policies`), Risk Evaluations & Authorizations (`risk_assessments` with bound `decision` & `expires_at`).
6. **Execution, OMS & Position Domain**: Order Intents (`trading_intents`), Orders (`orders`), Order Events (`order_events`), Executions/Fills (`executions`), Positions (`positions` including SL/TP protective bounds), Position Events (`position_events`), Profit & Loss Records (`realized_pnl`, `unrealized_pnl` + `executions`), Reconciliation Records (`reconciliation_records`).
7. **Operational Governance**: Operator Notifications (`notifications`), Immutable Audit Events (`audit_events`).

## 2. Conceptual Relationship Diagram

```mermaid
flowchart LR
    OWNER["Owner Identity"] -->|"authorizes"| CONN["Broker Connection (Demo / Live)"]
    CONN -->|"exposes"| ACC["Trading Account & Balances"]
    CONN -->|"provides"| INST["Instrument & Market Data"]
    INST -->|"feeds"| CANDLE["OHLC Candles"]
    CANDLE -->|"computes"| STRAT["Strategies & AI Analyses"]
    STRAT -->|"proposes"| INTENT["Trading / Order Intent"]
    OWNER -->|"submits manual"| INTENT
    ACC -->|"constrains"| RISK["Risk Policy & Assessment"]
    INTENT -->|"must pass"| RISK
    RISK -->|"issues 60s token"| ORDER["Order & Order Events"]
    ORDER -->|"records"| EXEC["Executions / Fills"]
    EXEC -->|"opens / modifies / closes"| POS["Position & Protective SL/TP"]
    POS -->|"verified by"| RECON["Reconciliation Records"]
    ORDER & RISK & POS & RECON -->|"immutable trail"| AUDIT["Audit Events & Notifications"]
```
