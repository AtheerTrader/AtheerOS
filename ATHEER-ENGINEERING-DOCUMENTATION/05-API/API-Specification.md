# API Contract Specification (REST & WebSocket)

**Document ID:** ATP-API-001  
**Version:** 1.0.0  
**Status:** APPROVED  
**Date:** 2026-11-30  

## 1. Authentication & Security

- All `/api/v1/*` operational endpoints require `Authorization: Bearer <token>` issued by `POST /api/v1/auth/login` or `POST /api/v1/auth/claim`.
- Browser clients hold Bearer tokens strictly in React memory (never `localStorage` or `sessionStorage`).
- WebSocket stream `/ws/stream?token=<token>` verifies the HMAC-SHA256 session signature before streaming live quotes.

## 2. REST Endpoint Summary

| Domain | Method & Path | Purpose |
|---|---|---|
| Health | `GET /api/v1/system/health` | Service liveness & active environment |
| Auth | `GET /api/v1/auth/status`, `POST /api/v1/auth/claim`, `POST /api/v1/auth/login` | Owner session bootstrap & login |
| State | `GET /api/v1/state` | Unified workstation snapshot |
| Broker | `POST /api/v1/broker/connect`, `POST /api/v1/broker/disconnect`, `POST /api/v1/broker/environment`, `POST /api/v1/broker/time`, `POST /api/v1/broker/switch-account` | Capital.com Demo/Live session management |
| Markets | `GET /api/v1/markets/search`, `POST /api/v1/instruments/subscribe`, `GET /api/v1/market-data/candles` | Instrument discovery, 40-Epic WS cap & OHLC |
| Risk | `POST /api/v1/risk/evaluate`, `PUT /api/v1/risk/policy`, `POST /api/v1/risk/emergency-stop`, `POST /api/v1/risk/authorize-live` | Centralized Risk Engine & Emergency Stop |
| Orders | `POST /api/v1/orders` | Idempotent order submission via Execution Gateway |
| Positions | `POST /api/v1/positions/:dealId/modify`, `POST /api/v1/positions/:dealId/close`, `POST /api/v1/reconciliation/run` | Position lifecycle & reconciliation |
| Strategies | `PUT /api/v1/strategies/:id`, `POST /api/v1/backtests/run` | Strategy config & historical backtesting |
| AI | `POST /api/v1/ai/analyze` | Advisory Gemini scenario analysis |
| Docs | `GET /api/v1/docs/tree`, `GET /api/v1/docs/file`, `GET /api/v1/docs/download-zip` | Documentation inspection & ZIP export |
