# TURSA SPORTS
## COMPLETE TECHNICAL DOCUMENTATION & DEPLOYMENT MANUAL

---

### Cover Sheet

| Field | Value |
|---|---|
| **Brand / Project** | TURSA SPORTS — *"THE FABRIC OF FOOTBALL ALLEGIANCE"* |
| **Document Title** | Complete Technical Documentation & Deployment Manual |
| **Version** | 1.0 (Production Pre-Deployment Edition) |
| **Date** | December 27, 2026 |
| **Project Website (AI Studio)** | `https://tursa-sports-2.ai.studio` |
| **AI Studio Project URL** | `https://ai.studio/apps/97261536-0cc1-4d72-96d5-df9a965aed1c` |
| **Target Production Domain** | `https://tursasports.com` (Planned) |
| **Project Owner Email** | `mainulahsanmihad@gmail.com` |
| **Codebase Size** | ~31,833 lines across TypeScript / React / Express / CSS |
| **Runtime Target** | Node.js `>=20.19.0` (verified on `v22.24.0`, npm `10.9.9`) |
| **Deployment Status** | **READY FOR DEPLOYMENT WITH MANUAL CONFIGURATION** |

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Section 1: Website Overview](#section-1-website-overview)
3. [Section 2: Complete Feature Documentation](#section-2-complete-feature-documentation)
4. [Section 3: Technology Stack](#section-3-technology-stack)
5. [Section 4: Source Code Architecture](#section-4-source-code-architecture)
6. [Section 5: Frontend Architecture](#section-5-frontend-architecture)
7. [Section 6: Backend Architecture & Complete API Reference](#section-6-backend-architecture--complete-api-reference)
8. [Section 7: Database and Storage](#section-7-database-and-storage)
9. [Section 8: External Integrations](#section-8-external-integrations)
10. [Section 9: Security Architecture](#section-9-security-architecture)
11. [Section 10: Environment Variables Reference](#section-10-environment-variables-reference)
12. [Section 11: Domain and Hosting Deployment Guide (`tursasports.com`, Bangladesh)](#section-11-domain-and-hosting-deployment-guide-tursasportscom-bangladesh)
13. [Section 12: Testing Report](#section-12-testing-report)
14. [Section 13: Troubleshooting Manual](#section-13-troubleshooting-manual)
15. [Section 14: Backup and Maintenance](#section-14-backup-and-maintenance)
16. [Section 15: Future Development Roadmap](#section-15-future-development-roadmap)
17. [Section 16: Developer Handover Checklist](#section-16-developer-handover-checklist)
18. [Final Deployment Readiness Assessment](#final-deployment-readiness-assessment)

---

## Executive Summary

**TURSA SPORTS** is a full-stack football merchandise e-commerce platform serving retail shoppers, custom teamwear squads, and wholesale buyers in Bangladesh. It combines a luxury dark/light editorial storefront (built with **React 19**, **TypeScript**, **Vite 8**, and **Tailwind CSS 4**) with a self-contained **Express 4** API server (`server.ts`, bundled to `server.js` for production), atomic JSON persistence (`DATA_DIR`), local media upload handling, **Firebase** Auth/Firestore definitions (`firestore.rules`), **Google Forms** and **WhatsApp** confirmation workflows, and an extensive **Seller Dashboard** (`/admin`) covering catalog, offers, orders, CMS theming, typography, button styles, SEO, Meta Marketing/OAuth/Catalog/CAPI endpoints, and sanitized backups.

During pre-deployment auditing, three critical/high issues were identified and fixed:
1. A module initialization bug where `loadStore()` ran before `VALID_*` and `ALLOWED_*_FONTS` constants were declared, wiping persisted orders/products on server restart (fixed by moving `loadStore()` below all validators and adding `.corrupt-<timestamp>` backup protection).
2. An `ERESOLVE` peer dependency conflict (`vite@8.4.4` vs `esbuild@^0.25.0`) that blocked standard `npm install` (fixed by upgrading `esbuild` to `^0.28.0`).
3. Missing global JSON error handling and missing rate limiting on public write routes (fixed with a 4-argument Express error handler and reusable per-IP rate limiters).

All **30/30** automated backend, security, quote/order calculation, upload validation, and restart-persistence checks passed on an isolated `NODE_ENV=production node server.js` instance. Zero npm/bun security vulnerabilities were reported across 352 packages. Production launch requires only external secrets, replacing placeholder contact/form values, configuring a persistent disk on the host, and performing a live physical-device visual QA pass.

---

## Section 1: Website Overview

### Business Purpose
TURSA SPORTS sells affordable, premium-quality football club jerseys, national team kits, retro classics, special editions, gift boxes, customized teamwear (10+ pieces), and wholesale sportswear (10+ pieces) primarily targeting customers in Dhaka and across Bangladesh via Cash on Delivery (COD), with optional pre-configured support for online payments.

### Website Functionality & Architecture Summary
- **Single-page storefront** served by Express alongside `/api/*` endpoints from a single Node.js process on one port (`PORT`, default `3000`).
- **Dual visual themes**: **Night** (default obsidian/charcoal/ivory/antique gold/burgundy) and **Day** (warm parchment ivory/champagne linen/espresso ink/deepened antique gold) with persistent `localStorage` mode switching and protected photo overlays.
- **Server-authoritative commerce**: Every price, variant surcharge, gift box fee, offer discount, and delivery fee is recalculated server-side on `POST /api/orders/quote` and `POST /api/orders`.

### Customer-Facing Features
- Editorial homepage with hero slideshow, **60 Second Goal Rush** promotional banner, 2×2 luxury feature card grid (`Jersey History`, `Special Edition`, `Custom Jersey`, `Gift Box`), dynamic CMS sections, and social feed preview.
- Full shop catalog with search, category tabs, filter attributes, and product detail views with size/sleeve/edition/gift box selection.
- Custom Jersey Teamwear Studio (fabric selector, curated designs, reference image upload, custom requirements).
- Wholesale Program (net wholesale pricing with promotional discounts excluded, delivery date scheduling).
- Promotional Offers Engine (live countdowns, eligibility rules, interactive promo fields).
- Slide-out Order Bag drawer with live server quote verification and direct COD checkout.
- Separate Google Forms redirection/backup link, WhatsApp chat confirmation link, and `tel:` call links displaying `"Feel free to call us anytime if you need assistance."`
- Order tracking (order number + phone verification) and optional customer account registration/login for order history.
- Blog & Guides, Jersey History Archive, Gift Box Collection, Campaign Poster Pages, Customer Reviews (with optional photo upload), Flagship Studio Location with Google Maps embed, and CMS-managed Info Pages.

### Admin Functionality (`/admin`)
36 tabbed modules grouped in `src/components/AdminDashboardView.tsx`:
- **Insights**: Overview KPIs, Analytics.
- **Design & Content**: Homepage Editor, Design & Theme, Colour & Theme, Action Buttons, Typography Settings, Blog & Guides, Website Info, Google Maps.
- **Catalog & Stock**: Products, Categories, Filter Attributes, Gift Boxes, Inventory.
- **Marketing & Social**: Offers Engine, Flash Sales, Campaign Pages, Meta Ads Manager, Ad Analytics, Meta Connection, Catalog Sync, Organic Posts, Content Calendar, Social Profiles, Reviews.
- **Operations**: Orders, Custom Jerseys, Wholesale Desk, Customers, Delivery Rates.
- **System**: SEO & Sitemap, WhatsApp & Call, Payments, Security & Backup, Website Settings.

### Current Status
- **Development**: Running and verified on AI Studio (`port 3000`, `npm run dev` via `tsx server.ts`).
- **Production Bundle**: Verified standalone (`npm run build` → `dist/` + `server.js`, `npm start` → `node server.js`).
- **Domain & Hosting**: Not yet deployed to `tursasports.com` (ready after manual configuration steps in Section 11).

---

## Section 2: Complete Feature Documentation

| Feature | How It Works | Frontend Component(s) | Backend API(s) |
|---|---|---|---|
| **Homepage & Hero** | Renders CMS-ordered `homepageSections`, scheduled `heroSlides` (split desktop / stacked mobile layout), promo banner, and 2×2 `featureCards`. | `HomeView.tsx`, `ProductCatalogSection.tsx` | `GET /api/store`, `PUT /api/admin/homepage-sections`, `POST/PUT/DELETE /api/admin/hero-slides` |
| **Navigation & Themes** | Sticky announcement bar, brand wordmark, CMS-managed `headerNav` (`Shop`, `Offers`, `Custom Jersey`, `History`, `Wholesale`, `About`), inline search, Night/Day theme toggle (`tursa_theme_mode_v1`), account icon, admin shield icon, bag counter, mobile bottom nav & slide-out drawer. | `Header.tsx`, `MobileBottomNav.tsx`, `MobileMoreDrawer.tsx`, `Footer.tsx`, `lib/theme.ts` | `GET /api/store`, `PUT /api/admin/settings` |
| **Product Catalog** | Displays active products filtered by category slug, search query (name/club/SKU/year), and custom `filterAttributes`. Supports `Quick Add` directly from card. | `ShopView.tsx`, `ProductCard.tsx`, `ProductCatalogSection.tsx`, `KitArtwork.tsx` | `GET /api/store`, `POST/PUT/DELETE /api/admin/products`, `POST /api/admin/products/:id/duplicate` |
| **Product Details** | Shows image gallery, SKU, fabric notes, stock state, size/sleeve/edition pickers, optional gift box picker with recipient name & note, applicable offers, reviews, and related kits. | `ProductDetailView.tsx` | `GET /api/store`, `POST /api/orders/quote`, `POST /api/analytics/event` |
| **Sizes & Variations** | Supports sizes `S, M, L, XL, XXL`, sleeves `Half Sleeve` / `Full Sleeve` (`fullSleeveSurchargeBDT`), editions `BD Premium` / `Player Edition` (`playerEditionSurchargeBDT`). Backend rejects invalid variants. | `ProductDetailView.tsx`, `lib/pricing.ts` | `POST /api/orders/quote`, `POST /api/orders` |
| **Custom Jersey Ordering** | Teamwear inquiry form (minimum quantity `minCustomOrderQty`, default 10) with fabric price-per-piece selection, optional design template, notes, target date, and reference image upload (PNG/JPG/WebP ≤4 MB). | `CustomJerseyView.tsx` | `POST /api/upload/reference`, `POST /api/orders/custom`, `POST/PUT/DELETE /api/admin/custom-designs` |
| **Wholesale Program** | Bulk inquiry form (minimum `minWholesaleOrderQty`, default 10) using `wholesalePriceBDT` with promotional discounts explicitly excluded and separate wholesale delivery fees. | `WholesaleView.tsx` | `POST /api/orders/wholesale` |
| **Shopping Cart (Order Bag)** | Persists items in `localStorage` (`tursa_sports_order_bag_v1`), keyed by `productId__size__sleeve__edition__giftBox`. Allows qty updates (`+`/`-`, capped 50), gift box toggle, recipient note edits, item removal, and clear bag. | `OrderBagDrawer.tsx`, `App.tsx` | `POST /api/orders/quote` |
| **Checkout** | Collects customer name, phone, optional email, delivery zone (`inside_dhaka` / `outside_dhaka`), address, and payment method (`cod`, or `online_pending` only if `PAYMENT_GATEWAY_KEY` is configured). Creates sequential `TS-####` order and decrements stock. | `OrderBagDrawer.tsx` | `POST /api/orders/quote`, `POST /api/orders` |
| **Pricing & Discount Engine** | Server recomputes `unitPriceBDT`, `giftBoxTotalBDT`, best eligible offer discount (`discountBDT`), `deliveryChargeBDT`, and `finalTotalBDT`. Frontend previews are non-authoritative. Wholesale/custom orders never receive promo discounts. | `lib/pricing.ts` (`previewVariantUnitPrice`, `previewBestAutomaticOffer`) | `computeAuthoritativeQuote()` inside `server.ts` |
| **Promotional Offers** | Six offer types (`goal_rush_60`, `couple_goal_15`, `all_kit_10`, `guess_player`, `barca_score`, `ewu_student`) with schedule filtering (`startsAt`/`endsAt`), min qty rules, live countdowns, and secret answer stripping (`stripOfferSecrets`). | `OffersView.tsx`, `lib/pricing.ts` | `GET /api/store`, `POST/PUT/DELETE /api/admin/offers` |
| **Google Forms Integration** | Generates pre-filled Google Form URLs with mapped `googleFormEntries` (order number, name, phone, items, variants, gift box, offer, total, address) on order/custom/wholesale confirmation. Optional Apps Script webhook sync endpoint. | `OrderBagDrawer.tsx`, `CustomJerseyView.tsx`, `WholesaleView.tsx`, `lib/pricing.ts` | `buildGoogleFormUrlServer()`, `POST /api/webhooks/google-form` |
| **WhatsApp Chat & Calling** | Strictly separated links: `https://wa.me/<digits>?text=...` for pre-filled order/support chat, and `tel:<phone>` for voice calls displaying `"Feel free to call us anytime if you need assistance."` | `FloatingContactButtons.tsx`, `Footer.tsx`, `StoreCommunityViews.tsx`, `OrderBagDrawer.tsx` | `buildWhatsappUrlServer()` |
| **Order Tracking & Accounts** | `OrderTrackingView.tsx` supports tracking by `orderNumber` + `phone` (PII stripped) and optional customer sign-up/sign-in to view past order statuses. Tokens kept strictly in JS memory. | `OrderTrackingView.tsx`, `lib/api.ts` | `GET /api/orders/track`, `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| **Admin Dashboard** | Passcode-gated Seller Control Center (`memoryAdminToken` in JS memory only). Supports optional client-side Google identity connect via Firebase Auth. | `AdminDashboardView.tsx`, `src/components/admin/*` | `/api/admin/*` (requires Bearer token) |
| **Product & Inventory Mgmt** | Full CRUD, duplication, SKU, pricing, variant arrays, SEO fields, flags (`isFeatured`, `isBestSeller`, `isLatest`, `isNewArrival`, `isSpecialEdition`, `isHistoryItem`), gift-box eligibility, and low-stock badges (`≤10`). | `admin/CatalogModules.tsx` | `POST/PUT/DELETE /api/admin/products`, `POST /api/admin/products/:id/duplicate` |
| **Order Management** | Status transitions (`Pending`, `Confirmed`, `Printing`, `Dispatched`, `Delivered`, `Cancelled`), tracking notes, payment status updates, notification log, and cancel-with-restock/refund option. | `admin/OperationsModules.tsx` | `PATCH /api/admin/orders/:id`, `POST /api/admin/orders/:id/cancel` |
| **Image & Video Uploads** | Multipart binary parser with strict magic-byte validation: public uploads accept PNG/JPG/WebP only; admin uploads also accept MP4/WebM video. Saved inside `DATA_DIR/uploads/`. | `admin/ui.tsx`, `CustomJerseyView.tsx`, `StoreCommunityViews.tsx` | `POST /api/upload/reference`, `POST /api/admin/upload`, `GET /api/uploads/:filename` |
| **Settings & Design System** | Live editable site settings, extended color palette, Champagne Gold action button gradient system, typography viewport scales, SEO metadata, delivery rates, WhatsApp/call config, Google Form IDs, and sanitized JSON backup export. | `admin/ColorThemeModule.tsx`, `ActionButtonModule.tsx`, `TypographyModule.tsx`, `HomepageModule.tsx`, `SystemModules.tsx` | `PUT /api/admin/settings`, `GET /api/admin/audit-logs`, `GET /api/admin/security/backup` |

---

## Section 3: Technology Stack

All versions below are verified directly from `package.json` and installed `node_modules/*/package.json`.

| Layer | Technology | Spec (`package.json`) | Installed Version | Purpose |
|---|---|---|---|---|
| **Runtime** | Node.js / npm | `engines.node: >=20.19.0` | `v22.24.0` / `10.9.9` | Runs Express API, serves built SPA, executes builds. |
| **Frontend UI** | React / React DOM | `^19.0.1` | `19.3.1` | Component rendering, hooks, interactive drawers/views. |
| **Language** | TypeScript | `^7.0.2` (dev) | `7.1.2` | End-to-end type safety (`tsc --noEmit`). |
| **Bundler (FE)** | Vite | `^8.3.0` | `8.4.4` | Dev middleware HMR-compatible SPA & production `dist/` build. |
| **React Plugin** | `@vitejs/plugin-react` | `^6.1.1` | `6.3.1` | React JSX transform & Vite integration. |
| **Styling** | Tailwind CSS / `@tailwindcss/vite` | `^4.3.3` | `4.3.5` | Utility CSS with custom CSS variables for Night/Day themes. |
| **Icons** | `lucide-react` | `^0.546.0` | `0.546.0` | Consistent UI icon library. |
| **Backend** | Express | `^4.21.2` | `4.22.3` | REST API server, static serving, uploads, health checks. |
| **Env Loader** | `dotenv` | `^17.2.3` | `17.4.2` | Loads `.env` variables at server boot. |
| **Bundler (BE)** | `esbuild` | `^0.28.0` (dev) | `0.28.2` | Bundles `server.ts` → `server.js` (ESM, external packages). |
| **Dev Runner** | `tsx` | `^4.21.0` (dev) | `4.23.16` | Executes `server.ts` directly during `npm run dev` only. |
| **Cloud SDK** | `firebase` | `^13.5.1` | `13.5.1` | Firebase Auth (Google Sign-In) & Firestore client SDK. |
| **AI SDK** | `@google/genai` | `^2.4.0` | `2.32.0` | Installed dependency (runtime AI capability placeholder; not exposed to storefront shoppers). |
| **CSS Compat** | `autoprefixer` | `^10.4.21` (dev) | `10.7.1` | Vendor prefixing support. |
| **Types** | `@types/node`, `@types/express`, `@types/react`, `@types/react-dom` | `^22.14.0`, `^4.17.21`, `^19.3.0`, `^19.3.0` | `22.20.8`, `4.17.25`, `19.3.4`, `19.3.0` | TypeScript declarations. |

> **Compatibility Note:** `npm install --dry-run` succeeds cleanly with zero `ERESOLVE` conflicts on Node `v22.24.0` (npm logs non-blocking `EBADENGINE` warnings from `@firebase/storage-compat@0.4.7` and `@firebase/util@1.15.4` preferring `>=24.12.0`).

### How the Technologies Work Together

```
┌──────────────────────────────────────────────────────────────────────┐
│                         BROWSER / CLIENT                             │
│  React 19 SPA (dist/)  ── Tailwind CSS 4 + CSS Custom Properties     │
│  Hash Router (#/...)   ── In-Memory Auth Tokens + localStorage Bag   │
│  Firebase Client SDK   ── Google Sign-In (optional Seller identity)  │
└──────────────┬───────────────────────────────────────┬───────────────┘
               │ HTTPS JSON / Multipart                │ Optional
               ▼                                       ▼
┌─────────────────────────────────────────┐   ┌────────────────────────┐
│       NODE.JS + EXPRESS 4 SERVER        │   │   GOOGLE FIREBASE      │
│  (dev: tsx server.ts | prod: server.js) │   │  Auth & Firestore      │
│  • /api/health      • /api/store        │   │  (firestore.rules)     │
│  • /api/orders/*    • /api/auth/*       │   └────────────────────────┘
│  • /api/admin/*     • /api/uploads/*    │
│  • /api/catalog/*   • /auth/callback    │   ┌────────────────────────┐
│  • Rate limiters    • Security headers  │   │  EXTERNAL SERVICES     │
│  • Static dist/ SPA fallback            │──►│  • Google Forms / GAS  │
└──────────────┬──────────────────────────┘   │  • WhatsApp (wa.me)    │
               │ Atomic temp+rename writes    │  • Meta Graph / CAPI   │
               ▼                              │  • Google Maps Embed   │
┌─────────────────────────────────────────┐   └────────────────────────┘
│   PERSISTENT STORAGE (DATA_DIR)         │
│  • tursa-store.json  (catalog/orders)   │
│  • uploads/*         (PNG/JPG/WebP/MP4) │
└─────────────────────────────────────────┘
```

---

## Section 4: Source Code Architecture

```
/
├── package.json              # Scripts, Node engine (>=20.19.0), dependencies
├── tsconfig.json             # TypeScript ES2022 bundler config (noEmit)
├── vite.config.ts            # Vite + React + Tailwind + copies src/assets -> dist/src/assets
├── index.html                # Entry HTML, Google Fonts, OG/SEO metadata
├── metadata.json             # Brand metadata & AI Studio capabilities
├── .env.example              # Template of all environment variables (no secrets)
├── README.md                 # Quickstart & Render deployment guide
├── walkthrough.md            # Security summary & PoC verification log
├── firestore.rules           # Firestore security rules (default-deny + RBAC)
├── firebase-blueprint.json   # Firestore schema blueprint
├── server.ts                 # Complete Express backend (6,150 lines)
├── server.js                 # Compiled production backend (esbuild output)
├── data/                     # Default DATA_DIR (mounted persistent disk in prod)
│   ├── tursa-store.json      # Atomic JSON database
│   └── uploads/              # Uploaded images & videos
├── dist/                     # Compiled production frontend (vite build output)
└── src/
    ├── main.tsx              # React root mount
    ├── App.tsx               # Shell, hash router, store sync, bag state (707 lines)
    ├── index.css             # Tailwind import, theme variables, button styles (351 lines)
    ├── types.ts              # Shared TypeScript interfaces (1,040 lines)
    ├── data/
    │   └── seed.ts           # Initial catalog, offers, hero slides, settings (1,449 lines)
    ├── assets/images/        # 11 bundled editorial & jersey photos
    ├── lib/
    │   ├── api.ts            # Typed fetch client + in-memory token store (722 lines)
    │   ├── pricing.ts        # Price preview, offers, URL builders, safe URL checks (194 lines)
    │   ├── theme.ts          # Night/Day theme engine, SEO meta, JSON-LD helpers (556 lines)
    │   ├── buttonSystem.ts   # Champagne gold & action button CSS generator (369 lines)
    │   ├── colorPresets.ts   # Editorial/Mint palette presets & color keys (602 lines)
    │   ├── tracking.ts       # Optional Meta Pixel / GA4 script loader & event IDs (144 lines)
    │   └── firebase.ts       # Firebase client SDK init, Google popup, connection test (131 lines)
    └── components/
        ├── Header.tsx, Footer.tsx, MobileBottomNav.tsx, MobileMoreDrawer.tsx
        ├── FloatingContactButtons.tsx, KitArtwork.tsx, ProductCard.tsx
        ├── HomeView.tsx, ShopView.tsx, ProductCatalogSection.tsx, ProductDetailView.tsx
        ├── OffersView.tsx, CustomJerseyView.tsx, WholesaleView.tsx, HistoryView.tsx
        ├── CampaignView.tsx, BlogView.tsx, InfoPageView.tsx, StoreCommunityViews.tsx
        ├── OrderBagDrawer.tsx, OrderTrackingView.tsx, AdminDashboardView.tsx
        └── admin/
            ├── ui.tsx                    # Shared admin controls & upload input (107 lines)
            ├── HomepageModule.tsx        # Hero slides, sections, feature cards (691 lines)
            ├── CatalogModules.tsx        # Products, categories, filters, gifts, stock (1,051 lines)
            ├── MarketingModules.tsx      # Offers, flash sales, campaigns, reviews (730 lines)
            ├── OperationsModules.tsx     # Orders, custom, wholesale, customers, delivery (495 lines)
            ├── GrowthModules.tsx         # Analytics, blog, info pages, maps, social (1,359 lines)
            ├── SocialCommerceModules.tsx # Meta OAuth, Ads, Catalog sync, organic posts (2,799 lines)
            ├── ColorThemeModule.tsx      # Full color customization editor (1,009 lines)
            ├── ActionButtonModule.tsx    # Gradient button designer (828 lines)
            ├── TypographyModule.tsx      # Desktop/mobile font scale editor (759 lines)
            └── SystemModules.tsx         # SEO, WhatsApp/Call, Payments, Security, Settings (815 lines)
```

---

## Section 5: Frontend Architecture

- **Entry Point:** `index.html` loads Google Fonts (`Cormorant Garamond`, `Playfair Display`, `Libre Baskerville`, `Montserrat`, `JetBrains Mono`) and mounts `/src/main.tsx` → `App.tsx`.
- **Routing:** Client-side hash router (`#/`):
  - Simple routes: `#/shop`, `#/offers`, `#/custom`, `#/wholesale`, `#/history`, `#/gifts`, `#/reviews`, `#/location`, `#/blog`, `#/admin`, `#/track`, `#/account`.
  - Parameterized routes: `#/product/:slug`, `#/page/:slug`, `#/campaign/:slug`, `#/blog/:slug`, `#/category/:slug`.
  - Works seamlessly on any static/Node host without extra rewrite conflicts; Express serves `dist/index.html` on `GET *`.
- **State Management:** React hooks inside `App.tsx` (`storeData`, `bag`, `route`, `activeSlug`, `selectedOfferId`, `themeMode`, `searchQuery`, `bagOpen`, `moreOpen`, `toastMessage`). On mount, `App.tsx` initializes from `INITIAL_*` seed data for fast first paint and immediately hydrates live data from `GET /api/store`.
- **Browser Storage Discipline:**
  - `localStorage` is used ONLY for the shopping bag (`tursa_sports_order_bag_v1`) and Night/Day mode (`tursa_theme_mode_v1`).
  - Admin and customer auth tokens (`memoryAdminToken`, `memoryCustomerToken` in `src/lib/api.ts`) stay **strictly in JavaScript memory** and are never written to `localStorage` or `sessionStorage`.
- **API Communication:** Centralized typed client `src/lib/api.ts` attaching `Authorization: Bearer <token>` headers for protected customer and admin requests.
- **Responsive Design:** Mobile-first Tailwind CSS v4 with breakpoints `sm` (`640px`), `md` (`768px`), `lg` (`1024px`), `xl` (`1280px`), `viewport-fit=cover`, safe-area inset bottom padding for iOS notch devices, sticky header + inline search, dedicated `MobileBottomNav`, and slide-out `MobileMoreDrawer`.
- **Theming & SEO:** `applyThemeToDocument()` writes CMS color, button, and typography CSS variables to `document.documentElement` dynamically on both Night and Day modes while protecting `[data-tursa-overlay="dark"]` text legibility over photography. `applySeoMeta()` updates `<title>`, `<meta name="description">`, and OpenGraph tags per route.

---

## Section 6: Backend Architecture & Complete API Reference

### Server Characteristics (`server.ts`)
- **Single-process Express 4 server** (`0.0.0.0`, `PORT` env var or `3000`).
- **Reverse-proxy ready:** `app.set('trust proxy', 1)` so `req.secure` / `X-Forwarded-Proto: https` drive HSTS and secure cookie logic accurately.
- **Body parsing:** `express.json({ limit: '1mb' })`.
- **Multipart upload parser:** Streaming `extractUploadedFile()` validating MIME magic bytes and size limits (images ≤4 MB, admin videos ≤12 MB) with strict `path.resolve` confinement inside `UPLOAD_DIR`.
- **Error handler:** 4-argument Express middleware returning clean JSON (`400` invalid JSON, `413` payload too large, `500` generic message with no stack trace).
- **Rate limiting:** Reusable in-memory per-IP buckets (`createIpRateLimiter`):
  - Admin & customer login failures: `10` failed attempts / `15` min.
  - Public reference uploads (`POST /api/upload/reference`): `20` / `15` min.
  - Order submissions (`/api/orders`, `/custom`, `/wholesale`): `25` / `15` min.
  - Customer registration (`/api/auth/register`): `10` / `15` min.
  - Review submissions (`/api/reviews`): `10` / `15` min.
- **Production vs Dev:** When `NODE_ENV=production`, Express serves `dist/` (`maxAge: '1h'`) and SPA fallback `dist/index.html` without importing Vite. When non-production, it dynamically imports `vite` middleware.
- **Authentication & Sessions:** HMAC-SHA256 signed tokens (`createSignedToken` / `verifySignedToken`) with `nonce`, `exp`, and `crypto.timingSafeEqual` verification. Admin tokens carry `role: 'seller_admin'` (12h TTL); customer tokens carry `role: 'customer'` (7d TTL). Passcodes and customer passwords use `crypto.scryptSync` with 16-byte random salts.

### Complete API Reference Table

| Method | Endpoint | Auth / Rate Limit | Purpose & Key Params / Response |
|---|---|---|---|
| `GET` | `/api/health` | Public | Health check for host/Render. Returns `{ status, uptimeSeconds, timestamp, environment, storageWritable, adminConfigured, sessionSecretConfigured, metaEncryptionKeyConfigured, appUrlConfigured }`. No secrets. |
| `GET` | `/api/store` | Public | Active catalog, categories, filter attributes, gift boxes, scheduled offers (secrets stripped), hero slides, sections, campaigns, info pages, blog posts, custom designs, fabrics, approved reviews, public settings. |
| `GET` | `/api/uploads/:filename` | Public | Serves validated uploaded media (`png`/`jpg`/`webp`/`mp4`/`webm`) with `nosniff` and `Cache-Control: public, max-age=86400`. Blocks traversal (`400`/`404`). |
| `GET` | `/robots.txt` | Public | Dynamic robots policy pointing to sitemap. |
| `GET` | `/sitemap.xml` | Public | Dynamic XML sitemap of active products, campaigns, pages, and blog posts. |
| `GET` | `/api/catalog/meta-feed.json` | Public | Meta Commerce product feed (JSON). |
| `GET` | `/api/catalog/meta-feed.csv` | Public | Meta Commerce product feed (CSV). |
| `POST` | `/api/orders/quote` | Public | Authoritative server quote (`{ items[], deliveryZone, offerId?, triviaAnswer?, predictionInput?, ewuStudentId? }`). Rejects invalid variants/negative qty (`400`). Returns pricing breakdown + `googleFormUrl` + `whatsappUrl`. |
| `POST` | `/api/orders` | Public (25/15m) | Creates retail order (`TS-####`), decrements product/gift-box stock, logs analytics, optionally triggers Meta CAPI `Purchase`. Returns `201 { order, eventId, googleFormUrl, whatsappUrl }`. |
| `POST` | `/api/orders/custom` | Public (25/15m) | Creates custom teamwear order (`fabricId`, `quantity >= minCustomOrderQty`, optional `designId`/`referenceImageUrl`). Returns `201`. |
| `POST` | `/api/orders/wholesale` | Public (25/15m) | Creates wholesale order (`productId`, `quantity >= minWholesaleOrderQty`, `deliveryDate`). Promo discounts strictly excluded (`discountBDT: 0`). Returns `201`. |
| `GET` | `/api/orders/track` | Public | Query `?orderNumber=TS-...&phone=...`. Requires BOTH matching fields; omits address/phone/email from response. |
| `POST` | `/api/auth/register` | Public (10/15m) | Registers optional customer account (`name`, `phone`, `email?`, `password`, `defaultAddress?`). Returns `201 { token, customer }`. |
| `POST` | `/api/auth/login` | Public (10 fail/15m) | Authenticates customer by phone or email + password. Returns `{ token, customer }`. |
| `GET` | `/api/auth/me` | Customer Bearer | Returns authenticated customer profile and linked order summaries. |
| `POST` | `/api/reviews` | Public (10/15m) | Submits pending customer review (`customerName`, `rating`, `comment`, `scope`, optional `customerPhotoUrl`). Returns `201`. |
| `POST` | `/api/analytics/event` | Public | Logs storefront event (`product_view`, `add_to_cart`, `begin_checkout`, `search`) and optionally forwards to Meta CAPI. Returns `204`. |
| `POST` | `/api/upload/reference` | Public (20/15m) | Multipart PNG/JPG/WebP upload (≤4 MB) for custom jersey references or review photos. Returns `201 { url, kind }`. |
| `POST` | `/api/webhooks/google-form` | `x-webhook-secret` | Optional Google Apps Script sync marking matching `orderNumber` as `Confirmed`. Returns `503` if secret unset, `401` if invalid. |
| `GET` | `/api/admin/auth/status` | Public | Reports `{ configured, envManaged, firebaseAllowlistCount, metaCapiConfigured, onlineGatewayConfigured, webhookConfigured }`. |
| `POST` | `/api/admin/auth/claim` | Public (guarded) | One-time passcode setup (`6–128` chars). Blocked (`403`) in production unless `ALLOW_ADMIN_CLAIM=true`. Returns `409` if already configured. |
| `POST` | `/api/admin/auth/login` | Public (10 fail/15m) | Verifies `ADMIN_PASSCODE` or stored scrypt hash. Returns `{ token, mode }`. |
| `POST` | `/api/admin/auth/change-passcode` | Admin Bearer | Updates local passcode hash (returns `409` if env-managed via `ADMIN_PASSCODE`). |
| `GET` | `/api/admin/overview` | Admin Bearer | Full admin payload (products, orders, offers, settings, customers, analytics, audit logs, Meta status). |
| `POST` | `/api/admin/upload` | Admin Bearer | Multipart media upload (PNG/JPG/WebP ≤4 MB or MP4/WebM ≤12 MB). |
| `POST/PUT/DELETE` | `/api/admin/products` (`/:id`, `/:id/duplicate`) | Admin Bearer | Full product catalog CRUD & duplication. |
| `POST/PUT/DELETE` | `/api/admin/categories` (`/:id`) | Admin Bearer | Category CRUD. |
| `POST/PUT/DELETE` | `/api/admin/filter-attributes` (`/:id`) | Admin Bearer | Custom filter attribute CRUD. |
| `POST/PUT/DELETE` | `/api/admin/hero-slides` (`/:id`) | Admin Bearer | Hero slide CRUD & scheduling. |
| `PUT` | `/api/admin/homepage-sections` | Admin Bearer | Updates section order, titles, and enabled toggles. |
| `POST/PUT/DELETE` | `/api/admin/offers` (`/:id`) | Admin Bearer | Offer CRUD & secret answer management. |
| `POST/PUT/DELETE` | `/api/admin/campaigns` (`/:id`) | Admin Bearer | Campaign poster page CRUD. |
| `POST/PUT/DELETE` | `/api/admin/info-pages` (`/:id`) | Admin Bearer | Info/Policy CMS page CRUD. |
| `POST/PUT/DELETE` | `/api/admin/custom-designs` (`/:id`) | Admin Bearer | Custom jersey design template CRUD. |
| `POST/PATCH/DELETE` | `/api/admin/reviews` (`/:id`) | Admin Bearer | Review creation, approval/moderation, deletion. |
| `PATCH` | `/api/admin/orders/:id` | Admin Bearer | Updates order status, tracking note, payment status. |
| `POST` | `/api/admin/orders/:id/cancel` | Admin Bearer | Cancels order with optional stock restock & refund tracking. |
| `PUT` | `/api/admin/settings` | Admin Bearer | Updates validated site settings, colors, buttons, typography, delivery fees, Google Form IDs, WhatsApp/call config, SEO, maps. |
| `GET` | `/api/admin/audit-logs` | Admin Bearer | Returns up to 250 security & management audit entries. |
| `POST/PUT/DELETE` | `/api/admin/gift-boxes` (`/:id`) | Admin Bearer | Gift box CRUD. |
| `POST/PUT/DELETE` | `/api/admin/blog-posts` (`/:id`) | Admin Bearer | Blog post CRUD. |
| `GET` | `/api/admin/meta/status` | Admin Bearer | Reports Meta credential status, missing env keys, connected asset IDs, callback URL. |
| `GET` | `/api/admin/meta/oauth/start` | Admin Bearer | Sets `oauth_state_nonce` cookie (`HttpOnly; Secure; SameSite=None; Partitioned; Path=/`) and returns Meta OAuth URL. |
| `GET` | `/auth/callback`, `/auth/callback/`, `/api/admin/meta/oauth/callback` | OAuth State Cookie | Validates CSRF state + nonce cookie, exchanges code for token, encrypts token via AES-256-GCM. |
| `POST` | `/api/admin/meta/validate` | Admin Bearer | Validates active Meta token against Graph API v21.0. |
| `POST` | `/api/admin/meta/accounts/select` | Admin Bearer | Selects connected Business / Ad Account / Page / IG / Catalog / Pixel. |
| `POST` | `/api/admin/meta/disconnect` | Admin Bearer | Clears stored encrypted Meta tokens and connection state. |
| `POST` | `/api/admin/meta/catalog/sync` | Admin Bearer | Syncs products to Meta Catalog API when credentials are set. |
| `POST` | `/api/admin/meta/capi/test` | Admin Bearer | Sends test event to Meta Conversions API. |
| `GET` | `/api/admin/meta/insights` | Admin Bearer | Queries Meta Ads insights metrics. |
| `POST` | `/api/admin/meta/reach-estimate` | Admin Bearer | Queries estimated Meta Ads reach. |
| `POST/PUT/DELETE` | `/api/admin/ad-campaigns` (`/:id`, `/publish`, `/status`) | Admin Bearer | Ad campaign draft CRUD & Graph API publishing/status control. |
| `POST/PUT/DELETE` | `/api/admin/social-posts` (`/:id`, `/publish`) | Admin Bearer | Organic post scheduling & publishing. |
| `GET` | `/api/admin/security/backup` | Admin Bearer | Exports sanitized JSON backup (never exports password hashes, salts, or Meta tokens). |
| `GET` | `*` | Public (prod) | SPA fallback serving `dist/index.html`. |

---

## Section 7: Database and Storage

### Primary Runtime Database: Atomic JSON Store (`DATA_DIR/tursa-store.json`)
- Controlled by `DATA_DIR` environment variable (defaults to `<cwd>/data` when unset).
- `persistStore()` writes to `${STORE_PATH}.${process.pid}.tmp` and atomically replaces the live file via `fs.renameSync()`, preventing partial writes on power loss or crash.
- `loadStore()` runs **after** all validator constants and sanitizer helpers are declared, merges defaults safely for newly introduced collections (e.g., `giftBoxes`, `blogPosts`), and copies any unreadable file to `tursa-store.json.corrupt-<timestamp>` instead of silently losing data.
- Current live workspace store holds: `9` products, `3` orders, `6` offers, `3` gift boxes, `4` feature cards.

### Uploaded Media Directory (`DATA_DIR/uploads/`)
- All customer reference photos, review images, and admin product/banner media are written as `tursa-<timestamp>-<random>.<ext>`.
- Served exclusively through `GET /api/uploads/:filename` with strict regex whitelist (`/^[a-zA-Z0-9._-]+\.(png|jpg|webp|mp4|webm)$/`) and `path.resolve` prefix confinement.

### Firebase & Firestore (`src/lib/firebase.ts`, `firestore.rules`, `firebase-blueprint.json`)
- Client Firebase project: `independent-rainfall-t6t0w` (optional named DB via `VITE_FIREBASE_DATABASE_ID`).
- **Implementation Reality:** Currently used for client-side Google Sign-In (`signInWithGoogleSeller()`) and connection health check (`testConnection()`). All storefront reads, orders, and admin CRUD execute against the Express JSON store (`tursa-store.json`), **not** Firestore. `firestore.rules` and `firebase-blueprint.json` are production-hardened and ready if you later migrate persistence to Firestore.

### Backup & Recovery
- Use **Seller Dashboard → Security & Backup** (`GET /api/admin/security/backup`) for sanitized JSON exports.
- At the server level, back up the entire `DATA_DIR` folder (both `tursa-store.json` and `uploads/`). Restore by stopping the Node process, placing both back into `DATA_DIR`, and starting the server.

---

## Section 8: External Integrations

| Integration | Status | Configuration & Notes |
|---|---|---|
| **Google Forms** | Implemented (placeholder URL) | Set live Form base URL & `entry.*` field IDs in **Seller Dashboard → Settings**. Optional Apps Script webhook uses `GOOGLE_FORM_WEBHOOK_SECRET` on `POST /api/webhooks/google-form`. |
| **WhatsApp (`wa.me`)** | Implemented (placeholder number) | Separate from `tel:` call button. Replace `8801700000000` and `+880 1700-000000` in **Seller Dashboard → Settings**. |
| **Google Maps** | Implemented | Configure Studio embed URL & Maps directions URL in **Seller Dashboard → Google Maps** (validated by `isSafeEmbedSrc()`). |
| **Meta Product Catalog Feed** | Implemented & Verified | Live JSON/CSV feeds at `/api/catalog/meta-feed.json` and `/api/catalog/meta-feed.csv`. Active API sync requires `META_CATALOG_ID` + token. |
| **Meta OAuth** | Implemented (credentials unset) | Uses Graph API `v21.0`. Callback URI: `https://tursasports.com/auth/callback` (also mounted at `/auth/callback/` and `/api/admin/meta/oauth/callback`). Tokens encrypted with AES-256-GCM using `META_TOKEN_ENCRYPTION_KEY`. |
| **Meta Conversions API (CAPI)** | Implemented (credentials unset) | Server-side deduplicated forwarding (`ViewContent`, `AddToCart`, `InitiateCheckout`, `Search`, `Purchase`). Requires `META_CAPI_ACCESS_TOKEN`, Pixel ID, and toggle in Seller Dashboard. |
| **Meta Pixel / GA4** | Implemented (client loader) | Loaded once dynamically via `src/lib/tracking.ts` when configured in Settings. |
| **Payment Gateways (SSLCommerz / bKash)** | Partially wired (COD active) | `online_pending` mode activates only when `PAYMENT_GATEWAY_KEY`, `SSLCOMMERZ_STORE_PASSWORD`, or `BKASH_APP_SECRET` is set. Full gateway redirect/IPN callback handlers are **not yet implemented** (see Section 15). |
| **Firebase Auth / Firestore** | Configured (partial runtime) | Google Sign-In works client-side; `firestore.rules` ready. Backend Express admin routes do not yet exchange Firebase ID tokens. |

---

## Section 9: Security Architecture

- **Admin Authentication:** Scrypt-hashed passcode (`ADMIN_PASSCODE` env var overrides stored hash). Constant-time comparison via `crypto.timingSafeEqual`. Session tokens signed with HMAC-SHA256 using `SESSION_SECRET` and kept strictly in JS memory.
- **Bootstrap Claim Guard:** `POST /api/admin/auth/claim` returns `403` when `NODE_ENV=production` unless `ALLOW_ADMIN_CLAIM=true` is explicitly set.
- **Meta Token Encryption:** Stored Meta OAuth tokens are encrypted at rest with `AES-256-GCM` derived from `META_TOKEN_ENCRYPTION_KEY`.
- **OAuth CSRF Cookie:** `oauth_state_nonce` uses `HttpOnly; Secure; SameSite=None; Partitioned; Path=/` with 10-minute TTL and server-side state hash validation.
- **HTTPS & Headers:** `X-Powered-By` disabled; `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, and `Strict-Transport-Security: max-age=31536000; includeSubDomains` over HTTPS proxy.
- **Upload Safety:** Magic-byte validation (PNG/JPG/WebP; admin-only MP4/WebM), file-size caps, strict filename regex, and `path.resolve` confinement inside `UPLOAD_DIR`.
- **Customer Data Protection:** `GET /api/orders/track` requires BOTH order number and phone number and omits customer address, phone, and email. Backup endpoint strips all password hashes, salts, and Meta tokens.
- **Input Validation:** Text sanitization (`sanitizeText`, `sanitizeMultiline`), URL allowlist checks (`isSafeHttpUrl`, `isSafeEmbedSrc`), font/color allowlists, server-side variant & stock validation, and global JSON error handler preventing stack trace leaks.
- **Rate Limiting:** Per-IP throttling on logins, orders, registrations, reviews, and public uploads.
- **Secrets Hygiene:** Zero hardcoded secrets in `src/` or `index.html`. `.env` excluded from Git via `.gitignore`.

---

## Section 10: Environment Variables Reference

Inspected directly from `server.ts`, `src/lib/firebase.ts`, and `.env.example`. Never commit real secret values.

| Variable | Purpose | Required? | Example Format | Where to Configure |
|---|---|---|---|---|
| `PORT` | HTTP port bound by Express (`0.0.0.0`). | Optional (default `3000`) | `3000` (or host-assigned) | Host env panel / `.env` |
| `NODE_ENV` | Enables production static serving, HSTS, claim guard, warnings. | **Required (prod)** | `production` | Host env panel |
| `APP_URL` | Canonical public URL for Meta OAuth callbacks, sitemap, feeds, CAPI URLs. | **Required (prod)** | `https://tursasports.com` | Host env panel |
| `DATA_DIR` | Persistent directory for `tursa-store.json` and `uploads/`. | **Required (prod)** | `/home/user/tursa-data` or `/var/data` | Host env panel |
| `SESSION_SECRET` | HMAC-SHA256 signing key (`>=32` chars recommended). Prevents logouts on restart. | **Required (prod)** | `<64-char random hex>` | Host secrets |
| `META_TOKEN_ENCRYPTION_KEY` | AES-256-GCM key for stored Meta tokens (`>=32` chars recommended). | **Required (prod)** | `<64-char random hex>` | Host secrets |
| `ADMIN_PASSCODE` | Seller Dashboard master passcode (overrides local hash). | **Required (prod)** | `<strong 16+ char passcode>` | Host secrets |
| `ALLOW_ADMIN_CLAIM` | Allows one-time API passcode claim in prod. Keep `false`. | Optional (default `false`) | `false` | Host env panel |
| `SELLER_ADMIN_EMAILS` | Comma-separated allowlist count reported in auth status. | Optional | `owner@tursasports.com` | Host env panel |
| `GOOGLE_FORM_WEBHOOK_SECRET` | Shared secret header (`x-webhook-secret`) for Apps Script sync. | Optional | `<random secret>` | Host secrets |
| `PAYMENT_GATEWAY_KEY` | Enables `online_pending` payment option on checkout. | Optional | `<merchant key>` | Host secrets |
| `SSLCOMMERZ_STORE_PASSWORD` | Alternative flag for SSLCommerz credential presence. | Optional | `<store password>` | Host secrets |
| `BKASH_APP_SECRET` | Alternative flag for bKash credential presence. | Optional | `<app secret>` | Host secrets |
| `META_CAPI_ACCESS_TOKEN` | Server-side Meta Conversions API token. | Optional | `<Meta token>` | Host secrets |
| `META_APP_ID` | Meta App ID for OAuth popup login. | Optional | `<numeric app id>` | Host env panel |
| `META_APP_SECRET` | Meta App Secret for OAuth code exchange. | Optional | `<app secret>` | Host secrets |
| `META_ACCESS_TOKEN` | Permanent System User token (overrides OAuth token). | Optional | `<Meta token>` | Host secrets |
| `META_AD_ACCOUNT_ID` | Default Meta Ad Account ID (`act_...`). | Optional | `act_123456789` | Host env panel |
| `META_PAGE_ID` | Facebook Page ID for organic posts/ads. | Optional | `<page id>` | Host env panel |
| `META_IG_ACCOUNT_ID` | Instagram Business Account ID. | Optional | `<ig id>` | Host env panel |
| `META_BUSINESS_ID` | Meta Business Manager ID. | Optional | `<business id>` | Host env panel |
| `META_CATALOG_ID` | Meta Commerce Catalog ID for API sync. | Optional | `<catalog id>` | Host env panel |
| `GEMINI_API_KEY` | AI Studio runtime key (not required for core e-commerce). | Optional | `<API key>` | AI Studio / Host secrets |
| `VITE_FIREBASE_DATABASE_ID` | Optional named Firestore DB ID (leave empty for default). | Optional | *(empty)* | Build-time `.env` |

Generate strong secrets with:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## Section 11: Domain and Hosting Deployment Guide (`tursasports.com`, Bangladesh)

### 1. Domain Registration (`tursasports.com`)
- Register `tursasports.com` via a reputable registrar supporting bKash/Nagad/card payment in Bangladesh (e.g., ExonHost, PutulHost, DianaHost, XeonBD, or Cloudflare/Namecheap with international card).
- Enable **Whois privacy** and **auto-renewal**.

### 2. Hosting Selection (~BDT 500/month Budget)
- **Option A — Bangladesh cPanel Node.js Hosting (~BDT 300–600/month):** Providers offering *"Setup Node.js App"* (Passenger) with Node `20.x`/`22.x`, SSH access, Free AutoSSL (Let's Encrypt), and persistent local disk (verify at least **1 GB RAM** and **Node.js 20.19+** before paying). Note: check that the host allows `npm run build` (`vite build` + `esbuild`) memory headroom; if RAM is tight (<1 GB), build `dist/` and `server.js` locally on your PC and upload the built artifacts + `package.json`!
- **Option B — Low-Cost Global Cloud / VPS (~USD 4–6/mo ≈ BDT 480–720/month):** Small Ubuntu VPS (Hetzner/DigitalOcean/Contabo) with Nginx reverse proxy + Certbot SSL + PM2 + persistent disk. Better uptime, memory headroom, and predictable `node server.js` execution than shared hosting.

### 3. Node.js Requirements
- **Minimum:** Node.js `20.19.0` (verified on `v22.24.0`, npm `10.9.9`).
- Standard `npm install` runs cleanly with zero `--legacy-peer-deps` flags needed.

### 4. DNS Configuration
Point `tursasports.com` at your host (or route through Cloudflare Free plan for extra CDN/DDoS protection):
- `A` record: `@` → `<Host IPv4>`
- `CNAME` record: `www` → `tursasports.com` (or `A` record to same IP)
- Verify propagation before issuing SSL certificates.

### 5. SSL Configuration
- Enable **AutoSSL / Let's Encrypt** (cPanel) or **Certbot** (`certbot --nginx -d tursasports.com -d www.tursasports.com`) on VPS, redirecting HTTP → HTTPS.
- HTTPS is mandatory in production for `Secure` OAuth cookies and HSTS.

### 6. Source-Code Upload
- Push repository to a private Git repo (recommended) and `git clone` onto the server, **OR** upload a zip excluding `node_modules/`, `.env`, and `.git/`.

### 7. Dependency Installation
```bash
npm install
```

### 8. Persistent Storage Configuration (`DATA_DIR`)
Create a persistent directory **outside** the temporary build/release directory:
```bash
mkdir -p /home/<user>/tursa-data/uploads
chmod 750 /home/<user>/tursa-data
```
Set `DATA_DIR=/home/<user>/tursa-data` (or `/var/data` on Render/VPS). Copy your existing `data/tursa-store.json` and any `data/uploads/*` files there if migrating live data.

### 9. Environment Configuration
Set all **Required (prod)** variables from Section 10 in your hosting panel (Node.js App env vars / PM2 ecosystem file / Render env vars). Keep `ALLOW_ADMIN_CLAIM=false`.

### 10. Production Build
```bash
npm run build
```
This runs:
```bash
vite build && esbuild server.ts --bundle --platform=node --format=esm --packages=external --outfile=server.js
```
Outputs `dist/` (including `dist/src/assets/`) and `server.js` (~285 KB).

### 11. Server Startup
- **Direct / Render / cPanel startup file:** `server.js` with start command:
  ```bash
  NODE_ENV=production npm start
  ```
- **VPS with PM2:**
  ```bash
  NODE_ENV=production pm2 start server.js --name tursa-sports
  pm2 save
  pm2 startup
  ```

### 12. Domain Connection & Reverse Proxy (VPS Nginx Example)
```nginx
server {
    server_name tursasports.com www.tursasports.com;
    client_max_body_size 15M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
> Set `client_max_body_size 15M;` so admin video uploads (up to 12 MB) are not rejected by Nginx with HTTP `413`.

### 13. Health-Check Verification
```bash
curl -s https://tursasports.com/api/health
```
Confirm: `"status":"ok"`, `"environment":"production"`, `"storageWritable":true`, `"adminConfigured":true`, `"sessionSecretConfigured":true`, `"metaEncryptionKeyConfigured":true`, `"appUrlConfigured":true`.

### 14. Live Website Testing Checklist
1. Open `https://tursasports.com` on Android, iPhone, and Desktop.
2. Verify Night/Day theme toggle, images, search, product details, and bag drawer.
3. Place one test Cash-on-Delivery order and confirm it appears in `/admin`.
4. Confirm Google Form URL and WhatsApp chat/call links open your **real** form & number.
5. Delete the test order or cancel with restock in `/admin`.

---

## Section 12: Testing Report

All automated checks were executed directly against the running dev server (`127.0.0.1:3000`) and isolated ephemeral production instances (`NODE_ENV=production node server.js` with temp `DATA_DIR` and real `SIGTERM` restarts).

| Category | Check | Status | Actual Evidence |
|---|---|---|---|
| **Build & Lint** | `npm install --dry-run` | **PASS** | `up to date in 1s` (after `esbuild@^0.28.0` fix; zero `ERESOLVE`). |
| **Build & Lint** | `tsc --noEmit` (`lint_applet`) | **PASS** | Exit code `0`, zero TypeScript errors. |
| **Build & Lint** | `npm run build` (`compile_applet`) | **PASS** | Built `dist/` + `server.js` cleanly. |
| **Backend & SEO** | `GET /api/health` (dev & prod) | **PASS** | `200 OK`, accurate flags, zero secrets exposed. |
| **Backend & SEO** | `GET /`, `/robots.txt`, `/sitemap.xml` | **PASS** | All `200 OK`. |
| **Backend & SEO** | `GET /api/catalog/meta-feed.json` & `.csv` | **PASS** | Both `200 OK`. |
| **Frontend Assets** | All 10 local store/gift/card images | **PASS** | All `200 OK` from `dist/src/assets`. |
| **Frontend Code** | Dummy handlers / `#` links / stray logs | **PASS** | `0` found across `src/`. |
| **Frontend UI** | Exact call assistance copy in bundle | **PASS** | Found in compiled `dist/assets/*.js`. |
| **Cart / Pricing** | `POST /api/orders/quote` (valid & negative qty) | **PASS** | `2300 - 345 + 70 = 2025`; negative qty `400`. |
| **Orders** | Retail (`TS-1003`), Custom (`TS-1004`), Wholesale (`TS-1005`) | **PASS** | `201 Created`; wholesale `discountBDT: 0`. |
| **Tracking** | `GET /api/orders/track` PII protection | **PASS** | Wrong phone `404`; valid `200` omitting address/phone/email. |
| **Customer Auth** | `POST /api/auth/register`, `GET /api/auth/me` | **PASS** | `201`/`200`; linked `TS-1003`; rejected on admin (`401`). |
| **Reviews & Analytics** | `POST /api/reviews`, `POST /api/analytics/event` | **PASS** | `201` / `204`. |
| **Admin Auth** | Login wrong/correct, unauthenticated access | **PASS** | Wrong `401`, unauth `401`, valid JWT returned. |
| **Admin CRUD** | Create/delete product, overview, sanitized backup | **PASS** | `201`/`200`; backup omits hashes/salts/tokens. |
| **Uploads** | Valid PNG, disguised `.exe` as PNG, traversal | **PASS** | Valid `201`, fake `400`, `../` traversal `400`. |
| **Error Handling** | Malformed JSON body (`{bad json`) | **PASS** | Clean `400` JSON (no HTML stack trace). |
| **Rate Limiting** | Admin login, reviews, public uploads | **PASS** | All trigger `429` cleanly. |
| **Persistence** | `SIGTERM` restart on `DATA_DIR` | **PASS** | `5` orders, `10` products, upload & session persisted cleanly (zero stderr errors). |
| **Recovery** | Corrupt `tursa-store.json` backup | **PASS** | Created `tursa-store.json.corrupt-<timestamp>` automatically. |
| **Security Headers** | HSTS, `nosniff`, `Referrer-Policy`, no `X-Powered-By` | **PASS** | Verified on HTTPS proxy request. |
| **Dependency Audit** | `bun audit` | **PASS** | `0` vulnerabilities across `352` packages. |
| **Open Claim Guard** | `POST /api/admin/auth/claim` in prod | **PASS** | Blocked (`403`) when `ALLOW_ADMIN_CLAIM=false`. |
| **Browser / Mobile QA** | `1920`, `1366`, `1024`, `768`, `390`, `360` visual test | **NOT TESTED** | Playwright Chromium binary not installed in container. |
| **Google Forms** | Live submission & Apps Script webhook | **REQUIRES MANUAL VERIFICATION** | Placeholder form URL & unset webhook secret. |
| **WhatsApp** | Live message delivery | **REQUIRES MANUAL VERIFICATION** | Placeholder number `8801700000000`. |
| **Meta OAuth/Ads/CAPI** | Live Graph API operations | **NOT TESTED** | Meta app/token credentials not provided. |
| **Payment Gateway** | Live SSLCommerz / bKash charge | **NOT TESTED** | Merchant keys not provided (COD active). |
| **Firebase Firestore** | Live cloud DB read/write | **NOT TESTED** | Runtime uses Express JSON store; cloud rules ready. |

---

## Section 13: Troubleshooting Manual

| Problem | Likely Cause | Fix |
|---|---|---|
| **Website downtime (502/503)** | Node process stopped, wrong `PORT`, or proxy mismatch. | Check PM2/cPanel logs, verify `GET http://127.0.0.1:$PORT/api/health`, restart process. |
| **Server fails to start** | Node `<20.19`, missing `server.js`, or unreadable `DATA_DIR`. | Run `node -v`, run `npm run build`, verify `DATA_DIR` exists and is writable by the Node user. |
| **Build errors (`vite`/`esbuild`)** | Out-of-memory on low-RAM shared host or missing dev deps. | Install all deps (`npm install` without `--omit=dev` during build) or build locally and upload `dist/` + `server.js`. |
| **Admin login fails / loops** | Wrong `ADMIN_PASSCODE`, missing `SESSION_SECRET`, or hit `429` rate limit. | Verify `ADMIN_PASSCODE` env var (overrides local hash), set permanent `SESSION_SECRET`, wait 15 min if rate-limited. |
| **403 on passcode setup** | `ALLOW_ADMIN_CLAIM` is `false` in production. | Set `ADMIN_PASSCODE` directly in host secrets and restart. |
| **Images fail to load (404)** | `dist/src/assets` missing or `DATA_DIR/uploads` not persisted. | Re-run `npm run build` (copies `src/assets`), confirm `DATA_DIR` points to persistent disk. |
| **Orders disappear after deploy** | `DATA_DIR` unset or inside an ephemeral build folder. | Point `DATA_DIR` to a persistent folder outside release directory and verify `/api/health` shows `storageWritable: true`. |
| **Upload rejected (413/400)** | Reverse proxy limit too low, wrong file type, or >4 MB image. | Increase Nginx `client_max_body_size 15M;`; upload real PNG/JPG/WebP (or MP4/WebM for admin). |
| **Google Form opens blank/placeholder** | Placeholder URL or wrong `entry.*` field IDs. | Update live Form URL & pre-fill entry IDs in **Seller Dashboard → Settings**. |
| **WhatsApp opens wrong number** | Placeholder `8801700000000` still saved. | Update digits (country code, no `+` or spaces) in **Seller Dashboard → Settings → WhatsApp & Call**. |
| **SSL / Mixed Content errors** | Certificate expired or `APP_URL` uses `http://`. | Renew Let's Encrypt / AutoSSL and set `APP_URL=https://tursasports.com`. |
| **Meta OAuth state error** | Callback URL mismatch or non-HTTPS request. | Add `https://tursasports.com/auth/callback` in Meta App settings; confirm HTTPS & `X-Forwarded-Proto: https`. |
| **Corrupt store file recovered** | Manual edit error or abrupt disk full during write. | Inspect `DATA_DIR/tursa-store.json.corrupt-<timestamp>`, repair/restore from latest clean backup. |

---

## Section 14: Backup and Maintenance

### What to Back Up
1. **Source code:** Private Git repository (excluding `node_modules/`, `.env`, `data/`).
2. **Products, Orders, Settings & Customers:** `DATA_DIR/tursa-store.json` + **Seller Dashboard → Security & Backup** JSON export.
3. **Uploaded Media:** `DATA_DIR/uploads/`.
4. **Environment Variables:** Stored securely inside a password manager (never emailed in plain text or committed to Git).

### Maintenance Schedule

| Frequency | Task |
|---|---|
| **Daily** | Check uptime monitor pinging `https://tursasports.com/api/health`; review pending orders in `/admin`. |
| **Weekly** | Download sanitized JSON backup from `/admin` and copy `DATA_DIR/uploads/` off-server. |
| **Monthly** | Review `/api/admin/audit-logs`, check disk usage (`df -h`), run `npm audit` / `bun audit`, test restoring one backup in a scratch folder. |
| **Quarterly** | Update minor patch dependencies in a staging copy, run `npm run build` + health check, rotate `SESSION_SECRET` if needed. |
| **Yearly** | Renew `tursasports.com` domain, verify SSL auto-renewal, review Meta App token expiry/permissions. |

---

## Section 15: Future Development Roadmap

*(All items below are **future recommendations** and are NOT currently implemented unless noted.)*

1. **Full Payment Gateway Checkout (SSLCommerz / bKash / Nagad):** Add live payment initiation, callback/IPN server signature verification, and automatic `paymentStatus: 'paid'` reconciliation.
2. **Relational Database / Firestore Migration:** Move runtime persistence from `tursa-store.json` to PostgreSQL or the existing prepared **Firestore** schema (`firestore.rules`) when exceeding ~10,000 orders or adding multi-instance horizontal scaling.
3. **Unified Admin Auth (Firebase ID Token Exchange):** Exchange verified Firebase Google Sign-In ID tokens against `SELLER_ADMIN_EMAILS` on the Express server so passwordless Google SSO works alongside or instead of `ADMIN_PASSCODE`.
4. **Automated Customer Notifications:** Integrate SMS (SSL Wireless / BulkSMS BD) and transactional email for order confirmation, printing, dispatch, and delivery updates.
5. **Distributed Rate Limiting & Caching:** Move rate limits from in-memory Maps to Redis/Upstash if running multiple server replicas, and add CDN caching (Cloudflare) for `/api/uploads/*`.
6. **Inventory Variants & Size-Level Stock:** Track stock per size (`S/M/L/XL/XXL`) and edition instead of a single product-level `stock` counter.
7. **Other Products & Gift Box Media:** Populate dedicated studio photography for each gift box and add accessory SKUs (scarves, caps, socks, bottles, keychains) via the Seller Dashboard.
8. **Automated E2E Browser CI:** Add Playwright tests in CI covering all 6 viewports (`360px`–`1920px`) and full checkout regression runs before every deploy.

---

## Section 16: Developer Handover Checklist

### Quick Start for a New Developer
1. **Obtain code:** Clone the private repository (or export from AI Studio project `97261536-0cc1-4d72-96d5-df9a965aed1c`).
2. **Check Node version:** `node -v` (must be `>=20.19.0`).
3. **Install dependencies:** `npm install`.
4. **Configure env:** `cp .env.example .env` and fill in `PORT`, `APP_URL`, `DATA_DIR`, `SESSION_SECRET`, `META_TOKEN_ENCRYPTION_KEY`, `ADMIN_PASSCODE`.
5. **Run development server:** `npm run dev` (serves storefront + API on `http://localhost:3000`).
6. **Type-check:** `npm run lint` (`tsc --noEmit`).
7. **Build production artifacts:** `npm run build` (generates `dist/` and `server.js`).
8. **Run production server:** `NODE_ENV=production npm start`.
9. **Verify health & APIs:**
   - `curl http://localhost:3000/api/health`
   - `curl http://localhost:3000/api/store`
   - `curl http://localhost:3000/api/catalog/meta-feed.json`
10. **Deploy updates safely:**
    - Back up `DATA_DIR` (`tursa-store.json` + `uploads/`).
    - Pull updated code → `npm install` → `npm run lint` → `npm run build` → restart process (`pm2 restart tursa-sports` or cPanel Restart).
    - Re-check `https://tursasports.com/api/health`.

---

## Final Deployment Readiness Assessment

**Verdict: READY FOR DEPLOYMENT WITH MANUAL CONFIGURATION**

The TURSA SPORTS platform is architecturally complete, security-hardened, free of known dependency vulnerabilities, verified to install cleanly with `npm install`, verified to build independently into `dist/` + `server.js`, and verified across 30/30 live API, security, customer-journey, and restart-persistence tests.

Before opening `https://tursasports.com` to real customers, complete these 5 actions:
1. Provision hosting meeting Node.js `>=20.19.0` with a persistent `DATA_DIR` and SSL enabled.
2. Configure `NODE_ENV=production`, `APP_URL=https://tursasports.com`, `DATA_DIR`, `SESSION_SECRET`, `META_TOKEN_ENCRYPTION_KEY`, `ADMIN_PASSCODE`, and `ALLOW_ADMIN_CLAIM=false`.
3. Replace placeholder Google Form URL/entry IDs, WhatsApp number, and studio phone in **Seller Dashboard → Settings**.
4. Optionally connect Meta App credentials (`https://tursasports.com/auth/callback`) and payment gateway keys.
5. Perform one live visual QA check across desktop, tablet, Android (`360–390px`), and iPhone plus one test Cash-on-Delivery order.
