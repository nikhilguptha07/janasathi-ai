# JANASATHI AI

**From Complexity to Clarity.**  
*Rack It Up 2026 — AI for Everyday India*

## Stack
- **Frontend:** React + TypeScript + Vite + Tailwind CSS v4 + React Router + GSAP + Motion + Three.js/R3F + Lenis + `@supabase/supabase-js`
- **Backend:** Python FastAPI (`backend/`)
- **Database & Auth:** Supabase PostgreSQL (with Row Level Security) + Supabase Auth (`supabase/migrations/`)

## Local Setup (Phase 2)

### 1. Supply Environment Variables
- Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
- Copy `backend/.env.example` to `backend/.env` and fill in `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`.

### 2. Apply Supabase SQL Migrations
Run the SQL files in `supabase/migrations/` inside your Supabase SQL Editor in order:
1. `001_initial_schema.sql`
2. `002_row_level_security.sql`
3. `003_official_portal_references.sql`

### 3. Run Backend & Frontend
```bash
# Terminal 1 — FastAPI Backend
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000

# Terminal 2 — Vite Frontend
npm run dev
```

## Verification Commands
```bash
# Backend unit & user-isolation tests
.\backend\.venv\Scripts\python.exe -m pytest backend\tests -v

# Frontend TypeScript, lint & production build
npx tsc -b
npm run lint
npm run build
```
