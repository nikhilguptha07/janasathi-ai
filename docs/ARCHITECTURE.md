# JANASATHI AI — Phase 1 Architecture & Phase 2 Integration Blueprint

## 1. Phase 1 Scope (Current Build)
Phase 1 establishes the complete frontend foundation, editorial design system, brand & product identity separation, interactive homepage storytelling, modular 6-second cinematic intro, and all 11 application routes (plus informational routes).

**Key Phase 1 Guardrails:**
- Zero fabricated scheme payouts, synthetic beneficiary statistics, or fake eligibility decisions.
- Zero exposed API keys or secret credentials in browser code.
- Full guest access to core discovery, eligibility preview, document guidance, journey tracking, and AI assistant preview routes without compulsory registration.

## 2. Prepared Phase 2 Integration Boundaries

| Future Service | Phase 1 Frontend Module | Phase 2 Responsibility |
| :--- | :--- | :--- |
| **Python FastAPI** | `src/services/apiClient.ts` | Authoritative REST/SSE gateway for scheme retrieval, eligibility rules evaluation, document parsing orchestration, and streaming guidance. |
| **Supabase PostgreSQL** | `src/services/supabaseClient.ts`, `src/types/scheme.ts`, `src/types/citizen.ts` | Persistent verified scheme records (`schemes`, `eligibility_rules`, `citizen_journeys`, `document_checklists`) with Row-Level Security. |
| **Supabase Auth** | `src/context/SessionContext.tsx`, `src/pages/LoginPage.tsx`, `src/pages/RegisterPage.tsx` | Optional OTP/email authentication for syncing saved journeys and checklists across devices while preserving guest sessions. |
| **Gemini API** | `src/services/aiOrchestrator.ts` (via FastAPI proxy) | Multilingual translation (`en`, `te`, `hi`, and additional Indian languages) and multimodal document comprehension for citizen-uploaded notices/certificates. |
| **Adaption AI** | `src/services/aiOrchestrator.ts` (via FastAPI proxy) | Adaptive citizen reasoning, dynamic clarification prompts, and personalized step-by-step civic guidance. |

## 3. Security Boundary
All calls to **Gemini API**, **Adaption AI**, and privileged **Supabase** operations must terminate inside the Phase 2 Python FastAPI backend. The React client communicates exclusively over HTTPS using `VITE_API_BASE_URL` and the public `VITE_SUPABASE_ANON_KEY`.
