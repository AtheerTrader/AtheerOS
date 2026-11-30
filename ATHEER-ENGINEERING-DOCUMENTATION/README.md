# ATHEER Trading Pro — Engineering Documentation Repository

**Document ID:** ATP-DOC-README  
**Version:** 1.0.0  
**Status:** APPROVED BASELINE (Stages 1–3 Complete)  
**Platform:** Fully Web-Based  
**Broker & Market Data Provider:** Capital.com (REST + WebSocket APIs)  

## Repository Structure

This repository is the authoritative engineering record for **ATHEER Trading Pro**, structured across the Three-Stage Engineering Documentation Program:

- **Stage 1 — Documentation Baseline (`00-FOUNDATION/`, `01-PRODUCT/`, `02-REQUIREMENTS/`, `03-ARCHITECTURE/`)**
- **Stage 2 — Detailed Engineering Specifications (`04-DATABASE/` through `14-IMPLEMENTATION/`)**
- **Stage 3 — Engineering Readiness Review (`15-APPROVAL-AND-READINESS/`, `16-REGISTERS/`)**

## Governing Principle

> **Build Once. Develop Continuously. Verify Everything. Protect Capital.**

Every trading intent—manual, algorithmic, or AI-assisted—must pass through the deterministic, fail-closed **Centralized Risk Engine** before reaching the **Execution Gateway**. Live trading remains disabled by default until explicit owner authorization (Gate G10).
