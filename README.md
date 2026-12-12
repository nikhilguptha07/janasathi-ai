# JANASATHI AI

**From Complexity to Clarity.**  
*Rack It Up 2026 — AI for Everyday India*

## Stack
- **Frontend:** React + TypeScript + Vite + Tailwind CSS v4 + React Router + GSAP/ScrollTrigger + Motion + Three.js/React Three Fiber + Lenis + `@supabase/supabase-js`
- **Backend:** Python FastAPI (`backend/`)
- **Database & Auth:** Supabase PostgreSQL (Row Level Security) + Supabase Auth (`supabase/migrations/`)
- **AI Services (Server-Side Only):** Google Gemini (`gemini-4-hydrogen`) for grounded RAG & multimodal document intelligence + Adaption AI (`qwen3.5-397b`) failover and readiness preparation planner

## Local Development Setup

### 1. Supply Environment Variables
- Copy `.env.example` to `.env` and set:
  - `VITE_API_BASE_URL=http://127.0.0.1:8012/api/v1`
  - `VITE_SUPABASE_URL` & `VITE_SUPABASE_PUBLISHABLE_KEY`
- Copy `backend/.env.example` to `backend/.env` and set:
  - `SUPABASE_URL` & `SUPABASE_PUBLISHABLE_KEY`
  - `GEMINI_API_KEY` (pinned `GEMINI_MODEL=gemini-4-hydrogen`)
  - Optional `ADAPTION_API_KEY` (`ADAPTION_MODEL=qwen3.5-397b`)

### 2. Apply Supabase SQL Migrations
Run the SQL files in `supabase/migrations/` inside your Supabase SQL Editor in order:
1. `001_initial_schema.sql`
2. `002_row_level_security.sql`
3. `003_official_portal_references.sql`
4. `004_phase3_scheme_fields_and_seed.sql`

### 3. Run Backend & Frontend
```bash
# Terminal 1 — FastAPI Backend
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8012

# Terminal 2 — Vite Frontend
npm run dev
```

## Deployment Readiness (Vercel & Render)
- **Frontend (Vercel):** Uses [`vercel.json`](vercel.json) SPA rewrite so all React Router routes resolve cleanly. Configure `VITE_API_BASE_URL` (your HTTPS Render backend URL + `/api/v1`), `VITE_SUPABASE_URL`, and `VITE_SUPABASE_PUBLISHABLE_KEY` in Vercel Project Settings.
- **Backend (Render):** Blueprint defined in [`render.yaml`](render.yaml) (`rootDir: backend`, `startCommand: uvicorn app.main:app --host 0.0.0.0 --port $PORT`, `healthCheckPath: /api/v1/health`). Set `ALLOWED_ORIGINS` to your deployed Vercel HTTPS origin along with server-only Supabase, Gemini, and Adaption keys in Render Environment Variables.

## Verification Commands
```bash
# Backend unit & RLS isolation tests
.\backend\.venv\Scripts\python.exe -m pytest backend\tests -v

# Frontend TypeScript, lint & production build
npx tsc -b
npm run lint
npm run build
```
