# Security Architecture Specification

**Document ID:** ATP-SEC-001  
**Document Title:** Defense-in-Depth Security Architecture & Access Controls  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED (Core Controls `IMPLEMENTED`; Brute-Force Lockout & TOTP MFA `SPECIFIED` for Gate G9)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Cybersecurity Architect  
**Owner:** Project Owner  
**Source Baseline:** `src/server/auth.ts`, `src/server/docsService.ts`, Stage 1 `Security-and-Threat-Model.md`  
**Related Documents:** `ATP-TM-001`, `ATP-ERRC-001`, `ATP-SRS-NFR-001`  
**Dependencies:** `ATP-SAD-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 1.0.0 | 2026-11-30 | Cybersecurity Architect | Stage 1 security & threat overview (`Security-and-Threat-Model.md`). |
| 2.0.0 | 2026-11-30 | Cybersecurity Architect | Full Stage 2 Security Architecture including Auth/AuthZ flow Mermaid diagram, MFA roadmap, TLS, secrets, XSS/SQLi/CSRF defenses, and incident response. |

---

## 1. Security and Authorization Flow Diagram

```mermaid
flowchart TB
    CLIENT["Owner Browser (Token in React RAM Only)"]
    TLS["TLS 1.3 Ingress"]
    RL["Login Rate Limiter (5 fails / 15m - Target)"]
    AUTH["auth.ts (scryptSync + HMAC-SHA256 Bearer Verify)"]
    ZOD["Zod Strict Schema Validator"]
    RBAC["Owner Role & Live Authorization Gate"]
    CORE["Domain Core (Parameterized SQLite/PG + Path Confinement)"]
    VAULT["Server-Memory Secrets & process.env (Capital.com + Gemini)"]

    CLIENT -->|"HTTPS + Bearer"| TLS --> RL --> AUTH --> ZOD --> RBAC --> CORE
    CORE -->|"Server-Side Only"| VAULT
```

## 2. Control Domain Specifications

| Domain | Implemented V1 Control (`IMPLEMENTED`) | Target G9 Production Hardening (`SPECIFIED`) |
|---|---|---|
| **Authentication** | `scryptSync` (16-byte random salt) + `timingSafeEqual`; `ATHEER_OWNER_PASSCODE` or atomic `/auth/claim`. | Add TOTP MFA challenge on `/auth/login` and `/risk/authorize-live` (`SEC-006`). |
| **Session Security** | HMAC-SHA256 Bearer tokens held solely in React memory (`useState`); 0 `localStorage`/`sessionStorage`. | Configurable idle timeout + explicit session revocation list. |
| **Authorization / RBAC** | Single `OWNER` role guarding all operational endpoints; Live execution gated by DB flags + phrase. | Maintain least-privilege read/operator separation if read-only observer role added later. |
| **Broker Credential Protection** | `apiKey`, `password`, `CST`, `X-SECURITY-TOKEN` strictly in `CapitalComAdapter` memory; masked login in DB. | Load from Cloud Secret Manager via TLS-protected environment injection. |
| **Transport & Storage Encryption** | HTTPS/WSS at Cloud Run ingress; RSA-PKCS1 password encryption to Capital.com. | PostgreSQL 16 `sslmode=verify-full` + KMS-encrypted disk snapshots. |
| **Input & Query Safety** | Zod v4 validation on every route; 100% bound `?` SQLite queries; `path.resolve` containment on docs. | Strict CSP headers (`script-src 'self'`) & IP allowlisting option. |
| **XSS & CSRF** | No `dangerouslySetInnerHTML`; Mermaid uses `DOMParser('image/svg+xml')`; Bearer header immune to cookie CSRF. | Automated OWASP ZAP & `bun audit` CI gate (`0` high/critical vulns). |

## 3. Incident Response Runbook (`SPECIFIED`)

1. **Suspected Credential Leak or Unauthorized Activity**: Immediately trigger Top Bar **Emergency Stop** (Level 4/5) -> disconnect Capital.com (`POST /broker/disconnect`) -> revoke Capital.com API key in Capital.com portal -> rotate `ATHEER_OWNER_PASSCODE` & `ATHEER_SESSION_SECRET` -> export `audit_events` for forensic timeline review.
2. **Anomalous Order Burst**: `COMP-BROKER` 120ms queue & 10 RPS limiter cap blast radius; Level 2 Emergency Stop halts all routes in `< 20 ms`.
