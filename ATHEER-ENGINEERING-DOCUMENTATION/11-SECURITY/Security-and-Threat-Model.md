# Security Architecture & Threat Model

**Document ID:** ATP-SEC-001  
**Version:** 1.0.0  
**Status:** APPROVED  
**Date:** 2026-11-30  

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
