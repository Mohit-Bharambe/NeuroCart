# NeuroCart Development Status

Last updated: 2026-12-11

## Repository state

- Repository: Mohit-Bharambe/NeuroCart
- Active development branch: feature/neurocart-upgrade
- Production branch: main (do not modify directly)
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

## End-to-End Browser Testing and UX Validation

- Completed local end-to-end browser checks on `feature/neurocart-upgrade` using installed Microsoft Edge and its DevTools protocol. Playwright is not part of the current project setup; no browser-testing dependency was added.
- Exercised registration, login/logout, invalid credentials, protected orders, catalog browsing/search/category filters, product details, cart quantity/removal, wishlist add/remove, checkout validation, simulated success/failure, order history/details, and AI recommendations/follow-ups/fallback.
- Checked desktop, tablet, and mobile viewports for horizontal overflow and mobile navigation. The chatbot launcher and panel are hidden on checkout after a mobile screenshot showed the launcher overlapping simulated-payment controls.
- Fixed substring false positives in storefront search by using the shared token-aware catalog matcher. `Ball` no longer finds Ballet, `Men` excludes women's items, and singular/plural sock searches work.
- Removed the unconditional production API URL override from frontend startup. Local Vite runs can now honor `VITE_API_BASE_URL` from the local environment.
- Backend suite: 42 passed, 0 failed. Frontend production build passed. ESLint passed with 0 errors and 2 Fast Refresh warnings.
- Browser checks passed against a backend started with `NODE_ENV=test`, using its in-memory SQL.js database. The on-disk development database hash was unchanged.
- Screenshots are in [`artifacts/browser-audit`](../artifacts/browser-audit/).
- Nothing was committed, pushed, merged, or deployed.

## Follow-up

- A browser run before the local API override was fixed sent an authentication request to the production backend; a registration attempt appears to have returned a signed-in response. A test account may have been created. No further production requests were made after correcting the override, and no production verification or cleanup was attempted.
- The browser checks used the installed Edge DevTools protocol rather than Playwright. Consider adding a maintained Playwright test setup in a separate planned change.

## Security Hardening and Dependency Audit

- Added JWT claim checks for future issue times, empty subjects, invalid expiry ordering, and lifetimes longer than the configured seven-day token limit.
- Added baseline security response headers, disabled Express's `X-Powered-By`, and changed configured CORS denials to a generic 403 response. Integration coverage verifies allowed and denied origins and headers.
- Scoped Sequelize's `uuid` dependency to 11.1.1. The Sequelize 6 code in the installed dependency uses only `uuid.v1()` and `uuid.v4()`; uuid 11.1.1 retains CommonJS exports. All backend tests passed with the override.
- Backend `npm audit` decreased from 11 to 9 moderate findings. Remaining findings are in development tooling (`archiver`/`archiver-utils`/`zip-stream`/`glob`/`minimatch` and `eslint`/`file-entry-cache`/`flat-cache`/`rimraf`/`glob`/`minimatch`). npm's proposed fixes require Archiver 8 or ESLint 10 major upgrades; no forced upgrade was applied.
- Backend test suite: 42 passed, 0 failed. Frontend production build passed. Frontend ESLint passed with 0 errors and 2 existing Fast Refresh warnings. Full frontend npm audit reported 0 vulnerabilities.
- Logout still clears the browser's local token only; bearer JWTs are not revocable server-side and are valid until expiry. Authentication uses localStorage, and login/registration have no rate limiter. These remain security follow-ups.
- No production services, production environment, or production database were accessed. No commit, push, merge, or deployment was performed.

## Verification status

- Backend tests: 42/42 pass, 0 fail.
- Frontend production build: passed.
- Frontend lint: 0 errors, 2 pre-existing warnings.
- Production dependency audit: 0 vulnerabilities (backend and frontend).
- Backend development-only audit: 9 moderate (dev tooling only, requires major upgrades).
- Development database hash unchanged: A2C9D3D91815CA4A0FA7605BFC64C3779A5C4404B05C7D7D3FCB4D9BF76C1AFB.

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
