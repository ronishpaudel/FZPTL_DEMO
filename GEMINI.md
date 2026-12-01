# GEMINI.md — Gemini / Antigravity Instructions

Read and follow [AGENTS.md](./AGENTS.md) as the canonical project specification.
Before editing code in either app, also read:
- Backend: [backend/AGENTS.md](./backend/AGENTS.md)
- Frontend: [frontend/AGENTS.md](./frontend/AGENTS.md)

## Gemini / Antigravity Working Agreements
1. **Architecture First**: Strictly maintain the separation of concerns:
   - Backend: `endpoints` -> `services` -> `repositories` -> `models` + `schemas`
   - Frontend: `pages/` + `routes/` -> `components/` (reusable UI) -> `lib/` (typed API client) -> `types/`
2. **Rubric-Driven Execution**: Prioritize the 100-point assessment rubric:
   - Backend Architecture (15), API Design (15), DB & ORM (15), Business Logic & State Machine (15), Frontend Implementation (15), Auth & RBAC (10), Integration (5), Testing & Error Handling (5), Docs & Setup (5), plus Deployment Bonus (+5).
3. **Sync FE & BE Contracts**: Whenever an API endpoint, query param, or response DTO is created or changed, keep `backend/app/schemas/` and `frontend/src/types/` strictly in sync.
4. **Complete UI States**: Every data-driven frontend page must implement **loading**, **error**, and **empty** states, plus form validation and clear toast/inline API error feedback.
5. **Windows Compatibility**: This workspace runs on Windows (PowerShell). Write cross-platform scripts and Dockerfiles (LF line endings for shell scripts, proper path handling).
6. **Verification Gate**: Always run backend tests (`pytest`) and frontend type-check/build (`tsc --noEmit` / `npm run build`) after completing a feature phase before marking it done.
