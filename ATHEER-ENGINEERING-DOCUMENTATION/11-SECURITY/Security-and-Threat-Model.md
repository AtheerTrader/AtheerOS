# Security Architecture & Threat Model

**Document ID:** ATP-SEC-BASE  
**Document Title:** Stage 1 Security Baseline Summary & Threat Overview  
**Version:** 1.0.1  
**Stage:** Stage 1 (Preserved Baseline — Extended in `ATP-SEC-001` & `ATP-TM-001`)  
**Status:** PASSED (Technical Review; Pending Gate G6 Owner Approval)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Cybersecurity Architect  
**Owner:** Project Owner  
**Source Baseline:** Stage 1 Foundation  
**Related Documents:** `ATP-SEC-001`, `ATP-TM-001`, `ATP-S1B-001`  
**Dependencies:** `ATP-VIS-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 1.0.0 | 2026-11-30 | Cybersecurity Architect | Initial Stage 1 security & threat overview. |
| 1.0.1 | 2026-11-30 | Engineering Governance Lead | Deduplicated Document ID (`ATP-SEC-001` -> `ATP-SEC-BASE`) and added §23.2 metadata (`CHG-008`). |

---

## 1. Security Controls

1. **Owner Authentication**: `scrypt` hashed owner passcode (via `ATHEER_OWNER_PASSCODE` or atomic first-run claim) + HMAC-SHA256 Bearer tokens held in browser RAM only.
2. **Broker Secret Isolation**: Capital.com API key, password, `CST`, and `X-SECURITY-TOKEN` remain strictly inside `server.ts` memory and are never returned in REST/WS responses or written to logs.
3. **LLM Key Protection**: `GEMINI_API_KEY` accessed exclusively on the server via `process.env.GEMINI_API_KEY`.
4. **Input Validation & Parameterized Queries**: All routes validate input via `zod`; all SQLite statements use bound `?` parameters.
5. **Path Confinement**: Documentation file reader normalizes paths with `path.resolve` and enforces `DOCS_ROOT + path.sep` containment.

## 2. Threat Model Matrix

| Threat | Mitigation |
|---|---|
| Browser token theft via XSS | Bearer token kept in React state memory; zero `localStorage` usage |
| Credential leakage | Capital.com & Gemini secrets isolated on server; masked identifiers in DB |
| Duplicate orders on network timeout | Unique `client_order_id` + `SUBMISSION_UNKNOWN` state blocking auto-retry |
| Accidental Live capital loss | Live trading disabled by default; requires explicit confirmation phrase |
| Unbounded AI order submission | Deterministic Risk Engine & Execution Gateway enforce schema and limits |
