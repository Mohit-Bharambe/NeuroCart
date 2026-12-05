# NeuroCart Development Status

Last updated: 2026-12-05

## Repository state

- Repository: Mohit-Bharambe/NeuroCart
- Active development branch: feature/neurocart-upgrade
- Production branch: main (do not modify directly)
- The development branch was verified to be 154 commits ahead of main and 0 commits behind at the time of this update.
- Production deployment, production environment changes, PR merge, and database changes remain unauthorized.

## Implemented application areas

The current development branch contains:

- React/Vite storefront with product catalog, search, filters, product details, cart, checkout, and order history.
- Express backend with Sequelize data models and REST APIs.
- Authentication and user-owned cart/order flows.
- Simulated checkout/payment only; no real payment gateway.
- AI shopping endpoint with optional OpenAI-compatible provider integration.
- Catalog-grounded product ID validation, budget filtering, and provider-outage fallback.
- Browser-side catalog fallback when the hosted backend does not expose the AI route.
- AI chat history and contextual follow-up handling in the frontend fallback.
- Deployment documentation for Vercel, Render, and PostgreSQL.
- GitHub Actions workflow for backend tests and frontend production build.

## Recent AI matching improvement

### Problem

The frontend fallback used exact normalized tokens to prevent unrelated catalog results, but the backend deterministic fallback used substring matching. This meant the backend could still match a query such as Ball against Ballet.

### Changes

- Updated ecommerce-backend/routes/ai.js to normalize singular/plural tokens and compare exact product-name and keyword tokens.
- Preserved relevance weighting: exact product-name tokens score higher than keyword tokens.
- Kept explicit budget filtering and cheaper-result sorting.
- Corrected greeting whitespace matching in the backend route.
- Added integration regression cases for:
  - Ball must not match Ballet Flat.
  - Show me socks should return the socks catalog item rather than unrelated products.
  - Show me shirts should match a product whose catalog token is shirt.

### Commits

- 40fc66e — fix(ai): correct regex escaping in catalog matcher
- 88319be — test(ai): cover exact product token matching

The first matcher commit was superseded by the regex-escaping correction. The effective implementation is in 40fc66e.

## Verification status

- Source files and branch contents inspected through GitHub.
- GitHub Actions run 47528951774 (run 248) completed successfully for commit b5c8c59234abefcf6bf8a06cf938d412b25a62b9.
- Backend tests passed.
- Frontend production build passed.
- The run includes the new backend AI matching regression tests.
- The Vercel status check was still pending at the time of verification; it is not proof of a successful production deployment.
- No production deployment was performed.

## Deployment blockers / safeguards

Before any approved production release:

1. Confirm Render PostgreSQL is provisioned and reachable.
2. Verify Render backend environment variables: DATABASE_URL, JWT_SECRET, and CLIENT_ORIGIN.
3. Verify Vercel VITE_API_BASE_URL.
4. Run CI and deployment smoke tests.
5. Confirm the intended deployment branch and review the release diff.
6. Obtain explicit owner approval before changing production settings, merging, or deploying.

## Next priorities

1. Verify CI for the latest AI matcher regression tests.
2. Review and test backend contextual follow-up behavior against the frontend fallback behavior.
3. Add coverage for additional false-positive product matching and budget edge cases.
4. Continue end-to-end reliability checks for authentication, cart, checkout, and order history.
5. Keep production deployment separate until explicitly authorized.
