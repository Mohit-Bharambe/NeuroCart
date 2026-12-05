# NeuroCart Development Status

Last updated: 2026-12-05

## Repository state

- Repository: Mohit-Bharambe/NeuroCart
- Active development branch: feature/neurocart-upgrade
- Production branch: main (do not modify directly)
- The development branch was verified to be 178 commits ahead of main and 0 commits behind at the time of this update.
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

1. Complete CI verification for the latest contextual follow-up changes.
2. Add coverage for category-specific alternatives and multi-turn conversation history.
3. Expand AI catalog matching coverage for category and budget edge cases.
4. Continue end-to-end reliability checks for authentication, cart, checkout, and order history.
5. Keep production deployment separate until explicitly authorized.

## Contextual AI shopping follow-ups

Implemented on the development branch:

- The chatbot now sends IDs of the previous assistant recommendations with each follow-up request.
- The backend validates those IDs against the live catalog before using them.
- "Compare first two" returns the previous two verified products with a price comparison.
- "Show me cheaper ones" returns matching products priced below the previous recommendations and excludes products already shown.
- "Show me more expensive ones" returns matching products priced above the previous recommendations.
- "Show more options" and similar/alternative requests exclude previously shown products.
- Alternative results are ordered by price where applicable.
- Chatbot product responses now include a category derived from catalog keywords so the browser fallback can retain category context.
- The browser catalog fallback also supports higher-priced alternatives.

Regression coverage added for cheaper, more expensive, more options, and compare follow-ups.

Relevant commits:
- a39445d — backend contextual follow-up resolver
- 364a868 — pass previous recommendation IDs from API client
- bcdcb81 — preserve recommendation context in chatbot
- ff191df — add contextual follow-up integration tests
- 47751d8 — order price-based alternatives
- 637ebec — correct cheaper alternatives test expectations
- 14a4a0d — include category in chatbot product context

CI run 263 passed for commit 637ebec3f85f132b887c7df30817ab8f3ed3932e:
- Backend tests passed.
- Frontend production build passed.

A subsequent CI run for the category metadata adjustment is being verified.


## Phase 7 — multi-turn context and richer comparisons

- Follow-up intent detection is shared between context resolution and catalog follow-up handling.
- The backend walks conversation history backward to recover the most recent substantive product search, skipping earlier follow-up messages. This keeps chained requests such as "cheaper" followed by "more expensive" anchored to the original category.
- Product comparisons now include catalog price and customer rating (stars and rating count) for both verified products.
- Integration tests cover chained follow-ups and rating details in comparisons.
- Changes are limited to `feature/neurocart-upgrade`; no production branch, deployment, or environment changes.


## Phase 8 — matching correctness and test isolation

- Backend matching uses normalized exact tokens, plural normalization, and a phrase-match relevance bonus rather than substring matching, preventing false positives such as `ball` matching `ballet` and `men` matching `women`.
- Regression tests cover gender-token boundaries, exact socks/shirt matching, and budget enforcement.
- The chatbot now loads the complete product catalog; the former 80-product cap has been removed so later catalog entries remain discoverable.
- Follow-up handling supports comparing prior recommendations, cheaper and more expensive alternatives, the most expensive matching item, additional options, and color filtering (black, white, red, blue, green) within the previous recommendations.
- Greeting whitespace matching uses the correct whitespace regex.
- Integration tests use the in-memory sql.js database without writing `database.sqlite`; the SQLite persistence hook is disabled when `NODE_ENV=test`.
- Added a regression that places a matching product beyond the former 80-item cutoff and confirms it is returned.
- No category database column was introduced: the current product schema does not define one, so category browsing remains based on catalog keywords until a deliberate schema migration is designed.
- GitHub Actions run 47535805842 passed for code commit 7d732616e7c341bc10fe26cb8ea74c38fe5fd270: backend tests 13/13 passed and frontend production build passed (2,228 modules).
