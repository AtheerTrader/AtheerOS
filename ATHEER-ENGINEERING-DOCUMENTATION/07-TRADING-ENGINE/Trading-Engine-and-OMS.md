# Trading Engine, OMS, Quantitative & Position Management — Master Overview

**Document ID:** ATP-TRD-001  
**Document Title:** Trading Engine & Lifecycle Master Overview  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (Core Trading Engine `IMPLEMENTED`; Automated Orchestrator `SPECIFIED`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Quantitative Trading Systems Architect  
**Owner:** Project Owner  
**Source Baseline:** Stage 1 `ATP-TRD-001` v1.0.0  
**Related Documents:** `ATP-MD-001`, `ATP-QNT-001`, `ATP-IND-001`, `ATP-STRAT-001`, `ATP-BKT-001`, `ATP-EXEC-001`, `ATP-OMS-001`, `ATP-POS-001`  
**Dependencies:** `ATP-SAD-001`, `ATP-RSK-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 1.0.0 | 2026-11-30 | Quantitative Trading Systems Architect | Stage 1 initial OMS/Position state diagrams & indicator summary. |
| 2.0.0 | 2026-11-30 | Quantitative Trading Systems Architect | Expanded into Master Trading Engine index linking all 8 granular Stage 2 trading subsystem specifications. |

---

## 1. Trading Subsystem Architecture Map

| Subsystem | Document ID | File Path | Status |
|---|---|---|---|
| Market Data Engine | `ATP-MD-001` | `07-TRADING-ENGINE/Market-Data-Engine.md` | Quote cache `IMPLEMENTED`; Dedupe/gap backfill `SPECIFIED` |
| Quantitative Engine | `ATP-QNT-001` | `07-TRADING-ENGINE/Quantitative-Engine.md` | `IMPLEMENTED` |
| Technical Indicators | `ATP-IND-001` | `07-TRADING-ENGINE/Technical-Indicators.md` | `IMPLEMENTED` |
| Strategy Engine | `ATP-STRAT-001` | `07-TRADING-ENGINE/Strategy-Engine.md` | Rules `IMPLEMENTED`; Auto loop `SPECIFIED` |
| Backtesting Framework | `ATP-BKT-001` | `07-TRADING-ENGINE/Backtesting-Framework.md` | `IMPLEMENTED` (Walk-forward `SPECIFIED`) |
| Execution Gateway & Orchestrator | `ATP-EXEC-001` | `07-TRADING-ENGINE/Execution-Gateway.md` | Gateway `IMPLEMENTED`; Orchestrator `SPECIFIED` |
| Order Management System (OMS) | `ATP-OMS-001` | `07-TRADING-ENGINE/OMS.md` | Core `orders` `IMPLEMENTED`; `order_events` `SPECIFIED` |
| Position Management | `ATP-POS-001` | `07-TRADING-ENGINE/Position-Management.md` | Core lifecycle `IMPLEMENTED`; `position_events` `SPECIFIED` |
