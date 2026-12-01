# CLAUDE.md — Claude Code Instructions

Read and follow [AGENTS.md](./AGENTS.md) as the canonical project specification.
Also read scoped rules before editing:
- Backend work: [backend/AGENTS.md](./backend/AGENTS.md)
- Frontend work: [frontend/AGENTS.md](./frontend/AGENTS.md)

## Claude-Specific Working Agreements
1. **Plan before multi-file edits**: For any new feature or module, briefly outline the files you will create/modify and verify alignment with the assessment requirements before writing code.
2. **Respect layer boundaries**:
   - Never put SQLAlchemy queries directly in FastAPI route handlers.
   - Never put business logic (like booking status transitions or RBAC ownership checks) in repositories or frontend-only code.
   - Never mock backend APIs in the frontend — always integrate with real FastAPI endpoints.
3. **Keep changes atomic and verifiable**:
   - After modifying backend code, run `pytest` in `backend/`.
   - After modifying frontend code, run `npm run lint` and `npx tsc --noEmit` in `frontend/`.
4. **Do not break existing contracts**: If you change a Pydantic response schema in `backend/app/schemas/`, immediately update the corresponding TypeScript type in `frontend/src/types/`.
5. **No silent shortcuts**:
   - Never bypass Alembic migrations with `Base.metadata.create_all()` in production code (only acceptable in isolated unit test fixtures if needed, though testing migrations is preferred).
   - Never commit secrets or hardcode `localhost` URLs (use `VITE_API_URL` and backend `Settings`).
6. **Interview readiness**: Keep abstractions clean and well-commented where non-obvious (e.g., booking concurrency locking, state machine map, JWT dependency flow) so the developer can explain every line.
