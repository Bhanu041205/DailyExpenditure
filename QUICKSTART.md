# Quick start

1. Install Node.js 24.11+.
2. Create a Neon PostgreSQL database.
3. Copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL`, `DIRECT_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, and `CORS_ORIGINS`.
4. In `backend/`: `npm install && npm run db:generate && npm run db:deploy && npm run dev`.
5. In `frontend/`: create `.env` with `VITE_API_URL=http://localhost:5000`, then run `npm install && npm run dev`.
6. Visit http://localhost:5173 and create your account.

For a legacy MongoDB migration, follow the backup and import procedure in README.md before switching over.
