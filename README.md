# Vocabulary Platform

Monorepo многоязычной платформы пополнения словарного запаса.

- Backend: TypeScript, Express, PostgreSQL, Prisma, JWT auth, refresh cookie, RBAC, workspaces, vocabulary, catalog, training sessions, Flashcards/Memory/Quiz/Matching, интервальные повторения, статистика и read-only admin API.
- Frontend: React, Vite, TypeScript, React Router, TanStack Query, Tailwind CSS, MSW для локального mock-режима и Playwright e2e.
- Contracts: backend OpenAPI экспортируется в `packages/contracts/openapi.json`, frontend типы генерируются в `apps/frontend/src/api/generated/schema.d.ts`.

## Quick Start

Full stack с реальной PostgreSQL:

```bash
npm ci
cp .env.example .env
# отредактируйте DATABASE_URL и JWT secrets
npm run db:generate
npm run db:migrate
npm run db:seed
npm run seed:admin
npm run dev
```

API: `http://localhost:3000/api/v1`  
Swagger UI: `http://localhost:3000/docs`  
OpenAPI JSON: `http://localhost:3000/openapi.json`  
Frontend: `http://127.0.0.1:5173`

Frontend без PostgreSQL, с MSW mock API:

```bash
npm ci
VITE_ENABLE_MSW=true npm --workspace apps/frontend run dev
```

Demo login: `demo@example.com` / `StrongPass123!`  
Admin mock login: `admin@example.com` / `StrongPass123!`

## Assumptions

- "МЛО" трактуется как email.
- Регистрация использует `fullName`, `email`, `password`; email уникален через `normalizedEmail`.
- Refresh token хранится в HttpOnly `SameSite=Lax` cookie, в БД хранится только SHA-256 hash токена.
- Production не использует in-memory repositories. Unit-тесты используют только чистые domain/application функции.
- Для scheduler используется детерминированный FSRS-compatible набор полей (`difficulty`, `stability`, `scheduledDays`, `reps`, `lapses`) без внешнего сервиса.

## Commands

```bash
npm run dev             # backend + frontend
npm run dev:api         # backend only
npm run dev:web         # frontend only
npm run build           # backend + frontend
npm run api:generate    # export OpenAPI and regenerate frontend types
npm start
npm run lint
npm run format:check
npm run typecheck
npm run test
npm run test:e2e
TEST_DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DB_TEST?schema=public npm run test:integration
npm run db:generate
npm run db:migrate
npm run db:seed
npm run seed:admin
npm run catalog:import -- --file examples/catalog-import.csv --dry-run
```

## Railway Deployment

Deploy the repository as one Railway web service plus one PostgreSQL service. The Express app
serves both `/api/v1` and the production frontend build, keeping authentication same-origin.

Use these service commands:

```text
Build: npm run db:generate && npm run build
Pre-deploy: npm run db:migrate
Start: npm start
Healthcheck: /health/ready
```

Required production variables:

```text
NODE_ENV=production
DATABASE_URL=${{Postgres.DATABASE_URL}}
JWT_ACCESS_SECRET=<at least 32 random characters>
JWT_REFRESH_SECRET=<at least 32 different random characters>
OTP_PEPPER=<at least 32 random characters>
CORS_ORIGINS=https://${{RAILWAY_PUBLIC_DOMAIN}}
COOKIE_SECURE=true
EMAIL_PROVIDER=resend
RESEND_API_KEY=<Resend API key>
EMAIL_FROM_ADDRESS=<verified sender address>
```

Railway injects `PORT`; do not set a fixed production port. Run `npm run db:seed` and
`npm run seed:admin` manually only when initial catalog/admin data is desired.

Integration tests expect an already migrated test database:

```bash
export TEST_DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE_TEST?schema=public
DATABASE_URL="$TEST_DATABASE_URL" npm run db:migrate
npm run test:integration
```

## Environment

See [.env.example](./.env.example). Important variables:

