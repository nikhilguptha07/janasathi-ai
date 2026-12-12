# JANASATHI AI

**From Complexity to Clarity.**  
*Built for Rack It Up 2026 — AI for Everyday India*

JANASATHI AI is a civic intelligence and public-scheme discovery platform designed to help Indian citizens discover verified government scholarships and welfare opportunities, evaluate eligibility transparently rule-by-rule, verify document readiness privately, and receive grounded multilingual guidance in **English**, **Telugu (`తెలుగు`)**, and **Hindi (`हिन्दी`)**.

> **Independent Platform Notice:** JANASATHI AI is an independent civic assistance platform built for Rack It Up 2026. It is not an official Government of India or State Government portal and never guarantees scholarship eligibility verification outcomes, government approval, or benefit disbursement. Always complete final submissions on authentic official government portals.

---

## Problem Statement

Eligible students and citizens across India frequently miss government scholarships and welfare programs due to fragmented ministry portals, complex bureaucratic eligibility circulars, unverified deadlines, opaque document rejection reasons, and English-only guidance barriers. JANASATHI AI bridges this gap by combining deterministic rule verification, curated official-portal datasets, non-persistent document analysis, and multilingual AI explanations without fabricating scheme claims.

---

## Core Features

- **Editorial Landing & Storytelling Experience (60:30:10 Porcelain / Midnight Navy / Emerald System):**
  - Skippable 6-second GSAP-choreographed intro transforming scattered stamped circulars (`PENDING`, `INCOMPLETE`, `UNRESOLVED`, `UNCLEAR`) through an emerald black-hole-to-white-hole transition into organized clarity (`ELIGIBILITY CHECKED`, `CHECKLIST READY`, `NEXT STEP CLEAR`, `APPLICATION GUIDANCE`) and the sculptural Iris emblem.
  - Asymmetric Hero (`Complexity ends. Possibilities begin.`), interactive Civic Ontology constellation paired with the studio AI Intelligence Core, 4 capability showcases, scroll-assembled React Three Fiber 3D Iris blossom, 4-stage workflow pathway (`Discover -> Evaluate -> Prepare -> Proceed`), opposing diagonal typography ribbons, and `prefers-reduced-motion` support.
- **Verified Scheme Discovery (`/schemes`, `/schemes/:slug`):**
  - Live Supabase-backed catalog of **9 curated Andhra Pradesh (Jnanabhumi) & Central Government (NSP / myScheme / AICTE) scholarships**, searchable and filterable by region and category with benefit summaries, documented deadlines (`Unknown` flagged explicitly where official dates are unpublished), required documents, and clickable portal links.
- **Deterministic Eligibility Transparency Engine (`/eligibility`):**
  - 4-step guided assessment wizard evaluating age, domicile, education stage (including PM-USP CSSS 80th board percentile vs Fresh/Renewal checks), household income, and Andhra Pradesh statutory asset/quota rules.
  - Evaluates each condition individually as `Satisfied`, `Not satisfied`, or `Additional information required`—never guessing omitted inputs.
- **Document Intelligence & Application Readiness (`/documents`):**
  - Drag-and-drop analyzer for **PDF, JPG, JPEG, and PNG** files (up to `10 MB` each, max `8` per batch) with file-signature validation, synthetic hackathon sample pack loader, deterministic readiness gauge, private checklist toggles (`AADHAAR` / bank passbook items kept local cleanly), and an honest **Manual Confirmation** workflow when automated classification needs review.
- **Multilingual Grounded AI Assistant (`/assistant`):**
  - Conversational workspace retrieving verified scheme records from Supabase first, answering in English, Telugu, or Hindi with inline verified portal citations, anonymized optional eligibility context, and live provider attribution badges.
- **Citizen Workspace, Timeline & Guest Continuity (`/dashboard`, `/journey`, `/settings`, `/login`, `/register`):**
  - Protected Citizen Dashboard with asymmetric bento overview, synced citizen profile, saved scholarships, verified deadlines, and persisted document checklists; full guest exploration remains accessible without compulsory sign-in.

---

## Architecture Overview

```text
React + TypeScript SPA (Vercel / Vite)
   │
   ├── Supabase Auth JWT ──────────────────────► Supabase Auth & PostgreSQL (RLS Enforced)
   │                                                • official_sources       • verified_schemes
   │                                                • eligibility_rules      • required_documents
   │                                                • citizen_profiles       • saved_schemes
   │                                                • application_progress
   │
   └── HTTPS JSON / Multipart (API_BASE_URL) ──► Python FastAPI Gateway (Render / Uvicorn)
                                                    • Deterministic Eligibility & Readiness Engines
                                                    • Supabase PostgREST proxy (publishable key + user JWT)
                                                    • PII Redaction, Prompt-Injection & File-Signature Guards
                                                    ├──► Google Gemini API (gemini-4-hydrogen)
                                                    └──► Adaption Labs Responses API (qwen3.5-397b)
```

All privileged logic, database policy boundaries, rate limiting, PII stripping, Gemini calls, and Adaption AI calls reside strictly behind Python FastAPI (`backend/app/`) and Supabase Row Level Security (`supabase/migrations/002_row_level_security.sql`). The frontend receives only public client variables (`VITE_API_BASE_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`).

---

## Technology Stack

- **Frontend (`src/`):** React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Lucide React, GSAP + ScrollTrigger, Motion, Three.js + React Three Fiber, Lenis, `@supabase/supabase-js`
- **Backend (`backend/`):** Python, FastAPI, Uvicorn, Pydantic Settings, HTTPX, PyJWT (`pyjwt[crypto]`), `python-multipart`, Pytest
- **Database & Authentication (`supabase/`):** Supabase PostgreSQL with Row Level Security across all 7 tables + Supabase Auth
- **AI Providers (Server-Side Only):** Google Gemini (`gemini-4-hydrogen`) and Adaption AI (`qwen3.5-397b`)

