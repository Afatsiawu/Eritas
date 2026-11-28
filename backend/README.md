# Eritas backend

Express + TypeORM (PostgreSQL) API used by the Studio (passenger) and Callaids
(driver) apps.

## Environment

Copy `.env.example` to `.env` and fill in the values:

```bash
cp .env.example .env
```

| Variable | Description |
| --- | --- |
| `PORT` | Port the API listens on (default `3000`). |
| `DATABASE_URL` | PostgreSQL connection string. Required for auth, rides, queues and admin endpoints. |
| `DATABASE_SSL` | `false` disables SSL. SSL is enabled automatically for non-localhost URLs. |
| `JWT_SECRET` | Secret used to sign login tokens. Use a long random value in production. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth credentials. |
| `SPOTIFY_CLIENT_ID` / `SPOTIFY_CLIENT_SECRET` | Spotify credentials. |

### Getting `DATABASE_URL` from Supabase

1. Open the project in the Supabase dashboard.
2. Go to **Project Settings → Database → Connection string → URI**.
3. Copy the URI. For serverless/Render deployments use the **pooler** host
   (e.g. `aws-0-eu-west-1.pooler.supabase.com:6543`) and the
   `postgres.<project-ref>` username.
4. Paste it into the `DATABASE_URL` environment variable on your host
   (Render/Vercel) and redeploy.

> **Common error:** `(ENOTFOUND) tenant/user postgres.<project-ref> not found`
> means the project referenced by `DATABASE_URL` no longer exists (deleted or
> paused) or the pooler region/username is wrong. Restore/create the project and
> update `DATABASE_URL`.

## SQLite fallback (opt-in)

If you do not have a PostgreSQL/Supabase instance handy, run the API on SQLite:

```bash
DATABASE_FALLBACK=sqlite
# optional, defaults to ./eritas.sqlite
SQLITE_PATH=./eritas.sqlite
```

Start the API normally (`npm run dev`). The schema is created automatically and
the `/health` endpoint reports `"driver": "sqlite"`.

> SQLite is a single local file. Data is not shared between instances and is
> lost if the host filesystem is ephemeral (e.g. Render). Use it for local
> development or as a temporary fallback, not as production storage.

## Health check

`GET /health` reports whether the API can reach the database:

```json
{
  "status": "ok",
  "database": "connected",
  "error": null,
  "uptime": 12,
  "timestamp": "2026-11-28T17:00:00.000Z"
}
```

When the database is unreachable the endpoint returns HTTP `503` with the same
shape and the connection error in `error`.

## Scripts

```bash
npm run dev     # nodemon + ts-node
npm run build   # compile TypeScript to dist/
npm start       # run dist/index.js
```
