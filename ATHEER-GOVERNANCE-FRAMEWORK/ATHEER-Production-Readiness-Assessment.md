# ATHEER Trading Pro — Production Readiness Assessment (Gate 4)

## 1. Document Control

| Field | Value |
|---|---|
| **Document ID** | `ATP-GOV-G4-ASSESS-001` |
| **Document Title** | Production Readiness Assessment Specification — Gate 4 (`G9` Alignment) |
| **Version** | `1.0.0` |
| **Status** | `SPECIFIED_PENDING_EXECUTION` |
| **Gate Mapping** | **Gate 4 — Production Readiness** *(Aligns to Production Readiness Gate `G9`)* |
| **Approval Authority** | Chief Systems Engineer, Security Lead & Project Owner |
| **Creation Date** | `2026-11-30` |

---

## 2. Gate 4 Specification (12 Mandatory Governance Dimensions)

### 2.1 Purpose
Prove through rigorous empirical verification across six operational domains (Architecture & Reliability, Security, Trading Infrastructure, Operational Readiness, Performance & Resilience, and Financial & Risk Controls) that ATHEER Trading Pro is technically, operationally, and securely prepared for production deployment in a **non-trading or Demo-only** posture prior to any Live Authorization request.

### 2.2 Scope (6 Mandatory Assessment Domains — Framework §6)
1. **Domain A — Architecture & Reliability**: Modular integrity, service availability, fault isolation, recovery mechanisms, data consistency, PostgreSQL 16 database reliability, real-time WebSocket processing.
2. **Domain B — Security**: `scrypt` authentication, login rate limiting, TOTP MFA, HMAC/JWT session revocation (`jti`), TLS 1.3 in transit, KMS/Vault secret isolation, fail-fast production `ATHEER_SESSION_SECRET`, Zod input validation, dependency vulnerability audit (`npm audit`), administrative RBAC & audit logging.
3. **Domain C — Trading Infrastructure**: Capital.com connectivity & reconnect backoff, OMS order lifecycle integrity, periodic reconciliation, position consistency, duplicate `client_order_id` idempotency, Risk Engine enforcement, Emergency Stop L0–L5.
4. **Domain D — Operational Readiness**: Production container/Cloud Run deployment procedures, structured JSON logging & correlation IDs, `/api/v1/system/health` readiness probes (`503` on DB down), backup & PITR restoration drills (`RPO <= 5m`, `RTO <= 15m`), incident runbooks, automated rollback procedures.
5. **Domain E — Performance & Resilience**: Load testing (`100+` concurrent evaluations), stress testing, Risk Engine latency (`p95 < 50ms`), concurrency race testing (execution mutex), broker failure injection, restart recovery, and `72h` soak stability testing.
6. **Domain F — Financial & Risk Controls**: Owner-configurable capital allocation (`100` default), `1:200` owner ceiling bounded by broker/regulatory caps (`1:10`–`1:30`), `10%` daily loss & drawdown breakers, single-instrument exposure caps, `DEMO`/`LIVE` strict isolation, and `allow_live_execution = 0` default.

### 2.3 Required Inputs
- Gate 1 Approved Baseline (`ATP-BLN-001`).
- Gate 2 Completed Implementation (`WP-00`–`WP-08`, including PostgreSQL 16 & Security hardening).
- Gate 3 Passed Capital.com Demo Acceptance (`ATHEER-Demo-Acceptance-Report.md`).

### 2.4 Responsible Roles
- **Chief Systems Engineer**: Leads Domains A, C, D verification and signs technical readiness.
- **Cybersecurity Architect**: Executes Domain B security, secret-isolation, dependency, and threat-model verification.
- **Quantitative & Risk Systems Architect**: Verifies Domain F financial safety & Domain E concurrency/precision load bounds.
- **Site Reliability / DevOps Engineer**: Executes backup/PITR, rollback, monitoring, and soak drills.
- **Project Owner**: Reviews `ATHEER-Production-Readiness-Report.md`, approves `OD-01` (cloud region / PG16 cutover), and explicitly accepts or rejects residual operational risks.

### 2.5 Required Activities
1. Execute Domain A–F assessment procedures against staging/production-equivalent infrastructure.
2. Conduct live backup & PostgreSQL PITR restore drill and measure actual `RPO`/`RTO`.
3. Execute concurrency race test (simultaneous orders against tight risk budget) and failure-injection drill (`SIGKILL` mid-submission recovery).
4. Run dependency vulnerability scan (`npm audit`) and client bundle secret scan (`dist/`).
5. Verify deployment & rollback runbooks end-to-end.
6. Compile empirical measurements, security findings, and residual risks into `ATHEER-Production-Readiness-Report.md`.

### 2.6 Deliverables
- Executed security, load, concurrency, and PITR test reports.
- Verified deployment & rollback runbooks.
- Completed `ATHEER-Production-Readiness-Report.md` (`ATP-GOV-G4-RPT-001`).

### 2.7 Verification Procedures
- Reproducible CLI/CI verification outputs (`vitest`, load script, `npm audit`, PITR restore log, health probe HTTP `200`/`503` assertions).
- Independent verification of Risk Engine isolation (confirmed unable to bypass via API or strategy worker).

### 2.8 Acceptance Criteria
Gate 4 is achieved **only when**:
- All 6 mandatory assessment domains pass verified controls (`0` open Critical or High security/trading defects).
- Financial & risk controls pass automated + concurrency + failure-injection suites.
- Backup, PITR restoration, deployment, and rollback drills succeed within `RPO`/`RTO` targets.
- Structured monitoring and alerting are operational.
- All residual risks are documented and explicitly accepted by the Project Owner.
- `ATHEER-Production-Readiness-Report.md` is formally issued and signed.

### 2.9 Rejection Conditions
- Any open P0/Critical or High vulnerability (`CVSS >= 7.0`) or unaddressed trading-safety gap.
- Production running on ephemeral local SQLite without verified PostgreSQL 16 backup/PITR (`OD-01`).
- Default/fallback `ATHEER_SESSION_SECRET` allowed when `NODE_ENV=production`.
- Missing load, concurrency, or restart-recovery verification evidence.

### 2.10 Exit Criteria
- `ATHEER-Production-Readiness-Report.md` signed `READY FOR NON-TRADING PRODUCTION`.
- `allow_live_execution` verified `0` (`false`) at deployment time.

### 2.11 Approval Authority
**Chief Systems Engineer + Security Lead** (Assessment Recommendation) & **Project Owner** (Gate 4 Acceptance & Residual Risk Sign-Off).

### 2.12 Evidence Retention Requirements
Retain security scan logs, PITR drill evidence, performance benchmarks, and signed `ATHEER-Production-Readiness-Report.md` per production compliance retention policy (`>= 3 years`).

---

## 3. Production Non-Trading vs. Live Authorization Boundary

```mermaid
flowchart TB
    G3["Gate 3: Demo Acceptance Passed"] --> ASSESS["Gate 4: 6-Domain Assessment<br/>(A: Arch, B: Sec, C: Trading, D: Ops, E: Perf, F: Risk)"]
    ASSESS -->|"Any Critical/High Failure"| HOLD["HOLD — Remediate Before Production"]
    ASSESS -->|"All Controls Verified + Owner Accepts Residual Risks"| G4PASS["Gate 4 PASSED<br/>Non-Trading Production Deployment Permitted<br/>(allow_live_execution = 0)"]
    G4PASS -->|"Does NOT Enable Real Money"| GATE5["Requires Independent Gate 5<br/>Owner Live Authorization"]
```
