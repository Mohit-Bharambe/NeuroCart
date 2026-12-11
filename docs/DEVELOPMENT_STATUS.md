# NeuroCart Development Status

## End-to-End Browser Testing and UX Validation

- Completed local end-to-end browser checks on `feature/neurocart-upgrade` using installed Microsoft Edge and its DevTools protocol. Playwright is not part of the current project setup; no browser-testing dependency was added.
- Exercised registration, login/logout, invalid credentials, protected orders, catalog browsing/search/category filters, product details, cart quantity/removal, wishlist add/remove, checkout validation, simulated success/failure, order history/details, and AI recommendations/follow-ups/fallback.
- Checked desktop, tablet, and mobile viewports for horizontal overflow and mobile navigation. The chatbot launcher and panel are hidden on checkout after a mobile screenshot showed the launcher overlapping simulated-payment controls.
- Fixed substring false positives in storefront search by using the shared token-aware catalog matcher. `Ball` no longer finds Ballet, `Men` excludes women's items, and singular/plural sock searches work.
- Removed the unconditional production API URL override from frontend startup. Local Vite runs can now honor `VITE_API_BASE_URL` from the local environment.
- Backend suite: 24 passed, 0 failed. Frontend production build passed. ESLint passed with 0 errors and 2 Fast Refresh warnings.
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
- Backend test suite: 25 passed, 0 failed. Frontend production build passed. Frontend ESLint passed with 0 errors and 2 existing Fast Refresh warnings. Full frontend npm audit reported 0 vulnerabilities.
- Logout still clears the browser's local token only; bearer JWTs are not revocable server-side and are valid until expiry. Authentication uses localStorage, and login/registration have no rate limiter. These remain security follow-ups.
- No production services, production environment, or production database were accessed. No commit, push, merge, or deployment was performed.
