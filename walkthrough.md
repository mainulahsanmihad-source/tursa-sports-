# Security Summary

This complete pre-deployment audit inspected the TURSA SPORTS React/TypeScript storefront, Express API (`server.ts`), production bundle (`server.js`), Firebase rules (`firestore.rules`), environment configuration, secret hygiene, and restart persistence behavior. All existing UI layouts, colors, fonts, images, pricing logic, and dashboard features were preserved.

## Reviewed Files

- `package.json`, `vite.config.ts`, `index.html`, `firestore.rules`, `.env.example`, `README.md`
- `server.ts` (all 89 Express handlers, authentication, session signing, file uploads, rate limiting, error handling, persistence, and Meta OAuth/Catalog/CAPI routes)
- `src/App.tsx`, `src/lib/firebase.ts`, `src/components/AdminDashboardView.tsx`, `src/components/FloatingContactButtons.tsx`, `src/components/Footer.tsx`, `src/components/StoreCommunityViews.tsx`

## Issues Resolved

| Issue | Severity | Fix Summary |
|---|---|---|
| `loadStore()` ran before `VALID_*` and `ALLOWED_*_FONTS` constants were initialized, causing a silent crash on restart that reset persisted orders, products, and settings to defaults | Critical | Moved `loadStore()` below all validator constants and sanitizer helpers so `tursa-store.json` always restores cleanly on every restart and deploy, and added automatic backup (`tursa-store.json.corrupt-<timestamp>`) if a store file is ever unreadable. |
| `npm install` failed with `ERESOLVE` peer conflict (`vite@8.4.4` wanted `esbuild@^0.27.0 \|\| ^0.28.0`, project had `^0.25.0`) | High | Upgraded `esbuild` to `^0.28.0`; `npm install --dry-run` now resolves cleanly without `--legacy-peer-deps`, and `bun audit` reports 0 vulnerabilities across 352 packages. |
| Malformed JSON requests returned Express HTML error pages instead of clean JSON | Medium | Added a global 4-argument Express error handler returning clean JSON (`400` for invalid JSON, `413` for oversized payloads, `500` generic error with no stack trace exposed). |
| Public write endpoints (`/api/orders`, `/api/orders/custom`, `/api/orders/wholesale`, `/api/auth/register`, `/api/reviews`) lacked per-IP rate limiting | Medium | Added reusable per-IP rate limiters (`25` orders, `10` registrations, `10` reviews, `20` public uploads per `15` min) alongside existing brute-force limits on admin and customer login. |
| Production `start` relied on `tsx` dev dependency and top-level `vite` import | High | Bundled `server.ts` into `server.js` via `esbuild` in `npm run build`, switched `npm start` to `node server.js`, added `"engines": { "node": ">=20.19.0" }`, and loaded Vite dynamically only outside production. |
| Hardcoded local storage path prevented persistent disk mounts | High | Added `DATA_DIR` env var support for both `tursa-store.json` and `uploads/`. |
| Open initial admin passcode claim endpoint allowed claiming in production when unset | High | Restricted `POST /api/admin/auth/claim` in `NODE_ENV=production` to return HTTP `403` unless `ALLOW_ADMIN_CLAIM=true` is explicitly set, with startup warnings for missing `SESSION_SECRET`, `META_TOKEN_ENCRYPTION_KEY`, or `ADMIN_PASSCODE`. |
| Meta OAuth state cookie lacked `partitioned: true` and scoped `path` to `/auth/callback` | Medium | Updated `oauth_state_nonce` cookie options to include `partitioned: true` and `path: '/'` across set and clear calls. |
| Unauthenticated `decodeURIComponent` in cookie header parser could throw on malformed cookies | Medium | Wrapped `decodeURIComponent` in `try/catch` inside `parseCookieHeader`. |

## Safeguards Verified

