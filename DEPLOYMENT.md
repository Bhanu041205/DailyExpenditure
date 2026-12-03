# Deployment — DailyExpenditure v2

## Services

- **Neon:** PostgreSQL database
- **Render:** Express API
- **Vercel:** React/Vite frontend

A same-site custom domain setup is recommended for the browser session cookie, for example `app.example.com` and `api.example.com`.

## 1. Neon

1. Create a Neon project and database.
2. Copy the pooled connection string to the API's `DATABASE_URL`.
3. Copy the direct connection string to `DIRECT_URL` for migrations.
4. Keep both strings private and require SSL.

## 2. Apply database migrations

From `backend/`, with both database URLs configured:

```bash
npm install
npm run db:generate
npm run db:deploy
```

For a new migration in development, use `npm run db:migrate -- --name describe-change`, review the generated SQL, and commit it.

## 3. Render API

Create a Node web service from the repository with root directory `backend`.

- Build command: `npm install && npm run db:generate && npm run build`
- Start command: `npm start`
- Health check path: `/api/health`

Set these environment variables in Render:

- `NODE_ENV=production`
- `PORT=10000` (or Render's assigned port)
- `DATABASE_URL` (Neon pooled URL)
- `DIRECT_URL` (Neon direct URL; needed for migration/build commands)
- `BETTER_AUTH_SECRET` (random secret, at least 32 characters)
- `BETTER_AUTH_URL=https://api.example.com`
- `CORS_ORIGINS=https://app.example.com`
- `TRUST_PROXY=true`

Run `npm run db:deploy` as a one-off release/migration command before routing traffic to a new release.

## 4. Vercel frontend

Import the repository and set the project root directory to `frontend`.

- Build command: `npm run build`
- Output directory: `dist`
- Environment variable: `VITE_API_URL=https://api.example.com`

The API origin must be in Better Auth's trusted origins and Express CORS allowlist.

## 5. Legacy MongoDB import (optional)

Back up the old MongoDB database first. Follow the one-time process in README.md. Verify account and expense counts, and test a legacy user's login before switching traffic. Do not delete MongoDB until the migration has been independently verified.

## 6. Production checklist

- [ ] Neon pooled and direct URLs are configured as secrets
- [ ] Migration SQL has been reviewed and applied
- [ ] Better Auth secret is random and private
- [ ] API URL and allowed frontend origin match
- [ ] Frontend and API use HTTPS
- [ ] Same-site custom domains are configured for cookie reliability
- [ ] API health endpoint is healthy
- [ ] Sign-up, sign-in, sign-out and session persistence work
- [ ] A test user can create, edit, delete, export and view only their own records
- [ ] Budget warnings and recurring schedule are verified
- [ ] Database backup and recovery plan is configured

No paid resources are provisioned by this repository. Confirm current provider pricing and free-tier limits before creating billable services.
