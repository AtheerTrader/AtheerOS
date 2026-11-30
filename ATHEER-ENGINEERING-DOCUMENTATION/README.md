# ATHEER Trading Pro — Engineering Documentation Repository

**Document ID:** ATP-DOC-README  
**Version:** 2.0.0  
**Status:** STAGE 2 COMPLETE (Pending Stage 3 Audit & Owner Acceptance)  
**Platform:** Fully Web-Based  
**Broker & Market Data Provider:** Capital.com (REST + WebSocket APIs)  

## Repository Structure

This repository is the authoritative engineering record for **ATHEER Trading Pro**, structured across the Three-Stage Engineering Documentation Program:

- **Stage 1 — Documentation Baseline (`00-FOUNDATION/`, `01-PRODUCT/`, Stage 1 foundations in `02-REQUIREMENTS/`, `03-ARCHITECTURE/`)**
- **Stage 2 — Detailed Engineering Specifications (`02-REQUIREMENTS/` through `14-IMPLEMENTATION/`, `15-APPROVAL-AND-READINESS/`, `16-REGISTERS/`)**
- **Stage 3 — Engineering Readiness Review & Owner Baseline Sign-Off (`15-APPROVAL-AND-READINESS/`)**

## Governing Principle

> **Build Once. Develop Continuously. Verify Everything. Protect Capital.**

Every trading intent—manual, algorithmic, or AI-assisted—must pass through the deterministic, fail-closed **Centralized Risk Engine** before reaching the **Execution Gateway**. Live trading remains disabled by default until explicit owner authorization (Gate G10). See `MASTER-INDEX.md` for the complete file catalog.