- `DATABASE_URL`: PostgreSQL connection string for the app.
- `TEST_DATABASE_URL`: PostgreSQL connection string for integration tests only.
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`: at least 32 characters; placeholders are rejected in production.
- `CORS_ORIGINS`: comma-separated allowlist. `*` is rejected because credentials are enabled.
- `COOKIE_SECURE`: set `true` behind HTTPS.
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_FULL_NAME`: used by `npm run seed:admin`.
- `EMAIL_PROVIDER`: `resend` or `sendgrid` (HTTPS, recommended on Railway), or `gmail`.
- `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS`, `EMAIL_FROM_NAME`: Resend HTTPS sender for registration verification emails.
- `SENDGRID_API_KEY`, `EMAIL_FROM_ADDRESS`, `EMAIL_FROM_NAME`: SendGrid HTTPS sender. Single Sender Verification can be used without owning a domain.
- `GMAIL_USER`, `GMAIL_APP_PASSWORD`: optional Gmail SMTP sender for hosts that allow SMTP.
- `OTP_PEPPER`: strong secret used to HMAC OTPs before storage.
- `REGISTRATION_EMAIL_VERIFICATION`: set `false` only for temporary direct registration without email verification.
- `OTP_TTL_SECONDS`, `OTP_RESEND_COOLDOWN_SECONDS`, `OTP_MAX_ATTEMPTS`: registration OTP behavior.

To enable registration emails on Railway:

```bash
EMAIL_PROVIDER=resend
RESEND_API_KEY=re_...
EMAIL_FROM_ADDRESS=verify@example.com
EMAIL_FROM_NAME=Vocabulary Platform
```

Railway disables SMTP below the Pro plan, so its recommended setup uses Resend's HTTPS API.
The sender address must be authorized in Resend. Gmail remains available for other hosts:

Without a domain, verify one email address with SendGrid Single Sender Verification and use:

```bash
EMAIL_PROVIDER=sendgrid
SENDGRID_API_KEY=SG....
EMAIL_FROM_ADDRESS=verified-sender@gmail.com
EMAIL_FROM_NAME=Vocabulary Platform
```

```bash
# 1. Enable Google two-step verification on the sender account.
# 2. Create a Gmail App Password in Google Account -> Security -> App passwords.
# 3. Fill only these mail/OTP values in the real .env:
GMAIL_USER=sender@example.com
GMAIL_APP_PASSWORD=app-password-placeholder
EMAIL_FROM_NAME=Vocabulary Platform
OTP_PEPPER=replace-with-at-least-32-random-characters

npm run db:migrate
npm run dev
```

Never use or commit an ordinary Gmail password. In multi-instance production, replace the in-memory registration send limiter with a shared store such as Redis so limits apply across all API instances.

Frontend env lives in [apps/frontend/.env.example](./apps/frontend/.env.example):

- `VITE_API_BASE_URL`: API base URL, defaults to `http://localhost:3000/api/v1`.
- `VITE_ENABLE_MSW`: set `true` to serve the app against MSW mocks.

## Architecture

```text
apps/
  frontend/          React/Vite app: routes, layouts, features, api client, tests
packages/
  contracts/         exported OpenAPI contract consumed by frontend tooling
src/
  domain/            pure domain policies: random provider, review scheduler
  application/       use cases: auth, RBAC, workspaces, vocabulary, training, games, stats, admin
  infrastructure/    Prisma, JWT, password hashing, logging
  presentation/      Express routes, middleware, OpenAPI, response envelopes
  shared/            errors, normalization, pagination, time helpers
prisma/
  schema.prisma
  migrations/
  seed.ts
  seed-admin.ts
scripts/
  catalog-import.ts
  export-openapi.ts
```

Controllers stay thin: HTTP validation and response formatting are in `presentation`, ownership/business decisions are in `application`, persistence is through Prisma.

Frontend keeps access tokens in memory only. The refresh token remains an HttpOnly cookie owned by the backend. MSW has a separate test-only session shim so Playwright can exercise reload/deep-link auth flows without changing production storage behavior.

## Frontend Surface

Implemented routes:

- `/login`, `/register`
- `/workspaces`, `/workspaces/new`
- `/w/:workspaceId/dashboard`
- `/w/:workspaceId/words`
- `/w/:workspaceId/catalog`
- `/w/:workspaceId/train`
- `/w/:workspaceId/train/:sessionId`
- `/w/:workspaceId/train/:sessionId/flashcards`
- `/w/:workspaceId/train/:sessionId/memory`
- `/w/:workspaceId/train/:sessionId/quiz`
- `/w/:workspaceId/train/:sessionId/matching`
- `/w/:workspaceId/reviews`
- `/w/:workspaceId/statistics`
- `/admin/users`, `/admin/users/:userId`

Route modules are lazy-loaded. API calls are centralized under `apps/frontend/src/api/client`, using Axios interceptors for single-flight refresh and TanStack Query hooks for server state.

## Frontend Checks

```bash
npm run api:generate
npm run typecheck:web
npm run lint:web
npm run test:web
npm run build:web
npm run test:e2e
```

Playwright starts the frontend with `VITE_ENABLE_MSW=true`, so e2e does not require PostgreSQL.

## Data Model

