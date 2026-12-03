# DailyExpenditure

A full-stack personal finance workspace for tracking everyday spending, understanding habits, and planning budgets.

## Current architecture (v2 migration branch)

- **Web:** React 19, TypeScript, Vite, Tailwind CSS 4, React Router 8
- **UI:** responsive design system, Lucide icons, Recharts, light/dark theme
- **Data fetching/forms:** TanStack Query, React Hook Form-ready validation with Zod
- **API:** Node.js 24, TypeScript, Express 5
- **Authentication:** Better Auth email/password, secure cookie sessions, bcrypt-compatible password verification
- **Database:** Neon PostgreSQL through Prisma 7 and the PostgreSQL driver adapter
- **Quality:** Vitest, Supertest-ready API test setup, GitHub Actions CI
- **Hosting target:** Vercel (web) + Render (API) + Neon (PostgreSQL)

## Features

- Email/password registration and sign-in with secure server-managed sessions
- Private expense records with create, search, filter, sort, edit, delete, and CSV export
- Dashboard totals, daily spending trend, and category breakdown
- Day/week/month/year analytics
- Category and overall budgets with configurable warning thresholds
- Recurring expenses with manual “Add now” action
- In-app notifications and rule-based spending insights
- Responsive layouts and persistent light/dark theme
- User ownership checks on every private API resource

## Repository layout

- `frontend/`: React + Vite application
- `backend/src/`: Express API, Better Auth, Prisma client, private API routes
- `backend/prisma/schema.prisma`: PostgreSQL schema
- `backend/scripts/migrate-mongo.ts`: optional legacy MongoDB-to-Neon importer
- `.github/workflows/ci.yml`: automated verification

## Local setup

Use Node.js 24.11+ and npm 10 (the setup scripts select npm 10 to run Prisma and bundler install hooks).

1. Create a Neon project and copy its pooled connection string into `backend/.env` as `DATABASE_URL`.
2. Add Neon’s direct connection string as `DIRECT_URL` for schema migration commands.
3. Generate a random Better Auth secret (at least 32 characters), then set `BETTER_AUTH_SECRET`.
4. Set `BETTER_AUTH_URL=http://localhost:5000` and `CORS_ORIGINS=http://localhost:5173`.
5. For a **fresh Neon database**, run `cd backend && npm install && npm run db:generate && npm run db:deploy && npm run dev`. This applies the checked-in initial migration; `db:migrate` is for creating new schema migrations during development.
6. In `frontend/`, set `VITE_API_URL=http://localhost:5000`, run `npm install`, and `npm run dev`.
7. Open `http://localhost:5173`.

Do not commit `.env` files or paste database credentials into chat.

## Fresh database (selected setup)

For this setup, start with an empty Neon database and do not run `npm run migrate:legacy`. Register a new account in the application after the initial schema migration has been applied. The existing MongoDB database is not required and is not changed.

## Optional legacy MongoDB migration

Only use this separate procedure if you later decide to import old MongoDB data. The importer copies legacy MongoDB users and expenses into Neon. It preserves user IDs and bcrypt password hashes, and creates Better Auth credential accounts so supported bcrypt hashes can be verified at login.

1. Back up your MongoDB database first.
2. Create the Neon schema with `cd backend && npm run db:deploy` after the Prisma migration has been generated and reviewed.
3. Set `LEGACY_MONGODB_URI`, `LEGACY_MONGODB_DATABASE`, and `DATABASE_URL` locally.
4. Run `npm run migrate:legacy` from `backend/`.
5. Verify user and expense counts, and test sign-in before retiring the old MongoDB database.

The importer is deliberately opt-in. No production database is contacted or modified by this repository change. Do not delete the old database until a backup and post-migration verification are complete.

## API surface

- Better Auth: `/api/auth/**`
- Session profile: `GET /api/me`
- Expenses: `GET/POST /api/expenses`, `GET/PATCH/DELETE /api/expenses/:id`
- Analytics: `/api/analytics/overview`, `/api/analytics/summary/:period`, `/api/analytics/categories`, `/api/analytics/total`
- Budgets: `GET/POST /api/budgets`, `PATCH/DELETE /api/budgets/:id`
- Recurring: `GET/POST /api/recurring`, `PATCH/DELETE /api/recurring/:id`, `POST /api/recurring/:id/run`
- Notifications: `GET /api/notifications`, `PATCH /api/notifications/:id/read`
- Insights: `POST /api/insights`
- Export: `GET /api/export/expenses.csv`

All endpoints except health and Better Auth’s public sign-in/sign-up/session endpoints require a valid Better Auth session.

## Security notes

- No fallback production secrets; startup fails if required configuration is missing.
- CORS uses an explicit allowlist and credentials.
- Better Auth validates trusted origins and uses HTTP-only cookies.
- Express Helmet headers, authentication rate limiting, request size limits, Zod validation, and user-scoped queries are enabled.
- Financial amounts use PostgreSQL Decimal columns.
- Keep Neon pooled and direct URLs private; use TLS-required Neon connection strings.

## Status

This branch contains the modernization implementation. The automated CI checks validate the schema migration against a clean PostgreSQL service, backend typecheck/tests/build, and frontend production build. For the selected fresh-Neon setup, apply the checked-in migration to your own Neon project with `npm run db:deploy`; no MongoDB import is required. Live database provisioning and deployment require the owner’s Neon and hosting credentials and are not performed automatically.
