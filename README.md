# JANASATHI AI v2

**From Complexity to Clarity.**  
*Team Abbc · Built for Rack It Up 2026 (Semifinal Edition — v2 Release) — AI for Everyday India*

JANASATHI AI v2 is a civic scholarship intelligence platform helping Indian students discover verified government scholarships and education-support schemes, evaluate eligibility deterministically rule-by-rule, verify document readiness privately, build evidence-grounded preparation roadmaps, export multilingual PDF readiness reports, and receive assistance in **English**, **Telugu (`తెలుగు`)**, and **Hindi (`हिन्दी`)**.

> **Independent Platform Notice:** JANASATHI AI is an independent citizen-assistance software platform built by Team Abbc for Rack It Up 2026. It is not an official Government of India or State Government portal, never guarantees scholarship eligibility verification outcomes, government approval, or benefit disbursement, and directs applicants exclusively to official government portals for submission.

---

## v2 Release Changelog (Dec 16–17, 2026)

### Dec 17, 2026 — v2 UI Reconstruction, Semifinal Fixes & Email Link Verification
- **JANASATHI AI v2 Website-Wide UI Reconstruction:** Completed a cohesive visual reconstruction under the strict **60:30:10 palette** (Porcelain White `#F8FAFC`, Royal Midnight Navy `#0B1528`, Rich Emerald `#047857`), pairing `Cormorant Garamond` display typography with `Plus Jakarta Sans`, `Inter`, `Noto Sans Telugu`, and `Noto Sans Devanagari`, original botanical brand artwork (`EngravedIrisArtwork`), rebuilt editorial homepage chapters, unified workspace sidebar/header navigation, accessible drawer focus/scroll locking (`useDrawerAccessibility`), `EmptyStatePanel`, and `ErrorBoundary`.
- **Selected-Scheme Continuity & Assistant Clarity:** Preserved selected `?scheme=<slug>` context seamlessly across Scheme Details, Eligibility Wizard, Interactive Decision Graph (including node-level *"Edit answers for this condition"* jumps), Documents, Preparation Workspace, and Assistant; upgraded structured response formatting (`FormattedProse`) and ambiguous-query handling in EN/TE/HI.
- **Standard Supabase Email Link Confirmation Security:** Replaced the removed 6-digit email OTP workflow with native Supabase confirmation-link verification across both frontend (`ProtectedRoute`, `SessionContext`, `AuthCallbackPage`, `LoginPage`, `RegisterPage`, `EmailSecurityCard`) and FastAPI (`require_verified_citizen`, `get_optional_citizen`), blocking unverified citizen sessions (`403 EMAIL_NOT_CONFIRMED`) while keeping public guest discovery open and preserving existing database migrations (`001`–`007`). Removed `/verify-otp`, `/api/v1/auth/otp/*`, and dormant OTP/Resend services and env vars.

### Dec 16, 2026 — Project Monolith 2.0 Intelligence Engine, 25-Scheme Catalog & Multilingual PDFs
- **Verified 25-Scheme Catalog Expansion (`007_phase5_verified_scholarship_expansion.sql`):** Expanded the verified catalog from 9 to **25 Andhra Pradesh & Central Government scholarships and education-support schemes** with scheme-level verification notes ([phase5_source_verification_manifest.md](docs/phase5_source_verification_manifest.md)), derived filters (education stage, student category, application window, direct grant vs. fee reimbursement vs. education-loan interest subvention), and updated RAG retrieval.
- **Personalized Matching & Side-by-Side Comparison (`006_personalized_scholarship_profile.sql`, `/compare`):** Added profile-merged deterministic scholarship matching (`/api/v1/intelligence/match`) classifying schemes into *Potentially Eligible*, *Additional Information Required*, and *Mandatory Conditions Not Met*, plus up to 3-scheme matrix comparison (`/api/v1/intelligence/compare`) with shared vs. unique document analysis and inline scheme swapping.
- **Adaption AI Preparation Agent (`/journey`, `/api/v1/intelligence/preparation-plan`):** Integrated **Adaption AI (`qwen3.5-397b`)** for evidence-grounded scholarship preparation roadmaps paired with deterministic checklist refresh, hallucination/PII guards, and stale-plan detection.
- **Multilingual Scholarship & Comparison PDF Reports (`/api/v1/reports/*`):** Built downloadable PDF readiness briefings using `fpdf2` + `uharfbuzz` with bundled `NotoSans`, `NotoSansTelugu`, and `NotoSansDevanagari` fonts, optional HMAC roadmap attestation (`ATTESTATION_HMAC_SECRET`), and interactive preview (`ReportPreviewModal`).
- **Signature Interactive Storytelling & Observatory Visuals:** Added `IntelligenceInMotionStage`, `PersonalIntelligenceObservatory`, interactive `ExplainableEligibilityGraph`, and tightened PDF layout pagination.

---

## Core Architecture Overview

