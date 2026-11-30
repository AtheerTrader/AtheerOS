# Project Registers (Risk, Assumptions & Open Decisions)

**Document ID:** ATP-REG-001  
**Version:** 1.0.0  
**Status:** VERIFIED  
**Date:** 2026-11-30  

## 1. Risk Register

| ID | Risk | Severity | Mitigation |
|---|---|---|---|
| RSK-01 | Capital.com API key carries trading privileges (no read-only key) | HIGH | Server-side credential isolation, owner auth, Emergency Stop, Demo default |
| RSK-02 | Network timeout during order creation | CRITICAL | `SUBMISSION_UNKNOWN` state prevents blind retry; reconciliation resolves state |
| RSK-03 | Stale market data causing mispriced entries | HIGH | `maxDataAgeMs` check in Risk Engine fails closed |
| RSK-04 | Unintended Live trading activation | CRITICAL | Default `allow_live_execution = 0` + explicit owner confirmation phrase |

## 2. Assumptions Register

| ID | Assumption | Status |
|---|---|---|
| ASM-01 | Capital.com remains the exclusive V1 broker and market data provider | APPROVED |
| ASM-02 | Owner supplies valid Capital.com Demo credentials for Gate G8 verification | OPEN |
| ASM-03 | Initial priority instruments are `GOLD`, `OIL_CRUDE`, `OIL_BRENT`, and `SILVER` | APPROVED |

## 3. Open Decisions Register

| ID | Decision | Owner | Status |
|---|---|---|---|
| OD-01 | Production cloud region & managed PostgreSQL cutover timing | Project Owner | DEFERRED TO G9 |
| OD-02 | Initial Live capital risk-per-trade ceiling | Project Owner | OWNER_DECISION_REQUIRED (G10) |
