# JANASATHI AI — Architecture Blueprint (Phase 2)

## 1. Current Phase Scope
- **Phase 1 (Frontend Editorial Foundation):** React 19 + TypeScript + Vite + Tailwind CSS v4 + GSAP + Motion + Lenis + Three.js/R3F.
- **Phase 2 (Backend, Auth & Database Foundation):** Python FastAPI (`backend/`), Supabase PostgreSQL schema & RLS (`supabase/migrations/`), real Supabase Authentication, protected routes, profile management, and verified scheme listing/details endpoints.
- **Future Phase (Deferred):** Gemini API multilingual/document intelligence and Adaption AI reasoning are intentionally deferred until after Phase 2 approval.

## 2. Database Tables (`supabase/migrations/001_initial_schema.sql`)
- `public.official_sources` — Verified Government of India source portals (public read-only)
- `public.verified_schemes` — Published scheme registry (public read-only when `status = 'published'`)
- `public.eligibility_rules` — Structured rules per verified scheme (public read-only for published schemes)
- `public.required_documents` — Document checklist items per scheme (public read-only for published schemes)
- `public.citizen_profiles` — Citizen profile 1-to-1 with `auth.users` (auto-created on registration, isolated by `auth.uid() = id`)
- `public.saved_schemes` — Citizen bookmarked schemes (isolated by `auth.uid() = user_id`)
- `public.application_progress` — Citizen application readiness and checklist state (isolated by `auth.uid() = user_id`)

## 3. Row Level Security & Security Boundary
- RLS is enabled on all 7 tables (`002_row_level_security.sql`).
- FastAPI (`backend/app/db/supabase_rest.py`) uses `SUPABASE_PUBLISHABLE_KEY` (`apikey` header) and forwards each citizen's verified Bearer JWT (`Authorization: Bearer <jwt>`) to Supabase PostgREST rather than bypassing RLS with a `service_role` or secret key.
- Frontend bundles contain only `VITE_API_BASE_URL`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_PUBLISHABLE_KEY`.