```text
React 19 + TypeScript SPA (Vite / Vercel)
   │
   ├── Supabase Auth JWT ──────────────────────► Supabase Auth & PostgreSQL (RLS Enforced)
   │                                                • official_sources       • verified_schemes (25 active)
   │                                                • eligibility_rules      • required_documents
   │                                                • citizen_profiles       • saved_schemes
   │                                                • application_progress   • Supabase Email Confirmation
   │
   └── HTTPS JSON / Multipart (API_BASE_URL) ──► Python FastAPI Gateway (Render / Uvicorn)
                                                    • Deterministic Eligibility, Matching & Comparison Engines
                                                    • Multilingual PDF Report Generator (fpdf2 + uharfbuzz)
                                                    • Supabase PostgREST proxy + Verified Email Guard (403)
                                                    • PII Redaction, Prompt-Injection & Magic-Byte File Guards
                                                    ├──► Google Gemini API (gemini-4-hydrogen)
                                                    └──► Adaption Labs Responses API (qwen3.5-397b)
```

All privileged logic, database policy enforcement, rate limiting, PII stripping, Gemini calls, Adaption calls, and PDF rendering reside strictly behind Python FastAPI (`backend/app/`) and Supabase Row Level Security (`supabase/migrations/002_row_level_security.sql`).

> **Email Verification Policy:** Protected citizen routes (`/dashboard`) and authenticated APIs enforce verified Supabase email confirmation via confirmation links (`/auth/callback`). Unverified accounts are blocked with `403 EMAIL_NOT_CONFIRMED` until confirmed. (Historical database migration `005_email_otp_verification.sql` remains safely in migration history with its schema-level default inactive.)

---

## Technology Stack

- **Frontend (`src/`):** React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Lucide React, GSAP + ScrollTrigger, Motion, Three.js + React Three Fiber, Lenis, `@supabase/supabase-js`
- **Backend (`backend/`):** Python, FastAPI, Uvicorn, Pydantic Settings, HTTPX, PyJWT (`pyjwt[crypto]`), `python-multipart`, `fpdf2`, `uharfbuzz`, Pytest
- **Database & Authentication (`supabase/`):** Supabase PostgreSQL with Row Level Security across citizen & catalog tables + Supabase Auth
- **AI Providers (Server-Side Only):** Google Gemini (`gemini-4-hydrogen`) and Adaption AI (`qwen3.5-397b`)

---

## AI Provider Responsibilities

- **Google Gemini (`gemini-4-hydrogen`):** Pinned server-side for grounded scheme Q&A (`/api/v1/assistant/chat`), URL-preserving EN/TE/HI UI & rule translations (`/api/v1/assistant/translate` with cache), and in-memory multimodal document metadata extraction (`/api/v1/documents/analyze`).
- **Adaption AI (`qwen3.5-397b`):** Powers structured evidence-grounded preparation roadmaps (`/api/v1/intelligence/preparation-plan`), readiness action plans on non-PII metadata (`/api/v1/documents/readiness`), and automatic Assistant failover whenever Gemini is unavailable—falling back cleanly to deterministic checklists whenever unconfigured.

---

## Privacy & Security Safeguards

- **Explicit AI Consent & Zero Disk Retention:** Raw documents uploaded to `/api/v1/documents/analyze` are validated by magic bytes/signatures in memory, never written to disk, and never logged or placed into exported PDFs.
- **Sensitive Document Guard & PII Redaction:** Prompts and extracted metadata redact phone numbers, emails, Aadhaar numbers, PAN patterns, and credentials. Sensitive identity documents use private manual-confirmation toggles rather than cloud uploads.
- **Zero Client Secrets & PostgreSQL RLS:** Backend PostgREST requests use only `SUPABASE_PUBLISHABLE_KEY` plus authenticated citizen `Bearer <jwt>` headers—no `service_role` bypass is shipped or used.

---

## Local Development Setup

### 1. Supply Environment Variables
Never commit `.env` or `backend/.env`. Copy templates locally:

```bash
cp .env.example .env
cp backend/.env.example backend/.env
```

Recommended local development values:
- `.env`: `VITE_API_BASE_URL=http://127.0.0.1:8012/api/v1`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`
- `backend/.env`: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `ALLOWED_ORIGINS=http://localhost:5173,http://localhost:5174`, `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-4-hydrogen`, `ADAPTION_API_KEY`, `ADAPTION_MODEL=qwen3.5-397b`

### 2. Apply Supabase SQL Migrations
Run in sequence in Supabase SQL Editor:
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_row_level_security.sql`
3. `supabase/migrations/003_official_portal_references.sql`
4. `supabase/migrations/004_phase3_scheme_fields_and_seed.sql`
5. `supabase/migrations/005_email_otp_verification.sql`
6. `supabase/migrations/006_personalized_scholarship_profile.sql`
7. `supabase/migrations/007_phase5_verified_scholarship_expansion.sql`

### 3. Install & Start Local Servers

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
# Frontend checks
npm run lint
npx tsc -b
npm run build

# Backend tests
cd backend
.\.venv\Scripts\python.exe -m pytest tests -v
```

---

## Deployment Architecture (Vercel & Render)

- **Frontend (`vercel.json`):** Vite SPA wired to `master` with `/(.*) -> /index.html` client-side routing rewrite (`npm run build` -> `dist/`).
- **Backend (`render.yaml`):** `janasathi-ai-api` Python web service (`rootDir: backend`, `healthCheckPath: /api/v1/health`). Configure secrets directly in Render (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_JWT_SECRET`, `ALLOWED_ORIGINS`, `GEMINI_API_KEY`, `ADAPTION_API_KEY`, `ATTESTATION_HMAC_SECRET`).