---

## Gemini & Adaption AI Integrations

- **Google Gemini (`gemini-4-hydrogen`):**
  - Explicitly pinned via `GEMINI_MODEL=gemini-4-hydrogen` on FastAPI (`backend/app/core/config.py`) with bounded exponential backoff retries (`GEMINI_MAX_RETRIES=2`, `GEMINI_RETRY_BASE_SECONDS=0.8`) strictly for transient HTTP `503` overload—never silently switching Gemini models.
  - Powers grounded scheme RAG answers (`/api/v1/assistant/chat`), URL-preserving regional translations (`/api/v1/assistant/translate` with cache), and in-memory multimodal document metadata extraction (`/api/v1/documents/analyze`).
  - Batch document uploads evaluate the first document before fanning out remaining files and short-circuit on global upstream/config errors to prevent redundant API latency.
- **Adaption AI (`qwen3.5-397b` via `https://api.prod.adaptionlabs.ai/api/v1/responses`):**
  - Provides automatic failover for grounded RAG explanations whenever Gemini is unavailable (`503`, `429`, timeout, or missing key).
  - Generates optional plain-language citizen briefs in `/assistant` and structured application readiness action plans in `/documents` / `/documents/readiness`, receiving **only non-PII, non-binary metadata** (never raw uploaded files or citizen identifiers).
  - Falls back cleanly to deterministic rule-based action steps whenever `ADAPTION_API_KEY` is unconfigured or unavailable.

---

## Privacy & Security Safeguards

- **Explicit AI Consent & Zero Disk Retention:** Raw documents uploaded to `/api/v1/documents/analyze` are validated by magic bytes/signatures in memory, never written to disk, and never returned or logged (`raw_documents_retained: false`).
- **Sensitive Document Guard & PII Redaction:** Prompts and extracted metadata redact Aadhaar numbers, PAN numbers, emails, and phone numbers (`backend/app/core/ai_security.py`, `doc_security.py`). Aadhaar/bank documents are handled through private manual confirmation checkboxes rather than file upload.
- **Prompt Injection Defense & Grounding:** Untrusted citizen queries and document text undergo prompt-injection screening, and zero-match out-of-scope queries refuse fabrication instead of hallucinating benefits or deadlines.
- **PostgreSQL Row Level Security (RLS):** Backend PostgREST requests use the Supabase Publishable Key in the `apikey` header and forward the authenticated citizen JWT in `Authorization: Bearer <jwt>`—no `service_role` bypass is used.

---

## Local Development Setup

### 1. Supply Environment Variables
Never commit `.env` or `backend/.env` files. Copy the provided templates locally:

```bash
# Frontend (.env)
cp .env.example .env

# Backend (backend/.env)
cp backend/.env.example backend/.env
```

Fill in:
- `.env`: `VITE_API_BASE_URL=http://127.0.0.1:8012/api/v1`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`
- `backend/.env`: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `ALLOWED_ORIGINS=http://localhost:5173,http://localhost:5174`, `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-4-hydrogen`, and optional `ADAPTION_API_KEY` (`ADAPTION_MODEL=qwen3.5-397b`)

### 2. Apply Supabase SQL Migrations
Execute the SQL migrations inside your Supabase SQL Editor in sequence:
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_row_level_security.sql`
3. `supabase/migrations/003_official_portal_references.sql`
4. `supabase/migrations/004_phase3_scheme_fields_and_seed.sql`

### 3. Install Dependencies & Run Servers
```bash
# Frontend dependencies & dev server
npm install
npm run dev

# Backend Python environment & FastAPI dev server (in backend/)
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8012
```

### 4. Verification Commands
```bash
# Backend unit & RLS isolation tests
.\backend\.venv\Scripts\python.exe -m pytest backend\tests -v

# Live Supabase schema & Anon RLS check
.\backend\.venv\Scripts\python.exe backend\scripts\verify_live_supabase.py

# Frontend TypeScript, lint & production build
npx tsc -b
npm run lint
npm run build
```

---

## Deployment Instructions (Vercel & Render)

### Frontend on Vercel
- Configuration file: [`vercel.json`](vercel.json) provides SPA fallback rewrites (`/(.*) -> /index.html`) for client-side React Router routes.
- Build settings: Framework Preset **Vite**, Build Command `npm run build`, Output Directory `dist`.
- Environment Variables (Vercel Project Settings):
  - `VITE_API_BASE_URL` = `https://<your-render-service>.onrender.com/api/v1`
  - `VITE_SUPABASE_URL` = your Supabase project HTTPS URL
  - `VITE_SUPABASE_PUBLISHABLE_KEY` = your Supabase publishable key

### Backend on Render
- Blueprint file: [`render.yaml`](render.yaml) configures the `janasathi-ai-api` Python Web Service (`rootDir: backend`, `buildCommand: pip install -r requirements.txt`, `startCommand: uvicorn app.main:app --host 0.0.0.0 --port $PORT`, `healthCheckPath: /api/v1/health`).
- Supply secret and environment-specific values directly in the Render Dashboard (`sync: false` keys):
  - `ALLOWED_ORIGINS` = `https://<your-vercel-app>.vercel.app`
  - `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_JWT_SECRET` (optional for HS256 projects)
  - `GEMINI_API_KEY`, `ADAPTION_API_KEY`
