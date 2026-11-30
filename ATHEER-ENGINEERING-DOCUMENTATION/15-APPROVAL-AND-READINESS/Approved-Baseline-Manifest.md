# Approved Baseline Manifest & Change-Control Policy

**Document ID:** ATP-MANIFEST-001  
**Document Title:** SHA-256 Verified Engineering Baseline Manifest (`ATP-BLN-001` v3.0.0) & Baseline Change-Control Policy  
**Version:** 3.0.0  
**Stage:** Stage 3 (Engineering Readiness Review & Final Baseline Approval)  
**Status:** VERIFIED (Manifest Checksums Computed from Disk; Pending Gate G6 Owner Approval)  
**Creation Date:** 2026-11-30  
**Last Updated Date:** 2026-11-30  
**Authoring Role:** Engineering Governance Lead  
**Owner:** Project Owner  
**Source Baseline:** `ATP-BLN-001` (`v3.0.0`), Stage 3 Master Prompt §27  
**Related Documents:** `MASTER-INDEX.md`, `MASTER-ENGINEERING-BASELINE.md`, `ATP-OWNER-APP-001`, `ATP-ERR-001`  
**Dependencies:** All 74 Audited Artifacts Listed Below  

### Change History
| Version | Date | Author | Summary |
|---|---|---|---|
| 3.0.0 | 2026-11-30 | Engineering Governance Lead | Generated cryptographic SHA-256 manifest from actual workspace files for Gate G6 Owner Baseline submission. |

---

## Deliverable 27.1 — Authoritative Baseline Manifest (`ATP-BLN-001` v3.0.0)

- **Manifest Generation Timestamp (UTC):** `2026-11-30T18:50:15.812Z`
- **Baseline Commit / Revision:** `N/A (no .git repository initialized in workspace)`
- **Repository Tag:** `N/A`
- **Total Artifacts Hashed:** `74` *(plus this manifest `15-APPROVAL-AND-READINESS/Approved-Baseline-Manifest.md` = `75` total files in `ATHEER-ENGINEERING-DOCUMENTATION/`)*
- **Approval Reference:** `ATP-OWNER-APP-001` (`15-APPROVAL-AND-READINESS/Owner-Approval-Record.md` — Pending Gate G6 Owner Signature)

