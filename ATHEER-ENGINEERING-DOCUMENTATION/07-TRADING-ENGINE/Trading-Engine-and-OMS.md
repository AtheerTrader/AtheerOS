# Trading Engine, OMS, Quantitative & Position Management Specification

**Document ID:** ATP-TRD-001  
**Version:** 1.0.0  
**Status:** APPROVED  
**Date:** 2026-11-30  

## 1. Order Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> CREATED
    CREATED --> RISK_PENDING
    RISK_PENDING --> RISK_REJECTED
    RISK_PENDING --> RISK_APPROVED
    RISK_APPROVED --> SUBMISSION_PENDING
    SUBMISSION_PENDING --> SUBMITTED
    SUBMISSION_PENDING --> SUBMISSION_UNKNOWN
    SUBMITTED --> ACCEPTED
    SUBMITTED --> REJECTED
    ACCEPTED --> FILLED
    ACCEPTED --> CANCELLED
    SUBMISSION_UNKNOWN --> RECONCILING
    RECONCILING --> FILLED
    RECONCILING --> REJECTED
    RECONCILING --> MANUAL_REVIEW
    FILLED --> [*]
    REJECTED --> [*]
    CANCELLED --> [*]
    RISK_REJECTED --> [*]
```

## 2. Position Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> OPENING
    OPENING --> OPEN
    OPENING --> OPENING_UNKNOWN
    OPENING_UNKNOWN --> OPEN
    OPENING_UNKNOWN --> MANUAL_REVIEW
    OPEN --> MODIFYING
    MODIFYING --> OPEN
    OPEN --> CLOSING
    CLOSING --> CLOSED
    CLOSING --> CLOSE_UNKNOWN
    CLOSE_UNKNOWN --> CLOSED
    CLOSE_UNKNOWN --> OPEN
    CLOSED --> [*]
```

## 3. Quantitative Indicator Suite

Implemented deterministically in `src/server/quantEngine.ts`:
- **Trend**: SMA, EMA (20, 50), ADX (14)
- **Momentum**: RSI (14, Wilder smoothing), MACD (12, 26, 9)
- **Volatility**: ATR (14), Bollinger Bands (20, 2σ), ATR%
- **Statistical**: Rolling Z-Score (20-bar)
- **Regime Classifier**: `TRENDING_UP`, `TRENDING_DOWN`, `RANGE_BOUND`, `HIGH_VOLATILITY`, `LOW_VOLATILITY`
