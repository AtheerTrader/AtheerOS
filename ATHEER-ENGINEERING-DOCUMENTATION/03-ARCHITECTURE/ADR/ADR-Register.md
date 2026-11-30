# Architecture Decision Register (ADR-001 to ADR-020)

**Document ID:** ATP-ADR-001  
**Version:** 1.0.0  
**Status:** APPROVED  
**Date:** 2026-11-30  

| ADR | Decision | Selected Option | Status | Rationale |
|---|---|---|---|---|
| ADR-001 | Platform Model | Fully Web-Based | APPROVED | Cross-platform browser workstation; macOS native frozen |
| ADR-002 | Frontend Stack | TypeScript + React 19 + Tailwind CSS v4 | APPROVED | Strict typing and rapid workstation UI precision |
| ADR-003 | Charting Library | TradingView Lightweight Charts | APPROVED | Institutional candlestick & indicator rendering |
| ADR-004 | Backend Runtime | TypeScript + Express + `ws` (`server.ts`) | APPROVED | Shared contracts, single-process transactional safety |
| ADR-005 | Persistence (V1) | SQLite WAL (`node:sqlite`) with PostgreSQL-ready schema | APPROVED | Zero external DB daemon overhead with ACID WAL transactions |
| ADR-006 | Broker Integration | Capital.com Official REST & WebSocket APIs only | APPROVED | Per binding owner directive |
| ADR-007 | Execution Architecture | Unified Execution Gateway (`executionGateway.ts`) | APPROVED | Prevents manual/strategy/AI bypass |
| ADR-008 | Risk Boundary | Independent Fail-Closed Risk Engine (`riskEngine.ts`) | APPROVED | Capital protection priority |
| ADR-009 | AI Authority | Server-side `@google/genai` advisory only | APPROVED | Prevents unconstrained LLM order submission |
| ADR-010 | Secret Protection | Server-memory tokens & `process.env` only | APPROVED | Zero browser credential exposure |
| ADR-011 | Live Trading Gate | Disabled by default; owner phrase confirmation required | APPROVED | Prevents accidental real-capital loss |
