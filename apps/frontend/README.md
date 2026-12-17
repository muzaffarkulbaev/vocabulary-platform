# Frontend

React/Vite client for Vocabulary Platform.

## Run

With real backend:

```bash
npm --workspace apps/frontend run dev
```

With mock API:

```bash
VITE_ENABLE_MSW=true npm --workspace apps/frontend run dev
```

Local URL: `http://127.0.0.1:5173`

Demo credentials for MSW:

- `demo@example.com` / `StrongPass123!`
- `admin@example.com` / `StrongPass123!`

## Environment

Copy [.env.example](./.env.example) if you need overrides.

- `VITE_API_BASE_URL`: backend API base URL.
- `VITE_ENABLE_MSW`: enables browser MSW mocks in development.

## Contracts

Frontend generated API types are built from `../../packages/contracts/openapi.json`.

```bash
npm run api:generate
```

Run this from the repository root after backend OpenAPI changes.

## Checks

```bash
npm --workspace apps/frontend run typecheck
npm --workspace apps/frontend run lint
npm --workspace apps/frontend run test
npm --workspace apps/frontend run build
npm --workspace apps/frontend run test:e2e
```

Playwright uses `VITE_ENABLE_MSW=true`, so e2e runs without PostgreSQL.

## Auth

The production client stores the access token in memory only. Refresh is coordinated through the backend HttpOnly cookie. MSW has a separate test-only persistence shim for reload/deep-link e2e scenarios.
