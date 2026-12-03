# DailyExpenditure — current project overview

DailyExpenditure is being modernized on the `feature/neon-modern-stack` branch. The legacy `main` branch remains unchanged.

## Current architecture

- React 19.3 + TypeScript + Vite 8.4
- Tailwind CSS 4, responsive light/dark interface, Lucide icons and Recharts
- React Router 8, TanStack Query, React Hook Form/Zod dependencies
- Node.js 24 + Express 5 + TypeScript
- Better Auth email/password with secure cookie sessions and bcrypt hash verification
- Prisma 7 + Neon PostgreSQL
- Vitest tests and GitHub Actions CI

## Product functionality in the modernization branch

- Sign-up, sign-in, sign-out and authenticated profile lookup
- Expense create, search/filter, edit, delete and CSV export
- Dashboard totals, monthly comparisons, category breakdown and daily trend
- Day/week/month/year analytics
- Category or overall budgets, threshold notifications and insights
- Recurring expenses with a scheduler and manual run action
- Notification inbox and persistent light/dark theme
- User-scoped database access and server-side validation

## Important migration notes

The old app used MongoDB/Mongoose and JWT stored in localStorage. The new app uses Neon PostgreSQL and Better Auth cookie sessions. A one-time opt-in importer is provided at `backend/scripts/migrate-mongo.ts`. It imports existing MongoDB users, expenses and compatible bcrypt password hashes.

Back up MongoDB before migration. The importer must be run manually with owner-provided credentials. No live database has been migrated as part of this code change. Keep the original MongoDB database until post-import counts and sign-in have been checked.

## Run and deploy

See [README.md](README.md), [GETTING_STARTED.md](GETTING_STARTED.md), and [DEPLOYMENT.md](DEPLOYMENT.md). Do not commit secrets. Production deployment requires a Neon project, API/frontend hosting configuration, environment variables and a verified migration run.
