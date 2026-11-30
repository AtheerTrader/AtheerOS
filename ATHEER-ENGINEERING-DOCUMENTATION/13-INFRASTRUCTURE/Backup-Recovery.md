# Backup, Restore & Disaster Recovery Specification

**Document ID:** ATP-BKP-001  
**Document Title:** Database Backup, Recovery Objectives (RPO/RTO) & Failover Runbook  
**Version:** 2.0.0  
**Stage:** Stage 2 (Detailed Engineering Specifications)  
**Status:** SPECIFIED  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Infrastructure & Database Reliability Lead  
**Owner:** Project Owner  
**Source Baseline:** `ATP-DBD-001`, `ATP-OPS-001`  
**Related Documents:** `ATP-DBD-001`, `ATP-OPS-001`, `ATP-BRK-RECON-001`  
**Dependencies:** `ATP-DBD-001`  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 2.0.0 | 2026-11-30 | Infrastructure Lead | Defined RPO/RTO objectives, encrypted backup commands, restore verification, and post-restore Capital.com reconciliation runbook. |

---

## 1. Recovery Objectives

| Tier | RPO | RTO | Backup Mechanism |
|---|---|---|---|
| V1 Demo / Local SQLite WAL | `<= 24 hours` | `<= 15 minutes` | Online consistent `.backup` snapshot + encrypted archive |
| Target Production PostgreSQL (G9/G10) | `<= 5 minutes` (PITR WAL archive) | `<= 30 minutes` | Automated managed PITR + daily encrypted `pg_dump` |

## 2. Mandatory Post-Restore Recovery Sequence

1. Boot restored instance with `emergency_stop_level = 2` (safe pause preventing automated entries during recovery).
2. Verify `orders`, `risk_assessments`, and `audit_events` row counts and schema migration checksum.
3. Connect Capital.com session and run `reconcilePositions()` (`POST /api/v1/reconciliation/run`) to synchronize any deals opened/closed on Capital.com during outage window.
4. Owner inspects open positions and manually resets Emergency Stop from Level 2 -> Level 0.
