@echo off
echo Setting up DailyExpenditure v2...
npm install --global npm@10
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
  echo Install Node.js 24.11+ from https://nodejs.org
  exit /b 1
)
cd backend
call npm install --legacy-peer-deps
if not exist .env copy .env.example .env
call npm run db:generate
cd ..\frontend
call npm install --legacy-peer-deps
if not exist .env copy .env.example .env
cd ..
echo Dependencies installed. Configure backend\.env with Neon credentials.
echo Start backend: cd backend ^&^& npm run dev
echo Start frontend: cd frontend ^&^& npm run dev