| Document ID | File Path | Version | Status | Approval Ref | Dependencies | Bytes | SHA-256 Hash |
|---|---|---|---|---|---|---|---|
| `ATP-VIS-001` | `00-FOUNDATION/Project-Vision.md` | 1.0.1 | `PASSED (Pending G6)` | `ATP-OWNER-APP-001` (Pending G6) | None | 3303 | `bd0cbe25d25984816146e09b964932398fbd048b993f50a3f01bba2804281460` |
| `ATP-PRD-001` | `01-PRODUCT/PRD.md` | 1.0.1 | `PASSED (Pending G6)` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-VIS-001` | 3576 | `bf41c6bde24eac588fe4c65b0000a094e6d72b4f105abf75d16553de6ccac4c0` |
| `ATP-SRS-FR-001` | `02-REQUIREMENTS/Functional-Requirements.md` | 2.0.0 | `SPECIFIED` (`FR-001..017,022,024` `IMPLEMENTED`) | `ATP-OWNER-APP-001` (Pending G6) | `ATP-S1B-001`, `ATP-PRD-001` | 45105 | `f987272063e0394b8aaf04d9fc6e838c99e47ffa9cf682339475fb111df099f5` |
| `ATP-SRS-NFR-001` | `02-REQUIREMENTS/Non-Functional-Requirements.md` | 2.0.0 | `SPECIFIED` (`NFR-001..006` `IMPLEMENTED`) | `ATP-OWNER-APP-001` (Pending G6) | `ATP-S1B-001` | 15260 | `690a1218cef62d10bd70dbb50b2e95997e90c2f0a46944e9344f2a1bb8c2ab39` |
| `ATP-RTM-001` | `02-REQUIREMENTS/Requirements-Traceability-Matrix.md` | 2.0.0 | `VERIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-SRS-001` | 12690 | `20a96c70e9672a5050e4ec9561c5c486fdbab7fc087d49ec063c3c4e5c80fa39` |
| `ATP-SRS-001` | `02-REQUIREMENTS/SRS.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-S1B-001`, `ATP-S2R-001` | 5614 | `e0d708f0f5d0d147f55f2dc32bafd11a956062fda08f15c13fdc102670e15459` |
| `ATP-ADR-001` | `03-ARCHITECTURE/ADR/ADR-Register.md` | 2.1.0 | `PASSED (Pending G6)` (`ADR-011` `G10`) | `ATP-OWNER-APP-001` (Pending G6) | `ATP-S1B-001` | 6724 | `c7140b9324a0b07ccaafc9de577881fb36c2d4e3825857909ffb6df4bbcdf133` |
| `ATP-COMP-001` | `03-ARCHITECTURE/Component-Architecture.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-SRS-001`, `ATP-SAD-001` | 10601 | `a22b06c630d1d5afccc0d7afd68f12f249388a4fad2f7ad0a54f8103cf05de24` |
| `ATP-DEP-001` | `03-ARCHITECTURE/Deployment-Architecture.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-SAD-001` | 3490 | `d1daee19263fd1fed6e5bbd6224a4399c7dfb86f556cbbe4348cd5cbfdd4044f` |
| `ATP-RUN-001` | `03-ARCHITECTURE/Runtime-Architecture.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-SAD-001` | 4671 | `6823b4992a3604506cdc15b2989ecfd7348ddba63d86c97628d96264245f0795` |
| `ATP-SAD-001` | `03-ARCHITECTURE/SAD.md` | 2.0.0 | `SPECIFIED` (Core `IMPLEMENTED`) | `ATP-OWNER-APP-001` (Pending G6) | `ATP-SRS-001`, `ATP-S2R-001` | 7460 | `282e83dc4bd0cd66f71cd45ff88060d1b09625f4676fddc499ebfe3f81c3ea14` |
| `ATP-TECH-001` | `03-ARCHITECTURE/Technology-Selection.md` | 2.0.1 | `PASSED (Pending G6)` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-S1B-001` | 4526 | `77fda39a791ac56723366b211b63e2bc3d8ca4def486e7039b11c20d1d49eecd` |
| `ATP-CDM-001` | `04-DATABASE/Conceptual-Data-Model.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-SAD-001` | 3458 | `3298cd4d6c86b5b9e366315496c26289a8c18cf45bd5fb6b6ca94c64c08f9364` |
| `ATP-DIC-001` | `04-DATABASE/Data-Dictionary.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-PDM-001` | 9171 | `0d31a83b176a73dd2aa397d1be8302d32fdb7d7d359760f19dbefbd2f3850746` |
| `ATP-DBD-001` | `04-DATABASE/Database-Design.md` | 2.0.0 | `SPECIFIED` (Core `IMPLEMENTED`) | `ATP-OWNER-APP-001` (Pending G6) | `ATP-SAD-001` | 6943 | `3e8bf23a300e300121ecf2c5a086054123c9b930775ffcbd681621f598bf8813` |
| `ATP-IDX-001` | `04-DATABASE/Index-Strategy.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-PDM-001` | 2447 | `7cffab132cd288a90f7e0d544b9491aaf33d032b91937e75626a9f14429fb624` |
| `ATP-LDM-001` | `04-DATABASE/Logical-Data-Model.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-CDM-001` | 4103 | `8aa4dcccccc008183dd3d3cb0215d5a8de788cf4eceb25df9b17258992f96ecf` |
| `ATP-PDM-001` | `04-DATABASE/Physical-Data-Model.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-LDM-001` | 3872 | `873a13077404918cb7dbad98b62f52f1408e0c01e307fd9ca9ab5047609de1ca` |
| `ATP-MIG-001` | `04-DATABASE/SQL-Migrations/001_initial_sqlite_and_pg.sql` | 1.0.0 | `VERIFIED` (Dry-run `node:sqlite`) | `ATP-OWNER-APP-001` (Pending G6) | `ATP-S1B-001` | 5156 | `1b733d0978713646d48406d8ee0d1b96fe1d110bcd5f879ef807d408ae6ba2ef` |
| `ATP-API-001` | `05-API/API-Specification.md` | 2.0.0 | `SPECIFIED` (`API-001..023,025,026` `IMPLEMENTED`) | `ATP-OWNER-APP-001` (Pending G6) | `ATP-SRS-001`, `ATP-DBD-001` | 8314 | `27d54c7bb12ee8117540fbefee423ba328d074e345e3866b9dca97557324ef3a` |
| `ATP-ERRC-001` | `05-API/Error-Contracts.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-API-001` | 2886 | `9a708e9d7bd3852c52bbf9130ce0b052f172080ae573b5ee003d7be4fa560d93` |
| `ATP-EVT-001` | `05-API/Event-Schemas/trading-events.schema.json` | 2.0.0 | `VERIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-S1B-001` | 3507 | `d4298a8ff51605e9a08db3dded03b92594ebea686fb3030586231b671f3f0fde` |
| `ATP-OAS-001` | `05-API/OpenAPI.yaml` | 2.1.0 | `VERIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-S1B-001` | 22895 | `44cbccd41074d24a927601c7f9529d8071e2acaad4ad5edcf04a10adb9429d14` |
| `ATP-WS-001` | `05-API/WebSocket-Contracts.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-SAD-001`, `ATP-AUTH` | 3287 | `ed81d3ffa7c8a4c720d6fbd42e5beaee129d3e570a005d283fc148544964225d` |
| `ATP-BRK-CONTRACT-001` | `06-BROKER-INTEGRATION/Broker-Adapter-Contract.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-SAD-001` | 3939 | `6d65a894c9290596c404cccde4a90d222237aa682d260279a98c01364a28d1ff` |
| `ATP-BRK-001` | `06-BROKER-INTEGRATION/Capital-Com-Integration.md` | 2.0.0 | `VERIFIED` (Core `IMPLEMENTED`) | `ATP-OWNER-APP-001` (Pending G6) | `ATP-SAD-001`, `ATP-SRS-001` | 7033 | `848372853032f4d69d323082d931bc8a393691d2e56d68f7118cfaf51e8dbae2` |
| `ATP-BRK-RECON-001` | `06-BROKER-INTEGRATION/Reconciliation.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-BRK-CONTRACT-001` | 3303 | `89e8337659663cd65d08a0f4d2e09a44034025d42c9c9da60c10f8e104cee672` |
| `ATP-BKT-001` | `07-TRADING-ENGINE/Backtesting-Framework.md` | 2.0.0 | `IMPLEMENTED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-STRAT-001` | 2470 | `1431e44f490b36c2f3ab9d940bc547c65b93d3234cb21544250395b2ad1e5f1a` |
| `ATP-EXEC-001` | `07-TRADING-ENGINE/Execution-Gateway.md` | 2.0.0 | `SPECIFIED` (Gateway `IMPLEMENTED`) | `ATP-OWNER-APP-001` (Pending G6) | `ATP-RSK-001`, `ATP-BRK-CONTRACT-001` | 5612 | `2bca7237156b72be7ca026e84867a97cd2acf47bd6a691c84aceb5e0e0b04810` |
| `ATP-MD-001` | `07-TRADING-ENGINE/Market-Data-Engine.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-BRK-CONTRACT-001` | 4044 | `b449918eba5729dbd50bd9111637142e7308e51b8ffef869180efbe9fe8abc6e` |
| `ATP-OMS-001` | `07-TRADING-ENGINE/OMS.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-EXEC-001` | 3955 | `3b8b5f7e4c7557504e388b74e744b001457c55bd42d55426069ed0872fe6a6aa` |
| `ATP-POS-001` | `07-TRADING-ENGINE/Position-Management.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-OMS-001` | 3430 | `f3a4af13288796cc379ded30ae4f8492d19d9ab9b1adef4b6b63c776ea4b8cdc` |
| `ATP-QNT-001` | `07-TRADING-ENGINE/Quantitative-Engine.md` | 2.0.0 | `IMPLEMENTED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-MD-001` | 3098 | `6daaeed87d7dab2cba2659c5d1d8641c86e93716e9ba9aa152b52daff908a6cf` |
| `ATP-STRAT-001` | `07-TRADING-ENGINE/Strategy-Engine.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-QNT-001` | 4405 | `2a41bea94858031f08ae75488292c3ae8e740b66cecbfbf18f0507688fa012a6` |
| `ATP-IND-001` | `07-TRADING-ENGINE/Technical-Indicators.md` | 2.0.0 | `IMPLEMENTED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-QNT-001` | 4176 | `ca4c80b1cb76dced597e19841ad190dbecef308524813116cebd0da4cc9cddb5` |
| `ATP-TRD-001` | `07-TRADING-ENGINE/Trading-Engine-and-OMS.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-SAD-001`, `ATP-RSK-001` | 2283 | `570f0b4332faabec9f0085e1b401bec29951fc3020639566ff6a1fd9ff7a1e55` |
| `ATP-RSK-EMG-001` | `08-RISK-ENGINE/Emergency-Controls.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-RSK-001` | 3233 | `302d66679f9635c42886bfcddec592b66b477250529930a6ad1035897af48ed1` |
| `ATP-RSK-AUTH-001` | `08-RISK-ENGINE/Risk-Authorization-Contract.md` | 2.1.0 | `PASSED (Pending G6)` (`WP-005` Scheduled) | `ATP-OWNER-APP-001` (Pending G6) | `ATP-RSK-001` | 3120 | `510a0be4101533a18e7b3a820f0d206f22185a9d08ca398a89008ca44d7e1fcf` |
| `ATP-RSK-001` | `08-RISK-ENGINE/Risk-Engine-Specification.md` | 2.1.0 | `PASSED (Pending G6)` (`WP-005` Scheduled) | `ATP-OWNER-APP-001` (Pending G6) | `ATP-SRS-001`, `ATP-DBD-001` | 6946 | `e82bf5c57c87ca959353e355dd86c9bdc217af2573ed30af99e2d7a95e5e76ed` |
| `ATP-RSK-MATH-001` | `08-RISK-ENGINE/Risk-Formulas.md` | 2.1.0 | `PASSED (Pending G6)` (`WP-005` Scheduled) | `ATP-OWNER-APP-001` (Pending G6) | `ATP-RSK-001` | 6570 | `ca2cc7cc8c6a1e686bed8d4ecf0f0801d618cfdc57ab391ad37f40da0e5d0134` |
| `ATP-AI-001` | `09-AI-ENGINE/AI-Architecture.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-SAD-001`, `ATP-QNT-001` | 3353 | `1b5f38c076137b32fe75da6546a902e9ca4431658c0bc11b295108716452464b` |
| `ATP-AI-GOV-001` | `09-AI-ENGINE/AI-Governance.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-AI-001` | 2197 | `17ccdd596db432c8f59ba460ac088c8f27c05a4f452aaa5ea25390c4a211777a` |
| `ATP-AI-INF-001` | `09-AI-ENGINE/Inference-Contracts.md` | 2.0.0 | `IMPLEMENTED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-AI-001` | 2283 | `847d598c1106c1c05053f09b6857586a9d3f1d1459daa610c1d0a37a55ec4ec2` |
| `ATP-UI-SCR-001` | `10-USER-INTERFACE/Screen-Inventory.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-UI-001` | 5756 | `95bdb84b4a15a486201df8e2fb75efd6ef6525d372c58ca01641e22a89cfcaf8` |
| `ATP-UI-001` | `10-USER-INTERFACE/UI-UX-Specification.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-SAD-001`, `ATP-API-001` | 5293 | `d7403ca3f7cc7a9ec2e1f157dc424b6e7827312ac77973e6d08d998fb788b668` |
| `ATP-SEC-001` | `11-SECURITY/Security-Architecture.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-SAD-001` | 3848 | `b8fa14a42cea6859e5b49730126c745d37adffd045e5ec87d3bf742feb11da10` |
| `ATP-SEC-BASE` | `11-SECURITY/Security-and-Threat-Model.md` | 1.0.1 | `PASSED (Pending G6)` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-VIS-001` | 2312 | `25016fb7cf16ac2684612a7ba0185848be89bd9f7e5f719c569b1a06b6e46887` |
| `ATP-TM-001` | `11-SECURITY/Threat-Model.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-SEC-001` | 3951 | `e891dc52413c2da9fa349547c0162a7aa298a84cd2837c1414d0c5be191cb64b` |
| `ATP-DEMO-001` | `12-QUALITY-ASSURANCE/End-to-End-Demo-Specification.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | All Workstreams A–P | 10176 | `e55147b745fb4ce573c8b74b605b06ee671e9003200c27c36cf87e7231157b3e` |
| `ATP-TST-002` | `12-QUALITY-ASSURANCE/Test-Cases.md` | 2.1.0 | `PASSED (Pending G6)` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-TST-STRAT-001` | 21044 | `3fbcc0136edca2f5ed9d1635edca669c3c7c85f5ef8d2cafe08e54108e05bc70` |
| `ATP-TST-STRAT-001` | `12-QUALITY-ASSURANCE/Testing-Strategy.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-SRS-001`, `ATP-COMP-001` | 3534 | `6b6f801f9eedac35f8e5620ea3a16a92999e29969bdba04b36ddcaed6fd00072` |
| `ATP-TST-001` | `12-QUALITY-ASSURANCE/Testing-and-Demo-Cycle.md` | 1.0.1 | `PASSED (Pending G6)` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-PRD-001` | 2745 | `49b216c68266e4968b24d5b36249aeca75c9fd8cfc662b9081d33824729fe420` |
| `ATP-BKP-001` | `13-INFRASTRUCTURE/Backup-Recovery.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-DBD-001` | 1748 | `a6c38bf9cde453beaa91c690c4c8d76e03ad7eb529706bbe19289a044a06c24b` |
| `ATP-OPS-001` | `13-INFRASTRUCTURE/Infrastructure.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-DEP-001` | 2807 | `158ccf4ed5718504c7a11b872d9e6b13b99d6f334f6b5668b2e143fbba9f8a1d` |
| `ATP-MON-001` | `13-INFRASTRUCTURE/Monitoring.md` | 2.0.0 | `SPECIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-OPS-001` | 2067 | `15792f5e967b46ac5072c17127d32c3d01a2e5696cde2800a05162d210914f86` |
| `ATP-BACKLOG-001` | `14-IMPLEMENTATION/Engineering-Backlog.md` | 2.1.0 | `PASSED (Pending G6)` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-ROAD-001` | 4124 | `37f4d9ae4cb704c416a982b6896968c5b4ee2b9800caca118f5ec552e2b24ecc` |
| `ATP-ROAD-001` | `14-IMPLEMENTATION/Implementation-Roadmap.md` | 3.0.0 | `PASSED (Pending G6)` | `ATP-OWNER-APP-001` (Pending G6) | All Remediated Stage 1–3 Specifications | 9994 | `869e833cd2c4e29bffa6cdab9ca37368eb01dd8f246f43a8f0ab815d82800696` |
| `ATP-ERR-001` | `15-APPROVAL-AND-READINESS/Engineering-Readiness-Review.md` | 3.0.0 | `READY FOR FINAL OWNER REVIEW` | `ATP-OWNER-APP-001` (Pending G6) | All Remediated Stage 1, Stage 2 & Stage 3 Specifications | 10695 | `11ae9fbf6539fcc194ab72478362013422f22b590077299d6d562e42f62fc5a8` |
| `ATP-OWNER-APP-001` | `15-APPROVAL-AND-READINESS/Owner-Approval-Record.md` | 3.0.0 | `PENDING OWNER DECISION` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-ERR-001` | 5041 | `9c8eeca866c8f0e27dd452519a359de3d36b438cbd62b33197c325fdfff53c83` |
| `ATP-S1B-001` | `15-APPROVAL-AND-READINESS/Stage-1-Baseline-Reference.md` | 2.0.0 | `VERIFIED` | `ATP-OWNER-APP-001` (Pending G6) | None (Entry Gate for Stage 2) | 7469 | `e1ad7417f68fbec745f857c7e348453492b2c9102689f6f5533a54f4d0bc9154` |
| `ATP-S2A-001` | `15-APPROVAL-AND-READINESS/Stage-2-Acceptance.md` | 2.0.0 | `READY FOR FINAL OWNER REVIEW` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-S2C-001` | 3153 | `72842d4cb538862421db6ce02c3be8d7c5abb88ae53f3cf9c79c00fb946f6419` |
| `ATP-S2C-001` | `15-APPROVAL-AND-READINESS/Stage-2-Completion-Report.md` | 2.0.0 | `VERIFIED` | `ATP-OWNER-APP-001` (Pending G6) | All Stage 2 Workstreams A–Q | 3221 | `3116a7ce25a32780150019215ebf745ad3537d91d3645d0d37f7338ac893dfd8` |
| `ATP-S2R-001` | `15-APPROVAL-AND-READINESS/Stage-2-Readiness-Assessment.md` | 2.0.0 | `VERIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-S1B-001` | 5046 | `dde0da3d9f89ea5d1ebbf71acd5259114b36c9722e3c44de785de69b9ba28c23` |
| `ATP-S3-AUD-001` | `15-APPROVAL-AND-READINESS/Stage-3-Audit-Package.md` | 3.0.0 | `VERIFIED` | `ATP-OWNER-APP-001` (Pending G6) | All Stage 1 & Stage 2 Engineering Artifacts | 10336 | `f9594451555648e389b939169170a11aa13df41be0e3e84189e896b7763f6a8f` |
| `ATP-S3C-001` | `15-APPROVAL-AND-READINESS/Stage-3-Completion-Report.md` | 3.0.0 | `READY FOR FINAL OWNER REVIEW` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-ERR-001`, `ATP-MANIFEST-001` | 6519 | `2a5cf7b8e00953f6edd9cdf3720de33bb09b35520457b41c3314c1df9153b2f6` |
| `ATP-S3-GAP-001` | `15-APPROVAL-AND-READINESS/Stage-3-Gap-Analysis-and-Remediation.md` | 3.0.0 | `VERIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-S3-AUD-001` | 9104 | `baf0d5e52f89fb5c1105bdd308d68efb10cbcbf4be70ae136a6a9282b09c6e8b` |
| `ATP-XCM-001` | `16-REGISTERS/Cross-Document-Contract-Matrix.md` | 2.0.0 | `VERIFIED` | `ATP-OWNER-APP-001` (Pending G6) | All Stage 2 Deliverables | 3770 | `e06ca5b21617d9530e8c288f95d068a414d91660a0c973023993882eb1348129` |
| `ATP-EVR-001` | `16-REGISTERS/External-Verification-Register.md` | 2.0.0 | `VERIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-S1B-001` | 3336 | `e94fe39d4f21c72e22bdd9795e0ff1aa03d9d4c5d7e0a36758dbf1f2c1938ff2` |
| `ATP-REG-001` | `16-REGISTERS/Project-Registers.md` | 3.0.0 | `VERIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-S1B-001` | 4852 | `bd75337793e73502eb5949b0e967ab2d8b5fc7292629fa1fbc502e1ef4e8592a` |
| `ATP-DEP-REG-001` | `16-REGISTERS/Technical-Dependencies.md` | 2.0.0 | `VERIFIED` | `ATP-OWNER-APP-001` (Pending G6) | `ATP-TECH-001` | 2298 | `6d66bb4271b34e6dfe9ab43e314c25b44eeac9f05f74af0735ea05420c8f257a` |
| `ATP-LOG-001` | `DOCUMENTATION-CHANGELOG.md` | 3.0.0 | `VERIFIED` | `ATP-OWNER-APP-001` (Pending G6) | None | 5360 | `e63a93235abf0fcca99ef9219d96738870915010a0d43cc20d4f6e51bb18245d` |
| `ATP-BLN-001` | `MASTER-ENGINEERING-BASELINE.md` | 3.0.0 | `READY FOR FINAL OWNER REVIEW` | `ATP-OWNER-APP-001` (Pending G6) | All Remediated Stage 1, Stage 2 & Stage 3 Documents | 4168 | `9e7db0154efaf3c31d22b0bbde9f6f7ec84dff5d0a0053bfc635f1e53ea98349` |
| `ATP-INDEX-001` | `MASTER-INDEX.md` | 3.0.0 | VERIFIED (All 75 Repository Files Indexed 1-to-1; Pending Gate G6 Owner Approval) | `ATP-OWNER-APP-001` (Pending G6) | None | 11382 | `2e8852a724df174bafcc4001d034e3c8fe42e136b6fad14d0d05463d650a530b` |
| `ATP-DOC-README` | `README.md` | 3.0.0 | `PASSED (Pending G6)` | `ATP-OWNER-APP-001` (Pending G6) | None | 2385 | `636439bf35d07b5f2d15f93a868758bc5122c09969da0d5baee0aa5e461193ef` |

