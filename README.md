# ShadowBase

Zero-Downtime Schema Migration Sandbox — Unified Frontend & Backend Workspace.

## Folder Structure

```text
ShadowBase/
├── backend/    # Spring Boot 4 / Java 21 REST API (port 8080)
└── frontend/   # React + Vite UI (port 5173)
```

## 1. Run Backend (`backend/`)

Configure PostgreSQL and encryption environment variables (see `backend/.env.example`):

```powershell
$env:DB_URL = "jdbc:postgresql://localhost:5432/shadowbase"
$env:DB_USERNAME = "postgres"
$env:DB_PASSWORD = "your_password"
$env:SHADOWBASE_ENCRYPTION_KEY = "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY="

cd backend
.\mvnw.cmd spring-boot:run
```

Backend runs at `http://localhost:8080`.

## 2. Run Frontend (`frontend/`)

`frontend/.env` is pre-configured to connect to `http://localhost:8080`:

```powershell
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`.
