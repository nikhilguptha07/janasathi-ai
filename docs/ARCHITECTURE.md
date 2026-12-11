# JANASATHI AI — Architecture Blueprint (Phase 3)

## 1. Current Phase Scope
- **Phase 1 (Editorial Frontend):** React 19 + TypeScript + Vite + Tailwind CSS v4 + GSAP + Motion + Lenis + Three.js/R3F.
- **Phase 2 (Backend, Auth & Database):** Python FastAPI (`backend/`), Supabase PostgreSQL schema & RLS (`supabase/migrations/001–003`), real Supabase Authentication, protected `/dashboard`, and RLS-isolated citizen profile/bookmarks/progress endpoints.
- **Phase 3 (Scheme Discovery & Eligibility Transparency Engine):**
  - Reviewed SQL migration (`supabase/migrations/004_phase3_scheme_fields_and_seed.sql`) seeding 9 verified Andhra Pradesh (Jnanabhumi) & Central Government (NSP / myScheme) student scholarship schemes with official source attributions and verification dates.
  - Deterministic Python rules engine (`backend/app/services/eligibility_engine.py`) and `POST /api/v1/eligibility/evaluate` evaluating criteria individually (`Satisfied`, `Not satisfied`, `Additional information required`) with plain-language explanations and zero guarantee claims.
  - Connected `SchemesPage`, `SchemeDetailsPage`, `EligibilityPage`, and `DashboardPage` (matching schemes + personalized document checklists).
- **Future Phase (Deferred):** Gemini API multilingual/document intelligence and Adaption AI reasoning remain deferred pending approval.
