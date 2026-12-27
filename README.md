# TURSA SPORTS — E-Commerce Storefront & Seller Platform

Full-stack React + TypeScript + Vite storefront with an Express API backend, persistent JSON storage (`DATA_DIR`), Firebase Auth/Firestore integration, Meta Marketing/Catalog feed endpoints, and a protected Seller Dashboard (`/admin`).

## Local Development

**Prerequisites:** Node.js `>=20.19.0`

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your environment variables (never commit `.env`).
3. Start the development server:
   ```bash
   npm run dev
   ```

## Production Build & Start

```bash
npm run build
NODE_ENV=production npm start
```

- `npm run build` builds the Vite frontend into `dist/` (including `dist/src/assets`) and bundles `server.ts` into `server.js` via `esbuild` so `npm start` runs with plain `node server.js` (no `tsx` required in production).
- Health check endpoint: `GET /api/health` (returns HTTP `200` with `status: "ok"` when `DATA_DIR` is writable, without leaking secret values).

## Deploying on Render (Web Service)

1. Connect the repository to a new **Render Web Service** (Node runtime, Node `>=20.19.0`).
2. Configure build and start commands:
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. Add a **Persistent Disk** mounted at `/var/data` so orders, products, settings, and uploaded media survive deploys and restarts.
4. Set required **Environment Variables** in Render:
   - `NODE_ENV=production`
   - `APP_URL=https://<your-production-domain>`
   - `DATA_DIR=/var/data`
   - `SESSION_SECRET=<random 32+ char string>`
   - `META_TOKEN_ENCRYPTION_KEY=<random 32+ char string>`
   - `ADMIN_PASSCODE=<strong seller passcode>`
   - `ALLOW_ADMIN_CLAIM=false`
5. Optional integration variables (see `.env.example`):
   - `SELLER_ADMIN_EMAILS` — comma-separated verified Google emails allowed into the Seller Dashboard.
   - `GOOGLE_FORM_WEBHOOK_SECRET` — secret header value for Google Apps Script webhook sync.
   - `META_CAPI_ACCESS_TOKEN`, `META_APP_ID`, `META_APP_SECRET`, `META_ACCESS_TOKEN`, `META_AD_ACCOUNT_ID`, `META_PAGE_ID`, `META_IG_ACCOUNT_ID`, `META_BUSINESS_ID`, `META_CATALOG_ID`.
   - `PAYMENT_GATEWAY_KEY` / `SSLCOMMERZ_STORE_PASSWORD` / `BKASH_APP_SECRET`.
   - `VITE_FIREBASE_DATABASE_ID` (leave blank for default Firestore database).

## Post-Deploy Manual Checklist

1. Sign into `/admin` with your `ADMIN_PASSCODE` and replace the placeholder Google Form base URL & entry IDs with your live Google Form.
2. Replace the placeholder WhatsApp number (`8801700000000`) and studio phone number (`+880 1700-000000`) inside **Seller Dashboard → Settings**.
3. If using Meta OAuth, add `https://<your-production-domain>/auth/callback` to your Meta App's Valid OAuth Redirect URIs.
4. If using Meta Catalog sync, point Meta Commerce Manager at `https://<your-production-domain>/api/catalog/meta-feed.csv` (or `.json`).
5. Confirm `GET https://<your-production-domain>/api/health` returns `status: "ok"`, `storageWritable: true`, `sessionSecretConfigured: true`, `metaEncryptionKeyConfigured: true`, and `adminConfigured: true`.
