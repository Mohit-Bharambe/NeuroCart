# NeuroCart

**AI-assisted e-commerce demo** built with React, Vite, Tailwind CSS, Node.js, Express and Sequelize.

- Live frontend: https://neurocart-app.vercel.app/
- Backend API: https://neurocart-backend.onrender.com
- Deployment guide: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
- AI chat architecture: [ecommerce-backend/documentation/AI_CHAT.md](ecommerce-backend/documentation/AI_CHAT.md)

NeuroCart demonstrates a complete shopping journey with a catalog, product search and filters, accounts, cart synchronization, checkout, order history and a catalog-grounded AI shopping assistant. Checkout uses **simulated payment only**; no real payment gateway is connected.

## Features

- Responsive storefront, category browsing, product details and sorting
- Registration, login and authenticated session restoration
- Guest and signed-in carts, server-side cart ownership and quantity limits
- Checkout with shipping details, `NEURO20` coupon support and server-calculated totals
- Simulated order placement and order history
- AI shopping assistant with catalog validation, budget filtering and deterministic fallback
- Persistent chat history in the browser
- CI checks for backend tests and frontend production build

## Technology

| Area | Stack |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS, Framer Motion, Axios |
| Backend | Node.js, Express |
| Data layer | Sequelize |
| Production database | PostgreSQL (managed database recommended) |
| Local/test database | SQLite adapter |
| AI integration | Optional OpenAI-compatible chat-completions provider |
| Hosting | Vercel frontend + Render backend |

## Run locally

Prerequisites: Node.js 20 and npm.

1. Clone the repository:
   ```bash
   git clone https://github.com/Mohit-Bharambe/NeuroCart.git
   cd NeuroCart
   ```
2. Install dependencies:
   ```bash
   npm run install-all
   ```
3. Copy `ecommerce-backend/.env.example` to `ecommerce-backend/.env`. For local development, set a private `JWT_SECRET`; the backend's development database defaults to SQLite when no production database URL is configured.
4. Start frontend and backend in separate terminals:
   ```bash
   npm run dev:backend
   npm run dev:frontend
   ```
5. Open http://localhost:5173. The Vite frontend uses the API base URL from `VITE_API_BASE_URL`; if unset, it currently points to the hosted backend. Set it to `http://localhost:3000` in `ecommerce-frontend/.env` for local full-stack development.

Backend health check: http://localhost:3000/health

## Tests and production build

Run backend tests:
```bash
npm test --prefix ecommerce-backend
```

Build the frontend:
```bash
npm run build --prefix ecommerce-frontend
```

The GitHub Actions workflow runs backend tests and the frontend build on pushes to `main` and `feature/neurocart-upgrade`, and on pull requests targeting `main`.

## Deployment

The intended hosting layout is a Vercel frontend and a Render backend connected to PostgreSQL. Follow [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for service settings, required environment variables, smoke tests and release checks. Do not deploy a branch to production until its database and environment variables are configured and the release checklist is complete.

## Demo limitations

- Payments are simulated; no card details or real transactions are processed.
- The AI provider is optional. Without provider credentials, the assistant uses catalog-based fallback recommendations.
- Product, customer and order data are demo data unless you configure and operate your own production database.

## License

See the repository's license file.
