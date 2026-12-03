# Get started with DailyExpenditure v2

## Requirements

- Node.js 24.11 or newer
- npm
- A Neon PostgreSQL project

## Configure the backend

```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env` locally with the Neon pooled `DATABASE_URL`, direct `DIRECT_URL`, a random `BETTER_AUTH_SECRET` (32+ characters), and local origins.

```bash
npm run db:generate
npm run db:deploy
npm run dev
```

## Configure the frontend

In another terminal:

```bash
cd frontend
npm install
```

Create `frontend/.env` containing:

```env
VITE_API_URL=http://localhost:5000
```

Then run:

```bash
npm run dev
```

Open http://localhost:5173.

## What is included?

- Better Auth sign-up/sign-in and secure sessions
- Expense create, view, search, filter, edit, delete and CSV export
- Spending dashboard and analytics
- Category and overall budgets
- Recurring payments and automatic due-date processing
- Notifications and spending insights
- Light/dark theme

For MongoDB import and deployment, see README.md and DEPLOYMENT.md.
