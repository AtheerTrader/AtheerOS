# Technical Dependencies Register

**Document ID:** ATP-DEP-REG-001  
**Document Title:** Runtime, Build & External Service Dependencies Register  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** VERIFIED  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Principal Software Architect  
**Owner:** Project Owner  
**Source Baseline:** `package.json`, `ATP-TECH-001`  
**Related Documents:** `ATP-TECH-001`, `ATP-EVR-001`, `ATP-SEC-001`  
**Dependencies:** `ATP-TECH-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Principal Software Architect | Cataloged all verified npm runtime/dev dependencies, built-in Node 22 modules, and external services. |

---

## 1. Runtime & Build Dependencies (`package.json`)

| Package / Module | Version / Runtime | Role | Security / Audit Note |
|---|---|---|---|
| `node:sqlite` (`DatabaseSync`) | Node `v22+` built-in | ACID SQLite WAL persistence (`db.ts`) | Zero native binary compilation risk |
| `node:crypto` | Node `v22+` built-in | `scryptSync`, `timingSafeEqual`, RSA-PKCS1, HMAC-SHA256 | Standard FIPS-aligned primitives |
| `express` | `^4.21.2` | REST API edge & static/Vite hosting | Validated via Zod on every route |
| `ws` | `^8.23.1` | Upstream Capital.com WS client & `/ws/stream` server | Auth check (`4001`) on handshake |
| `zod` | `^4.6.7` | Strict runtime input & schema validation | Prevents malformed payloads |
| `@google/genai` | `^3.6.1` | Server-side advisory Gemini inference | `GEMINI_API_KEY` server-only |
| `react` / `react-dom` | `^19.0.1` | Workstation SPA | Strict RAM-only token storage |
| `lightweight-charts` | `^5.3.0` | Financial candlestick & indicator charting | Canvas hardware-accelerated |
| `mermaid` | `^12.4.0` | Engineering architecture diagram rendering | Sanitized via `DOMParser` |
| `jszip` | `^3.10.2` | Documentation repository ZIP archive download | Path-confined input files |
| `lucide-react` / `motion` / `tailwindcss` | `0.546` / `12.23` / `4.3.3` | Workstation UI icons, motion & CSS v4 | Audited (`0` vulns in Turn 1 `bun audit`) |
| `typescript` / `tsx` / `vite` | `7.0.2` / `4.21` / `8.3` | Strict compilation & bundling | `tsc --noEmit` & `vite build` |
