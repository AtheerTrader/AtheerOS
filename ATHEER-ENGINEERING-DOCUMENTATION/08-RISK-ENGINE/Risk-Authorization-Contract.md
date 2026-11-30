# Risk Authorization Contract Specification

**Document ID:** ATP-RSK-AUTH-001  
**Document Title:** Formal Risk Authorization Request, Response & Token Binding Contract  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (`APPROVED`/`REJECTED` + 60s token `IMPLEMENTED`; `REQUIRES_REVIEW`/`BLOCKED` semantic mapping `SPECIFIED`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Financial Risk Systems Architect  
**Owner:** Project Owner  
**Source Baseline:** `src/server/types.ts`, `src/server/riskEngine.ts`, `ADR-014`  
**Related Documents:** `ATP-RSK-001`, `ATP-EXEC-001`, `ATP-API-001`  
**Dependencies:** `ATP-RSK-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Financial Risk Systems Architect | Formalized Risk Evaluation DTOs, decision semantics, 60-second TTL, and Execution Gateway binding checks. |

---

## 1. Decision Taxonomy

| Decision Value | Meaning | V1 Implementation Mapping | Execution Permitted? |
|---|---|---|---|
| `APPROVED` | All 9 risk layers passed deterministically | Returned by `evaluateTradingIntent()` (`IMPLEMENTED`) | Yes, strictly within `expiresAt` (`60s`) |
| `REJECTED` | Quantitative limit, margin, RR, or data validation failed | Returned by `evaluateTradingIntent()` (`IMPLEMENTED`) | **No** |
| `BLOCKED` | Systemic safety lockout (Emergency Stop >= 2, Live unauthorized, disconnected) | Represented as `REJECTED` with `EMERGENCY_STOP_GATE` / `LIVE_TRADING_AUTHORIZATION` fail reason (`IMPLEMENTED`; distinct enum `SPECIFIED`) | **No** |
| `REQUIRES_REVIEW` | Edge anomaly requiring explicit owner review (e.g. unresolved `SUBMISSION_UNKNOWN` exposure) | `SPECIFIED` Stage 2 escalation state | **No** (Requires manual resolution) |

## 2. Authorization Binding & Expiration Rules (`ADR-014`)

`executeApprovedOrder()` in `src/server/executionGateway.ts` enforces 5 strict cryptographic/relational binding checks before any order enters `SUBMISSION_PENDING`:
1. `risk_assessments.id` exists in persistent ledger.
2. `risk_assessments.trading_intent_id === req.tradingIntentId` (prevents token swap across intents/instruments/sizes).
3. `risk_assessments.decision === 'APPROVED'`.
4. `Date.now() <= Date.parse(risk_assessments.expires_at)` (enforces strict **60-second** authorization window).
5. Re-checks live `risk_policies.emergency_stop_level < 2` and `LIVE` owner gate at the instant of submission.