```mermaid
erDiagram
  users ||--o{ workspaces : owns
  users ||--o{ refresh_sessions : has
  users ||--o{ user_roles : has
  roles ||--o{ user_roles : assigned
  roles ||--o{ role_permissions : grants
  permissions ||--o{ role_permissions : included
  languages ||--o{ workspaces : learning_base
  workspaces ||--o{ vocabulary_entries : user_words
  topics ||--o{ vocabulary_entries : groups
  vocabulary_entries ||--o{ user_word_progress : progress
  vocabulary_entries ||--o{ review_attempts : reviews
  workspaces ||--o{ training_sessions : has
  training_sessions ||--o{ training_session_items : freezes
  training_sessions ||--o{ game_rounds : starts
  game_rounds ||--o{ game_attempts : records
  users ||--o{ audit_logs : actor
```

Key isolation rule: every nested user endpoint checks `userId + workspaceId`, and every `wordId`, `sessionId` and `roundId` is rechecked against the current user/workspace.

## Catalog Import

CSV headers:

```text
learningLanguageCode,baseLanguageCode,topicCode,term,targetDefinition,baseMeaning,exampleTarget,exampleBase,partOfSpeech,pronunciation,notes,metadata
```

JSON format: an array of objects with the same field names. `metadata` is arbitrary JSON and is useful for language-specific data such as Chinese pinyin.

Examples:

- [examples/catalog-import.csv](./examples/catalog-import.csv)
- [examples/catalog-import.json](./examples/catalog-import.json)

Commands:

```bash
npm run catalog:import -- --file examples/catalog-import.csv --dry-run
npm run catalog:import -- --file examples/catalog-import.json
```

Import validates each row, reports row numbers, and upserts global words by `scope + learningLanguageCode + baseLanguageCode + normalizedTerm`.

## Main API Flow

```bash
BASE=http://localhost:3000

curl -s -X POST "$BASE/api/v1/auth/register" \
  -H 'content-type: application/json' \
  -d '{"name":"Demo User","email":"demo@example.com","password":"StrongPass123!"}'

curl -s -X POST "$BASE/api/v1/auth/register/verify" \
  -H 'content-type: application/json' \
  -d '{"email":"demo@example.com","code":"123456"}'

curl -s -X POST "$BASE/api/v1/auth/register/resend-otp" \
  -H 'content-type: application/json' \
  -d '{"email":"demo@example.com"}'

`/auth/register` accepts `name`; `fullName` remains accepted as a legacy alias for the existing frontend/client code.

ACCESS_TOKEN=...

curl -s "$BASE/api/v1/languages" -H "authorization: Bearer $ACCESS_TOKEN"

curl -s -X POST "$BASE/api/v1/workspaces" \
  -H "authorization: Bearer $ACCESS_TOKEN" -H 'content-type: application/json' \
  -d '{"learningLanguageCode":"en","baseLanguageCode":"ru","name":"English -> Russian"}'

WORKSPACE_ID=...

curl -s -X POST "$BASE/api/v1/workspaces/$WORKSPACE_ID/words" \
  -H "authorization: Bearer $ACCESS_TOKEN" -H 'content-type: application/json' \
  -d '{"term":"reliable","targetDefinition":"able to be trusted","baseMeaning":"надёжный"}'

curl -s -X POST "$BASE/api/v1/workspaces/$WORKSPACE_ID/training-sessions" \
  -H "authorization: Bearer $ACCESS_TOKEN" -H 'content-type: application/json' \
  -d '{"count":10,"source":"MIXED","topicIds":[]}'
```

All successful responses use:

```json
{ "data": {}, "meta": {} }
```

Errors use stable codes:

```json
{
  "error": {
    "code": "WORKSPACE_NOT_FOUND",
    "message": "Workspace not found",
    "details": {},
    "requestId": "uuid"
  }
}
```

## Admin

`npm run seed:admin` creates or updates an admin user from env. Admin endpoints are read-only:

- `GET /api/v1/admin/users`
- `GET /api/v1/admin/users/:userId`
- `GET /api/v1/admin/users/:userId/workspaces`
- `GET /api/v1/admin/users/:userId/workspaces/:workspaceId/words`

Admin responses never include password hashes or refresh session data. Reads of specific users/workspaces/words are written to `audit_logs`.

## Maintenance

Pending registration records are retained for short-term audit/debugging but are never usable after expiry, lockout, superseding, or consumption. If cleanup is needed before a scheduled job exists, run:

```sql
DELETE FROM pending_registrations
WHERE "status" <> 'PENDING'
   OR "expiresAt" < now() - interval '7 days';
```
