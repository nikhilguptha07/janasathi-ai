# JANASATHI AI v2

**From Complexity to Clarity.**  
*Team Abbc · Built for Rack It Up 2026 (Semifinal Edition) — AI for Everyday India*

JANASATHI AI v2 is a civic scholarship intelligence platform helping Indian students discover verified government scholarships and education-support schemes, evaluate eligibility deterministically rule-by-rule, verify document readiness privately, build evidence-grounded preparation roadmaps, export multilingual PDF readiness reports, and receive assistance in **English**, **Telugu (`తెలుగు`)**, and **Hindi (`हिन्दी`)**.

> **Independent Platform Notice:** JANASATHI AI is an independent citizen-assistance software platform built by Team Abbc for Rack It Up 2026. It is not an official Government of India or State Government portal, never guarantees scholarship eligibility verification outcomes, government approval, or benefit disbursement, and directs applicants exclusively to official government portals for submission.

---

## What's New in v2 (Semifinal Release)

- **Project Monolith 2.0 & Botanical Engraved Iris Design System:** Website-wide reconstruction under the strict **60:30:10 palette** (Porcelain White `#F8FAFC`, Royal Midnight Navy `#0B1528`, Rich Emerald `#047857`), pairing `Cormorant Garamond` display serif typography (English) with `Plus Jakarta Sans`, `Inter`, `Noto Sans Telugu`, and `Noto Sans Devanagari` regional typography, anchored by original fine-line botanical **Iris** SVG linework derived directly from the brand mark.
- **Expanded 25-Scheme Verified Catalog (`/schemes`, `/schemes/:slug`):** Expanded via reviewed SQL migration `007_phase5_verified_scholarship_expansion.sql` from 9 initial schemes to **25 verified Andhra Pradesh & Central Government scholarships and education support schemes**, separating direct grants, fee reimbursements, and education-loan interest subvention clearly with financial support filters, search, and official `.gov.in` / `.nic.in` sources.
- **Focused Selected-Scheme Flow & Explainable Rule Graph (`/eligibility`):** Preserves the chosen scheme slug (`?scheme=...`) across Details, Eligibility Wizard, Interactive Decision Graph (with node-level *"Edit answers for this condition"* jumping straight to the relevant wizard step), Document Intelligence, Preparation Workspace, and Assistant—without fabricating unmet answers.
- **Side-by-Side Scholarship Comparison Matrix (`/compare`):** Compare up to 3 schemes with shared vs. unique mandatory document analysis, inline scheme swapping, rule-coverage differences, and comparison PDF export.
- **Personalized Matching & Adaption AI Preparation Agent (`/dashboard`, `/journey`):** Automatic profile-merged classification (`Potentially Eligible`, `Additional Information Required`, `Mandatory Conditions Not Met`) paired with structured evidence-grounded action roadmaps from **Adaption AI (`qwen3.5-397b`)** alongside a deterministic checklist refresh mode.
- **Multilingual Scholarship Readiness PDF Reports (`/journey`, `/compare`):** Downloadable WeasyPrint / Report PDF briefings combining official benefits, deterministic eligibility outcomes, checklist readiness percentages, and preparation plans in English, Telugu, and Hindi without leaking raw uploaded files or PII.

---

## Core Architecture Overview

```text
React 19 + TypeScript SPA (Vite / Vercel)
   │
   ├── Supabase Auth JWT ──────────────────────► Supabase Auth & PostgreSQL (RLS Enforced)
   │                                                • official_sources       • verified_schemes (25 active)
   │                                                • eligibility_rules      • required_documents
   │                                                • citizen_profiles       • saved_schemes
   │                                                • application_progress   • email_otp_challenges (mode=off)
   │
   └── HTTPS JSON / Multipart (API_BASE_URL) ──► Python FastAPI Gateway (Render / Uvicorn)
                                                    • Deterministic Eligibility, Matching & Comparison Engines
                                                    • PDF Readiness Report Generator (report_pdf.py)
                                                    • Supabase PostgREST proxy (publishable key + user JWT)
                                                    • PII Redaction, Prompt-Injection & Magic-Byte File Guards
                                                    ├──► Google Gemini API (gemini-4-hydrogen)
                                                    └──► Adaption Labs Responses API (qwen3.5-397b)
```

All privileged logic, database policy enforcement, rate limiting, PII stripping, Gemini calls, Adaption calls, and PDF rendering reside strictly behind Python FastAPI (`backend/app/`) and Supabase Row Level Security (`supabase/migrations/002_row_level_security.sql`).

> **Email Two-Step Verification Note:** The optional server-side Email OTP infrastructure (`005_email_otp_verification.sql`) is preserved in code and kept intentionally inactive (`EMAIL_OTP_MODE=off`) during the semifinal build.

---

## Technology Stack

- **Frontend (`src/`):** React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Lucide React, GSAP + ScrollTrigger, Motion, Three.js + React Three Fiber, Lenis, `@supabase/supabase-js`
- **Backend (`backend/`):** Python, FastAPI, Uvicorn, Pydantic Settings, HTTPX, PyJWT (`pyjwt[crypto]`), `python-multipart`, Pytest, PDF report generation
- **Database & Authentication (`supabase/`):** Supabase PostgreSQL with Row Level Security across citizen & catalog tables + Supabase Auth
- **AI Providers (Server-Side Only):** Google Gemini (`gemini-4-hydrogen`) and Adaption AI (`qwen3.5-397b`)

---

## AI Provider Responsibilities

- **Google Gemini (`gemini-4-hydrogen`):** Pinned server-side for grounded scheme Q&A (`/api/v1/assistant/chat`), URL-preserving EN/TE/HI UI & rule translations (`/api/v1/assistant/translate` with cache), and in-memory multimodal document metadata extraction (`/api/v1/documents/analyze`).
- **Adaption AI (`qwen3.5-397b`):** Powers structured evidence-grounded preparation roadmaps (`/api/v1/preparation/plan`), readiness action plans on non-PII metadata, and automatic Assistant failover whenever Gemini is unavailable—falling back cleanly to deterministic checklists whenever unconfigured.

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
- `backend/.env`: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `ALLOWED_ORIGINS=http://localhost:5173,http://localhost:5174`, `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-4-hydrogen`, `ADAPTION_API_KEY`, `ADAPTION_MODEL=qwen3.5-397b`, `EMAIL_OTP_MODE=off`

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

- **Frontend (`vercel.json`):** Vite SPA with `/(.*) -> /index.html` client-side routing rewrite (`npm run build` -> `dist/`).
- **Backend (`render.yaml`):** `janasathi-ai-api` Python web service (`rootDir: backend`, `healthCheckPath: /api/v1/health`). Configure secrets directly in Render (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `ALLOWED_ORIGINS`, `GEMINI_API_KEY`, `ADAPTION_API_KEY`, `EMAIL_OTP_MODE=off`).
