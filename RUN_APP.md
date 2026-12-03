# Run DailyExpenditure locally

## Backend

```bash
cd backend
npm install
copy .env.example .env
```

Set your Neon pooled/direct connection strings and a random Better Auth secret in `backend/.env`. Then:

```bash
npm run db:generate
npm run db:deploy
npm run dev
```

## Frontend

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000
```

Start Vite:

```bash
npm run dev
```

Open http://localhost:5173. The API health endpoint is http://localhost:5000/api/health.

## Docker

Copy and configure `backend/.env` first. Build the frontend with `VITE_API_URL` set to the reachable API origin, then run:

```bash
docker compose up --build
```

The application no longer runs a MongoDB container. PostgreSQL is provided by Neon.
