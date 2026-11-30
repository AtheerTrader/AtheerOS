# ATHEER Trading Pro — Engineering Change Control Policy

## 1. Document Control

| Field | Value |
|---|---|
| **Document ID** | `ATP-GOV-CHG-001` |
| **Document Title** | Formal Engineering & Risk Configuration Change Control Policy |
| **Version** | `1.0.0` |
| **Status** | `ACTIVE_POLICY` |
| **Approval Authority** | Chief Systems Engineer & Project Owner |
| **Last Updated** | `2026-11-30` |

---

## 2. Purpose and Governance Mandate

Ensure that once ATHEER Trading Pro's documentation baseline (`ATP-BLN-001`), implementation architecture, production configuration, or Live trading parameters are approved, **no silent, untracked, or unverified change** can weaken capital preservation, security boundaries, or auditability.

---

## 3. Change Classification & Approval Authority

| Change Class | Examples | Impact Analysis Required? | Required Approval Authority | Live Auth Effect |
|---|---|---|---|---|
| **Class A — Baseline / Architecture Break** | Changing DB engine, removing Risk Engine gates, altering API/OMS state machines, introducing microservices | Mandatory (`ADR` + Cross-Doc Matrix update) | Chief Systems Engineer + **Project Owner** | Invalidates Gate 4 & Gate 5 until re-verified |
| **Class B — Risk / Capital / Live Scope Policy** | Changing `allocatedCapital`, `baseCurrency`, `maxPermittedLeverage`, `maxDailyLossPct`, `maxDrawdownPct`, `breachAction`, approved instruments/strategies | Mandatory (7-Step Proposal -> Exposure Impact -> Explicit Confirm) | **Project Owner Exclusively** | Auto-invalidates active `LIVE` authorization (`INVALIDATED_BY_CHANGE`) |
| **Class C — Non-Breaking Implementation / Hardening** | Closing `GAP-001..021` within approved ADRs, adding tests, performance tuning | Mandatory (`npm test`, `tsc --noEmit`, `vite build`, CI check) | Chief Systems Engineer / QA Lead | Does not enable Live trading |
| **Class D — Documentation Clarification** | Fixing typos or adding cross-references without altering requirements/contracts | SHA-256 manifest re-check (`ATP-MANIFEST-001`) | Engineering Governance Lead | None |

---

## 4. Mandatory 7-Step Change Control Lifecycle

```mermaid
flowchart LR
    C1["1. Initiate Change Request<br/>(Class A/B/C/D + Reason)"] --> C2["2. Schema, Security &<br/>Contract Validation"]
    C2 --> C3["3. Impact Assessment<br/>(Open Positions, Orders, Margin, ADRs)"]
    C3 --> C4["4. Present Diff & Warnings<br/>to Approving Authority"]
    C4 --> C5["5. Explicit Confirmation<br/>(No Silent Activation)"]
    C5 --> C6["6. Immutable Versioning &<br/>10-Field Audit Record"]
    C6 --> C7["7. Controlled Activation &<br/>Automated Verification"]
```

---

## 5. Non-Negotiable Change Control Invariants

1. **Identifier Permanence**: Requirement (`FR-*`, `NFR-*`, `RSK-REQ-*`, `SEC-*`), Gap (`GAP-*`), ADR (`ADR-*`), and Policy Version (`configVersion`) identifiers are strictly monotonic and never reused.
2. **Safe Restoration Rule**: Restoring a historical policy version or rolling back a software release creates a confirmation-gated change proposal, enforces mandatory platform safety constraints, and **never silently enables or restores Live real-money trading authorization**.
3. **Continuous Engineering Rule**: Accepted components must be evolved incrementally via defined interfaces rather than discarded or rewritten without an approved Class A Architecture Decision Record.
4. **Repository & Audit Traceability**: Every production release and Live configuration state must be traceable to exact Git commit SHA, CI test run, `risk_policy_versions` row, and `audit_events` correlation ID.
