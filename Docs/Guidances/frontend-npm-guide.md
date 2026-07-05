# Frontend Dependency Management (npm)

The frontend uses **npm** to manage dependencies, equivalent to `uv` on the backend. All commands run from the `frontend/` directory.

```bash
cd frontend
```

---

## Common Commands

| Purpose | npm | uv equivalent |
|---|---|---|
| Install all dependencies | `npm install` | `uv sync` |
| Add a dependency | `npm install <package>` | `uv add <package>` |
| Add a dev dependency | `npm install -D <package>` | `uv add --dev <package>` |
| Remove a dependency | `npm uninstall <package>` | `uv remove <package>` |
| Upgrade all dependencies | `npm update` | `uv sync --upgrade` |
| Upgrade a specific package | `npm update <package>` | `uv add <package>@latest` |

---

## Syncing Dependencies

After pulling new code, if `package.json` has changed, run:

```bash
npm install
```

This installs exact versions from `package-lock.json` — equivalent to `uv sync`.

---

## Adding Dependencies

```bash
# Runtime dependency (added to "dependencies")
npm install react-router-dom

```

Always commit both `package.json` and `package-lock.json` together.

---

## Running Scripts

```bash
npm run dev           # Start Vite dev server (port 5173)
npm run build         # Type-check + production build
npm run type-check    # TypeScript type-check only
npm run lint          # Run ESLint
npm run lint:fix      # Run ESLint and auto-fix
npm run format        # Format with Prettier (writes files)
npm run format:check  # Check formatting only (no writes)
npm run preview       # Preview the production build
```

---

## Notes

- **Do not manually edit `package-lock.json`** — it is maintained automatically by npm.
- `node_modules/` is in `.gitignore` and should never be committed.
- After cloning the repo or switching machines, always run `npm install` first.
