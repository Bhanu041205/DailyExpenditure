#!/usr/bin/env bash
set -e
npm install --global npm@10
node -e 'const v=process.versions.node.split(".").map(Number); if(v[0]<24 || (v[0]===24 && v[1]<11)) process.exit(1)' || { echo "Install Node.js 24.11+ first."; exit 1; }
(cd backend && npm install --legacy-peer-deps && { [ -f .env ] || cp .env.example .env; })
(cd frontend && npm install --legacy-peer-deps && { [ -f .env ] || cp .env.example .env; })
echo "Dependencies installed. Configure backend/.env with Neon URLs and BETTER_AUTH_SECRET."
echo "Start backend: cd backend && npm run db:generate && npm run db:deploy && npm run dev"
echo "Start frontend: cd frontend && npm run dev"