| Area | Verification Result |
|---|---|
| Admin route protection | All `/api/admin/*` routes (except auth status/claim/login and Meta OAuth callback) enforce `requireSellerAuth`. Unauthenticated access and customer tokens return HTTP `401`. |
| Secret hygiene & dependencies | No private keys, Meta tokens, or server secrets exist in `src/` or `index.html`. Only the public Firebase web client config lives in `src/lib/firebase.ts`. `bun audit` reported 0 vulnerabilities across 352 packages. |
| Customer PII protection | `GET /api/orders/track` requires both order number and matching phone number and omits customer address, phone, and email. Admin JSON backup omits password hashes, salts, and tokens. |
| Upload validation | Magic-byte checks reject disguised executables (`400`), path traversal is blocked (`400`), and rate limiting triggers `429`. |
| Security headers | `X-Powered-By` disabled; `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and HTTPS `Strict-Transport-Security` verified. (`X-Frame-Options` intentionally omitted to keep embedded preview frames functional.) |
| Firestore rules | Default-deny rules with verified-admin RBAC, PII-restricted order reads, and strict schema validators in `firestore.rules`. |

---

## PoC Verification

Verified against the running dev server (`http://127.0.0.1:3000`) and an isolated production instance (`NODE_ENV=production node server.js` on port `3115` with temporary `DATA_DIR` and real `SIGTERM` restart):

### 1. Persistence Across Clean Server Restart (Previously Failing)
- **Before fix:** Creating order `TS-1003` and product `persist-fc-persist-jersey-2358`, restarting `node server.js`, triggered `TypeError: Cannot read properties of undefined (reading 'includes') at sanitizeTypographySettings` inside `loadStore()`, wiping back to `TS-1001`/`TS-1002` and `9` products.
- **After fix:** Created retail order (`TS-1003`), custom order (`TS-1004`), wholesale order (`TS-1005`), product, and PNG upload; sent `SIGTERM`; started a fresh `node server.js` process on the same `DATA_DIR`. All `5` orders, `10` products, uploaded image (`200`), and `SESSION_SECRET`-signed admin token persisted cleanly with zero stderr errors.

### 2. Corrupt Store Backup Safety
- Wrote `{CORRUPT` to `tursa-store.json` in temp `DATA_DIR` and restarted `node server.js`. Server started cleanly and preserved the unreadable file at `tursa-store.json.corrupt-<timestamp>`.

### 3. Malformed JSON Error Handling
- **Before fix:** `POST /api/orders/quote` with `{bad json` returned `400 text/html` Express error page.
- **After fix:** Returned `400 application/json` with `{"error":"Invalid JSON request payload."}`.

### 4. Abuse & Brute-Force Rate Limiting
- Review endpoint flood returned HTTP `429` after 10 requests.
- Admin login flood returned HTTP `429` after 10 failures.
- Public upload flood returned HTTP `429` after 20 requests.

### 5. Auth, Tracking, Upload & Customer Journey
- Customer journey (`quote` → `retail order` → `custom order` → `wholesale order` → `track` → `admin overview`) returned exact server-computed totals (`2025`, `5720`, `14750`) and generated valid Google Forms and WhatsApp links.
- Customer token rejected on `/api/admin/overview` (`401`).
- Wrong phone rejected on `/api/orders/track` (`404`); valid phone returned `200` without address/phone/email.
- Disguised non-image upload (`MZfakeexecutable` as `.png`) rejected (`400`); path traversal blocked (`400`).

### 6. Automated Check Suite Result
- Full production & dev suite: **30/30 PASSED** (`compile_applet` and `lint_applet` both passed).

### Not Tested (External / Container Limitations)
- Headless browser viewport rendering (`1920×1080`, `1366×768`, `1024×768`, `768×1024`, `390×844`, `360×800`) — Playwright Chromium binary is not installed in this container.
- Live Meta OAuth/Catalog sync/CAPI delivery, live payment gateway charges, live Google Form webhook sync, live Firestore reads/writes with real admin UID, and live Bangladesh hosting deployment.
