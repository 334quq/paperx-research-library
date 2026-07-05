# Contributing and local development

## Local setup

```bash
uv sync
cd frontend && npm ci
```

## Run the application

From the repository root:

```bash
./scripts/run-dev.sh
```

The script starts the FastAPI backend and Vite frontend together. Keep the terminal open while using the app.

## Environment variables

Create a local `.env` file or export variables in your shell. Do not commit secrets.

```bash
GEMINI_API_KEY=your-key-here          # optional; metadata extraction falls back when unset
GEMINI_MODEL=gemini-2.0-flash
CROSSREF_MAILTO=you@example.com
DATABASE_URL=sqlite:///./backend/app.db
```

## Code style

- Python: use type hints for new functions, keep route logic thin, and place business logic in `backend/src/services/`.
- TypeScript: keep API calls in `frontend/src/services/` and shared state in React contexts.
- Tests should not depend on private PDFs or live external APIs; use stubs/mocks for deterministic behaviour.
