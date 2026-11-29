# CropSOS Kavach — Crop Problem Intelligence & 72-Hour PMFBY Storm-Damage Platform

A full-stack web application combining **hyper-local crop problem diagnosis & treatment efficacy tracking** (**CropSOS**) with a **72-Hour PMFBY Storm-Damage Claim Helper & Crop-Stage Survival Advisor** (**KisanKavach**) designed for Indian villages, Gram Sahayaks (volunteers), and agricultural experts.

## Key Features

- **CropSOS Symptom Diagnosis & Locally Validated Knowledge Base**:
  - Works with or without photo uploads (optimized for low-bandwidth rural networks).
  - Ranks treatments by **Verified Local District Success Rate**, ₹/acre cost, organic/biological/chemical type, and Pre-Harvest Interval (PHI).
  - Tracks **7-day / 14-day recovery outcomes** (`Recovered`, `Partial`, `Failed`) to continuously validate what actually works locally.
- **KisanKavach 72-Hour PMFBY Claim Helper**:
  - Live **72-hour legal reporting countdown** (`Critical <12h`, `Urgent <36h`, `Normal`, `Submitted`) so farmers don't miss PMFBY localized calamity deadlines.
  - Before/After field photo evidence upload, Survey/Khasra number, % loss, and a **Ready-to-Submit PMFBY Claim Summary** (copyable for WhatsApp / CSC).
- **Land & Soil-Type Aware Storm Survival Advisor**:
  - Adapts 3-step emergency survival actions by **Crop + Growth Stage + Calamity Type + Soil/Land Type** (*Black Cotton Regur*, *Alluvial*, *Red Loamy*, *Coastal Saline*, *Sandy Loam*).
  - **1-Tap Voice Readout** (`speechSynthesis`) for non-tech-savvy farmers.
- **Micro-Outbreak Radar & KVK Expert Escalation**:
  - Flags district/pin-code outbreak clusters within 14 days and connects cases to nearby Krishi Vigyan Kendra (KVK) specialists.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js (`>=22.5`), Express, Zod, built-in `node:sqlite` (`DatabaseSync`)
- **Testing**: Vitest, Supertest

## Quick Start

```bash
npm install
npm --prefix server install
npm --prefix client install
npm run dev
```

Open `http://localhost:5174` and click **Launch Village Demo Workspace**.
