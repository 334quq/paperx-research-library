# PaperX Research Library

PaperX is a full-stack research-paper library prototype. It lets users upload PDFs, extract and enrich metadata, search/filter a local library, and explore relationships between papers through interactive reference and topic graphs.

The project is designed as a portfolio-ready example of end-to-end software engineering: FastAPI backend, React/TypeScript frontend, SQLite persistence, external metadata integrations, Docker deployment assets, and automated tests.

## Features

- PDF upload and metadata extraction.
- Crossref lookup for DOI, author, title, and publication-year enrichment.
- Optional Gemini-based metadata fallback when `GEMINI_API_KEY` is configured.
- Duplicate upload detection by filename and content hash.
- Search and filtering by title, author, topic, and year range.
- Interactive graph views for reference/topic relationships.
- Local SQLite persistence and Docker deployment configuration.

## Tech stack

| Layer | Tools |
|---|---|
| Backend | Python, FastAPI, SQLAlchemy, SQLite, pdfminer.six |
| Frontend | React, TypeScript, Vite, D3 |
| Integrations | Crossref API, optional Gemini API |
| Tooling | uv, pytest, ruff, npm, Docker, GitHub Actions |

## Repository structure

```text
paperx-research-library/
├── backend/                 # FastAPI app, data models, routers, services, backend tests
├── frontend/                # React/TypeScript app and UI components
├── deploy/vm/               # Docker Compose deployment example
├── Docs/                    # Public screenshots and contribution notes
├── scripts/run-dev.sh       # One-command local runner
├── tests/                   # Repository-level tests
├── pyproject.toml           # Python dependencies and tooling
└── .github/workflows/ci.yml # GitHub Actions CI
```

Private planning notes, meeting records, questionnaires, sample papers, raw VM details, and hard-coded credentials have been removed from this public copy.

## Quick start

### 1. Install dependencies

```bash
uv sync
cd frontend && npm ci
cd ..
```

### 2. Configure environment

Copy the example file and edit it locally:

```bash
cp .env.example .env
```

`GEMINI_API_KEY` is optional. If it is unset, the backend skips Gemini enrichment and still supports local uploads and Crossref metadata lookup.

### 3. Run the app

```bash
./scripts/run-dev.sh
```

Then open the URL printed by the script.

## Running tests

Backend and repository tests:

```bash
uv run pytest backend/test tests
```

Linting:

```bash
uv run ruff check .
```

Frontend build:

```bash
cd frontend
npm run build
```

## Product preview

### Workspace overview

![Workspace overview](./Docs/Resource/workspace-overview.png)

### Paper library

![Paper library](./Docs/Resource/paper-library.png)

### Relationship graph

![Relationship graph](./Docs/Resource/relationship-graph.png)

## API overview

Typical backend endpoints include:

- `POST /papers/upload` — upload a PDF and create a paper record.
- `GET /papers` — list, search, and filter papers.
- `GET /papers/{id}` — retrieve a single paper.
- `DELETE /papers/{id}` — remove a paper.
- `GET /graph/reference/{id}` — build a reference graph for a selected paper.
- `GET /graph/topics/{id}` — build a topic graph for a selected paper.

## Known limitations

- Metadata quality depends on PDF text extraction and external metadata availability.
- Graph relationships are sparse when papers have no DOI or limited citation data.
- The default setup uses local SQLite storage; it is not a multi-user production database.
- Gemini enrichment is optional and depends on your own API key and quota.
- Uploaded PDFs are user-provided local data and are not included in this public repository.

## Security notes

Never commit `.env` files, API keys, private PDFs, database files, or VM credentials. The cleaned repository includes `.env.example` only.
