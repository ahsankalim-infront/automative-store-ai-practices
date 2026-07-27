# Automotive Store — Express Backend

Node.js + Express API with the same business logic as the previous Next.js `/api` routes. Data layer uses **MySQL** (`mysql2`) — manage the database with **phpMyAdmin**.

## Quick start

```bash
cd backend
cp .env.example .env
# edit MySQL credentials in .env
npm install
npm run dev
```

API: `http://localhost:4000`  
Health: `http://localhost:4000/health`

From the project root you can also run:

```bash
npm run dev:backend
```

## MySQL + phpMyAdmin

1. Start MySQL (XAMPP / WAMP / MySQL service).
2. Open phpMyAdmin → create database `autozone_store` (or the name in `MYSQL_DATABASE`).
3. Import SQL files from `database/mysql/` (or `../database/mysql/`) in order (`001_…`, `002_…`, …).
4. Set in `backend/.env`:

```env
DATA_SOURCE=mysql
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=
MYSQL_DATABASE=autozone_store
```

## File uploads

- Admin media uploads go to **`backend/public/uploads/`**
- Manifest: `backend/data/uploads/manifest.json`
- Public URL shape stays `/uploads/<filename>` (Next.js rewrites `/uploads/*` → this API)
- Optional JSON data fallback uses `APP_ROOT=..` → parent `data/json`

## How Next.js talks to this API

- Browser calls Next `/api/*`
- Next catch-all route proxies to `BACKEND_URL/api/*`
- Server Components call the Express API via `BACKEND_URL` (see `src/lib/api/backend.ts`)

Keep `JWT_SECRET` identical in `backend/.env` and the Next `.env.local`.
