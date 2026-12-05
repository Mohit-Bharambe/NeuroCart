# NeuroCart deployment guide

This document describes the intended split deployment:

- **Frontend:** Vercel, project root `ecommerce-frontend`
- **Backend:** Render Web Service, root directory `ecommerce-backend`
- **Database:** Render PostgreSQL (or another supported managed PostgreSQL service)

The feature branch must not be promoted to production until the database, secrets, CORS origin and smoke tests are ready. Do not put secret values in Git.

## 1. Backend on Render

Create or configure a Node web service for the backend directory.

| Setting | Value |
|---|---|
| Root directory | `ecommerce-backend` |
| Runtime | Node |
| Build command | `npm ci` |
| Start command | `npm start` |
| Health check path | `/health` |

Configure these environment variables in the Render service:

| Variable | Required | Value |
|---|---|---|
| `NODE_ENV` | Yes | `production` |
| `PORT` | Platform-provided | Render injects this automatically |
| `DB_TYPE` | Yes | `postgres` |
| `DATABASE_URL` | Yes | Managed PostgreSQL connection URL; use the provider's private/internal URL when services share a private network |
| `JWT_SECRET` | Yes | Long, random secret; never commit it |
| `CLIENT_ORIGIN` | Yes | Exact deployed frontend origin, e.g. `https://your-project.vercel.app` |
| `AI_API_KEY` | No | Optional key for an OpenAI-compatible provider |
| `AI_MODEL` | No | Model name matching the configured provider |
| `AI_API_BASE_URL` | No | Optional provider base URL; defaults to the OpenAI-compatible endpoint |
| `AI_TIMEOUT_MS` | No | Optional timeout in milliseconds; default is `20000` |

Use the actual Vercel production origin in `CLIENT_ORIGIN`; add comma-separated origins only when each is intentionally allowed. Do not use a wildcard for production CORS.

The backend requires `DATABASE_URL`, `JWT_SECRET` and `CLIENT_ORIGIN` in production. The `/health` endpoint checks database connectivity and returns HTTP 503 when the database is unavailable.

## 2. Frontend on Vercel

Configure the Vercel project:

| Setting | Value |
|---|---|
| Root directory | `ecommerce-frontend` |
| Framework preset | Vite |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output directory | `dist` |

Set this Vercel environment variable for the intended deployment environment:

```text
VITE_API_BASE_URL=https://<your-render-backend-host>
```

Use the actual Render service hostname, without a trailing slash. Vite variables are embedded at build time, so trigger a new frontend build after changing this value.

## 3. Database and first startup

1. Provision a managed PostgreSQL database.
2. Add its connection URL and required backend environment variables to Render.
3. Confirm the service starts and `/health` reports `{"status":"ok","database":"connected"}`.
4. Review the database schema and initialization behavior before using any existing production data. The application currently uses Sequelize synchronization at startup; treat schema changes carefully and take a backup before upgrades.
5. Verify catalog and delivery-option seed behavior on a fresh database. Do not assume demo seed records are production business data.

Never point a test deployment at the live production database.

## 4. Release smoke-test checklist

After a deployment is explicitly approved, verify:

- [ ] Frontend loads over HTTPS without console errors.
- [ ] `/health` returns HTTP 200 and database connected.
- [ ] Product catalog and product images load.
- [ ] Registration, login, logout and session restoration work.
- [ ] Guest cart and signed-in cart behave correctly.
- [ ] Cart quantity limits and cart ownership are enforced.
- [ ] Payment summary and coupon calculation match the order total.
- [ ] Test checkout creates one order and clears the user's cart.
- [ ] Order history is visible only to the owning account.
- [ ] AI chat works with provider credentials and falls back when unavailable.
- [ ] Mobile navigation, shop filters, product detail and checkout are usable.
- [ ] CORS allows the intended frontend origin and rejects unrelated origins.

Use test accounts and clearly identified test orders. Since payment is simulated, do not describe checkout as a live payment integration.

## 5. Current deployment safety notes

- The GitHub feature branch and draft pull request are development artifacts; merging and production deployment are separate approvals.
- The currently configured Render service has historically been set to deploy `main`. Confirm the selected branch and service settings before any deployment.
- Do not change the production branch, production environment variables, or database without explicit approval.
- Keep real secrets in the hosting provider's environment settings, not in `.env.example`, commits, screenshots or issue comments.
