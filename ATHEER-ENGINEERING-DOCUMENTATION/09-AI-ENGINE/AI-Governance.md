# AI Governance & Non-Bypass Safety Specification

**Document ID:** ATP-AI-GOV-001  
**Document Title:** Mandatory AI Restrictions, Deterministic Validation & Governance Rules  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (Core Boundaries `IMPLEMENTED` in `aiService.ts`)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** AI Systems Architect & Cybersecurity Architect  
**Owner:** Project Owner  
**Source Baseline:** `ATP-AI-001`, `ADR-009`  
**Related Documents:** `ATP-AI-001`, `ATP-AI-INF-001`, `ATP-RSK-001`  
**Dependencies:** `ATP-AI-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | AI Systems Architect | Codified mandatory AI prohibitions, prompt injection/secret controls, and deterministic verification requirements. |

---

## 1. Mandatory AI Prohibitions (`ADR-009`)

The AI subsystem (`COMP-AI`) **MUST NEVER**:
1. Bypass `COMP-RISK` (`evaluateTradingIntent()`).
2. Invoke `COMP-EXEC` (`executeApprovedOrder()`) or `COMP-BROKER` (`capitalAdapter`) directly.
3. Modify `risk_policies` thresholds, leverage, or `emergency_stop_level`.
4. Toggle `allow_live_execution` or `live_authorized_by_owner`.
5. Compute authoritative order quantities (`Q_allowed`) or override stop-loss distance requirements.
6. Present unverified external news or synthetic benchmark candles as live broker market fact.

## 2. Safeguards Enforced in Code & Spec

- **Import Isolation**: `src/server/aiService.ts` imports zero broker, execution, or risk-mutation modules (`db.ts` used strictly for inserting `ai_analyses` with literal `advisory_only = 1`).
- **Server-Only Key Handling**: `GEMINI_API_KEY` read strictly from `process.env.GEMINI_API_KEY`; never exposed to React bundle.
- **No Unfounded Profit Claims**: System prompt explicitly prohibits guaranteeing profits or asserting market certainty.
- **Deterministic Validation**: Even if an owner reviews an AI scenario and initiates an `AI_ASSISTED` order intent manually, `evaluateTradingIntent()` enforces 100% of deterministic Risk Engine rules identically to `MANUAL` and `STRATEGY` orders.
