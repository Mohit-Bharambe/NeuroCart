# NeuroCart backend

Express API for the [NeuroCart storefront](../README.md). It provides product catalog, authentication, cart, checkout/order history and AI shopping-assistant endpoints.

## Requirements

- Node.js 20 or newer
- npm

## Local setup

From the repository root:

```bash
npm run install-all
```

Create `ecommerce-backend/.env` from `.env.example`. For local development, set:

```dotenv
NODE_ENV=development
PORT=3000
JWT_SECRET=use-a-long-random-local-secret
CLIENT_ORIGIN=http://localhost:5173
```

When running in development without `DATABASE_URL`, the backend uses its local SQLite configuration. For production, configure PostgreSQL and all required secrets as described in [the deployment guide](../docs/DEPLOYMENT.md).

Start the API from the repository root:

```bash
npm run dev:backend
```

Or from this directory:

```bash
npm install
npm run dev
```

The API listens on port 3000 by default. Check its health at [http://localhost:3000/health](http://localhost:3000/health). The root path is not a website page; use the API routes.

## Tests

Run the backend test suite:

```bash
npm test
```

Or from the repository root:

```bash
npm test --prefix ecommerce-backend
```

## Environment variables

See [`.env.example`](.env.example) for the complete template.

| Variable | Purpose |
|---|---|
| `PORT` | HTTP port; defaults to 3000 |
| `NODE_ENV` | Set to `production` on the hosting provider |
| `DATABASE_URL` | Managed database connection URL; required in production |
| `DB_TYPE` | Set to `postgres` for production PostgreSQL |
| `JWT_SECRET` | Secret used to sign authentication tokens; required in production |
| `CLIENT_ORIGIN` | Allowed frontend origin for CORS; required in production |
| `AI_API_KEY`, `AI_MODEL` | Optional external AI provider credentials |
| `AI_API_BASE_URL` | Optional OpenAI-compatible API root |
| `AI_TIMEOUT_MS` | Optional AI request timeout in milliseconds |

Never commit real credentials. For AI provider behavior and request format, see [AI chat documentation](documentation/AI_CHAT.md).

## Deployment

The backend is intended to run as a Render web service with a managed PostgreSQL database. Follow [the deployment guide](../docs/DEPLOYMENT.md) and complete its smoke-test checklist before promoting a release.

Checkout currently uses simulated payment only; no live payment gateway is connected.