---

## Deliverable 27.2 — Baseline Version and Change-Control Policy

1. **Immutability After Gate G6**: Upon Project Owner signature of `ATP-OWNER-APP-001`, `ATP-BLN-001 v3.0.0` becomes the locked engineering baseline. No requirement, database schema, risk equation, API contract, or ADR may be altered silently.
2. **Controlled Versioning**: Any subsequent modification must bump the affected document version (`MINOR` for backward-compatible additions, `MAJOR` for contract/schema/risk breaks), update `ATP-LOG-001` (`DOCUMENTATION-CHANGELOG.md`), verify cross-document consistency (`ATP-XCM-001`), and regenerate `ATP-MANIFEST-001` with updated SHA-256 hashes.
3. **Owner-Reserved Change Scope**: Changes to Risk Policy defaults beyond technical bounds (`OD-02`), Live Trading enablement (`ADR-011` / Gate G10), Production PostgreSQL cutover (`OD-01` / Gate G9), or Broker selection (`ASM-01`) require explicit Project Owner written approval regardless of engineering sign-off.
4. **Preservation of Identifiers**: Existing `PO-*`, `FR-*`, `NFR-*`, `SEC-*`, `RSK-REQ-*`, `INT-REQ-*`, `OPS-REQ-*`, `ADR-*`, `COMP-*`, `API-*`, `TC-*`, `TH-*`, and `GAP-*` IDs are permanent and never recycled.
