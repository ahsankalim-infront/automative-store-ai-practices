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

## Production build (cPanel)

```bash
cd backend
npm install
npm run build
npm start
```

- `npm run build` compiles TypeScript → `dist/`
- `npm start` runs `node dist/index.js` (no `tsx` needed on the server)

### cPanel Node.js app settings

| Setting | Value |
|--------|--------|
| Application root | `backend` (folder you upload) |
| Application startup file | `dist/index.js` |
| Application URL / port | match your `PORT` in `.env` |

**Upload checklist**

1. Run `npm run build` locally (or on the server after `npm install`).
2. Upload the `backend` folder including `dist/`, `package.json`, `package-lock.json`, `.env`, `public/`, and `data/`.
3. On the server: `npm install --omit=dev` (production deps only).
4. Set startup file to `dist/index.js` and restart the app.
5. Ensure MySQL credentials in `.env` match phpMyAdmin.

### Catalog APIs return empty / error (products, categories, brands)

Check `GET /health` — it reports `dataSource`, `mysqlOk`, `appRoot`, and `jsonDataDir`.

**If `DATA_SOURCE=mysql` (recommended on cPanel)**

1. Import SQL from `database/mysql/` into phpMyAdmin (same DB name as `MYSQL_DATABASE`).
2. Set `.env` MySQL values to match cPanel → MySQL Databases (user often looks like `cpaneluser_dbname`).
3. `MYSQL_HOST` is usually `localhost` on cPanel.
4. Restart the Node app after editing `.env`.

**If `DATA_SOURCE=json`**

1. Upload the monorepo `data/json/` folder (products.json, categories.json, brands.json, …).
2. Set `APP_ROOT` to the folder that **contains** `data/json` (absolute path), e.g. `/home/USER/backend` if you copied `data` into the backend folder.

Optional env overrides on the server:

```env
BACKEND_ROOT=/home/USER/backend
APP_ROOT=/home/USER/backend
PORT=4000
DATA_SOURCE=mysql
MYSQL_HOST=localhost
MYSQL_USER=cpaneluser_dbuser
MYSQL_PASSWORD=your_password
MYSQL_DATABASE=cpaneluser_dbname
```

If you only deploy the backend folder (not the whole monorepo), set `APP_ROOT` to that same backend path (or wherever your shared `data/` lives).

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
