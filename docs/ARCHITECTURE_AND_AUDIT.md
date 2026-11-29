# CropSOS Kavach — Repository Audit, Architecture & Market-Readiness Report

## 1. Repository Audit (Baseline Inspection)

### Existing Stack
- **Frontend**: React 19, TypeScript, Vite 6, Tailwind CSS v4, Lucide Icons (`client/`).
- **Backend**: Node.js (`>=22.5`), Express 4, Zod, built-in `node:sqlite` (`DatabaseSync`) (`server/`).
- **Deployment**: Single-service Node build on Render (`render.yaml`, `.node-version`).

### Baseline Findings
| Area | Status | Gap Identified |
| --- | --- | --- |
| CropSOS Reporting | Working (single photo, symptoms) | Needed multi-photo, variety, symptom onset date, spread flag, case IDs, voice input, offline draft queue |
| Diagnosis Engine | Working (rule-based matcher) | Needed explicit uncertainty handling, unsupported-crop fallback, image quality check, scientific source/PHI/PPE fields |
| Expert Network | Partial (directory + escalate) | Needed dedicated Expert Portal for diagnosis correction, verified recommendations, and audit trail |
| Village Outbreak Radar | Working (14-day district cluster) | Needed duplicate-inflation guard, suspected vs confirmed distinction, and strict PII protection |
| Recovery Monitoring | Partial (single outcome status) | Needed Day 3 / Day 7 / Day 14 follow-up timeline and photo/observation history |
| KisanKavach (PMFBY) | Working (72h countdown + summary) | Needed documentation checklist, official PMFBY source/verification date, and non-insurer disclaimer |
| Security & Privacy | Basic (scrypt + HMAC token) | Needed rate limiting, security headers, DPDP consent flag, role-based access, and audit logging |
| Localization & Offline | English + Hindi crop labels | Needed Telugu-first UI (`te`), Hindi (`hi`), English (`en`), voice input, and offline draft sync queue |

---

## 2. Product Architecture (6 Interconnected Systems)

1. **CropSOS Emergency Reporting**: Multi-photo, voice/text, location, symptom onset, severity classification (`Low`, `Moderate`, `High`, `Critical`), offline draft queue.
2. **Uncertainty-Aware Crop Intelligence**: Image quality check, confidence tiers, alternative possibilities, out-of-distribution/unsupported crop guardrails, scientific treatment metadata (ICAR/KVK/CIBRC-aligned fields).
3. **Agricultural Expert Network**: Role-gated Expert Portal with case filtering, diagnosis correction, verified guidance, and immutable `audit_logs`.
4. **Village-Level Outbreak Intelligence**: Privacy-preserving district/village cluster detection with duplicate prevention and suspected vs. confirmed status.
5. **Crop Recovery Monitoring**: Day 3 / Day 7 / Day 14 follow-up logs, timeline visualization, and anonymized outcome tracking.
6. **KisanKavach Insurance Assistance**: PMFBY 72-hour localized calamity countdown, documentation checklist, evidence status, and downloadable/copyable incident summary.

---

## 3. AI Evaluation & Scientific Source Policy

- **No Fabricated Accuracy**: The current engine is a deterministic, rule-based agronomic matcher + local outcome aggregator (`server/src/analytics/engine.ts`). It does **not** claim a trained deep-learning vision accuracy percentage until evaluated against an independently labelled field dataset.
- **Uncertainty First**: When confidence is low or a crop is unsupported, the system explicitly flags uncertainty and recommends KVK expert escalation.
- **Source Labeling**: Every treatment clearly labels its evidence tier (`Published ICAR/KVK Guidance`, `Expert-Reviewed`, or `Field-Validated Outcome`), PPE/precautions, and Pre-Harvest Interval (PHI).

---

## 4. Security, DPDP Privacy & Legal Gap Assessment

- **Implemented**: `scrypt` password hashing, HMAC-SHA256 bearer tokens, Zod input validation, in-memory API rate limiting, security response headers, explicit DPDP consent tracking, audit logging, and PII-stripped outbreak aggregation.
- **Remaining Before Full Public Launch (CRITICAL/HIGH)**:
  - Migrate from local SQLite file on ephemeral Render disk to managed PostgreSQL + S3-compatible encrypted object storage.
  - Obtain formal legal review of DPDP Act consent notices and PMFBY/KVK institutional MoUs.
  - Complete 15–20 farmer controlled pilot validation with a qualified plant pathologist.

---

## 5. Market-Readiness Scorecard

| Category | Status | Blocker Level | Next Action |
| --- | --- | --- | --- |
| Core Workflows & UI | Implemented | Ready for Pilot | Conduct usability test with 15–20 farmers |
| Scientific & AI Validation | Deterministic + Escalation | HIGH (for ML vision) | Collect & label 500+ field photos with KVK |
| Privacy & Security | Hardened MVP | CRITICAL (for scale) | Move SQLite -> Managed Postgres + S3 |
| Telugu & Voice UX | Implemented (`te`/`hi`/`en`) | MEDIUM | Validate regional agricultural terms in pilot |
| Offline Resilience | Draft Queue + Sync | MEDIUM | Add Service Worker asset caching |
