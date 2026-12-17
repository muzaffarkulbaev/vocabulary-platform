# Codex Notes

## Project Shape

This is a TypeScript monorepo for a multilingual vocabulary platform.

- Backend runtime entry: `src/index.ts`
- Backend Express app factory: `src/presentation/app.ts`
- Backend HTTP routes and DTO validation: `src/presentation/http`
- Backend business use cases: `src/application`
- Backend domain policies: `src/domain`
- Backend Prisma client factory and infra adapters: `src/infrastructure`
- Backend Prisma schema/migrations/seeds: `prisma`
- Frontend app: `apps/frontend`
- Frontend API client and generated OpenAPI types: `apps/frontend/src/api`
- Shared API contract export: `packages/contracts/openapi.json`
- Backend unit tests: `test/unit`
- PostgreSQL integration tests: `test/integration`
- Frontend component/client tests: `apps/frontend/src/**/*.test.ts(x)`
- Frontend e2e tests: `apps/frontend/tests/e2e`

Legacy JS starter files still exist under `src/core`, `src/contexts`, `features` and `specs`; current npm scripts do not execute them. Prefer extending the TypeScript implementation.

## Commands

Run these before handing off changes when possible:

```bash
npm run db:generate
npm run api:generate
npm run typecheck
npm run lint
npm run format:check
npm run test
npm run test:e2e
```

Integration tests require a PostgreSQL database:

```bash
export TEST_DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE_TEST?schema=public
DATABASE_URL="$TEST_DATABASE_URL" npm run db:migrate
npm run test:integration
```

## Rules

- Do not put real credentials in the repository.
- Keep user-resource endpoints protected by both auth/RBAC and ownership checks.
- Admin APIs must remain read-only.
- Do not return `passwordHash`, refresh token hashes, cookies, or Authorization contents in DTOs/logs.
- Update `src/presentation/openapi/document.ts` when API behavior changes.
- Run `npm run api:generate` after OpenAPI changes so `packages/contracts/openapi.json` and frontend generated types stay in sync.
- Frontend access tokens must stay in memory only. Do not move them into localStorage/sessionStorage.
- MSW is allowed to simulate refresh-cookie state for tests, but production auth storage must remain cookie + memory-token based.
- Keep frontend admin APIs read-only in the UI unless the backend contract changes.
- Keep unit tests independent from PostgreSQL.
