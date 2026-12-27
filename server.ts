import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type Request, type Response, type NextFunction } from 'express';
import {
  INITIAL_BLOG_POSTS,
  INITIAL_CAMPAIGNS,
  INITIAL_CATEGORIES,
  INITIAL_CUSTOM_DESIGNS,
  INITIAL_FABRICS,
  INITIAL_FEATURE_CARDS,
  INITIAL_FILTER_ATTRIBUTES,
  INITIAL_GIFT_BOXES,
  INITIAL_HERO_SLIDES,
  INITIAL_HOMEPAGE_SECTIONS,
  INITIAL_INFO_PAGES,
  INITIAL_OFFERS,
  INITIAL_PRODUCTS,
  INITIAL_REVIEWS,
  INITIAL_SETTINGS,
} from './src/data/seed.ts';
import type {
  ActionButtonSystemSettings,
  AdCampaign,
  AdObjective,
  AnalyticsSummary,
  AuditLogEntry,
  BlogPost,
  ButtonColorKey,
  ButtonStyleConfig,
  ButtonWidthMode,
  Campaign,
  Category,
  CustomDesign,
  CustomerAccountPublic,
  EditionType,
  ExtendedThemeColors,
  FabricOption,
  FilterAttribute,
  GiftBoxDesign,
  GradientDirection,
  HeroSlide,
  HomepageFeatureCard,
  HomepageSection,
  HoverAnimation,
  InfoPage,
  KitType,
  MetaAssetOption,
  MetaCampaignInsightRow,
  MetaCatalogSyncStatus,
  MetaConnectionStatus,
  MetaInsightsMetrics,
  Offer,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
  Review,
  ReviewStatus,
  ServerQuote,
  ServerQuoteLine,
  ShadowIntensity,
  SiteSettings,
  SizeType,
  SleeveType,
  SocialPost,
  SocialPostPublishResult,
  TypographySettings,
  TypographyViewportScale,
  TeamKind,
} from './src/types.ts';
import {
  BUTTON_COLOR_KEYS,
  DEFAULT_EDITORIAL_PALETTE,
  DEFAULT_MINT_PALETTE,
} from './src/lib/colorPresets.ts';
import {
  ACTION_BUTTON_KEYS,
  DEFAULT_ACTION_BUTTON_SYSTEM,
  DEFAULT_CHAMPAGNE_GOLD_BUTTON,
} from './src/lib/buttonSystem.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const ALLOW_ADMIN_CLAIM = process.env.ALLOW_ADMIN_CLAIM === 'true';
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'tursa-store.json');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');

// Session signing key from env or cryptographically random in-memory key
const HAS_SESSION_SECRET_ENV = Boolean(
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16,
);
const SESSION_SECRET = HAS_SESSION_SECRET_ENV
  ? (process.env.SESSION_SECRET as string)
  : crypto.randomBytes(32).toString('hex');

const ENV_ADMIN_PASSCODE = (process.env.ADMIN_PASSCODE || '').trim();
const WEBHOOK_SECRET = (process.env.GOOGLE_FORM_WEBHOOK_SECRET || '').trim();
const META_CAPI_ACCESS_TOKEN = (process.env.META_CAPI_ACCESS_TOKEN || '').trim();
const ONLINE_PAYMENT_API_KEY = (
  process.env.PAYMENT_GATEWAY_KEY ||
  process.env.SSLCOMMERZ_STORE_PASSWORD ||
  process.env.BKASH_APP_SECRET ||
  ''
).trim();
const SELLER_ADMIN_EMAILS = (process.env.SELLER_ADMIN_EMAILS || '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

// Official Meta Marketing API server-side credentials (never sent to frontend)
const META_API_VERSION = 'v21.0';
const META_APP_ID = (process.env.META_APP_ID || '').trim();
const META_APP_SECRET = (process.env.META_APP_SECRET || '').trim();
const ENV_META_ACCESS_TOKEN = (process.env.META_ACCESS_TOKEN || '').trim();
const ENV_META_AD_ACCOUNT_ID = (process.env.META_AD_ACCOUNT_ID || '').trim();
const ENV_META_PAGE_ID = (process.env.META_PAGE_ID || '').trim();
const ENV_META_IG_ACCOUNT_ID = (process.env.META_IG_ACCOUNT_ID || '').trim();
const ENV_META_BUSINESS_ID = (process.env.META_BUSINESS_ID || '').trim();
const ENV_META_CATALOG_ID = (process.env.META_CATALOG_ID || '').trim();
const HAS_META_ENC_KEY_ENV = Boolean(process.env.META_TOKEN_ENCRYPTION_KEY?.trim());
const META_TOKEN_ENC_KEY = crypto
  .createHash('sha256')
  .update(process.env.META_TOKEN_ENCRYPTION_KEY || SESSION_SECRET, 'utf8')
  .digest();
const APP_URL = (process.env.APP_URL || '').trim().replace(/\/+$/, '');

interface StoredCustomerAccount extends CustomerAccountPublic {
  passwordHash: string;
  passwordSalt: string;
}

interface AnalyticsEventRecord {
  id: string;
  type: 'product_view' | 'add_to_cart' | 'begin_checkout' | 'purchase' | 'campaign_view' | 'campaign_click' | 'search';
  label: string;
  productId?: string;
  campaignId?: string;
  valueBDT?: number;
  at: string;
}

interface StoredMetaOAuth {
  accessToken: string | null; // AES-256-GCM encrypted string (enc:v1:iv:tag:cipher)
  pageAccessToken?: string | null; // AES-256-GCM encrypted string
  tokenExpiresAt?: string | null;
  connectedAt?: string | null;
  lastValidatedAt?: string | null;
  businessId: string | null;
  businessName?: string | null;
  adAccountId: string | null;
  adAccountName?: string | null;
  adAccountCurrency?: string | null;
  businessCountryCode?: string | null;
  pageId: string | null;
  pageName?: string | null;
  instagramAccountId: string | null;
  instagramUsername?: string | null;
  catalogId: string | null;
  catalogName?: string | null;
  pixelId: string | null;
  grantedPermissions?: string[];
  availablePages?: MetaAssetOption[];
  availableAdAccounts?: MetaAssetOption[];
  availableBusinesses?: MetaAssetOption[];
  availableCatalogs?: MetaAssetOption[];
  availablePixels?: MetaAssetOption[];
}

interface StoredMetaCatalogSync {
  lastSyncedAt?: string;
  lastMode?: 'meta_batch' | 'feed_ready' | 'failed';
  pendingChanges: boolean;
  lastUpdatedCount: number;
  lastDeletedCount: number;
  lastError?: string;
}

interface StoreData {
  products: Product[];
  categories: Category[];
  filterAttributes: FilterAttribute[];
  giftBoxes: GiftBoxDesign[];
  offers: Offer[];
  heroSlides: HeroSlide[];
  homepageSections: HomepageSection[];
  campaigns: Campaign[];
  infoPages: InfoPage[];
  blogPosts: BlogPost[];
  adCampaigns: AdCampaign[];
  socialPosts: SocialPost[];
  metaOAuth: StoredMetaOAuth;
  metaCatalogSync: StoredMetaCatalogSync;
  metaDeletedProductIds: string[];
  customDesigns: CustomDesign[];
  fabrics: FabricOption[];
  reviews: Review[];
  orders: OrderRecord[];
  customers: StoredCustomerAccount[];
  auditLogs: AuditLogEntry[];
  analyticsEvents: AnalyticsEventRecord[];
  settings: SiteSettings;
  adminPasscodeHash: string | null;
  adminPasscodeSalt: string | null;
  orderCounter: number;
}

function ensureDirectories() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

function defaultStore(): StoreData {
  return {
    products: structuredClone(INITIAL_PRODUCTS),
    categories: structuredClone(INITIAL_CATEGORIES),
    filterAttributes: structuredClone(INITIAL_FILTER_ATTRIBUTES),
    giftBoxes: structuredClone(INITIAL_GIFT_BOXES),
    offers: structuredClone(INITIAL_OFFERS),
    heroSlides: structuredClone(INITIAL_HERO_SLIDES),
    homepageSections: structuredClone(INITIAL_HOMEPAGE_SECTIONS),
    campaigns: structuredClone(INITIAL_CAMPAIGNS),
    infoPages: structuredClone(INITIAL_INFO_PAGES),
    blogPosts: structuredClone(INITIAL_BLOG_POSTS),
    adCampaigns: [],
    socialPosts: [],
    metaOAuth: {
      accessToken: null,
      pageAccessToken: null,
      businessId: null,
      adAccountId: null,
      pageId: null,
      instagramAccountId: null,
      catalogId: null,
      pixelId: null,
      grantedPermissions: [],
      availablePages: [],
      availableAdAccounts: [],
      availableBusinesses: [],
      availableCatalogs: [],
      availablePixels: [],
    },
    metaCatalogSync: {
      pendingChanges: true,
      lastUpdatedCount: 0,
      lastDeletedCount: 0,
    },
    metaDeletedProductIds: [],
    customDesigns: structuredClone(INITIAL_CUSTOM_DESIGNS),
    fabrics: structuredClone(INITIAL_FABRICS),
    reviews: structuredClone(INITIAL_REVIEWS),
    orders: [
      {
        id: 'ord-seed-1001',
        orderNumber: 'TS-1001',
        type: 'retail',
        customerName: 'Sajib Rahman',
        phone: '+880 1711-234567',
        deliveryZone: 'inside_dhaka',
        address: 'Block D, Road 4, Aftabnagar, Dhaka',
        offerId: 'offer-couple-goal-15',
        offerTitle: '15% Couple Goal',
        itemsSummary: 'Real Madrid Home Match Jersey 24/25 ×1, FC Barcelona Blaugrana Home Jersey 24/25 ×1',
        items: [
          {
            productId: 'real-madrid-home-2425',
            name: 'Home Match Jersey 24/25',
            size: 'L',
            sleeve: 'Half Sleeve',
            edition: 'Player Edition',
            giftBox: true,
            quantity: 1,
            unitPriceBDT: 1500,
            giftBoxFeeBDT: 180,
            lineSubtotalBDT: 1500,
          },
          {
            productId: 'barcelona-home-2425',
            name: 'Blaugrana Home Jersey 24/25',
            size: 'M',
            sleeve: 'Half Sleeve',
            edition: 'BD Premium',
            giftBox: false,
            quantity: 1,
            unitPriceBDT: 1120,
            giftBoxFeeBDT: 0,
            lineSubtotalBDT: 1120,
          },
        ],
        quantityTotal: 2,
        subtotalBDT: 2620,
        discountBDT: 393,
        giftBoxTotalBDT: 180,
        deliveryChargeBDT: 70,
        finalTotalBDT: 2477,
        paymentMethod: 'cod',
        paymentStatus: 'unpaid',
        trackingNote: 'Packed at Aftabnagar studio — scheduled for Dhaka rider pickup.',
        notificationsSent: [
          {
            at: new Date(Date.now() - 86_400_000 * 2).toISOString(),
            channel: 'system',
            message: 'Order TS-1001 recorded successfully.',
          },
        ],
        status: 'Confirmed',
        createdAt: new Date(Date.now() - 86_400_000 * 2).toISOString(),
      },
      {
        id: 'ord-seed-1002',
        orderNumber: 'TS-1002',
        type: 'wholesale',
        customerName: 'Nayeem Sports House',
        phone: '+880 1819-654321',
        deliveryZone: 'outside_dhaka',
        address: 'Station Road Market, Bogura',
        deliveryDate: new Date(Date.now() + 86_400_000 * 6).toISOString().slice(0, 10),
        itemsSummary: 'Real Madrid Home Match Jersey 24/25 ×15 (Wholesale)',
        items: [
          {
            productId: 'real-madrid-home-2425',
            name: 'Home Match Jersey 24/25',
            size: 'L',
            sleeve: 'Half Sleeve',
            edition: 'BD Premium',
            giftBox: false,
            quantity: 15,
            unitPriceBDT: 720,
            giftBoxFeeBDT: 0,
            lineSubtotalBDT: 10800,
          },
        ],
        quantityTotal: 15,
        subtotalBDT: 10800,
        discountBDT: 0,
        giftBoxTotalBDT: 0,
        deliveryChargeBDT: 350,
        finalTotalBDT: 11150,
        paymentMethod: 'cod',
        paymentStatus: 'unpaid',
        trackingNote: 'Batch size verification complete.',
        notificationsSent: [],
        status: 'Printing',
        createdAt: new Date(Date.now() - 86_400_000).toISOString(),
      },
    ],
    customers: [],
    auditLogs: [
      {
        id: 'audit-init',
        at: new Date().toISOString(),
        actor: 'system',
        action: 'STORE_BOOT',
        target: 'store',
        summary: 'TURSA SPORTS CMS schema initialized.',
      },
    ],
    analyticsEvents: [],
    settings: structuredClone(INITIAL_SETTINGS),
    adminPasscodeHash: null,
    adminPasscodeSalt: null,
    orderCounter: 1003,
  };
}

let store: StoreData = defaultStore();

function mergeSettings(saved: Partial<SiteSettings> | undefined): SiteSettings {
  const s = saved || {};
  return {
    ...INITIAL_SETTINGS,
    ...s,
    googleFormEntries: {
      ...INITIAL_SETTINGS.googleFormEntries,
      ...(s.googleFormEntries || {}),
    },
    headerNav: (() => {
      if (!Array.isArray(s.headerNav) || s.headerNav.length === 0) {
        return structuredClone(INITIAL_SETTINGS.headerNav);
      }
      const labels = s.headerNav.map((n) => String(n?.label || '').trim());
      const isLegacy7 =
        labels.length === 7 &&
        labels[0] === 'Jerseys' &&
        labels[6] === 'Track Order';
      const isLegacy6 =
        labels.length === 6 &&
        labels[0] === 'Jerseys' &&
        labels[5] === 'Track Order';
      const isLegacy5 =
        labels.length === 5 &&
        labels[0] === 'Shop' &&
        labels[4] === 'About';
      if (isLegacy7 || isLegacy6 || isLegacy5) {
        return structuredClone(INITIAL_SETTINGS.headerNav);
      }
      return s.headerNav;
    })(),
    slideshow: {
      ...INITIAL_SETTINGS.slideshow,
      ...(s.slideshow || {}),
    },
    theme: (() => {
      const upperAccent = String(s.theme?.accentColor || '').toUpperCase();
      const legacyUntouched =
        s.theme &&
        s.theme.displayFont === 'Barlow Condensed' &&
        upperAccent === '#B4F143' &&
        !s.theme.typography;
      if (legacyUntouched) {
        return {
          ...structuredClone(INITIAL_SETTINGS.theme),
          palette: structuredClone(DEFAULT_EDITORIAL_PALETTE),
          actionButtons: structuredClone(DEFAULT_ACTION_BUTTON_SYSTEM),
        };
      }
      const isOldDefaultGold =
        !s.theme?.palette &&
        upperAccent === '#C5A96A' &&
        String(s.theme?.accentHoverColor || '').toUpperCase() === '#D4BC82';
      return {
        ...INITIAL_SETTINGS.theme,
        ...(s.theme || {}),
        ...(isOldDefaultGold
          ? {
              accentColor: INITIAL_SETTINGS.theme.accentColor,
              accentHoverColor: INITIAL_SETTINGS.theme.accentHoverColor,
            }
          : {}),
        typography: s.theme?.typography
          ? sanitizeTypographySettings(s.theme.typography, INITIAL_SETTINGS.theme.typography!)
          : structuredClone(INITIAL_SETTINGS.theme.typography!),
        palette: s.theme?.palette
          ? sanitizeExtendedPalette(s.theme.palette, DEFAULT_EDITORIAL_PALETTE)
          : structuredClone(DEFAULT_EDITORIAL_PALETTE),
        actionButtons: s.theme?.actionButtons
          ? sanitizeActionButtonSystem(s.theme.actionButtons, DEFAULT_ACTION_BUTTON_SYSTEM)
          : structuredClone(DEFAULT_ACTION_BUTTON_SYSTEM),
      };
    })(),
    featureCards:
      Array.isArray(s.featureCards) && s.featureCards.length > 0
        ? sanitizeFeatureCards(s.featureCards, INITIAL_FEATURE_CARDS)
        : structuredClone(INITIAL_FEATURE_CARDS),
    announcementLoyaltyLabel:
      typeof s.announcementLoyaltyLabel === 'string' && s.announcementLoyaltyLabel.trim()
        ? sanitizeText(s.announcementLoyaltyLabel, 40)
        : INITIAL_SETTINGS.announcementLoyaltyLabel,
    announcementLoyaltyDestination:
      typeof s.announcementLoyaltyDestination === 'string' && s.announcementLoyaltyDestination.trim()
        ? sanitizeText(s.announcementLoyaltyDestination, 120)
        : INITIAL_SETTINGS.announcementLoyaltyDestination,
    typographyDraft: s.typographyDraft
      ? sanitizeTypographySettings(s.typographyDraft, INITIAL_SETTINGS.theme.typography!)
      : null,
    colorDraft: s.colorDraft
      ? sanitizeExtendedPalette(s.colorDraft, DEFAULT_EDITORIAL_PALETTE)
      : null,
    actionButtonsDraft: s.actionButtonsDraft
      ? sanitizeActionButtonSystem(s.actionButtonsDraft, DEFAULT_ACTION_BUTTON_SYSTEM)
      : null,
    whatsappConfig: {
      ...INITIAL_SETTINGS.whatsappConfig,
      ...(s.whatsappConfig || {}),
      number: s.whatsappConfig?.number || s.whatsappNumber || INITIAL_SETTINGS.whatsappConfig.number,
      phoneNumber: s.whatsappConfig?.phoneNumber || s.shopPhone || INITIAL_SETTINGS.whatsappConfig.phoneNumber,
    },
    mapConfig: {
      ...INITIAL_SETTINGS.mapConfig,
      ...(s.mapConfig || {}),
      storeName: s.mapConfig?.storeName || s.shopName || INITIAL_SETTINGS.mapConfig.storeName,
      fullAddress: s.mapConfig?.fullAddress || s.shopAddress || INITIAL_SETTINGS.mapConfig.fullAddress,
      phone: s.mapConfig?.phone || s.shopPhone || INITIAL_SETTINGS.mapConfig.phone,
      openingHours: s.mapConfig?.openingHours || s.shopHours || INITIAL_SETTINGS.mapConfig.openingHours,
      landmark: s.mapConfig?.landmark || s.shopLandmark || INITIAL_SETTINGS.mapConfig.landmark,
      photos:
        Array.isArray(s.mapConfig?.photos) && s.mapConfig.photos.length > 0
          ? s.mapConfig.photos
          : structuredClone(INITIAL_SETTINGS.mapConfig.photos),
    },
    socialConfig: {
      ...INITIAL_SETTINGS.socialConfig,
      ...(s.socialConfig || {}),
      facebookUrl: s.socialConfig?.facebookUrl || s.facebookUrl || INITIAL_SETTINGS.socialConfig.facebookUrl,
      instagramUrl: s.socialConfig?.instagramUrl || s.instagramUrl || INITIAL_SETTINGS.socialConfig.instagramUrl,
      embeds: Array.isArray(s.socialConfig?.embeds)
        ? s.socialConfig.embeds
        : structuredClone(INITIAL_SETTINGS.socialConfig.embeds),
    },
    trackingConfig: {
      ...INITIAL_SETTINGS.trackingConfig,
      ...(s.trackingConfig || {}),
      serverCapiConfigured: META_CAPI_ACCESS_TOKEN.length > 0,
    },
    paymentDeliveryConfig: {
      ...INITIAL_SETTINGS.paymentDeliveryConfig,
      ...(s.paymentDeliveryConfig || {}),
      onlineGatewayConfigured: ONLINE_PAYMENT_API_KEY.length > 0,
    },
    seoConfig: {
      ...INITIAL_SETTINGS.seoConfig,
      ...(s.seoConfig || {}),
    },
  };
}

function loadStore() {
  ensureDirectories();
  try {
    if (fs.existsSync(STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8')) as Partial<StoreData>;
      const base = defaultStore();
      store = {
        ...base,
        ...parsed,
        heroSlides:
          Array.isArray(parsed.heroSlides) && parsed.heroSlides.length > 0
            ? parsed.heroSlides
            : base.heroSlides,
        categories:
          Array.isArray(parsed.categories) && parsed.categories.length > 0
            ? parsed.categories
            : base.categories,
        filterAttributes:
          Array.isArray(parsed.filterAttributes)
            ? parsed.filterAttributes
            : base.filterAttributes,
        giftBoxes:
          Array.isArray(parsed.giftBoxes) && parsed.giftBoxes.length > 0
            ? parsed.giftBoxes
            : base.giftBoxes,
        blogPosts:
          Array.isArray(parsed.blogPosts) && parsed.blogPosts.length > 0
            ? parsed.blogPosts
            : base.blogPosts,
        adCampaigns: Array.isArray(parsed.adCampaigns) ? parsed.adCampaigns : [],
        socialPosts: Array.isArray(parsed.socialPosts) ? parsed.socialPosts : [],
        metaOAuth: parsed.metaOAuth
          ? {
              ...base.metaOAuth,
              ...parsed.metaOAuth,
              accessToken: parsed.metaOAuth.accessToken || null,
              pageAccessToken: parsed.metaOAuth.pageAccessToken || null,
              businessId: parsed.metaOAuth.businessId || null,
              adAccountId: parsed.metaOAuth.adAccountId || null,
              pageId: parsed.metaOAuth.pageId || null,
              instagramAccountId: parsed.metaOAuth.instagramAccountId || null,
              catalogId: parsed.metaOAuth.catalogId || null,
              pixelId: parsed.metaOAuth.pixelId || null,
            }
          : base.metaOAuth,
        metaCatalogSync: parsed.metaCatalogSync
          ? {
              ...base.metaCatalogSync,
              ...parsed.metaCatalogSync,
            }
          : base.metaCatalogSync,
        metaDeletedProductIds: Array.isArray(parsed.metaDeletedProductIds)
          ? parsed.metaDeletedProductIds
          : [],
        homepageSections:
          Array.isArray(parsed.homepageSections) && parsed.homepageSections.length > 0
            ? parsed.homepageSections
            : base.homepageSections,
        campaigns: Array.isArray(parsed.campaigns) ? parsed.campaigns : base.campaigns,
        infoPages:
          Array.isArray(parsed.infoPages) && parsed.infoPages.length > 0
            ? parsed.infoPages
            : base.infoPages,
        customers: Array.isArray(parsed.customers) ? parsed.customers : [],
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : base.auditLogs,
        analyticsEvents: Array.isArray(parsed.analyticsEvents) ? parsed.analyticsEvents : [],
        reviews: (Array.isArray(parsed.reviews) ? parsed.reviews : base.reviews).map((r) => ({
          ...r,
          status: r.status || (r.approved ? 'approved' : 'pending'),
        })),
        settings: mergeSettings(parsed.settings),
      };
    } else {
      persistStore();
    }
  } catch (err) {
    console.error('Could not read store file, using defaults:', err);
    try {
      if (fs.existsSync(STORE_PATH)) {
        const backupPath = `${STORE_PATH}.corrupt-${Date.now()}`;
        fs.copyFileSync(STORE_PATH, backupPath);
        console.error('Backed up unreadable store file to:', backupPath);
      }
    } catch {
      // Ignore backup write errors
    }
  }
}

function persistStore() {
  try {
    ensureDirectories();
    const tmp = `${STORE_PATH}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(store, null, 2), 'utf8');
    fs.renameSync(tmp, STORE_PATH);
  } catch (err) {
    console.error('Failed to persist store:', err);
  }
}

function logAudit(action: string, target: string, summary: string, actor = 'seller_admin') {
  store.auditLogs.unshift({
    id: `aud-${crypto.randomBytes(4).toString('hex')}`,
    at: new Date().toISOString(),
    actor,
    action,
    target,
    summary: summary.slice(0, 220),
  });
  if (store.auditLogs.length > 250) {
    store.auditLogs.length = 250;
  }
}

// --- Cryptographic Helpers ---
function safeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function hashSecret(secret: string, saltHex: string): string {
  return crypto.scryptSync(secret, Buffer.from(saltHex, 'hex'), 64).toString('hex');
}

function verifySellerPasscode(candidate: string): boolean {
  if (!candidate || typeof candidate !== 'string') return false;
  if (ENV_ADMIN_PASSCODE.length > 0) {
    return safeEqualString(candidate, ENV_ADMIN_PASSCODE);
  }
  if (!store.adminPasscodeHash || !store.adminPasscodeSalt) {
    return false;
  }
  return safeEqualString(hashSecret(candidate, store.adminPasscodeSalt), store.adminPasscodeHash);
}

function createSignedToken(payload: Record<string, unknown>, ttlMs: number): string {
  const body = Buffer.from(
    JSON.stringify({
      ...payload,
      exp: Date.now() + ttlMs,
      nonce: crypto.randomBytes(8).toString('hex'),
    }),
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifySignedToken(token: string): Record<string, unknown> | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  if (!safeEqualString(sigB64, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (typeof parsed?.exp !== 'number' || parsed.exp <= Date.now()) return null;
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

function requireSellerAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const decoded = token ? verifySignedToken(token) : null;
  if (!decoded || decoded.role !== 'seller_admin') {
    res.status(401).json({ error: 'Seller authentication required.' });
    return;
  }
  next();
}

function getAuthenticatedCustomer(req: Request): StoredCustomerAccount | null {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const decoded = token ? verifySignedToken(token) : null;
  if (!decoded || decoded.role !== 'customer' || typeof decoded.cid !== 'string') return null;
  return store.customers.find((c) => c.id === decoded.cid) || null;
}

// --- Validation Helpers ---
const VALID_SIZES = new Set<SizeType>(['S', 'M', 'L', 'XL', 'XXL']);
const VALID_SLEEVES = new Set<SleeveType>(['Half Sleeve', 'Full Sleeve']);
const VALID_EDITIONS = new Set<EditionType>(['Player Edition', 'BD Premium']);
const VALID_STATUSES = new Set<OrderStatus>([
  'Pending',
  'Confirmed',
  'Printing',
  'Dispatched',
  'Delivered',
  'Cancelled',
]);
const VALID_PAYMENT_STATUSES = new Set<PaymentStatus>([
  'unpaid',
  'pending_verification',
  'paid',
  'refunded',
]);
const EWU_ID_REGEX = /^\d{4}-[1-3]-\d{2}-\d{3}$/;
const SCORE_REGEX = /^\d{1,2}\s*-\s*\d{1,2}$/;

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function sanitizeMultiline(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val
    .replace(/\r\n/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function sanitizeColor(val: unknown, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(trimmed)) return trimmed;
  if (/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(\s*,\s*(0|1|0?\.\d+))?\s*\)$/i.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

function sanitizeHexColor(val: unknown, fallback: string): string {
  return sanitizeColor(val, fallback);
}

function sanitizeColorGroup<T extends object>(raw: unknown, fallback: T): T {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const base = fallback as Record<string, string>;
  const out: Record<string, string> = {};
  for (const key of Object.keys(base)) {
    out[key] = sanitizeColor(src[key], base[key]);
  }
  return out as T;
}

function sanitizeExtendedPalette(raw: unknown, fallback: ExtendedThemeColors): ExtendedThemeColors {
  const src = raw && typeof raw === 'object' ? (raw as Partial<ExtendedThemeColors>) : {};
  const buttons = {} as ExtendedThemeColors['buttons'];
  for (const key of BUTTON_COLOR_KEYS) {
    const baseBtn = fallback.buttons[key];
    const inBtn = src.buttons && typeof src.buttons === 'object' ? src.buttons[key] : undefined;
    const rad = Number(inBtn?.radiusPx);
    buttons[key] = {
      bg: sanitizeColor(inBtn?.bg, baseBtn.bg),
      text: sanitizeColor(inBtn?.text, baseBtn.text),
      border: sanitizeColor(inBtn?.border, baseBtn.border),
      hoverBg: sanitizeColor(inBtn?.hoverBg, baseBtn.hoverBg),
      hoverText: sanitizeColor(inBtn?.hoverText, baseBtn.hoverText),
      activeBg: sanitizeColor(inBtn?.activeBg, baseBtn.activeBg),
      disabledBg: sanitizeColor(inBtn?.disabledBg, baseBtn.disabledBg),
      radiusPx: Number.isFinite(rad) ? Math.max(0, Math.min(32, Math.round(rad))) : baseBtn.radiusPx,
    };
  }
  return {
    presetId: typeof src.presetId === 'string' ? sanitizeText(src.presetId, 48) : fallback.presetId,
    global: sanitizeColorGroup(src.global, fallback.global),
    buttons,
    sections: sanitizeColorGroup(src.sections, fallback.sections),
    productOffer: sanitizeColorGroup(src.productOffer, fallback.productOffer),
    forms: sanitizeColorGroup(src.forms, fallback.forms),
    dashboard: sanitizeColorGroup(src.dashboard, fallback.dashboard),
  };
}

const VALID_GRADIENT_DIRS: GradientDirection[] = ['135deg', '90deg', '180deg', '45deg', '160deg'];
const VALID_WIDTH_MODES: ButtonWidthMode[] = ['auto', 'full', 'compact'];
const VALID_SHADOW_INTENSITIES: ShadowIntensity[] = ['none', 'subtle', 'medium', 'strong'];
const VALID_HOVER_ANIMS: HoverAnimation[] = ['none', 'lift', 'glow'];
const VALID_ACTION_BTN_KEYS: ButtonColorKey[] = [...ACTION_BUTTON_KEYS, 'dashboardAction'];

function sanitizeButtonStyleConfig(
  raw: unknown,
  fallback: ButtonStyleConfig,
): ButtonStyleConfig {
  const src = raw && typeof raw === 'object' ? (raw as Partial<ButtonStyleConfig>) : {};
  const clampNum = (val: unknown, fb: number, min: number, max: number, round = true) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return fb;
    const clamped = Math.max(min, Math.min(max, n));
    return round ? Math.round(clamped) : Math.round(clamped * 10) / 10;
  };
  const fw = Number(src.fontWeight);
  return {
    useGradient: typeof src.useGradient === 'boolean' ? src.useGradient : fallback.useGradient,
    gradientStart: sanitizeColor(src.gradientStart, fallback.gradientStart),
    gradientMid: sanitizeColor(src.gradientMid, fallback.gradientMid),
    gradientEnd: sanitizeColor(src.gradientEnd, fallback.gradientEnd),
    gradientDirection: VALID_GRADIENT_DIRS.includes(src.gradientDirection as GradientDirection)
      ? (src.gradientDirection as GradientDirection)
      : fallback.gradientDirection,
    bg: sanitizeColor(src.bg, fallback.bg),
    text: sanitizeColor(src.text, fallback.text),
    border: sanitizeColor(src.border, fallback.border),
    hoverGradientStart: sanitizeColor(src.hoverGradientStart, fallback.hoverGradientStart),
    hoverGradientEnd: sanitizeColor(src.hoverGradientEnd, fallback.hoverGradientEnd),
    hoverBg: sanitizeColor(src.hoverBg, fallback.hoverBg),
    hoverText: sanitizeColor(src.hoverText, fallback.hoverText),
    activeBg: sanitizeColor(src.activeBg, fallback.activeBg),
    disabledBg: sanitizeColor(src.disabledBg, fallback.disabledBg),
    focusColor: sanitizeColor(src.focusColor, fallback.focusColor),
    radiusPx: clampNum(src.radiusPx, fallback.radiusPx, 0, 32),
    heightPx: clampNum(src.heightPx, fallback.heightPx, 32, 64),
    widthMode: VALID_WIDTH_MODES.includes(src.widthMode as ButtonWidthMode)
      ? (src.widthMode as ButtonWidthMode)
      : fallback.widthMode,
    fontSizePx: clampNum(src.fontSizePx, fallback.fontSizePx, 10, 18),
    fontWeight: fw === 500 || fw === 600 || fw === 700 ? fw : fallback.fontWeight,
    letterSpacingPx: clampNum(src.letterSpacingPx, fallback.letterSpacingPx, 0, 4, false),
    uppercase: typeof src.uppercase === 'boolean' ? src.uppercase : fallback.uppercase,
    shadowIntensity: VALID_SHADOW_INTENSITIES.includes(src.shadowIntensity as ShadowIntensity)
      ? (src.shadowIntensity as ShadowIntensity)
      : fallback.shadowIntensity,
    hoverAnimation: VALID_HOVER_ANIMS.includes(src.hoverAnimation as HoverAnimation)
      ? (src.hoverAnimation as HoverAnimation)
      : fallback.hoverAnimation,
    transitionMs: clampNum(src.transitionMs, fallback.transitionMs, 120, 500),
  };
}

function sanitizeActionButtonSystem(
  raw: unknown,
  fallback: ActionButtonSystemSettings,
): ActionButtonSystemSettings {
  const src = raw && typeof raw === 'object' ? (raw as Partial<ActionButtonSystemSettings>) : {};
  const overrides: Partial<Record<ButtonColorKey, Partial<ButtonStyleConfig>>> = {};
  if (src.overrides && typeof src.overrides === 'object') {
    for (const key of VALID_ACTION_BTN_KEYS) {
      const ov = (src.overrides as Record<string, unknown>)[key];
      if (!ov || typeof ov !== 'object') continue;
      const baseOv = {
        ...DEFAULT_CHAMPAGNE_GOLD_BUTTON,
        ...(fallback.overrides?.[key] || {}),
      };
      overrides[key] = sanitizeButtonStyleConfig(ov, baseOv);
    }
  } else if (fallback.overrides) {
    for (const key of VALID_ACTION_BTN_KEYS) {
      if (fallback.overrides[key]) overrides[key] = { ...fallback.overrides[key] };
    }
  }
  return {
    globalPrimary: sanitizeButtonStyleConfig(src.globalPrimary, fallback.globalPrimary),
    applyGlobalToAllPrimary:
      typeof src.applyGlobalToAllPrimary === 'boolean'
        ? src.applyGlobalToAllPrimary
        : fallback.applyGlobalToAllPrimary,
    overrides,
    updatedAt: new Date().toISOString(),
  };
}

function sanitizeFeatureCards(
  raw: unknown,
  fallback: HomepageFeatureCard[],
): HomepageFeatureCard[] {
  if (!Array.isArray(raw)) return structuredClone(fallback);
  const out: HomepageFeatureCard[] = [];
  raw.slice(0, 6).forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const c = item as Partial<HomepageFeatureCard>;
    const fb = fallback[idx] || fallback[0];
    const title = sanitizeText(c.title, 48) || fb?.title || `Collection ${idx + 1}`;
    const subtitle = sanitizeText(c.subtitle, 80) || fb?.subtitle || '';
    const imageUrl = isSafeMediaPath(c.imageUrl) ? String(c.imageUrl).trim() : fb?.imageUrl || '';
    const destination = sanitizeText(c.destination, 120) || fb?.destination || '#/shop';
    out.push({
      id: sanitizeText(c.id, 40) || `feat-${idx + 1}`,
      title,
      subtitle,
      imageUrl,
      destination,
      enabled: c.enabled !== false,
      order: Number.isFinite(Number(c.order)) ? Number(c.order) : idx + 1,
    });
  });
  return out.length > 0 ? out : structuredClone(fallback);
}

function sanitizeCustomOptionGroups(
  raw: unknown,
): { label: string; values: string[] }[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: { label: string; values: string[] }[] = [];
  for (const entry of raw.slice(0, 8)) {
    if (!entry || typeof entry !== 'object') continue;
    const e = entry as { label?: unknown; values?: unknown };
    const label = sanitizeText(e.label, 40);
    const values = Array.isArray(e.values)
      ? e.values.map((v) => sanitizeText(v, 40)).filter(Boolean).slice(0, 12)
      : [];
    if (label && values.length > 0) out.push({ label, values });
  }
  return out;
}

function normalizePhone(raw: string): string {
  return raw.replace(/[^\d]/g, '').slice(-10);
}

function slugify(val: string, fallback = 'item'): string {
  return (
    val
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 56) || fallback
  );
}

function isSafeMediaPath(url: unknown): boolean {
  if (typeof url !== 'string' || !url.trim()) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/api/uploads/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isSafeExternalUrl(url: unknown): boolean {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isSafeDestination(dest: unknown): boolean {
  if (typeof dest !== 'string' || !dest.trim()) return false;
  const trimmed = dest.trim();
  if (trimmed.startsWith('#/') || trimmed.startsWith('/')) return true;
  return isSafeExternalUrl(trimmed);
}

function isSafeEmbedUrl(url: unknown): boolean {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    const pathLower = parsed.pathname.toLowerCase();
    if ((host === 'www.google.com' || host === 'maps.google.com') && pathLower.startsWith('/maps/embed')) {
      return true;
    }
    if ((host === 'www.youtube.com' || host === 'www.youtube-nocookie.com') && pathLower.startsWith('/embed/')) {
      return true;
    }
    if (host === 'www.tiktok.com' && pathLower.startsWith('/embed/')) {
      return true;
    }
    if (host === 'www.instagram.com' && pathLower.includes('/embed')) {
      return true;
    }
    if (host === 'www.facebook.com' && pathLower.includes('/plugins/')) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function stripOfferSecrets(offer: Offer): Offer {
  const { expectedAnswer: _hidden, ...publicOffer } = offer;
  return publicOffer;
}

const ALLOWED_HEADING_FONTS = [
  'Cormorant Garamond',
  'Playfair Display',
  'Libre Baskerville',
  'Barlow Condensed',
  'Plus Jakarta Sans',
  'Space Grotesk',
  'Oswald',
] as const;

const ALLOWED_PROMO_FONTS = [
  'Playfair Display',
  'Cormorant Garamond',
  'Libre Baskerville',
  'Montserrat',
  'Plus Jakarta Sans',
] as const;

const ALLOWED_BODY_FONTS = [
  'Montserrat',
  'Plus Jakarta Sans',
  'Inter',
  'DM Sans',
  'System',
] as const;

const ALLOWED_ALT_SERIF_FONTS = [
  'Libre Baskerville',
  'Cormorant Garamond',
  'Playfair Display',
] as const;

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n * 1000) / 1000));
}

function sanitizeTypographyScale(
  raw: Partial<TypographyViewportScale> | undefined,
  fallback: TypographyViewportScale,
): TypographyViewportScale {
  const headingWeight = [400, 500, 600, 700].includes(Number(raw?.headingWeight))
    ? (Number(raw?.headingWeight) as TypographyViewportScale['headingWeight'])
    : fallback.headingWeight;
  const bodyWeight = [300, 400, 500, 600].includes(Number(raw?.bodyWeight))
    ? (Number(raw?.bodyWeight) as TypographyViewportScale['bodyWeight'])
    : fallback.bodyWeight;
  return {
    heroSizeRem: clampNum(raw?.heroSizeRem, 1.5, 6.5, fallback.heroSizeRem),
    sectionSizeRem: clampNum(raw?.sectionSizeRem, 1.25, 4.5, fallback.sectionSizeRem),
    bodySizePx: clampNum(raw?.bodySizePx, 12, 20, fallback.bodySizePx),
    headingWeight,
    bodyWeight,
    headingLineHeight: clampNum(raw?.headingLineHeight, 0.9, 1.6, fallback.headingLineHeight),
    bodyLineHeight: clampNum(raw?.bodyLineHeight, 1.25, 2.2, fallback.bodyLineHeight),
    headingLetterSpacingEm: clampNum(
      raw?.headingLetterSpacingEm,
      -0.06,
      0.25,
      fallback.headingLetterSpacingEm,
    ),
    bodyLetterSpacingEm: clampNum(
      raw?.bodyLetterSpacingEm,
      -0.03,
      0.15,
      fallback.bodyLetterSpacingEm,
    ),
  };
}

function sanitizeTypographySettings(
  raw: Partial<TypographySettings>,
  fallback: TypographySettings,
): TypographySettings {
  return {
    primaryHeadingFont: (ALLOWED_HEADING_FONTS as readonly string[]).includes(
      String(raw.primaryHeadingFont),
    )
      ? raw.primaryHeadingFont!
      : fallback.primaryHeadingFont,
    promoHeadingFont: (ALLOWED_PROMO_FONTS as readonly string[]).includes(
      String(raw.promoHeadingFont),
    )
      ? raw.promoHeadingFont!
      : fallback.promoHeadingFont,
    bodyFont: (ALLOWED_BODY_FONTS as readonly string[]).includes(String(raw.bodyFont))
      ? raw.bodyFont!
      : fallback.bodyFont,
    altSerifFont: (ALLOWED_ALT_SERIF_FONTS as readonly string[]).includes(
      String(raw.altSerifFont),
    )
      ? raw.altSerifFont!
      : fallback.altSerifFont,
    headingColor: sanitizeHexColor(raw.headingColor, fallback.headingColor),
    bodyColor: sanitizeHexColor(raw.bodyColor, fallback.bodyColor),
    mutedColor: sanitizeHexColor(raw.mutedColor, fallback.mutedColor),
    editorialUppercaseEyebrows:
      raw.editorialUppercaseEyebrows !== undefined
        ? Boolean(raw.editorialUppercaseEyebrows)
        : fallback.editorialUppercaseEyebrows,
    desktop: sanitizeTypographyScale(raw.desktop, fallback.desktop),
    mobile: sanitizeTypographyScale(raw.mobile, fallback.mobile),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
  };
}

function publicSettings(includeAdminDraft = false): SiteSettings {
  const { typographyDraft, colorDraft, actionButtonsDraft, ...rest } = store.settings;
  return {
    ...rest,
    ...(includeAdminDraft
      ? {
          typographyDraft: typographyDraft || null,
          colorDraft: colorDraft || null,
          actionButtonsDraft: actionButtonsDraft || null,
        }
      : {}),
    trackingConfig: {
      ...store.settings.trackingConfig,
      serverCapiConfigured: META_CAPI_ACCESS_TOKEN.length > 0,
    },
    paymentDeliveryConfig: {
      ...store.settings.paymentDeliveryConfig,
      onlineGatewayConfigured: ONLINE_PAYMENT_API_KEY.length > 0,
    },
  };
}

function publicCustomer(c: StoredCustomerAccount): CustomerAccountPublic {
  return {
    id: c.id,
    name: c.name,
    phone: c.phone,
    email: c.email,
    defaultAddress: c.defaultAddress,
    createdAt: c.createdAt,
  };
}

function isWithinSchedule(startsAt?: string, endsAt?: string, nowMs = Date.now()): boolean {
  if (startsAt) {
    const startMs = Date.parse(startsAt);
    if (Number.isFinite(startMs) && startMs > nowMs) return false;
  }
  if (endsAt) {
    const endMs = Date.parse(endsAt);
    if (Number.isFinite(endMs) && endMs <= nowMs) return false;
  }
  return true;
}

function buildGoogleFormUrlServer(fields: Record<string, string>): string {
  const base = store.settings.googleFormBaseUrl.trim();
  if (!base) return '#';
  const params = new URLSearchParams();
  params.set('usp', 'pp_url');
  const map = store.settings.googleFormEntries;
  Object.entries(fields).forEach(([key, value]) => {
    const entry = map[key as keyof typeof map];
    if (entry && value) params.set(entry, value);
  });
  return `${base}${base.includes('?') ? '&' : '?'}${params.toString()}`;
}

function buildWhatsappUrlServer(message: string): string {
  const digits = (store.settings.whatsappConfig.number || store.settings.whatsappNumber).replace(/[^\d]/g, '') || '8801700000000';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

function sha256Normalized(value: string): string {
  return crypto.createHash('sha256').update(value.trim().toLowerCase(), 'utf8').digest('hex');
}

// AES-256-GCM encryption for stored Meta tokens at rest
function encryptMetaToken(plaintext: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', META_TOKEN_ENC_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:v1:${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

function decryptMetaToken(stored: string | null | undefined): string {
  if (!stored) return '';
  if (!stored.startsWith('enc:v1:')) return stored; // migrate legacy plaintext value seamlessly
  try {
    const parts = stored.split(':');
    if (parts.length !== 5) return '';
    const iv = Buffer.from(parts[2], 'base64');
    const tag = Buffer.from(parts[3], 'base64');
    const data = Buffer.from(parts[4], 'base64');
    const decipher = crypto.createDecipheriv('aes-256-gcm', META_TOKEN_ENC_KEY, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  } catch {
    return '';
  }
}

function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

// Optional real Meta CAPI forwarding with event_id deduplication (fires ONLY when server env token AND pixel ID are set)
async function maybeForwardMetaCapi(
  eventName: string,
  opts: {
    eventId?: string;
    valueBDT?: number;
    orderNumber?: string;
    productId?: string;
    productIds?: string[];
    searchString?: string;
    email?: string;
    phone?: string;
    userAgent?: string;
    eventSourceUrl?: string;
    testEventCode?: string;
  } = {},
): Promise<{ sent: boolean; eventsReceived?: number; error?: string; eventId: string }> {
  const eventId = opts.eventId || `${eventName.toLowerCase()}_${crypto.randomBytes(8).toString('hex')}`;
  const pixelId = (store.settings.trackingConfig.metaPixelId || store.metaOAuth.pixelId || '').trim();
  if (!META_CAPI_ACCESS_TOKEN || !pixelId || !store.settings.trackingConfig.enableServerCapi) {
    return { sent: false, error: 'CAPI disabled or missing META_CAPI_ACCESS_TOKEN / Pixel ID.', eventId };
  }
  if (!/^\d{6,24}$/.test(pixelId)) {
    return { sent: false, error: 'Invalid Meta Pixel ID format.', eventId };
  }
  const userData: Record<string, unknown> = {};
  if (opts.email) userData.em = [sha256Normalized(opts.email)];
  if (opts.phone) {
    const digits = opts.phone.replace(/[^\d]/g, '');
    if (digits) userData.ph = [sha256Normalized(digits)];
  }
  if (opts.userAgent) userData.client_user_agent = opts.userAgent.slice(0, 300);

  const customData: Record<string, unknown> = {
    currency: 'BDT',
    value: Number(opts.valueBDT || 0),
  };
  if (opts.orderNumber) customData.order_id = opts.orderNumber;
  if (opts.productIds && opts.productIds.length > 0) {
    customData.content_ids = opts.productIds;
    customData.content_type = 'product';
  } else if (opts.productId) {
    customData.content_ids = [opts.productId];
    customData.content_type = 'product';
  }
  if (opts.searchString) customData.search_string = opts.searchString.slice(0, 120);

  const payload: Record<string, unknown> = {
    data: [
      {
        event_name: eventName,
        event_time: Math.floor(Date.now() / 1000),
        event_id: eventId,
        action_source: 'website',
        event_source_url: opts.eventSourceUrl || (APP_URL ? `${APP_URL}/` : undefined),
        user_data: userData,
        custom_data: customData,
      },
    ],
  };
  if (opts.testEventCode) {
    payload.test_event_code = opts.testEventCode.trim();
  }

  try {
    const r = await fetch(
      `https://graph.facebook.com/${META_API_VERSION}/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(META_CAPI_ACCESS_TOKEN)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
    );
    const json = (await r.json()) as { events_received?: number; error?: { message?: string } };
    if (!r.ok || json.error) {
      return { sent: false, error: json.error?.message || `Meta CAPI HTTP ${r.status}`, eventId };
    }
    return { sent: true, eventsReceived: json.events_received ?? 1, eventId };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn('Meta CAPI forward skipped:', msg);
    return { sent: false, error: msg, eventId };
  }
}

// --- Authoritative Server-Side Pricing & Offer Engine ---
interface QuoteRequestItem {
  productId: string;
  size: SizeType;
  sleeve: SleeveType;
  edition: EditionType;
  giftBox: boolean;
  giftBoxId?: string;
  giftRecipientName?: string;
  giftNote?: string;
  quantity: number;
}

function computeOfferEligibleSubtotal(offer: Offer, lines: ServerQuoteLine[]): { eligibleQty: number; eligibleSubtotal: number } {
  const hasProdFilter = Array.isArray(offer.targetProductIds) && offer.targetProductIds.length > 0;
  const hasCatFilter = Array.isArray(offer.targetCategoryIds) && offer.targetCategoryIds.length > 0;

  let eligibleQty = 0;
  let eligibleSubtotal = 0;

  for (const line of lines) {
    const prod = store.products.find((p) => p.id === line.productId);
    if (!prod) continue;
    const matchesProduct = !hasProdFilter || offer.targetProductIds!.includes(prod.id);
    const matchesCategory =
      !hasCatFilter ||
      (prod.categoryId && offer.targetCategoryIds!.includes(prod.categoryId)) ||
      offer.targetCategoryIds!.includes(prod.category);
    if (matchesProduct && matchesCategory) {
      eligibleQty += line.quantity;
      eligibleSubtotal += line.lineSubtotalBDT;
    }
  }
  return { eligibleQty, eligibleSubtotal };
}

function computeOfferDiscountAmount(offer: Offer, eligibleSubtotal: number): number {
  if (eligibleSubtotal <= 0) return 0;
  let discount = 0;
  if (offer.discountType === 'fixed' && (offer.flatDiscountBDT || 0) > 0) {
    discount = Math.min(eligibleSubtotal, Math.round(offer.flatDiscountBDT || 0));
  } else {
    const pct = Math.min(60, Math.max(0, Number(offer.discountPercent || 0)));
    discount = Math.round((eligibleSubtotal * pct) / 100);
  }
  if (offer.maxDiscountBDT && offer.maxDiscountBDT > 0) {
    discount = Math.min(discount, Math.round(offer.maxDiscountBDT));
  }
  return Math.max(0, Math.min(discount, eligibleSubtotal));
}

function computeAuthoritativeQuote(input: {
  items: QuoteRequestItem[];
  deliveryZone: 'inside_dhaka' | 'outside_dhaka';
  offerId?: string | null;
  triviaAnswer?: string;
  predictionInput?: string;
  ewuStudentId?: string;
  customerName?: string;
  phone?: string;
  address?: string;
  orderNumber?: string;
}): { ok: true; quote: ServerQuote } | { ok: false; error: string } {
  if (!Array.isArray(input.items) || input.items.length === 0) {
    return { ok: false, error: 'Please add at least one jersey to your order.' };
  }
  if (input.items.length > 20) {
    return { ok: false, error: 'Order exceeds maximum line items.' };
  }

  const lines: ServerQuoteLine[] = [];
  const requestedProductQty = new Map<string, number>();
  const requestedGiftBoxQty = new Map<string, number>();
  let subtotalBDT = 0;
  let giftBoxTotalBDT = 0;

  for (const raw of input.items) {
    const product = store.products.find((p) => p.id === raw.productId && p.active);
    if (!product) {
      return { ok: false, error: 'One of the selected items is unavailable.' };
    }
    const qty = Math.floor(Number(raw.quantity));
    if (!Number.isFinite(qty) || qty < 1 || qty > 50) {
      return { ok: false, error: `Invalid quantity for ${product.name}.` };
    }
    if (!VALID_SIZES.has(raw.size) || !product.availableSizes.includes(raw.size)) {
      return { ok: false, error: `Size ${raw.size} is unavailable for ${product.name}.` };
    }
    if (!VALID_SLEEVES.has(raw.sleeve) || !product.availableSleeves.includes(raw.sleeve)) {
      return { ok: false, error: `Sleeve ${raw.sleeve} is unavailable for ${product.name}.` };
    }
    if (!VALID_EDITIONS.has(raw.edition) || !product.availableEditions.includes(raw.edition)) {
      return { ok: false, error: `Edition ${raw.edition} is unavailable for ${product.name}.` };
    }
    const totalProdReq = (requestedProductQty.get(product.id) || 0) + qty;
    if (product.stock < totalProdReq) {
      return {
        ok: false,
        error: `Only ${product.stock} pcs remaining in stock for ${product.name} (requested ${totalProdReq}).`,
      };
    }
    requestedProductQty.set(product.id, totalProdReq);

    const editionSurcharge =
      raw.edition === 'Player Edition' ? product.playerEditionSurchargeBDT : 0;
    const sleeveSurcharge =
      raw.sleeve === 'Full Sleeve' ? product.fullSleeveSurchargeBDT : 0;
    const unitPriceBDT = product.basePriceBDT + editionSurcharge + sleeveSurcharge;
    let giftBoxFeeBDT = 0;
    let resolvedGiftBoxId: string | undefined;
    let resolvedGiftBoxName: string | undefined;
    if (raw.giftBox && product.giftBoxEligible !== false) {
      const boxEligible = (g: GiftBoxDesign) => {
        const hasP = Array.isArray(g.assignedProductIds) && g.assignedProductIds.length > 0;
        const hasC = Array.isArray(g.assignedCategoryIds) && g.assignedCategoryIds.length > 0;
        if (!hasP && !hasC) return true;
        return (
          (hasP && g.assignedProductIds!.includes(product.id)) ||
          (hasC && Boolean(product.categoryId) && g.assignedCategoryIds!.includes(product.categoryId!))
        );
      };
      const box = raw.giftBoxId
        ? store.giftBoxes.find((g) => g.id === raw.giftBoxId && g.active)
        : store.giftBoxes.find((g) => g.active && boxEligible(g) && g.stock >= qty);
      if (raw.giftBoxId && !box) {
        return { ok: false, error: 'Selected gift box design is no longer available.' };
      }
      if (box) {
        if (!boxEligible(box)) {
          return { ok: false, error: `"${box.name}" is not available for ${product.name}.` };
        }
        const totalBoxReq = (requestedGiftBoxQty.get(box.id) || 0) + qty;
        if (box.stock < totalBoxReq) {
          return {
            ok: false,
            error: `Only ${box.stock} "${box.name}" boxes remaining in stock (requested ${totalBoxReq}).`,
          };
        }
        requestedGiftBoxQty.set(box.id, totalBoxReq);
        giftBoxFeeBDT = box.priceBDT * qty;
        resolvedGiftBoxId = box.id;
        resolvedGiftBoxName = box.name;
      } else {
        giftBoxFeeBDT = store.settings.giftBoxFeeBDT * qty;
      }
    }
    const lineSubtotalBDT = unitPriceBDT * qty;

    lines.push({
      productId: product.id,
      name: `${product.clubOrNation} ${product.name}`,
      size: raw.size,
      sleeve: raw.sleeve,
      edition: raw.edition,
      giftBox: Boolean(raw.giftBox && product.giftBoxEligible !== false),
      giftBoxId: resolvedGiftBoxId,
      giftBoxName: resolvedGiftBoxName,
      giftRecipientName: sanitizeText(raw.giftRecipientName, 80) || undefined,
      giftNote: sanitizeText(raw.giftNote, 200) || undefined,
      quantity: qty,
      unitPriceBDT,
      giftBoxFeeBDT,
      lineSubtotalBDT,
    });

    subtotalBDT += lineSubtotalBDT;
    giftBoxTotalBDT += giftBoxFeeBDT;
  }

  // Evaluate offer eligibility strictly on the server (NO promo codes, NO incompatible stacking)
  const nowMs = Date.now();
  const liveOffers = store.offers.filter(
    (o) =>
      o.active &&
      isWithinSchedule(o.startsAt, o.endsAt, nowMs) &&
      (!o.usageLimit || o.usageLimit <= 0 || (o.claimsCount || 0) < o.usageLimit),
  );
  const eligibleOfferIds: string[] = [];
  const offerSubtotals = new Map<string, number>();
  const notes: string[] = [];

  for (const o of liveOffers) {
    const { eligibleQty, eligibleSubtotal } = computeOfferEligibleSubtotal(o, lines);
    if (eligibleQty < o.minQty || eligibleSubtotal <= 0) continue;
    if ((o.minOrderValueBDT || 0) > 0 && eligibleSubtotal < (o.minOrderValueBDT || 0)) continue;
    offerSubtotals.set(o.id, eligibleSubtotal);

    if (o.type === 'guess_player') {
      const cleaned = sanitizeText(input.triviaAnswer, 40).toLowerCase();
      if (o.expectedAnswer && cleaned.includes(o.expectedAnswer.toLowerCase())) {
        eligibleOfferIds.push(o.id);
      }
      continue;
    }
    if (o.type === 'barca_score') {
      const cleaned = sanitizeText(input.predictionInput, 12);
      if (SCORE_REGEX.test(cleaned)) {
        eligibleOfferIds.push(o.id);
      }
      continue;
    }
    if (o.type === 'ewu_student') {
      const cleaned = sanitizeText(input.ewuStudentId, 24);
      if (EWU_ID_REGEX.test(cleaned)) {
        eligibleOfferIds.push(o.id);
      }
      continue;
    }
    eligibleOfferIds.push(o.id);
  }

  let appliedOffer: Offer | null = null;
  if (input.offerId) {
    const requested = store.offers.find((o) => o.id === input.offerId);
    const isLive = liveOffers.some((o) => o.id === input.offerId);
    if (requested && isLive && eligibleOfferIds.includes(requested.id)) {
      appliedOffer = requested;
      if (eligibleOfferIds.length > 1) {
        notes.push('Single offer applied — TURSA SPORTS offers cannot be stacked together.');
      }
      if (requested.type === 'barca_score') {
        notes.push('Score prediction logged — final matchday discount verified after full-time.');
      }
      if (requested.type === 'ewu_student') {
        notes.push('EWU Student ID verified — please carry ID on delivery or pickup.');
      }
      if (requested.type === 'goal_rush_60' && requested.bonusGiftBox) {
        notes.push('60 Second Goal Rush active: gift box fee waived automatically.');
      }
    } else if (requested && !isLive) {
      notes.push(`Offer "${requested.title}" has expired or reached its usage limit.`);
    } else if (requested) {
      notes.push(`Offer "${requested.title}" is not yet eligible for this order.`);
    }
  } else if (eligibleOfferIds.length > 0) {
    // Auto-select single best eligible non-interactive offer (tie-break by seller priority)
    const autoCandidates = liveOffers.filter(
      (o) =>
        eligibleOfferIds.includes(o.id) &&
        o.type !== 'barca_score' &&
        o.type !== 'guess_player' &&
        o.type !== 'ewu_student',
    );
    autoCandidates.sort((a, b) => {
      const diff =
        computeOfferDiscountAmount(b, offerSubtotals.get(b.id) || 0) -
        computeOfferDiscountAmount(a, offerSubtotals.get(a.id) || 0);
      if (diff !== 0) return diff;
      return (b.priority || 0) - (a.priority || 0);
    });
    appliedOffer = autoCandidates[0] || null;
    if (appliedOffer && autoCandidates.length > 1) {
      notes.push('Best single eligible offer auto-applied (offers do not stack).');
    }
  }

  let effectiveGiftBoxTotal = giftBoxTotalBDT;
  if (appliedOffer?.type === 'goal_rush_60' && appliedOffer.bonusGiftBox) {
    effectiveGiftBoxTotal = 0;
  }

  const discountBDT = appliedOffer
    ? computeOfferDiscountAmount(appliedOffer, offerSubtotals.get(appliedOffer.id) || subtotalBDT)
    : 0;

  let deliveryChargeBDT =
    input.deliveryZone === 'outside_dhaka'
      ? store.settings.outsideDhakaDeliveryBDT
      : store.settings.insideDhakaDeliveryBDT;
  const freeThreshold = store.settings.paymentDeliveryConfig.freeDeliveryThresholdBDT || 0;
  if (freeThreshold > 0 && subtotalBDT - discountBDT >= freeThreshold) {
    deliveryChargeBDT = 0;
    notes.push(`Free delivery unlocked on orders over ৳${freeThreshold}.`);
  }

  const finalTotalBDT = Math.max(0, subtotalBDT - discountBDT + effectiveGiftBoxTotal + deliveryChargeBDT);

  const itemsSummary = lines.map((l) => `${l.name} ×${l.quantity}`).join(', ');
  const variantsSummary = lines
    .map((l) => `${l.size} / ${l.sleeve} / ${l.edition}`)
    .join(' | ');
  const giftBoxText = lines.some((l) => l.giftBox) ? 'Yes (Gift Box Included)' : 'No';
  const offerAppliedText = appliedOffer
    ? `${appliedOffer.title} (-৳${discountBDT})`
    : 'None';

  const googleFormUrl = buildGoogleFormUrlServer({
    orderNumber: input.orderNumber || 'QUOTE-PREVIEW',
    customerName: input.customerName || '',
    phone: input.phone || '',
    itemsSummary,
    variants: variantsSummary,
    giftBox: giftBoxText,
    offerApplied: offerAppliedText,
    finalTotal: `৳${finalTotalBDT}`,
    address: input.address || '',
  });

  const whatsappMessage = [
    `Hello TURSA SPORTS! I want to confirm my order:`,
    input.orderNumber ? `Order Ref: ${input.orderNumber}` : '',
    `Items: ${itemsSummary}`,
    `Variants: ${variantsSummary}`,
    `Gift Box: ${giftBoxText}`,
    `Offer Applied: ${offerAppliedText}`,
    `Delivery: ${input.deliveryZone === 'outside_dhaka' ? 'Outside Dhaka' : 'Inside Dhaka'} (৳${deliveryChargeBDT})`,
    `Final Total: ৳${finalTotalBDT}`,
    input.customerName ? `Name: ${input.customerName}` : '',
    input.phone ? `Phone: ${input.phone}` : '',
    input.address ? `Address: ${input.address}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  return {
    ok: true,
    quote: {
      lines,
      subtotalBDT,
      giftBoxTotalBDT: effectiveGiftBoxTotal,
      appliedOfferId: appliedOffer?.id ?? null,
      appliedOfferTitle: appliedOffer?.title ?? null,
      discountBDT,
      deliveryChargeBDT,
      finalTotalBDT,
      eligibleOfferIds,
      notes,
      googleFormUrl,
      whatsappUrl: buildWhatsappUrlServer(whatsappMessage),
    },
  };
}

// --- Multipart Media Upload Parser (Images PNG/JPG/WebP ≤4MB, optional Video MP4/WebM ≤12MB) ---
function extractUploadedFile(
  req: Request,
  allowVideo: boolean,
): Promise<{ buffer: Buffer; ext: string; kind: 'image' | 'video' } | null> {
  return new Promise((resolve, reject) => {
    const contentType = req.headers['content-type'] || '';
    const match = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
    if (!match) {
      reject(new Error('Expected multipart/form-data upload.'));
      return;
    }
    const boundary = `--${match[1] || match[2]}`;
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    const MAX_BYTES = (allowVideo ? 12.2 : 4.2) * 1024 * 1024;

    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BYTES) {
        reject(new Error(allowVideo ? 'File must be 12 MB or smaller.' : 'Image must be 4 MB or smaller.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('error', reject);
    req.on('end', () => {
      const body = Buffer.concat(chunks);
      const boundaryBuf = Buffer.from(boundary);
      let start = body.indexOf(boundaryBuf);
      while (start !== -1) {
        const next = body.indexOf(boundaryBuf, start + boundaryBuf.length);
        if (next === -1) break;
        const part = body.subarray(start + boundaryBuf.length, next);
        const headerEnd = part.indexOf(Buffer.from('\r\n\r\n'));
        if (headerEnd !== -1) {
          const headerText = part.subarray(0, headerEnd).toString('utf8');
          if (headerText.includes('filename=')) {
            let fileData = part.subarray(headerEnd + 4);
            if (fileData.length >= 2 && fileData[fileData.length - 2] === 13 && fileData[fileData.length - 1] === 10) {
              fileData = fileData.subarray(0, fileData.length - 2);
            }
            if (fileData.length === 0) return resolve(null);
            // Magic-byte validation
            const isPng =
              fileData.length > 8 &&
              fileData[0] === 0x89 &&
              fileData[1] === 0x50 &&
              fileData[2] === 0x4e &&
              fileData[3] === 0x47;
            const isJpg =
              fileData.length > 3 &&
              fileData[0] === 0xff &&
              fileData[1] === 0xd8 &&
              fileData[2] === 0xff;
            const isWebp =
              fileData.length > 12 &&
              fileData.subarray(0, 4).toString('ascii') === 'RIFF' &&
              fileData.subarray(8, 12).toString('ascii') === 'WEBP';
            const isMp4 =
              allowVideo &&
              fileData.length > 12 &&
              fileData.subarray(4, 8).toString('ascii') === 'ftyp';
            const isWebm =
              allowVideo &&
              fileData.length > 4 &&
              fileData[0] === 0x1a &&
              fileData[1] === 0x45 &&
              fileData[2] === 0xdf &&
              fileData[3] === 0xa3;

            if (isPng || isJpg || isWebp) {
              const ext = isPng ? 'png' : isJpg ? 'jpg' : 'webp';
              return resolve({ buffer: fileData, ext, kind: 'image' });
            }
            if (isMp4 || isWebm) {
              const ext = isMp4 ? 'mp4' : 'webm';
              return resolve({ buffer: fileData, ext, kind: 'video' });
            }
            reject(
              new Error(
                allowVideo
                  ? 'Only PNG, JPG, WebP images or MP4/WebM videos are accepted.'
                  : 'Only PNG, JPG, and WebP images are accepted.',
              ),
            );
            return;
          }
        }
        start = next;
      }
      resolve(null);
    });
  });
}

function makeUploadHandler(allowVideo: boolean) {
  return async (req: Request, res: Response) => {
    try {
      const file = await extractUploadedFile(req, allowVideo);
      if (!file) {
        res.status(400).json({ error: 'No valid media file received.' });
        return;
      }
      const filename = `tursa-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${file.ext}`;
      const targetPath = path.resolve(UPLOAD_DIR, filename);
      if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload destination.' });
        return;
      }
      fs.writeFileSync(targetPath, file.buffer);
      res.status(201).json({ url: `/api/uploads/${filename}`, kind: file.kind });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Upload failed.' });
    }
  };
}

// Initialize persistent store AFTER all validator constants & sanitizers are declared
loadStore();

// --- Express App Setup ---
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // Required behind reverse proxy for Secure cookies
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  if (IS_PRODUCTION && isHttps) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});
app.use(express.json({ limit: '1mb' }));

// Lightweight in-memory brute-force protection for authentication endpoints
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_FAILURES = 10;

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0].trim();
  return req.socket.remoteAddress || 'unknown';
}

function isLoginRateLimited(req: Request, bucket: string): boolean {
  const key = `${bucket}:${getClientIp(req)}`;
  const entry = loginAttempts.get(key);
  if (!entry) return false;
  if (Date.now() > entry.resetAt) {
    loginAttempts.delete(key);
    return false;
  }
  return entry.count >= MAX_LOGIN_FAILURES;
}

function recordLoginFailure(req: Request, bucket: string): void {
  const key = `${bucket}:${getClientIp(req)}`;
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearLoginFailures(req: Request, bucket: string): void {
  loginAttempts.delete(`${bucket}:${getClientIp(req)}`);
}

// Safe static upload serving with strict path confinement
app.get('/api/uploads/:filename', (req, res) => {
  const filename = String(req.params.filename || '');
  if (!/^[a-zA-Z0-9._-]+\.(png|jpg|webp|mp4|webm)$/.test(filename)) {
    res.status(400).json({ error: 'Invalid file name.' });
    return;
  }
  const resolved = path.resolve(UPLOAD_DIR, filename);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'File not found.' });
    return;
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(resolved);
});

// Public health check for Render / container orchestrators (no secrets exposed)
app.get('/api/health', (_req, res) => {
  let storageWritable = false;
  try {
    fs.accessSync(DATA_DIR, fs.constants.R_OK | fs.constants.W_OK);
    storageWritable = true;
  } catch {
    storageWritable = false;
  }
  const adminConfigured =
    ENV_ADMIN_PASSCODE.length > 0 ||
    Boolean(store.adminPasscodeHash && store.adminPasscodeSalt);
  res.status(storageWritable ? 200 : 503).json({
    status: storageWritable ? 'ok' : 'degraded',
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    environment: IS_PRODUCTION ? 'production' : 'development',
    storageWritable,
    adminConfigured,
    sessionSecretConfigured: HAS_SESSION_SECRET_ENV,
    metaEncryptionKeyConfigured: HAS_META_ENC_KEY_ENV,
    appUrlConfigured: APP_URL.length > 0,
  });
});

// Lightweight reusable IP rate limiter for public write endpoints
function createIpRateLimiter(maxRequests: number, windowMs: number, message: string) {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = getClientIp(req);
    const now = Date.now();
    const entry = buckets.get(key);
    if (!entry || now > entry.resetAt) {
      if (buckets.size > 2000) {
        for (const [k, v] of buckets.entries()) {
          if (now > v.resetAt) buckets.delete(k);
        }
      }
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (entry.count >= maxRequests) {
      res.status(429).json({ error: message });
      return;
    }
    entry.count += 1;
    next();
  };
}

const publicUploadRateLimit = createIpRateLimiter(
  20,
  15 * 60 * 1000,
  'Upload limit reached. Please wait 15 minutes and try again.',
);
const orderSubmitRateLimit = createIpRateLimiter(
  25,
  15 * 60 * 1000,
  'Too many orders submitted from this connection. Please wait 15 minutes or call us.',
);
const authRegisterRateLimit = createIpRateLimiter(
  10,
  15 * 60 * 1000,
  'Too many account registration attempts. Please wait 15 minutes and try again.',
);
const reviewSubmitRateLimit = createIpRateLimiter(
  10,
  15 * 60 * 1000,
  'Too many reviews submitted recently. Please wait 15 minutes and try again.',
);

// --- Public Store Endpoints ---
app.get('/api/store', (_req, res) => {
  const nowMs = Date.now();
  res.json({
    products: store.products.filter((p) => p.active),
    categories: [...store.categories].filter((c) => c.active).sort((a, b) => a.order - b.order),
    filterAttributes: [...store.filterAttributes].filter((a) => a.active).sort((a, b) => a.order - b.order),
    giftBoxes: [...store.giftBoxes].filter((g) => g.active).sort((a, b) => a.order - b.order),
    offers: store.offers
      .filter((o) => o.active && isWithinSchedule(o.startsAt, o.endsAt, nowMs))
      .map(stripOfferSecrets),
    heroSlides: [...store.heroSlides]
      .filter((s) => s.enabled && isWithinSchedule(s.scheduledStart, s.scheduledEnd, nowMs))
      .sort((a, b) => a.order - b.order),
    homepageSections: [...store.homepageSections]
      .filter((s) => s.enabled)
      .sort((a, b) => a.order - b.order),
    campaigns: store.campaigns.filter((c) => c.active && isWithinSchedule(c.startsAt, c.endsAt, nowMs)),
    infoPages: [...store.infoPages].filter((p) => p.published).sort((a, b) => a.order - b.order),
    blogPosts: [...store.blogPosts]
      .filter((b) => b.published && (!b.publishedAt || Date.parse(b.publishedAt) <= nowMs))
      .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)),
    customDesigns: store.customDesigns,
    fabrics: store.fabrics,
    reviews: store.reviews.filter((r) => r.approved),
    settings: publicSettings(),
  });
});

// Dynamic SEO robots.txt & sitemap.xml
app.get('/robots.txt', (req, res) => {
  const origin = APP_URL || `${req.protocol}://${req.get('host')}`;
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /api/admin/\nSitemap: ${origin}/sitemap.xml\n`,
  );
});

app.get('/sitemap.xml', (req, res) => {
  const origin = APP_URL || `${req.protocol}://${req.get('host')}`;
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const urls: string[] = [
    `${origin}/#/`,
    `${origin}/#/shop`,
    `${origin}/#/offers`,
    `${origin}/#/custom`,
    `${origin}/#/wholesale`,
    `${origin}/#/history`,
    `${origin}/#/blog`,
    `${origin}/#/track`,
  ];
  store.products.filter((p) => p.active).forEach((p) => urls.push(`${origin}/#/product/${encodeURIComponent(p.slug)}`));
  store.infoPages.filter((p) => p.published).forEach((p) => urls.push(`${origin}/#/page/${encodeURIComponent(p.slug)}`));
  store.campaigns.filter((c) => c.active).forEach((c) => urls.push(`${origin}/#/campaign/${encodeURIComponent(c.slug)}`));
  store.blogPosts.filter((b) => b.published).forEach((b) => urls.push(`${origin}/#/blog/${encodeURIComponent(b.slug)}`));

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${esc(u)}</loc></url>`)
    .join('\n')}\n</urlset>`;
  res.type('application/xml').send(xml);
});

app.post('/api/orders/quote', (req, res) => {
  const deliveryZone =
    req.body?.deliveryZone === 'outside_dhaka' ? 'outside_dhaka' : 'inside_dhaka';
  const result = computeAuthoritativeQuote({
    items: req.body?.items || [],
    deliveryZone,
    offerId: typeof req.body?.offerId === 'string' ? req.body.offerId : null,
    triviaAnswer: req.body?.triviaAnswer,
    predictionInput: req.body?.predictionInput,
    ewuStudentId: req.body?.ewuStudentId,
  });
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.json(result.quote);
});

app.post('/api/orders', orderSubmitRateLimit, (req, res) => {
  const customerName = sanitizeText(req.body?.customerName, 100);
  const phone = sanitizeText(req.body?.phone, 24);
  const email = sanitizeText(req.body?.email, 120);
  const address = sanitizeText(req.body?.address, 300);
  const deliveryZone =
    req.body?.deliveryZone === 'outside_dhaka' ? 'outside_dhaka' : 'inside_dhaka';
  const paymentMethod: PaymentMethod =
    req.body?.paymentMethod === 'online_pending' && ONLINE_PAYMENT_API_KEY
      ? 'online_pending'
      : 'cod';
  const signedInCustomer = getAuthenticatedCustomer(req);

  if (customerName.length < 2) {
    res.status(400).json({ error: 'Please enter your full name.' });
    return;
  }
  if (phone.length < 7) {
    res.status(400).json({ error: 'Please enter a valid phone number.' });
    return;
  }
  if (address.length < 4) {
    res.status(400).json({ error: 'Please enter your full delivery address.' });
    return;
  }

  const tentativeOrderNumber = `TS-${store.orderCounter}`;
  const result = computeAuthoritativeQuote({
    items: req.body?.items || [],
    deliveryZone,
    offerId: typeof req.body?.offerId === 'string' ? req.body.offerId : null,
    triviaAnswer: req.body?.triviaAnswer,
    predictionInput: req.body?.predictionInput,
    ewuStudentId: req.body?.ewuStudentId,
    customerName,
    phone,
    address,
    orderNumber: tentativeOrderNumber,
  });

  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  // Only advance the sequential order counter after stock & pricing validation succeed
  const orderNumber = `TS-${store.orderCounter++}`;

  // Decrement product & gift box stock, update offer performance stats
  for (const line of result.quote.lines) {
    const prod = store.products.find((p) => p.id === line.productId);
    if (prod) {
      prod.stock = Math.max(0, prod.stock - line.quantity);
      prod.updatedAt = new Date().toISOString();
    }
    if (line.giftBox && line.giftBoxId) {
      const box = store.giftBoxes.find((g) => g.id === line.giftBoxId);
      if (box) box.stock = Math.max(0, box.stock - line.quantity);
    }
  }
  if (result.quote.appliedOfferId) {
    const off = store.offers.find((o) => o.id === result.quote.appliedOfferId);
    if (off) {
      off.claimsCount = (off.claimsCount || 0) + 1;
      off.revenueBDT = (off.revenueBDT || 0) + result.quote.finalTotalBDT;
    }
  }

  const campaignSlug = sanitizeText(req.body?.campaignSlug, 60);
  if (campaignSlug) {
    const camp = store.campaigns.find((c) => c.slug === campaignSlug);
    if (camp) camp.ordersCount = (camp.ordersCount || 0) + 1;
  }

  const order: OrderRecord = {
    id: `ord-${crypto.randomBytes(6).toString('hex')}`,
    orderNumber,
    type: 'retail',
    customerAccountId: signedInCustomer?.id,
    customerName,
    phone,
    email: email || signedInCustomer?.email || undefined,
    deliveryZone,
    address,
    offerId: result.quote.appliedOfferId,
    offerTitle: result.quote.appliedOfferTitle,
    ewuStudentId: sanitizeText(req.body?.ewuStudentId, 24) || undefined,
    predictionInput: sanitizeText(req.body?.predictionInput, 12) || undefined,
    triviaAnswer: sanitizeText(req.body?.triviaAnswer, 40) || undefined,
    itemsSummary: result.quote.lines.map((l) => `${l.name} ×${l.quantity}`).join(', '),
    items: result.quote.lines,
    quantityTotal: result.quote.lines.reduce((s, l) => s + l.quantity, 0),
    subtotalBDT: result.quote.subtotalBDT,
    discountBDT: result.quote.discountBDT,
    giftBoxTotalBDT: result.quote.giftBoxTotalBDT,
    deliveryChargeBDT: result.quote.deliveryChargeBDT,
    finalTotalBDT: result.quote.finalTotalBDT,
    paymentMethod,
    paymentStatus: paymentMethod === 'cod' ? 'unpaid' : 'pending_verification',
    trackingNote: 'Order received — awaiting seller confirmation.',
    notificationsSent: [
      {
        at: new Date().toISOString(),
        channel: 'system',
        message: `Order ${orderNumber} placed via storefront (${paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online Payment'}).`,
      },
      {
        at: new Date().toISOString(),
        channel: 'whatsapp_ready',
        message: 'Pre-filled WhatsApp confirmation link generated.',
      },
    ],
    status: 'Pending',
    createdAt: new Date().toISOString(),
  };

  store.orders.unshift(order);
  store.analyticsEvents.unshift({
    id: `evt-${crypto.randomBytes(4).toString('hex')}`,
    type: 'purchase',
    label: orderNumber,
    valueBDT: order.finalTotalBDT,
    at: new Date().toISOString(),
  });
  if (store.analyticsEvents.length > 500) store.analyticsEvents.length = 500;
  persistStore();
  const purchaseEventId = `purchase_${orderNumber}`;
  maybeForwardMetaCapi('Purchase', {
    eventId: purchaseEventId,
    valueBDT: order.finalTotalBDT,
    orderNumber,
    productIds: order.items.map((l) => l.productId),
    email: order.email,
    phone: order.phone,
    userAgent: String(req.headers['user-agent'] || ''),
    eventSourceUrl: APP_URL ? `${APP_URL}/#/shop` : undefined,
  });

  res.status(201).json({
    order,
    eventId: purchaseEventId,
    googleFormUrl: result.quote.googleFormUrl,
    whatsappUrl: result.quote.whatsappUrl,
  });
});

app.post('/api/orders/custom', orderSubmitRateLimit, (req, res) => {
  const customerName = sanitizeText(req.body?.customerName, 100);
  const phone = sanitizeText(req.body?.phone, 24);
  const address = sanitizeText(req.body?.address, 300);
  const deliveryZone =
    req.body?.deliveryZone === 'outside_dhaka' ? 'outside_dhaka' : 'inside_dhaka';
  const fabric = store.fabrics.find((f) => f.id === req.body?.fabricId);
  const qty = Math.floor(Number(req.body?.quantity));
  const minQty = store.settings.minCustomOrderQty || 10;

  if (customerName.length < 2 || phone.length < 7 || address.length < 4) {
    res.status(400).json({ error: 'Please complete your name, phone, and delivery address.' });
    return;
  }
  if (!fabric) {
    res.status(400).json({ error: 'Please select a valid jersey fabric.' });
    return;
  }
  if (!Number.isFinite(qty) || qty < minQty || qty > 1000) {
    res.status(400).json({ error: `Minimum custom jersey order is ${minQty} pieces.` });
    return;
  }

  const refUrlRaw = req.body?.referenceImageUrl;
  const referenceImageUrl = isSafeMediaPath(refUrlRaw) ? String(refUrlRaw).trim() : undefined;
  const design = store.customDesigns.find((d) => d.id === req.body?.designId);
  const customRequirements = sanitizeMultiline(req.body?.customRequirements, 800);
  const deliveryDate = sanitizeText(req.body?.deliveryDate, 20) || undefined;
  const signedInCustomer = getAuthenticatedCustomer(req);

  const subtotalBDT = fabric.pricePerPieceBDT * qty;
  const deliveryChargeBDT =
    deliveryZone === 'outside_dhaka'
      ? store.settings.wholesaleOutsideDhakaFeeBDT
      : store.settings.wholesaleInsideDhakaFeeBDT;
  const finalTotalBDT = subtotalBDT + deliveryChargeBDT;
  const orderNumber = `TS-${store.orderCounter++}`;

  const order: OrderRecord = {
    id: `ord-${crypto.randomBytes(6).toString('hex')}`,
    orderNumber,
    type: 'custom',
    customerAccountId: signedInCustomer?.id,
    customerName,
    phone,
    deliveryZone,
    address,
    deliveryDate,
    itemsSummary: `Custom Teamwear (${fabric.name})${design ? ` · ${design.title}` : ''} ×${qty}`,
    items: [
      {
        productId: fabric.id,
        name: `Custom Jersey — ${fabric.name}`,
        size: 'L',
        sleeve: 'Half Sleeve',
        edition: 'BD Premium',
        giftBox: false,
        quantity: qty,
        unitPriceBDT: fabric.pricePerPieceBDT,
        giftBoxFeeBDT: 0,
        lineSubtotalBDT: subtotalBDT,
      },
    ],
    quantityTotal: qty,
    subtotalBDT,
    discountBDT: 0,
    giftBoxTotalBDT: 0,
    deliveryChargeBDT,
    finalTotalBDT,
    paymentMethod: 'cod',
    paymentStatus: 'unpaid',
    trackingNote: 'Custom brief received — design desk will confirm mockup shortly.',
    notificationsSent: [
      { at: new Date().toISOString(), channel: 'system', message: `Custom request ${orderNumber} logged.` },
    ],
    fabricName: fabric.name,
    referenceImageUrl,
    customRequirements,
    status: 'Pending',
    createdAt: new Date().toISOString(),
  };

  store.orders.unshift(order);
  persistStore();

  const googleFormUrl = buildGoogleFormUrlServer({
    orderNumber,
    customerName,
    phone,
    itemsSummary: order.itemsSummary,
    variants: `Fabric: ${fabric.name} (${fabric.gsm}) · Qty: ${qty}`,
    giftBox: 'No',
    offerApplied: 'Custom Team Rate (No promo discounts)',
    finalTotal: `৳${finalTotalBDT}`,
    address,
  });

  const whatsappUrl = buildWhatsappUrlServer(
    [
      `Hello TURSA SPORTS! Custom Jersey Request (${orderNumber})`,
      `Fabric: ${fabric.name} — ৳${fabric.pricePerPieceBDT}/pc`,
      design ? `Selected Design: ${design.title}` : '',
      `Quantity: ${qty} pcs`,
      `Zone: ${deliveryZone === 'outside_dhaka' ? 'Outside Dhaka' : 'Inside Dhaka'} (৳${deliveryChargeBDT})`,
      `Estimated Total: ৳${finalTotalBDT}`,
      customRequirements ? `Notes: ${customRequirements}` : '',
      referenceImageUrl ? `Reference Uploaded: ${referenceImageUrl}` : '',
      `Customer: ${customerName} (${phone})`,
    ]
      .filter(Boolean)
      .join('\n'),
  );

  res.status(201).json({ order, googleFormUrl, whatsappUrl });
});

app.post('/api/orders/wholesale', orderSubmitRateLimit, (req, res) => {
  const customerName = sanitizeText(req.body?.customerName, 100);
  const phone = sanitizeText(req.body?.phone, 24);
  const address = sanitizeText(req.body?.address, 300);
  const deliveryDate = sanitizeText(req.body?.deliveryDate, 20);
  const deliveryZone =
    req.body?.deliveryZone === 'outside_dhaka' ? 'outside_dhaka' : 'inside_dhaka';
  const product = store.products.find((p) => p.id === req.body?.productId && p.active);
  const qty = Math.floor(Number(req.body?.quantity));
  const minQty = store.settings.minWholesaleOrderQty || 10;

  if (customerName.length < 2 || phone.length < 7 || address.length < 4 || !deliveryDate) {
    res.status(400).json({ error: 'Please complete contact info, location, and delivery date.' });
    return;
  }
  if (!product) {
    res.status(400).json({ error: 'Selected jersey not found.' });
    return;
  }
  if (!Number.isFinite(qty) || qty < minQty || qty > 5000) {
    res.status(400).json({ error: `Minimum wholesale order is ${minQty} jerseys.` });
    return;
  }

  // Wholesale orders MUST NEVER receive regular promotional discounts
  const subtotalBDT = product.wholesalePriceBDT * qty;
  const deliveryChargeBDT =
    deliveryZone === 'outside_dhaka'
      ? store.settings.wholesaleOutsideDhakaFeeBDT
      : store.settings.wholesaleInsideDhakaFeeBDT;
  const finalTotalBDT = subtotalBDT + deliveryChargeBDT;
  const orderNumber = `TS-${store.orderCounter++}`;
  const notes = sanitizeMultiline(req.body?.additionalRequirements, 800);
  const signedInCustomer = getAuthenticatedCustomer(req);

  const order: OrderRecord = {
    id: `ord-${crypto.randomBytes(6).toString('hex')}`,
    orderNumber,
    type: 'wholesale',
    customerAccountId: signedInCustomer?.id,
    customerName,
    phone,
    deliveryZone,
    address,
    deliveryDate,
    itemsSummary: `${product.clubOrNation} ${product.name} ×${qty} (Wholesale)`,
    items: [
      {
        productId: product.id,
        name: `${product.clubOrNation} ${product.name}`,
        size: 'L',
        sleeve: 'Half Sleeve',
        edition: 'BD Premium',
        giftBox: false,
        quantity: qty,
        unitPriceBDT: product.wholesalePriceBDT,
        giftBoxFeeBDT: 0,
        lineSubtotalBDT: subtotalBDT,
      },
    ],
    quantityTotal: qty,
    subtotalBDT,
    discountBDT: 0,
    giftBoxTotalBDT: 0,
    deliveryChargeBDT,
    finalTotalBDT,
    paymentMethod: 'cod',
    paymentStatus: 'unpaid',
    trackingNote: 'Wholesale inquiry logged — awaiting stock allocation.',
    notificationsSent: [
      { at: new Date().toISOString(), channel: 'system', message: `Wholesale order ${orderNumber} logged.` },
    ],
    customRequirements: notes || undefined,
    status: 'Pending',
    createdAt: new Date().toISOString(),
  };

  store.orders.unshift(order);
  persistStore();

  const googleFormUrl = buildGoogleFormUrlServer({
    orderNumber,
    customerName,
    phone,
    itemsSummary: order.itemsSummary,
    variants: `Wholesale Rate: ৳${product.wholesalePriceBDT}/pc · Delivery Date: ${deliveryDate}`,
    giftBox: 'No',
    offerApplied: 'Wholesale Net Pricing (Promos Excluded)',
    finalTotal: `৳${finalTotalBDT}`,
    address,
  });

  const whatsappUrl = buildWhatsappUrlServer(
    [
      `Hello TURSA SPORTS! Wholesale Inquiry (${orderNumber})`,
      `Jersey: ${product.clubOrNation} ${product.name}`,
      `Quantity: ${qty} pcs (৳${product.wholesalePriceBDT}/pc)`,
      `Zone: ${deliveryZone === 'outside_dhaka' ? 'Outside Dhaka' : 'Inside Dhaka'} (৳${deliveryChargeBDT})`,
      `Target Date: ${deliveryDate}`,
      `Total (No promo discounts): ৳${finalTotalBDT}`,
      notes ? `Requirements: ${notes}` : '',
      `Location: ${address}`,
      `Contact: ${customerName} (${phone})`,
    ]
      .filter(Boolean)
      .join('\n'),
  );

  res.status(201).json({ order, googleFormUrl, whatsappUrl });
});

// Public Order Tracking (requires BOTH order number AND matching phone digits for PII protection)
app.get('/api/orders/track', (req, res) => {
  const orderNumber = sanitizeText(req.query.orderNumber, 32).toUpperCase();
  const phoneInput = normalizePhone(sanitizeText(req.query.phone, 32));
  if (!orderNumber || phoneInput.length < 7) {
    res.status(400).json({ error: 'Please provide both your order number and phone number.' });
    return;
  }
  const order = store.orders.find((o) => o.orderNumber.toUpperCase() === orderNumber);
  if (!order || normalizePhone(order.phone) !== phoneInput) {
    res.status(404).json({ error: 'No matching order found for that reference and phone number.' });
    return;
  }
  res.json({
    order: {
      orderNumber: order.orderNumber,
      type: order.type,
      status: order.status,
      trackingNote: order.trackingNote,
      paymentMethod: order.paymentMethod || 'cod',
      paymentStatus: order.paymentStatus || 'unpaid',
      deliveryZone: order.deliveryZone,
      itemsSummary: order.itemsSummary,
      quantityTotal: order.quantityTotal,
      subtotalBDT: order.subtotalBDT,
      discountBDT: order.discountBDT,
      giftBoxTotalBDT: order.giftBoxTotalBDT,
      deliveryChargeBDT: order.deliveryChargeBDT,
      finalTotalBDT: order.finalTotalBDT,
      offerTitle: order.offerTitle,
      createdAt: order.createdAt,
    },
  });
});

// --- Customer Accounts (Optional Sign-in for Order History) ---
app.post('/api/auth/register', authRegisterRateLimit, (req, res) => {
  const name = sanitizeText(req.body?.name, 80);
  const phone = sanitizeText(req.body?.phone, 24);
  const email = sanitizeText(req.body?.email, 120).toLowerCase();
  const password = String(req.body?.password || '');
  const defaultAddress = sanitizeText(req.body?.defaultAddress, 240);

  if (name.length < 2 || normalizePhone(phone).length < 7) {
    res.status(400).json({ error: 'Please enter a valid name and phone number.' });
    return;
  }
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }
  const dup = store.customers.find(
    (c) =>
      normalizePhone(c.phone) === normalizePhone(phone) ||
      (email && c.email && c.email.toLowerCase() === email),
  );
  if (dup) {
    res.status(409).json({ error: 'An account with this phone or email already exists.' });
    return;
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const customer: StoredCustomerAccount = {
    id: `cust-${crypto.randomBytes(5).toString('hex')}`,
    name,
    phone,
    email: email || undefined,
    defaultAddress: defaultAddress || undefined,
    createdAt: new Date().toISOString(),
    passwordSalt: salt,
    passwordHash: hashSecret(password, salt),
  };
  store.customers.unshift(customer);
  persistStore();
  const token = createSignedToken({ role: 'customer', cid: customer.id }, 1000 * 60 * 60 * 24 * 7);
  res.status(201).json({ token, customer: publicCustomer(customer) });
});

app.post('/api/auth/login', (req, res) => {
  if (isLoginRateLimited(req, 'customer')) {
    res.status(429).json({ error: 'Too many failed login attempts. Please wait 15 minutes and try again.' });
    return;
  }
  const identifier = sanitizeText(req.body?.identifier, 120).toLowerCase();
  const password = String(req.body?.password || '');
  const normPhone = normalizePhone(identifier);

  const customer = store.customers.find(
    (c) =>
      (c.email && c.email.toLowerCase() === identifier) ||
      (normPhone.length >= 7 && normalizePhone(c.phone) === normPhone),
  );
  if (!customer || !safeEqualString(hashSecret(password, customer.passwordSalt), customer.passwordHash)) {
    recordLoginFailure(req, 'customer');
    res.status(401).json({ error: 'Invalid phone/email or password.' });
    return;
  }
  clearLoginFailures(req, 'customer');
  const token = createSignedToken({ role: 'customer', cid: customer.id }, 1000 * 60 * 60 * 24 * 7);
  res.json({ token, customer: publicCustomer(customer) });
});

app.get('/api/auth/me', (req, res) => {
  const customer = getAuthenticatedCustomer(req);
  if (!customer) {
    res.status(401).json({ error: 'Please sign in.' });
    return;
  }
  const orders = store.orders
    .filter(
      (o) =>
        o.customerAccountId === customer.id ||
        normalizePhone(o.phone) === normalizePhone(customer.phone),
    )
    .map((o) => ({
      orderNumber: o.orderNumber,
      type: o.type,
      status: o.status,
      trackingNote: o.trackingNote,
      itemsSummary: o.itemsSummary,
      finalTotalBDT: o.finalTotalBDT,
      createdAt: o.createdAt,
    }));
  res.json({ customer: publicCustomer(customer), orders });
});

// Public Reviews submission (supports optional customer photo upload)
app.post('/api/reviews', reviewSubmitRateLimit, (req, res) => {
  const customerName = sanitizeText(req.body?.customerName, 80);
  const location = sanitizeText(req.body?.location, 60) || 'Dhaka';
  const comment = sanitizeText(req.body?.comment, 600);
  const rating = Math.min(5, Math.max(1, Math.round(Number(req.body?.rating) || 5)));
  const scopeRaw = req.body?.scope;
  const scope: Review['scope'] =
    scopeRaw === 'product' || scopeRaw === 'custom' || scopeRaw === 'wholesale'
      ? scopeRaw
      : 'store';
  const customerPhotoUrl = isSafeMediaPath(req.body?.customerPhotoUrl)
    ? String(req.body.customerPhotoUrl).trim()
    : undefined;

  if (customerName.length < 2 || comment.length < 5) {
    res.status(400).json({ error: 'Please share your name and a short review.' });
    return;
  }

  const review: Review = {
    id: `rev-${crypto.randomBytes(5).toString('hex')}`,
    productId: typeof req.body?.productId === 'string' ? sanitizeText(req.body.productId, 80) : undefined,
    scope,
    customerName,
    location,
    rating,
    comment,
    customerPhotoUrl,
    verifiedPurchase: false,
    createdAt: new Date().toISOString(),
    approved: false,
    status: 'pending',
  };

  store.reviews.unshift(review);
  persistStore();
  res.status(201).json({
    review,
    message: 'Thanks! Your review has been sent for quick seller approval.',
  });
});

// Public genuine analytics event tracking with Pixel + CAPI eventID deduplication
app.post('/api/analytics/event', (req, res) => {
  const allowed = new Set([
    'product_view',
    'add_to_cart',
    'begin_checkout',
    'campaign_view',
    'campaign_click',
    'search',
  ]);
  const type = String(req.body?.type || '');
  if (!allowed.has(type)) {
    res.status(400).json({ error: 'Invalid event type.' });
    return;
  }
  const label = sanitizeText(req.body?.label, 120);
  const productId = sanitizeText(req.body?.productId, 80) || undefined;
  const campaignId = sanitizeText(req.body?.campaignId, 80) || undefined;
  const eventId = sanitizeText(req.body?.eventId, 120) || undefined;
  const valueBDT = Number.isFinite(Number(req.body?.valueBDT)) ? Math.max(0, Number(req.body.valueBDT)) : undefined;

  if (type === 'campaign_view' && campaignId) {
    const camp = store.campaigns.find((c) => c.id === campaignId || c.slug === campaignId);
    if (camp) camp.viewsCount = (camp.viewsCount || 0) + 1;
  }
  if (type === 'campaign_click' && campaignId) {
    const camp = store.campaigns.find((c) => c.id === campaignId || c.slug === campaignId);
    if (camp) camp.clicksCount = (camp.clicksCount || 0) + 1;
  }

  store.analyticsEvents.unshift({
    id: `evt-${crypto.randomBytes(4).toString('hex')}`,
    type: type as AnalyticsEventRecord['type'],
    label,
    productId,
    campaignId,
    valueBDT,
    at: new Date().toISOString(),
  });
  if (store.analyticsEvents.length > 500) store.analyticsEvents.length = 500;
  persistStore();

  const ua = String(req.headers['user-agent'] || '');
  if (type === 'add_to_cart') maybeForwardMetaCapi('AddToCart', { eventId, valueBDT, productId, userAgent: ua });
  if (type === 'begin_checkout') maybeForwardMetaCapi('InitiateCheckout', { eventId, valueBDT, productId, userAgent: ua });
  if (type === 'product_view') maybeForwardMetaCapi('ViewContent', { eventId, valueBDT, productId, userAgent: ua });
  if (type === 'search') maybeForwardMetaCapi('Search', { eventId, searchString: label, userAgent: ua });

  res.status(204).end();
});

app.post('/api/upload/reference', publicUploadRateLimit, makeUploadHandler(false));

// Optional Google Apps Script webhook sync with secret header check
app.post('/api/webhooks/google-form', (req, res) => {
  if (!WEBHOOK_SECRET) {
    res.status(503).json({ error: 'Webhook secret not configured.' });
    return;
  }
  const provided = String(req.headers['x-webhook-secret'] || '');
  if (!safeEqualString(provided, WEBHOOK_SECRET)) {
    res.status(401).json({ error: 'Invalid webhook secret.' });
    return;
  }
  const orderNumber = sanitizeText(req.body?.orderNumber, 32);
  const target = store.orders.find((o) => o.orderNumber === orderNumber);
  if (target) {
    target.status = 'Confirmed';
    persistStore();
  }
  res.json({ received: true });
});

// --- Seller Authentication Endpoints ---
app.get('/api/admin/auth/status', (_req, res) => {
  const configured =
    ENV_ADMIN_PASSCODE.length > 0 ||
    Boolean(store.adminPasscodeHash && store.adminPasscodeSalt);
  res.json({
    configured,
    envManaged: ENV_ADMIN_PASSCODE.length > 0,
    firebaseAllowlistCount: SELLER_ADMIN_EMAILS.length,
    metaCapiConfigured: META_CAPI_ACCESS_TOKEN.length > 0,
    onlineGatewayConfigured: ONLINE_PAYMENT_API_KEY.length > 0,
    webhookConfigured: WEBHOOK_SECRET.length > 0,
  });
});

app.post('/api/admin/auth/claim', (req, res) => {
  if (ENV_ADMIN_PASSCODE.length > 0 || (store.adminPasscodeHash && store.adminPasscodeSalt)) {
    res.status(409).json({ error: 'Seller passcode is already configured. Please sign in.' });
    return;
  }
  if (IS_PRODUCTION && !ALLOW_ADMIN_CLAIM) {
    res.status(403).json({
      error:
        'Initial passcode claiming is disabled in production. Set ADMIN_PASSCODE in your host environment variables (or temporarily set ALLOW_ADMIN_CLAIM=true).',
    });
    return;
  }
  const passcode = String(req.body?.passcode || '').trim();
  if (passcode.length < 6 || passcode.length > 128) {
    res.status(400).json({ error: 'Choose a seller passcode between 6 and 128 characters.' });
    return;
  }
  const salt = crypto.randomBytes(16).toString('hex');
  store.adminPasscodeSalt = salt;
  store.adminPasscodeHash = hashSecret(passcode, salt);
  logAudit('PASSCODE_CLAIMED', 'security', 'Initial seller passcode configured.');
  persistStore();
  res.json({ token: createSignedToken({ role: 'seller_admin' }, 1000 * 60 * 60 * 12), mode: 'claimed' });
});

app.post('/api/admin/auth/login', (req, res) => {
  if (isLoginRateLimited(req, 'admin')) {
    res.status(429).json({ error: 'Too many failed passcode attempts. Please wait 15 minutes and try again.' });
    return;
  }
  const passcode = String(req.body?.passcode || '');
  if (!verifySellerPasscode(passcode)) {
    recordLoginFailure(req, 'admin');
    logAudit('LOGIN_FAILED', 'security', 'Rejected invalid seller passcode attempt.', 'anonymous');
    persistStore();
    res.status(401).json({ error: 'Incorrect seller passcode.' });
    return;
  }
  clearLoginFailures(req, 'admin');
  logAudit('LOGIN_SUCCESS', 'security', 'Seller dashboard session started.');
  persistStore();
  res.json({
    token: createSignedToken({ role: 'seller_admin' }, 1000 * 60 * 60 * 12),
    mode: ENV_ADMIN_PASSCODE ? 'env' : 'local_hash',
  });
});

app.post('/api/admin/auth/change-passcode', requireSellerAuth, (req, res) => {
  if (ENV_ADMIN_PASSCODE.length > 0) {
    res.status(409).json({
      error: 'Passcode is managed via ADMIN_PASSCODE environment variable. Update it in your host secrets.',
    });
    return;
  }
  const current = String(req.body?.currentPasscode || '');
  const next = String(req.body?.newPasscode || '').trim();
  if (!verifySellerPasscode(current)) {
    res.status(401).json({ error: 'Current passcode is incorrect.' });
    return;
  }
  if (next.length < 6 || next.length > 128) {
    res.status(400).json({ error: 'New passcode must be between 6 and 128 characters.' });
    return;
  }
  const salt = crypto.randomBytes(16).toString('hex');
  store.adminPasscodeSalt = salt;
  store.adminPasscodeHash = hashSecret(next, salt);
  logAudit('PASSCODE_CHANGED', 'security', 'Seller dashboard passcode rotated.');
  persistStore();
  res.json({ updated: true });
});

// --- Protected Seller Dashboard Routes (All 20 Modules) ---
function buildAnalyticsSummary(): AnalyticsSummary {
  const counts = {
    productViews: 0,
    addToCart: 0,
    beginCheckout: 0,
    purchases: 0,
    campaignViews: 0,
    campaignClicks: 0,
  };
  const viewByProduct = new Map<string, { name: string; views: number }>();

  for (const e of store.analyticsEvents) {
    if (e.type === 'product_view') {
      counts.productViews++;
      if (e.productId) {
        const cur = viewByProduct.get(e.productId) || { name: e.label || e.productId, views: 0 };
        cur.views++;
        viewByProduct.set(e.productId, cur);
      }
    } else if (e.type === 'add_to_cart') counts.addToCart++;
    else if (e.type === 'begin_checkout') counts.beginCheckout++;
    else if (e.type === 'purchase') counts.purchases++;
    else if (e.type === 'campaign_view') counts.campaignViews++;
    else if (e.type === 'campaign_click') counts.campaignClicks++;
  }

  const totalRetailOrders = store.orders.filter((o) => o.type === 'retail').length;
  const purchases = Math.max(counts.purchases, totalRetailOrders);
  const topViewedProducts = Array.from(viewByProduct.entries())
    .map(([productId, v]) => ({ productId, name: v.name, views: v.views }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 6);

  return {
    totalEvents: store.analyticsEvents.length,
    ...counts,
    purchases,
    conversionRatePercent:
      counts.productViews > 0 ? Number(((purchases / counts.productViews) * 100).toFixed(1)) : 0,
    topViewedProducts,
    recentEvents: store.analyticsEvents.slice(0, 20).map((e) => ({
      id: e.id,
      type: e.type,
      label: e.label,
      at: e.at,
    })),
    metaCapiConfigured: META_CAPI_ACCESS_TOKEN.length > 0,
    pixelIdConfigured: Boolean(store.settings.trackingConfig.metaPixelId.trim()),
    ga4Configured: Boolean(store.settings.trackingConfig.ga4MeasurementId.trim()),
    gtmConfigured: Boolean(store.settings.trackingConfig.gtmContainerId.trim()),
  };
}

app.get('/api/admin/overview', requireSellerAuth, async (_req, res) => {
  const metaStatus = await buildMetaStatus(false);
  res.json({
    products: store.products,
    categories: [...store.categories].sort((a, b) => a.order - b.order),
    filterAttributes: [...store.filterAttributes].sort((a, b) => a.order - b.order),
    giftBoxes: [...store.giftBoxes].sort((a, b) => a.order - b.order),
    offers: store.offers,
    heroSlides: [...store.heroSlides].sort((a, b) => a.order - b.order),
    homepageSections: [...store.homepageSections].sort((a, b) => a.order - b.order),
    campaigns: store.campaigns,
    infoPages: [...store.infoPages].sort((a, b) => a.order - b.order),
    blogPosts: [...store.blogPosts].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)),
    adCampaigns: store.adCampaigns,
    socialPosts: store.socialPosts,
    metaStatus,
    customDesigns: store.customDesigns,
    fabrics: store.fabrics,
    reviews: store.reviews,
    orders: store.orders,
    customers: store.customers.map(publicCustomer),
    auditLogs: store.auditLogs.slice(0, 120),
    analytics: buildAnalyticsSummary(),
    settings: publicSettings(true),
  });
});

app.post('/api/admin/upload', requireSellerAuth, makeUploadHandler(true));

// --- Products CRUD + Duplicate + Bulk Inventory ---
app.post('/api/admin/products', requireSellerAuth, (req, res) => {
  const name = sanitizeText(req.body?.name, 120);
  const clubOrNation = sanitizeText(req.body?.clubOrNation, 80);
  const season = sanitizeText(req.body?.season, 24) || '2024/25';
  const basePriceBDT = Math.max(1, Math.round(Number(req.body?.basePriceBDT) || 0));
  const wholesalePriceBDT = Math.max(1, Math.round(Number(req.body?.wholesalePriceBDT) || 0));

  if (name.length < 2 || clubOrNation.length < 2) {
    res.status(400).json({ error: 'Product name and club/nation are required.' });
    return;
  }

  const id = `${slugify(`${clubOrNation}-${name}`)}-${crypto.randomBytes(2).toString('hex')}`;
  const images = Array.isArray(req.body?.images)
    ? req.body.images.filter(isSafeMediaPath).slice(0, 8)
    : [];

  const product: Product = {
    id,
    slug: id,
    sku: sanitizeText(req.body?.sku, 40) || `TS-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    name,
    clubOrNation,
    season,
    category: ['Club', 'National Team', 'Retro', 'Special Edition'].includes(req.body?.category)
      ? req.body.category
      : 'Club',
    categoryId: sanitizeText(req.body?.categoryId, 60) || undefined,
    subcategory: sanitizeText(req.body?.subcategory, 60) || undefined,
    kitType: ['Home', 'Away', 'Third', 'Fourth', 'Retro'].includes(req.body?.kitType)
      ? (req.body.kitType as KitType)
      : undefined,
    teamType: req.body?.teamType === 'club' || req.body?.teamType === 'national'
      ? (req.body.teamType as TeamKind)
      : undefined,
    customAttributes: sanitizeCustomAttributes(req.body?.customAttributes),
    popularityScore: Number.isFinite(Number(req.body?.popularityScore))
      ? Math.max(0, Math.round(Number(req.body.popularityScore)))
      : undefined,
    badge: req.body?.badge || undefined,
    basePriceBDT,
    compareAtPriceBDT:
      Number(req.body?.compareAtPriceBDT) > basePriceBDT
        ? Math.round(Number(req.body.compareAtPriceBDT))
        : undefined,
    wholesalePriceBDT,
    playerEditionSurchargeBDT: Math.max(0, Math.round(Number(req.body?.playerEditionSurchargeBDT) || 350)),
    fullSleeveSurchargeBDT: Math.max(0, Math.round(Number(req.body?.fullSleeveSurchargeBDT) || 180)),
    stock: Math.max(0, Math.round(Number(req.body?.stock) || 0)),
    availableSizes:
      Array.isArray(req.body?.availableSizes) && req.body.availableSizes.length
        ? req.body.availableSizes.filter((s: SizeType) => VALID_SIZES.has(s))
        : ['S', 'M', 'L', 'XL', 'XXL'],
    availableSleeves:
      Array.isArray(req.body?.availableSleeves) && req.body.availableSleeves.length
        ? req.body.availableSleeves.filter((s: SleeveType) => VALID_SLEEVES.has(s))
        : ['Half Sleeve', 'Full Sleeve'],
    availableEditions:
      Array.isArray(req.body?.availableEditions) && req.body.availableEditions.length
        ? req.body.availableEditions.filter((e: EditionType) => VALID_EDITIONS.has(e))
        : ['BD Premium', 'Player Edition'],
    images,
    videoUrl: isSafeMediaPath(req.body?.videoUrl) || isSafeEmbedUrl(req.body?.videoUrl)
      ? String(req.body.videoUrl).trim()
      : undefined,
    description: sanitizeMultiline(req.body?.description, 1500),
    fabricNotes: sanitizeText(req.body?.fabricNotes, 300) || '165 GSM athletic polyester mesh',
    isFeatured: Boolean(req.body?.isFeatured),
    isBestSeller: Boolean(req.body?.isBestSeller),
    isLatest: Boolean(req.body?.isLatest),
    isNewArrival: Boolean(req.body?.isNewArrival),
    isSpecialEdition: Boolean(req.body?.isSpecialEdition),
    isHistoryItem: Boolean(req.body?.isHistoryItem),
    historyEra: sanitizeText(req.body?.historyEra, 24) || undefined,
    historyStory: sanitizeMultiline(req.body?.historyStory, 600) || undefined,
    productType: req.body?.productType === 'other' ? 'other' : 'jersey',
    customOptionGroups: sanitizeCustomOptionGroups(req.body?.customOptionGroups),
    giftBoxEligible: req.body?.giftBoxEligible !== false,
    relatedProductIds: Array.isArray(req.body?.relatedProductIds)
      ? req.body.relatedProductIds.filter((x: unknown) => typeof x === 'string').slice(0, 6)
      : undefined,
    seoTitle: sanitizeText(req.body?.seoTitle, 120) || undefined,
    seoDescription: sanitizeText(req.body?.seoDescription, 220) || undefined,
    active: req.body?.active !== false,
    updatedAt: new Date().toISOString(),
  };

  store.products.unshift(product);
  store.metaCatalogSync = { ...(store.metaCatalogSync || { lastUpdatedCount: 0, lastDeletedCount: 0 }), pendingChanges: true };
  logAudit('PRODUCT_CREATED', product.id, `Created product ${product.clubOrNation} ${product.name}.`);
  persistStore();
  res.status(201).json({ product });
});

app.put('/api/admin/products/:id', requireSellerAuth, (req, res) => {
  const idx = store.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const existing = store.products[idx];
  const images = Array.isArray(req.body?.images)
    ? req.body.images.filter(isSafeMediaPath).slice(0, 8)
    : existing.images;

  const updated: Product = {
    ...existing,
    sku: req.body?.sku !== undefined ? sanitizeText(req.body.sku, 40) : existing.sku,
    name: req.body?.name ? sanitizeText(req.body.name, 120) : existing.name,
    clubOrNation: req.body?.clubOrNation ? sanitizeText(req.body.clubOrNation, 80) : existing.clubOrNation,
    season: req.body?.season ? sanitizeText(req.body.season, 24) : existing.season,
    category: ['Club', 'National Team', 'Retro', 'Special Edition'].includes(req.body?.category)
      ? req.body.category
      : existing.category,
    categoryId:
      req.body?.categoryId !== undefined
        ? sanitizeText(req.body.categoryId, 60) || undefined
        : existing.categoryId,
    subcategory:
      req.body?.subcategory !== undefined
        ? sanitizeText(req.body.subcategory, 60) || undefined
        : existing.subcategory,
    kitType:
      req.body?.kitType !== undefined
        ? ['Home', 'Away', 'Third', 'Fourth', 'Retro'].includes(req.body.kitType)
          ? (req.body.kitType as KitType)
          : undefined
        : existing.kitType,
    teamType:
      req.body?.teamType !== undefined
        ? req.body.teamType === 'club' || req.body.teamType === 'national'
          ? (req.body.teamType as TeamKind)
          : undefined
        : existing.teamType,
    customAttributes:
      req.body?.customAttributes !== undefined
        ? sanitizeCustomAttributes(req.body.customAttributes)
        : existing.customAttributes,
    popularityScore:
      req.body?.popularityScore !== undefined
        ? Math.max(0, Math.round(Number(req.body.popularityScore) || 0))
        : existing.popularityScore,
    badge: req.body?.badge === '' ? undefined : (req.body?.badge ?? existing.badge),
    basePriceBDT:
      req.body?.basePriceBDT !== undefined
        ? Math.max(1, Math.round(Number(req.body.basePriceBDT)))
        : existing.basePriceBDT,
    compareAtPriceBDT:
      req.body?.compareAtPriceBDT !== undefined
        ? Number(req.body.compareAtPriceBDT) > 0
          ? Math.round(Number(req.body.compareAtPriceBDT))
          : undefined
        : existing.compareAtPriceBDT,
    wholesalePriceBDT:
      req.body?.wholesalePriceBDT !== undefined
        ? Math.max(1, Math.round(Number(req.body.wholesalePriceBDT)))
        : existing.wholesalePriceBDT,
    playerEditionSurchargeBDT:
      req.body?.playerEditionSurchargeBDT !== undefined
        ? Math.max(0, Math.round(Number(req.body.playerEditionSurchargeBDT)))
        : existing.playerEditionSurchargeBDT,
    fullSleeveSurchargeBDT:
      req.body?.fullSleeveSurchargeBDT !== undefined
        ? Math.max(0, Math.round(Number(req.body.fullSleeveSurchargeBDT)))
        : existing.fullSleeveSurchargeBDT,
    stock:
      req.body?.stock !== undefined
        ? Math.max(0, Math.round(Number(req.body.stock)))
        : existing.stock,
    availableSizes: Array.isArray(req.body?.availableSizes) && req.body.availableSizes.length
      ? req.body.availableSizes.filter((s: SizeType) => VALID_SIZES.has(s))
      : existing.availableSizes,
    availableSleeves: Array.isArray(req.body?.availableSleeves)
      ? req.body.availableSleeves.filter((s: SleeveType) => VALID_SLEEVES.has(s))
      : existing.availableSleeves,
    availableEditions: Array.isArray(req.body?.availableEditions)
      ? req.body.availableEditions.filter((e: EditionType) => VALID_EDITIONS.has(e))
      : existing.availableEditions,
    description:
      req.body?.description !== undefined
        ? sanitizeMultiline(req.body.description, 1500)
        : existing.description,
    fabricNotes:
      req.body?.fabricNotes !== undefined
        ? sanitizeText(req.body.fabricNotes, 300)
        : existing.fabricNotes,
    videoUrl:
      req.body?.videoUrl !== undefined
        ? isSafeMediaPath(req.body.videoUrl) || isSafeEmbedUrl(req.body.videoUrl)
          ? String(req.body.videoUrl).trim()
          : undefined
        : existing.videoUrl,
    images,
    isFeatured: req.body?.isFeatured ?? existing.isFeatured,
    isBestSeller: req.body?.isBestSeller ?? existing.isBestSeller,
    isLatest: req.body?.isLatest ?? existing.isLatest,
    isNewArrival: req.body?.isNewArrival ?? existing.isNewArrival,
    isSpecialEdition: req.body?.isSpecialEdition ?? existing.isSpecialEdition,
    isHistoryItem: req.body?.isHistoryItem ?? existing.isHistoryItem,
    historyEra:
      req.body?.historyEra !== undefined
        ? sanitizeText(req.body.historyEra, 24) || undefined
        : existing.historyEra,
    historyStory:
      req.body?.historyStory !== undefined
        ? sanitizeMultiline(req.body.historyStory, 600) || undefined
        : existing.historyStory,
    productType:
      req.body?.productType === 'other' || req.body?.productType === 'jersey'
        ? req.body.productType
        : existing.productType,
    customOptionGroups:
      req.body?.customOptionGroups !== undefined
        ? sanitizeCustomOptionGroups(req.body.customOptionGroups)
        : existing.customOptionGroups,
    giftBoxEligible: req.body?.giftBoxEligible ?? existing.giftBoxEligible,
    relatedProductIds: Array.isArray(req.body?.relatedProductIds)
      ? req.body.relatedProductIds.filter((x: unknown) => typeof x === 'string').slice(0, 6)
      : existing.relatedProductIds,
    seoTitle:
      req.body?.seoTitle !== undefined
        ? sanitizeText(req.body.seoTitle, 120) || undefined
        : existing.seoTitle,
    seoDescription:
      req.body?.seoDescription !== undefined
        ? sanitizeText(req.body.seoDescription, 220) || undefined
        : existing.seoDescription,
    active: req.body?.active ?? existing.active,
    updatedAt: new Date().toISOString(),
  };

  store.products[idx] = updated;
  store.metaCatalogSync = { ...(store.metaCatalogSync || { lastUpdatedCount: 0, lastDeletedCount: 0 }), pendingChanges: true };
  logAudit('PRODUCT_UPDATED', updated.id, `Updated ${updated.clubOrNation} ${updated.name}.`);
  persistStore();
  res.json({ product: updated });
});

app.post('/api/admin/products/:id/duplicate', requireSellerAuth, (req, res) => {
  const existing = store.products.find((p) => p.id === req.params.id);
  if (!existing) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const newId = `${slugify(`${existing.clubOrNation}-${existing.name}`)}-${crypto.randomBytes(2).toString('hex')}`;
  const clone: Product = {
    ...structuredClone(existing),
    id: newId,
    slug: newId,
    sku: `${existing.sku || 'TS'}-COPY`,
    name: `${existing.name} (Copy)`,
    active: false,
    updatedAt: new Date().toISOString(),
  };
  store.products.unshift(clone);
  logAudit('PRODUCT_DUPLICATED', clone.id, `Duplicated ${existing.id} to ${clone.id}.`);
  persistStore();
  res.status(201).json({ product: clone });
});

app.delete('/api/admin/products/:id', requireSellerAuth, (req, res) => {
  const before = store.products.length;
  store.products = store.products.filter((p) => p.id !== req.params.id);
  if (store.products.length === before) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  store.metaDeletedProductIds = Array.from(
    new Set([...(store.metaDeletedProductIds || []), req.params.id]),
  ).slice(-200);
  store.metaCatalogSync = { ...(store.metaCatalogSync || { lastUpdatedCount: 0, lastDeletedCount: 0 }), pendingChanges: true };
  logAudit('PRODUCT_DELETED', req.params.id, `Deleted product ${req.params.id} (queued for catalog sync).`);
  persistStore();
  res.json({ deleted: true });
});

// --- Categories CRUD ---
app.post('/api/admin/categories', requireSellerAuth, (req, res) => {
  const name = sanitizeText(req.body?.name, 80);
  if (name.length < 2) {
    res.status(400).json({ error: 'Category name is required.' });
    return;
  }
  const slug = slugify(req.body?.slug || name);
  const cat: Category = {
    id: `cat-${slug}-${crypto.randomBytes(2).toString('hex')}`,
    slug,
    name,
    description: sanitizeText(req.body?.description, 200),
    imageUrl: isSafeMediaPath(req.body?.imageUrl) ? String(req.body.imageUrl).trim() : undefined,
    parentId: sanitizeText(req.body?.parentId, 60) || null,
    legacyProductCategory: ['Club', 'National Team', 'Retro', 'Special Edition'].includes(
      req.body?.legacyProductCategory,
    )
      ? req.body.legacyProductCategory
      : undefined,
    targetRoute: ['shop', 'custom', 'wholesale', 'offers', 'history'].includes(req.body?.targetRoute)
      ? req.body.targetRoute
      : 'shop',
    order: Number.isFinite(Number(req.body?.order))
      ? Math.round(Number(req.body.order))
      : store.categories.length + 1,
    active: req.body?.active !== false,
  };
  store.categories.push(cat);
  logAudit('CATEGORY_CREATED', cat.id, `Created category ${cat.name}.`);
  persistStore();
  res.status(201).json({ category: cat });
});

app.put('/api/admin/categories/:id', requireSellerAuth, (req, res) => {
  const idx = store.categories.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }
  const cur = store.categories[idx];
  const updated: Category = {
    ...cur,
    name: req.body?.name ? sanitizeText(req.body.name, 80) : cur.name,
    slug: req.body?.slug ? slugify(req.body.slug) : cur.slug,
    description:
      req.body?.description !== undefined ? sanitizeText(req.body.description, 200) : cur.description,
    imageUrl:
      req.body?.imageUrl !== undefined
        ? isSafeMediaPath(req.body.imageUrl)
          ? String(req.body.imageUrl).trim()
          : undefined
        : cur.imageUrl,
    targetRoute: ['shop', 'custom', 'wholesale', 'offers', 'history'].includes(req.body?.targetRoute)
      ? req.body.targetRoute
      : cur.targetRoute,
    order: req.body?.order !== undefined ? Math.round(Number(req.body.order)) : cur.order,
    active: req.body?.active !== undefined ? Boolean(req.body.active) : cur.active,
  };
  store.categories[idx] = updated;
  logAudit('CATEGORY_UPDATED', updated.id, `Updated category ${updated.name}.`);
  persistStore();
  res.json({ category: updated });
});

app.delete('/api/admin/categories/:id', requireSellerAuth, (req, res) => {
  store.categories = store.categories.filter((c) => c.id !== req.params.id);
  logAudit('CATEGORY_DELETED', req.params.id, `Deleted category ${req.params.id}.`);
  persistStore();
  res.json({ deleted: true });
});

// --- Filter Attributes CRUD (seller-defined dynamic storefront filters) ---
function sanitizeCustomAttributes(input: unknown): Record<string, string[]> | undefined {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return undefined;
  const out: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    const cleanKey = slugify(k).replace(/-/g, '_').slice(0, 40);
    if (!cleanKey || !Array.isArray(v)) continue;
    const vals = Array.from(
      new Set(v.map((item) => sanitizeText(item, 60)).filter(Boolean)),
    ).slice(0, 20);
    if (vals.length > 0) out[cleanKey] = vals;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

app.post('/api/admin/filter-attributes', requireSellerAuth, (req, res) => {
  const label = sanitizeText(req.body?.label, 60);
  if (label.length < 2) {
    res.status(400).json({ error: 'Filter attribute label is required.' });
    return;
  }
  const key = slugify(req.body?.key || label).replace(/-/g, '_').slice(0, 40);
  if (!key) {
    res.status(400).json({ error: 'Valid attribute key is required.' });
    return;
  }
  const rawValues = Array.isArray(req.body?.values)
    ? req.body.values
    : String(req.body?.values || '').split(',');
  const values: string[] = Array.from(
    new Set(rawValues.map((v: unknown) => sanitizeText(v, 60)).filter(Boolean)),
  ).slice(0, 40) as string[];
  if (values.length === 0) {
    res.status(400).json({ error: 'Please provide at least one filter value.' });
    return;
  }
  const attribute: FilterAttribute = {
    id: `attr-${key}-${crypto.randomBytes(2).toString('hex')}`,
    key,
    label,
    values,
    active: req.body?.active !== false,
    order: Number.isFinite(Number(req.body?.order))
      ? Math.round(Number(req.body.order))
      : store.filterAttributes.length + 1,
  };
  store.filterAttributes.push(attribute);
  logAudit('FILTER_ATTR_CREATED', attribute.id, `Created filter attribute "${attribute.label}".`);
  persistStore();
  res.status(201).json({ attribute });
});

app.put('/api/admin/filter-attributes/:id', requireSellerAuth, (req, res) => {
  const idx = store.filterAttributes.findIndex((a) => a.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Filter attribute not found.' });
    return;
  }
  const cur = store.filterAttributes[idx];
  const rawValues =
    req.body?.values !== undefined
      ? Array.isArray(req.body.values)
        ? req.body.values
        : String(req.body.values || '').split(',')
      : cur.values;
  const values: string[] = Array.from(
    new Set(rawValues.map((v: unknown) => sanitizeText(v, 60)).filter(Boolean)),
  ).slice(0, 40) as string[];
  const updated: FilterAttribute = {
    ...cur,
    label: req.body?.label ? sanitizeText(req.body.label, 60) : cur.label,
    key: req.body?.key ? slugify(req.body.key).replace(/-/g, '_').slice(0, 40) : cur.key,
    values: values.length > 0 ? values : cur.values,
    active: req.body?.active !== undefined ? Boolean(req.body.active) : cur.active,
    order: req.body?.order !== undefined ? Math.round(Number(req.body.order)) : cur.order,
  };
  store.filterAttributes[idx] = updated;
  logAudit('FILTER_ATTR_UPDATED', updated.id, `Updated filter attribute "${updated.label}".`);
  persistStore();
  res.json({ attribute: updated });
});

app.delete('/api/admin/filter-attributes/:id', requireSellerAuth, (req, res) => {
  store.filterAttributes = store.filterAttributes.filter((a) => a.id !== req.params.id);
  logAudit('FILTER_ATTR_DELETED', req.params.id, `Deleted filter attribute ${req.params.id}.`);
  persistStore();
  res.json({ deleted: true });
});

// --- Hero Slides CRUD ---
app.post('/api/admin/hero-slides', requireSellerAuth, (req, res) => {
  const title = sanitizeText(req.body?.title, 100);
  if (title.length < 2) {
    res.status(400).json({ error: 'Banner heading is required.' });
    return;
  }
  const desktopImageUrl = isSafeMediaPath(req.body?.desktopImageUrl)
    ? String(req.body.desktopImageUrl).trim()
    : INITIAL_HERO_SLIDES[0].desktopImageUrl;
  const slide: HeroSlide = {
    id: `slide-${crypto.randomBytes(4).toString('hex')}`,
    eyebrow: sanitizeText(req.body?.eyebrow, 80) || 'TURSA SPORTS',
    title,
    subtitle: sanitizeText(req.body?.subtitle, 260),
    desktopImageUrl,
    mobileImageUrl: isSafeMediaPath(req.body?.mobileImageUrl)
      ? String(req.body.mobileImageUrl).trim()
      : desktopImageUrl,
    videoUrl: isSafeMediaPath(req.body?.videoUrl) || isSafeEmbedUrl(req.body?.videoUrl)
      ? String(req.body.videoUrl).trim()
      : undefined,
    ctaLabel: sanitizeText(req.body?.ctaLabel, 40) || 'Shop Now',
    ctaDestination: isSafeDestination(req.body?.ctaDestination)
      ? String(req.body.ctaDestination).trim()
      : '#/shop',
    clickableBanner: Boolean(req.body?.clickableBanner),
    featuredLabel: sanitizeText(req.body?.featuredLabel, 80) || undefined,
    featuredPriceText: sanitizeText(req.body?.featuredPriceText, 30) || undefined,
    enabled: req.body?.enabled !== false,
    order: Number.isFinite(Number(req.body?.order))
      ? Math.round(Number(req.body.order))
      : store.heroSlides.length + 1,
    scheduledStart: req.body?.scheduledStart && Number.isFinite(Date.parse(req.body.scheduledStart))
      ? new Date(req.body.scheduledStart).toISOString()
      : undefined,
    scheduledEnd: req.body?.scheduledEnd && Number.isFinite(Date.parse(req.body.scheduledEnd))
      ? new Date(req.body.scheduledEnd).toISOString()
      : undefined,
    countdownEnd: req.body?.countdownEnd && Number.isFinite(Date.parse(req.body.countdownEnd))
      ? new Date(req.body.countdownEnd).toISOString()
      : undefined,
    transitionEffect: ['fade', 'slide', 'zoom'].includes(req.body?.transitionEffect)
      ? req.body.transitionEffect
      : 'fade',
  };
  store.heroSlides.push(slide);
  logAudit('HERO_SLIDE_CREATED', slide.id, `Added hero slide "${slide.title}".`);
  persistStore();
  res.status(201).json({ slide });
});

app.put('/api/admin/hero-slides/:id', requireSellerAuth, (req, res) => {
  const idx = store.heroSlides.findIndex((s) => s.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Hero slide not found.' });
    return;
  }
  const cur = store.heroSlides[idx];
  const updated: HeroSlide = {
    ...cur,
    eyebrow: req.body?.eyebrow !== undefined ? sanitizeText(req.body.eyebrow, 80) : cur.eyebrow,
    title: req.body?.title ? sanitizeText(req.body.title, 100) : cur.title,
    subtitle: req.body?.subtitle !== undefined ? sanitizeText(req.body.subtitle, 260) : cur.subtitle,
    desktopImageUrl:
      req.body?.desktopImageUrl && isSafeMediaPath(req.body.desktopImageUrl)
        ? String(req.body.desktopImageUrl).trim()
        : cur.desktopImageUrl,
    mobileImageUrl:
      req.body?.mobileImageUrl !== undefined
        ? isSafeMediaPath(req.body.mobileImageUrl)
          ? String(req.body.mobileImageUrl).trim()
          : undefined
        : cur.mobileImageUrl,
    videoUrl:
      req.body?.videoUrl !== undefined
        ? isSafeMediaPath(req.body.videoUrl) || isSafeEmbedUrl(req.body.videoUrl)
          ? String(req.body.videoUrl).trim()
          : undefined
        : cur.videoUrl,
    ctaLabel: req.body?.ctaLabel ? sanitizeText(req.body.ctaLabel, 40) : cur.ctaLabel,
    ctaDestination:
      req.body?.ctaDestination && isSafeDestination(req.body.ctaDestination)
        ? String(req.body.ctaDestination).trim()
        : cur.ctaDestination,
    clickableBanner:
      req.body?.clickableBanner !== undefined ? Boolean(req.body.clickableBanner) : cur.clickableBanner,
    featuredLabel:
      req.body?.featuredLabel !== undefined
        ? sanitizeText(req.body.featuredLabel, 80) || undefined
        : cur.featuredLabel,
    featuredPriceText:
      req.body?.featuredPriceText !== undefined
        ? sanitizeText(req.body.featuredPriceText, 30) || undefined
        : cur.featuredPriceText,
    enabled: req.body?.enabled !== undefined ? Boolean(req.body.enabled) : cur.enabled,
    order: req.body?.order !== undefined ? Math.round(Number(req.body.order)) : cur.order,
    scheduledStart:
      req.body?.scheduledStart !== undefined
        ? req.body.scheduledStart && Number.isFinite(Date.parse(req.body.scheduledStart))
          ? new Date(req.body.scheduledStart).toISOString()
          : undefined
        : cur.scheduledStart,
    scheduledEnd:
      req.body?.scheduledEnd !== undefined
        ? req.body.scheduledEnd && Number.isFinite(Date.parse(req.body.scheduledEnd))
          ? new Date(req.body.scheduledEnd).toISOString()
          : undefined
        : cur.scheduledEnd,
    countdownEnd:
      req.body?.countdownEnd !== undefined
        ? req.body.countdownEnd && Number.isFinite(Date.parse(req.body.countdownEnd))
          ? new Date(req.body.countdownEnd).toISOString()
          : undefined
        : cur.countdownEnd,
    transitionEffect: ['fade', 'slide', 'zoom'].includes(req.body?.transitionEffect)
      ? req.body.transitionEffect
      : cur.transitionEffect,
  };
  store.heroSlides[idx] = updated;
  logAudit('HERO_SLIDE_UPDATED', updated.id, `Updated hero slide "${updated.title}".`);
  persistStore();
  res.json({ slide: updated });
});

app.delete('/api/admin/hero-slides/:id', requireSellerAuth, (req, res) => {
  store.heroSlides = store.heroSlides.filter((s) => s.id !== req.params.id);
  logAudit('HERO_SLIDE_DELETED', req.params.id, `Deleted hero slide ${req.params.id}.`);
  persistStore();
  res.json({ deleted: true });
});

// --- Homepage Sections (add, edit, hide/show, reorder, delete) ---
app.put('/api/admin/homepage-sections', requireSellerAuth, (req, res) => {
  if (!Array.isArray(req.body?.sections)) {
    res.status(400).json({ error: 'Sections array required.' });
    return;
  }
  const allowedTypes = new Set([
    'hero', 'categories', 'best_sellers', 'latest_arrivals', 'special_editions',
    'campaigns', 'offers', 'history', 'custom_jersey', 'wholesale',
    'social_feed', 'reviews', 'brand_story', 'location', 'custom_banner',
  ]);
  const sanitized: HomepageSection[] = req.body.sections
    .filter((s: unknown) => s && typeof s === 'object')
    .map((raw: Record<string, unknown>, index: number) => ({
      id: sanitizeText(raw.id, 60) || `sec-${crypto.randomBytes(3).toString('hex')}`,
      type: allowedTypes.has(String(raw.type)) ? (raw.type as HomepageSection['type']) : 'custom_banner',
      eyebrow: sanitizeText(raw.eyebrow, 80) || undefined,
      title: sanitizeText(raw.title, 120) || 'Section',
      subtitle: sanitizeText(raw.subtitle, 240) || undefined,
      enabled: raw.enabled !== false,
      order: index + 1,
      bannerImageUrl: isSafeMediaPath(raw.bannerImageUrl) ? String(raw.bannerImageUrl).trim() : undefined,
      ctaLabel: sanitizeText(raw.ctaLabel, 40) || undefined,
      ctaDestination: isSafeDestination(raw.ctaDestination) ? String(raw.ctaDestination).trim() : undefined,
      bodyText: sanitizeMultiline(raw.bodyText, 800) || undefined,
      maxItems: Number.isFinite(Number(raw.maxItems)) ? Math.max(1, Math.min(12, Math.round(Number(raw.maxItems)))) : undefined,
    }));

  store.homepageSections = sanitized;
  logAudit('HOMEPAGE_SECTIONS_UPDATED', 'homepage', `Updated ${sanitized.length} homepage sections.`);
  persistStore();
  res.json({ homepageSections: store.homepageSections });
});

// --- Offers CRUD (Unlimited, % or Fixed, Max Cap, Product/Category Targets, Dates) ---
app.post('/api/admin/offers', requireSellerAuth, (req, res) => {
  const title = sanitizeText(req.body?.title, 100);
  if (title.length < 2) {
    res.status(400).json({ error: 'Offer name is required.' });
    return;
  }
  const offer: Offer = {
    id: `offer-${slugify(title)}-${crypto.randomBytes(2).toString('hex')}`,
    type: ['goal_rush_60', 'couple_goal_15', 'all_kit_10', 'guess_player', 'barca_score', 'ewu_student', 'match_special', 'custom_promo'].includes(req.body?.type)
      ? req.body.type
      : 'custom_promo',
    title,
    subtitle: sanitizeText(req.body?.subtitle, 260),
    bannerUrl: isSafeMediaPath(req.body?.bannerUrl) ? String(req.body.bannerUrl).trim() : undefined,
    discountType: req.body?.discountType === 'fixed' ? 'fixed' : 'percent',
    discountPercent: Math.min(60, Math.max(0, Math.round(Number(req.body?.discountPercent) || 0))),
    flatDiscountBDT: Math.max(0, Math.round(Number(req.body?.flatDiscountBDT) || 0)),
    maxDiscountBDT: Number(req.body?.maxDiscountBDT) > 0 ? Math.round(Number(req.body.maxDiscountBDT)) : undefined,
    minQty: Math.max(1, Math.round(Number(req.body?.minQty) || 1)),
    minOrderValueBDT: Number(req.body?.minOrderValueBDT) > 0 ? Math.round(Number(req.body.minOrderValueBDT)) : undefined,
    usageLimit: Number(req.body?.usageLimit) > 0 ? Math.round(Number(req.body.usageLimit)) : undefined,
    priority: Number.isFinite(Number(req.body?.priority)) ? Math.round(Number(req.body.priority)) : 0,
    targetProductIds: Array.isArray(req.body?.targetProductIds)
      ? req.body.targetProductIds.filter((x: unknown) => typeof x === 'string')
      : [],
    targetCategoryIds: Array.isArray(req.body?.targetCategoryIds)
      ? req.body.targetCategoryIds.filter((x: unknown) => typeof x === 'string')
      : [],
    stackable: false,
    active: req.body?.active !== false,
    startsAt: req.body?.startsAt && Number.isFinite(Date.parse(req.body.startsAt))
      ? new Date(req.body.startsAt).toISOString()
      : undefined,
    endsAt: req.body?.endsAt && Number.isFinite(Date.parse(req.body.endsAt))
      ? new Date(req.body.endsAt).toISOString()
      : new Date(Date.now() + 86_400_000 * 14).toISOString(),
    countdownEnabled: req.body?.countdownEnabled !== false,
    eligibility: sanitizeText(req.body?.eligibility, 260) || 'Valid on retail orders only.',
    badgeLabel: sanitizeText(req.body?.badgeLabel, 32) || 'Promotion',
    interactivePrompt: sanitizeText(req.body?.interactivePrompt, 200) || undefined,
    expectedAnswer: sanitizeText(req.body?.expectedAnswer, 40).toLowerCase() || undefined,
    matchFixture: sanitizeText(req.body?.matchFixture, 140) || undefined,
    bonusGiftBox: Boolean(req.body?.bonusGiftBox),
    displayInHero: req.body?.displayInHero !== undefined ? Boolean(req.body.displayInHero) : true,
    seoTitle: sanitizeText(req.body?.seoTitle, 120) || undefined,
    seoDescription: sanitizeText(req.body?.seoDescription, 220) || undefined,
    notes: sanitizeText(req.body?.notes, 240) || undefined,
    viewsCount: 0,
    claimsCount: 0,
    revenueBDT: 0,
  };
  store.offers.unshift(offer);
  logAudit('OFFER_CREATED', offer.id, `Created offer "${offer.title}".`);
  persistStore();
  res.status(201).json({ offer });
});

app.put('/api/admin/offers/:id', requireSellerAuth, (req, res) => {
  const idx = store.offers.findIndex((o) => o.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Offer not found.' });
    return;
  }
  const existing = store.offers[idx];
  const updated: Offer = {
    ...existing,
    title: req.body?.title ? sanitizeText(req.body.title, 100) : existing.title,
    subtitle: req.body?.subtitle !== undefined ? sanitizeText(req.body.subtitle, 260) : existing.subtitle,
    bannerUrl:
      req.body?.bannerUrl !== undefined
        ? isSafeMediaPath(req.body.bannerUrl)
          ? String(req.body.bannerUrl).trim()
          : undefined
        : existing.bannerUrl,
    discountType:
      req.body?.discountType === 'fixed' || req.body?.discountType === 'percent'
        ? req.body.discountType
        : existing.discountType,
    discountPercent:
      req.body?.discountPercent !== undefined
        ? Math.min(60, Math.max(0, Math.round(Number(req.body.discountPercent))))
        : existing.discountPercent,
    flatDiscountBDT:
      req.body?.flatDiscountBDT !== undefined
        ? Math.max(0, Math.round(Number(req.body.flatDiscountBDT)))
        : existing.flatDiscountBDT,
    maxDiscountBDT:
      req.body?.maxDiscountBDT !== undefined
        ? Number(req.body.maxDiscountBDT) > 0
          ? Math.round(Number(req.body.maxDiscountBDT))
          : undefined
        : existing.maxDiscountBDT,
    minQty:
      req.body?.minQty !== undefined
        ? Math.max(1, Math.round(Number(req.body.minQty)))
        : existing.minQty,
    minOrderValueBDT:
      req.body?.minOrderValueBDT !== undefined
        ? Number(req.body.minOrderValueBDT) > 0
          ? Math.round(Number(req.body.minOrderValueBDT))
          : undefined
        : existing.minOrderValueBDT,
    usageLimit:
      req.body?.usageLimit !== undefined
        ? Number(req.body.usageLimit) > 0
          ? Math.round(Number(req.body.usageLimit))
          : undefined
        : existing.usageLimit,
    priority:
      req.body?.priority !== undefined
        ? Number.isFinite(Number(req.body.priority))
          ? Math.round(Number(req.body.priority))
          : 0
        : existing.priority,
    targetProductIds: Array.isArray(req.body?.targetProductIds)
      ? req.body.targetProductIds.filter((x: unknown) => typeof x === 'string')
      : existing.targetProductIds,
    targetCategoryIds: Array.isArray(req.body?.targetCategoryIds)
      ? req.body.targetCategoryIds.filter((x: unknown) => typeof x === 'string')
      : existing.targetCategoryIds,
    stackable: false,
    active: req.body?.active !== undefined ? Boolean(req.body.active) : existing.active,
    startsAt:
      req.body?.startsAt !== undefined
        ? req.body.startsAt && Number.isFinite(Date.parse(req.body.startsAt))
          ? new Date(req.body.startsAt).toISOString()
          : undefined
        : existing.startsAt,
    endsAt:
      req.body?.endsAt && Number.isFinite(Date.parse(req.body.endsAt))
        ? new Date(req.body.endsAt).toISOString()
        : existing.endsAt,
    countdownEnabled:
      req.body?.countdownEnabled !== undefined
        ? Boolean(req.body.countdownEnabled)
        : existing.countdownEnabled,
    eligibility: req.body?.eligibility ? sanitizeText(req.body.eligibility, 260) : existing.eligibility,
    badgeLabel: req.body?.badgeLabel ? sanitizeText(req.body.badgeLabel, 32) : existing.badgeLabel,
    matchFixture:
      req.body?.matchFixture !== undefined
        ? sanitizeText(req.body.matchFixture, 140)
        : existing.matchFixture,
    expectedAnswer:
      req.body?.expectedAnswer !== undefined
        ? sanitizeText(req.body.expectedAnswer, 40).toLowerCase()
        : existing.expectedAnswer,
    bonusGiftBox:
      req.body?.bonusGiftBox !== undefined ? Boolean(req.body.bonusGiftBox) : existing.bonusGiftBox,
    displayInHero:
      req.body?.displayInHero !== undefined ? Boolean(req.body.displayInHero) : existing.displayInHero,
    seoTitle:
      req.body?.seoTitle !== undefined
        ? sanitizeText(req.body.seoTitle, 120) || undefined
        : existing.seoTitle,
    seoDescription:
      req.body?.seoDescription !== undefined
        ? sanitizeText(req.body.seoDescription, 220) || undefined
        : existing.seoDescription,
  };
  store.offers[idx] = updated;
  logAudit('OFFER_UPDATED', updated.id, `Updated offer "${updated.title}".`);
  persistStore();
  res.json({ offer: updated });
});

app.delete('/api/admin/offers/:id', requireSellerAuth, (req, res) => {
  store.offers = store.offers.filter((o) => o.id !== req.params.id);
  logAudit('OFFER_DELETED', req.params.id, `Deleted offer ${req.params.id}.`);
  persistStore();
  res.json({ deleted: true });
});

// --- Campaigns CRUD ---
app.post('/api/admin/campaigns', requireSellerAuth, (req, res) => {
  const title = sanitizeText(req.body?.title, 100);
  if (title.length < 2) {
    res.status(400).json({ error: 'Campaign title is required.' });
    return;
  }
  const slug = slugify(req.body?.slug || title);
  const campaign: Campaign = {
    id: `camp-${crypto.randomBytes(4).toString('hex')}`,
    slug,
    title,
    subtitle: sanitizeText(req.body?.subtitle, 220),
    description: sanitizeMultiline(req.body?.description, 1200),
    bannerUrl: isSafeMediaPath(req.body?.bannerUrl) ? String(req.body.bannerUrl).trim() : undefined,
    mobileBannerUrl: isSafeMediaPath(req.body?.mobileBannerUrl)
      ? String(req.body.mobileBannerUrl).trim()
      : undefined,
    productIds: Array.isArray(req.body?.productIds)
      ? req.body.productIds.filter((x: unknown) => typeof x === 'string')
      : [],
    linkedOfferId: sanitizeText(req.body?.linkedOfferId, 80) || undefined,
    startsAt: req.body?.startsAt && Number.isFinite(Date.parse(req.body.startsAt))
      ? new Date(req.body.startsAt).toISOString()
      : undefined,
    endsAt: req.body?.endsAt && Number.isFinite(Date.parse(req.body.endsAt))
      ? new Date(req.body.endsAt).toISOString()
      : undefined,
    active: req.body?.active !== false,
    featuredOnHome: req.body?.featuredOnHome !== false,
    viewsCount: 0,
    clicksCount: 0,
    ordersCount: 0,
    createdAt: new Date().toISOString(),
  };
  store.campaigns.unshift(campaign);
  logAudit('CAMPAIGN_CREATED', campaign.id, `Created campaign "${campaign.title}".`);
  persistStore();
  res.status(201).json({ campaign });
});

app.put('/api/admin/campaigns/:id', requireSellerAuth, (req, res) => {
  const idx = store.campaigns.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Campaign not found.' });
    return;
  }
  const cur = store.campaigns[idx];
  const updated: Campaign = {
    ...cur,
    slug: req.body?.slug ? slugify(req.body.slug) : cur.slug,
    title: req.body?.title ? sanitizeText(req.body.title, 100) : cur.title,
    subtitle: req.body?.subtitle !== undefined ? sanitizeText(req.body.subtitle, 220) : cur.subtitle,
    description:
      req.body?.description !== undefined ? sanitizeMultiline(req.body.description, 1200) : cur.description,
    bannerUrl:
      req.body?.bannerUrl !== undefined
        ? isSafeMediaPath(req.body.bannerUrl)
          ? String(req.body.bannerUrl).trim()
          : undefined
        : cur.bannerUrl,
    mobileBannerUrl:
      req.body?.mobileBannerUrl !== undefined
        ? isSafeMediaPath(req.body.mobileBannerUrl)
          ? String(req.body.mobileBannerUrl).trim()
          : undefined
        : cur.mobileBannerUrl,
    productIds: Array.isArray(req.body?.productIds)
      ? req.body.productIds.filter((x: unknown) => typeof x === 'string')
      : cur.productIds,
    linkedOfferId:
      req.body?.linkedOfferId !== undefined
        ? sanitizeText(req.body.linkedOfferId, 80) || undefined
        : cur.linkedOfferId,
    endsAt:
      req.body?.endsAt !== undefined
        ? req.body.endsAt && Number.isFinite(Date.parse(req.body.endsAt))
          ? new Date(req.body.endsAt).toISOString()
          : undefined
        : cur.endsAt,
    active: req.body?.active !== undefined ? Boolean(req.body.active) : cur.active,
    featuredOnHome:
      req.body?.featuredOnHome !== undefined ? Boolean(req.body.featuredOnHome) : cur.featuredOnHome,
  };
  store.campaigns[idx] = updated;
  logAudit('CAMPAIGN_UPDATED', updated.id, `Updated campaign "${updated.title}".`);
  persistStore();
  res.json({ campaign: updated });
});

app.delete('/api/admin/campaigns/:id', requireSellerAuth, (req, res) => {
  store.campaigns = store.campaigns.filter((c) => c.id !== req.params.id);
  logAudit('CAMPAIGN_DELETED', req.params.id, `Deleted campaign ${req.params.id}.`);
  persistStore();
  res.json({ deleted: true });
});

// --- Info Pages CRUD (About, Contact, Policies, FAQ, Custom Pages) ---
app.post('/api/admin/info-pages', requireSellerAuth, (req, res) => {
  const title = sanitizeText(req.body?.title, 100);
  if (title.length < 2) {
    res.status(400).json({ error: 'Page title is required.' });
    return;
  }
  const slug = slugify(req.body?.slug || title);
  const page: InfoPage = {
    id: `page-${crypto.randomBytes(4).toString('hex')}`,
    slug,
    title,
    sectionGroup: ['company', 'policy', 'support', 'custom'].includes(req.body?.sectionGroup)
      ? req.body.sectionGroup
      : 'custom',
    content: sanitizeMultiline(req.body?.content, 8000),
    seoTitle: sanitizeText(req.body?.seoTitle, 120) || undefined,
    seoDescription: sanitizeText(req.body?.seoDescription, 220) || undefined,
    published: req.body?.published !== false,
    showInFooter: req.body?.showInFooter !== false,
    order: Number.isFinite(Number(req.body?.order))
      ? Math.round(Number(req.body.order))
      : store.infoPages.length + 1,
    updatedAt: new Date().toISOString(),
  };
  store.infoPages.push(page);
  logAudit('INFO_PAGE_CREATED', page.slug, `Created info page "${page.title}".`);
  persistStore();
  res.status(201).json({ page });
});

app.put('/api/admin/info-pages/:id', requireSellerAuth, (req, res) => {
  const idx = store.infoPages.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Info page not found.' });
    return;
  }
  const cur = store.infoPages[idx];
  const updated: InfoPage = {
    ...cur,
    slug: req.body?.slug ? slugify(req.body.slug) : cur.slug,
    title: req.body?.title ? sanitizeText(req.body.title, 100) : cur.title,
    sectionGroup: ['company', 'policy', 'support', 'custom'].includes(req.body?.sectionGroup)
      ? req.body.sectionGroup
      : cur.sectionGroup,
    content: req.body?.content !== undefined ? sanitizeMultiline(req.body.content, 8000) : cur.content,
    seoTitle: req.body?.seoTitle !== undefined ? sanitizeText(req.body.seoTitle, 120) || undefined : cur.seoTitle,
    seoDescription:
      req.body?.seoDescription !== undefined
        ? sanitizeText(req.body.seoDescription, 220) || undefined
        : cur.seoDescription,
    published: req.body?.published !== undefined ? Boolean(req.body.published) : cur.published,
    showInFooter: req.body?.showInFooter !== undefined ? Boolean(req.body.showInFooter) : cur.showInFooter,
    order: req.body?.order !== undefined ? Math.round(Number(req.body.order)) : cur.order,
    updatedAt: new Date().toISOString(),
  };
  store.infoPages[idx] = updated;
  logAudit('INFO_PAGE_UPDATED', updated.slug, `Updated info page "${updated.title}".`);
  persistStore();
  res.json({ page: updated });
});

app.delete('/api/admin/info-pages/:id', requireSellerAuth, (req, res) => {
  store.infoPages = store.infoPages.filter((p) => p.id !== req.params.id);
  logAudit('INFO_PAGE_DELETED', req.params.id, `Deleted info page ${req.params.id}.`);
  persistStore();
  res.json({ deleted: true });
});

// --- Custom Designs CRUD ---
app.post('/api/admin/custom-designs', requireSellerAuth, (req, res) => {
  const title = sanitizeText(req.body?.title, 100);
  const teamType = sanitizeText(req.body?.teamType, 60) || 'Custom Teamwear';
  if (title.length < 2) {
    res.status(400).json({ error: 'Design title is required.' });
    return;
  }
  const design: CustomDesign = {
    id: `design-${crypto.randomBytes(4).toString('hex')}`,
    title,
    teamType,
    imageUrl: isSafeMediaPath(req.body?.imageUrl) ? String(req.body.imageUrl).trim() : undefined,
    description: sanitizeText(req.body?.description, 500),
    featured: Boolean(req.body?.featured),
  };
  store.customDesigns.unshift(design);
  logAudit('DESIGN_CREATED', design.id, `Added custom design "${design.title}".`);
  persistStore();
  res.status(201).json({ design });
});

app.put('/api/admin/custom-designs/:id', requireSellerAuth, (req, res) => {
  const idx = store.customDesigns.findIndex((d) => d.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Custom design not found.' });
    return;
  }
  const existing = store.customDesigns[idx];
  const updated: CustomDesign = {
    ...existing,
    title: req.body?.title ? sanitizeText(req.body.title, 100) : existing.title,
    teamType: req.body?.teamType ? sanitizeText(req.body.teamType, 60) : existing.teamType,
    description:
      req.body?.description !== undefined
        ? sanitizeText(req.body.description, 500)
        : existing.description,
    imageUrl:
      req.body?.imageUrl && isSafeMediaPath(req.body.imageUrl)
        ? String(req.body.imageUrl).trim()
        : existing.imageUrl,
    featured: req.body?.featured ?? existing.featured,
  };
  store.customDesigns[idx] = updated;
  persistStore();
  res.json({ design: updated });
});

app.delete('/api/admin/custom-designs/:id', requireSellerAuth, (req, res) => {
  store.customDesigns = store.customDesigns.filter((d) => d.id !== req.params.id);
  persistStore();
  res.json({ deleted: true });
});

// --- Reviews Management (Seller Add / Edit / Approve / Reject / Delete) ---
app.post('/api/admin/reviews', requireSellerAuth, (req, res) => {
  const customerName = sanitizeText(req.body?.customerName, 80);
  const comment = sanitizeText(req.body?.comment, 800);
  if (customerName.length < 2 || comment.length < 4) {
    res.status(400).json({ error: 'Customer name and review feedback are required.' });
    return;
  }
  const status: ReviewStatus = ['pending', 'approved', 'rejected'].includes(req.body?.status)
    ? req.body.status
    : 'approved';
  const review: Review = {
    id: `rev-${crypto.randomBytes(5).toString('hex')}`,
    productId: sanitizeText(req.body?.productId, 80) || undefined,
    scope: ['product', 'custom', 'wholesale', 'store'].includes(req.body?.scope) ? req.body.scope : 'store',
    customerName,
    location: sanitizeText(req.body?.location, 60) || 'Dhaka',
    rating: Math.min(5, Math.max(1, Math.round(Number(req.body?.rating) || 5))),
    comment,
    customerPhotoUrl: isSafeMediaPath(req.body?.customerPhotoUrl)
      ? String(req.body.customerPhotoUrl).trim()
      : undefined,
    screenshotUrl: isSafeMediaPath(req.body?.screenshotUrl)
      ? String(req.body.screenshotUrl).trim()
      : undefined,
    featured: Boolean(req.body?.featured),
    verifiedPurchase: req.body?.verifiedPurchase !== false,
    createdAt: new Date().toISOString(),
    approved: status === 'approved',
    status,
  };
  store.reviews.unshift(review);
  logAudit('REVIEW_CREATED', review.id, `Added review from ${review.customerName}.`);
  persistStore();
  res.status(201).json({ review });
});

app.patch('/api/admin/reviews/:id', requireSellerAuth, (req, res) => {
  const review = store.reviews.find((r) => r.id === req.params.id);
  if (!review) {
    res.status(404).json({ error: 'Review not found.' });
    return;
  }
  if (req.body?.status && ['pending', 'approved', 'rejected'].includes(req.body.status)) {
    review.status = req.body.status;
    review.approved = req.body.status === 'approved';
  } else if (req.body?.approved !== undefined) {
    review.approved = Boolean(req.body.approved);
    review.status = review.approved ? 'approved' : 'pending';
  }
  if (req.body?.featured !== undefined) review.featured = Boolean(req.body.featured);
  if (req.body?.comment !== undefined) review.comment = sanitizeText(req.body.comment, 800);
  if (req.body?.customerName !== undefined) review.customerName = sanitizeText(req.body.customerName, 80);
  if (req.body?.location !== undefined) review.location = sanitizeText(req.body.location, 60);
  if (req.body?.rating !== undefined) {
    review.rating = Math.min(5, Math.max(1, Math.round(Number(req.body.rating) || 5)));
  }
  if (req.body?.customerPhotoUrl !== undefined) {
    review.customerPhotoUrl = isSafeMediaPath(req.body.customerPhotoUrl)
      ? String(req.body.customerPhotoUrl).trim()
      : undefined;
  }
  if (req.body?.screenshotUrl !== undefined) {
    review.screenshotUrl = isSafeMediaPath(req.body.screenshotUrl)
      ? String(req.body.screenshotUrl).trim()
      : undefined;
  }
  logAudit('REVIEW_UPDATED', review.id, `Updated review ${review.id} (${review.status}).`);
  persistStore();
  res.json({ review });
});

app.delete('/api/admin/reviews/:id', requireSellerAuth, (req, res) => {
  store.reviews = store.reviews.filter((r) => r.id !== req.params.id);
  logAudit('REVIEW_DELETED', req.params.id, `Deleted review ${req.params.id}.`);
  persistStore();
  res.json({ deleted: true });
});

// --- Orders Management ---
app.patch('/api/admin/orders/:id', requireSellerAuth, (req, res) => {
  const order = store.orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  if (req.body?.status !== undefined) {
    const status = req.body.status as OrderStatus;
    if (!VALID_STATUSES.has(status)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    order.status = status;
    order.notificationsSent = order.notificationsSent || [];
    order.notificationsSent.unshift({
      at: new Date().toISOString(),
      channel: 'system',
      message: `Status changed to ${status}.`,
    });
  }
  if (req.body?.paymentStatus && VALID_PAYMENT_STATUSES.has(req.body.paymentStatus)) {
    order.paymentStatus = req.body.paymentStatus;
  }
  if (req.body?.trackingNote !== undefined) {
    order.trackingNote = sanitizeText(req.body.trackingNote, 240);
  }
  logAudit('ORDER_UPDATED', order.orderNumber, `Updated ${order.orderNumber} → ${order.status}.`);
  persistStore();
  res.json({ order });
});

// --- Settings Update (All CMS Sub-Modules) ---
app.put('/api/admin/settings', requireSellerAuth, (req, res) => {
  const s = req.body || {};
  const cur = store.settings;

  const updated: SiteSettings = {
    ...cur,
    brandName: s.brandName ? sanitizeText(s.brandName, 60) : cur.brandName,
    slogan: s.slogan ? sanitizeText(s.slogan, 120) : cur.slogan,
    announcementText:
      s.announcementText !== undefined ? sanitizeText(s.announcementText, 260) : cur.announcementText,
    announcementActive:
      s.announcementActive !== undefined ? Boolean(s.announcementActive) : cur.announcementActive,
    heroTitle: s.heroTitle ? sanitizeText(s.heroTitle, 80) : cur.heroTitle,
    heroSubtitle: s.heroSubtitle ? sanitizeText(s.heroSubtitle, 240) : cur.heroSubtitle,
    heroCtaText: s.heroCtaText ? sanitizeText(s.heroCtaText, 40) : cur.heroCtaText,
    whatsappNumber: s.whatsappNumber ? sanitizeText(s.whatsappNumber, 24) : cur.whatsappNumber,
    googleFormBaseUrl:
      s.googleFormBaseUrl !== undefined && isSafeExternalUrl(s.googleFormBaseUrl)
        ? String(s.googleFormBaseUrl).trim()
        : cur.googleFormBaseUrl,
    giftBoxFeeBDT:
      s.giftBoxFeeBDT !== undefined ? Math.max(0, Math.round(Number(s.giftBoxFeeBDT))) : cur.giftBoxFeeBDT,
    insideDhakaDeliveryBDT:
      s.insideDhakaDeliveryBDT !== undefined
        ? Math.max(0, Math.round(Number(s.insideDhakaDeliveryBDT)))
        : cur.insideDhakaDeliveryBDT,
    outsideDhakaDeliveryBDT:
      s.outsideDhakaDeliveryBDT !== undefined
        ? Math.max(0, Math.round(Number(s.outsideDhakaDeliveryBDT)))
        : cur.outsideDhakaDeliveryBDT,
    wholesaleInsideDhakaFeeBDT:
      s.wholesaleInsideDhakaFeeBDT !== undefined
        ? Math.max(0, Math.round(Number(s.wholesaleInsideDhakaFeeBDT)))
        : cur.wholesaleInsideDhakaFeeBDT,
    wholesaleOutsideDhakaFeeBDT:
      s.wholesaleOutsideDhakaFeeBDT !== undefined
        ? Math.max(0, Math.round(Number(s.wholesaleOutsideDhakaFeeBDT)))
        : cur.wholesaleOutsideDhakaFeeBDT,
    minCustomOrderQty:
      s.minCustomOrderQty !== undefined
        ? Math.max(1, Math.round(Number(s.minCustomOrderQty)))
        : cur.minCustomOrderQty,
    minWholesaleOrderQty:
      s.minWholesaleOrderQty !== undefined
        ? Math.max(1, Math.round(Number(s.minWholesaleOrderQty)))
        : cur.minWholesaleOrderQty,
    shopName: s.shopName ? sanitizeText(s.shopName, 100) : cur.shopName,
    shopAddress: s.shopAddress ? sanitizeText(s.shopAddress, 240) : cur.shopAddress,
    shopHours: s.shopHours ? sanitizeText(s.shopHours, 160) : cur.shopHours,
    shopPhone: s.shopPhone ? sanitizeText(s.shopPhone, 32) : cur.shopPhone,
    shopLandmark: s.shopLandmark ? sanitizeText(s.shopLandmark, 160) : cur.shopLandmark,
    storyHeadline: s.storyHeadline ? sanitizeText(s.storyHeadline, 120) : cur.storyHeadline,
    storyBody: s.storyBody ? sanitizeMultiline(s.storyBody, 1200) : cur.storyBody,
    maintenanceMode: s.maintenanceMode !== undefined ? Boolean(s.maintenanceMode) : cur.maintenanceMode,
    supportEmail: s.supportEmail !== undefined ? sanitizeText(s.supportEmail, 120) : cur.supportEmail,
    currencyLabel: s.currencyLabel ? sanitizeText(s.currencyLabel, 20) : cur.currencyLabel,
    footerTagline: s.footerTagline !== undefined ? sanitizeText(s.footerTagline, 300) : cur.footerTagline,
    footerBottomNote:
      s.footerBottomNote !== undefined ? sanitizeText(s.footerBottomNote, 200) : cur.footerBottomNote,
    headerNav: Array.isArray(s.headerNav)
      ? s.headerNav
          .filter((n: unknown) => n && typeof n === 'object')
          .map((n: Record<string, unknown>, i: number) => ({
            id: sanitizeText(n.id, 40) || `nav-${i}`,
            label: sanitizeText(n.label, 30) || 'Link',
            destination: isSafeDestination(n.destination) ? String(n.destination).trim() : '#/shop',
            enabled: n.enabled !== false,
          }))
          .slice(0, 10)
      : cur.headerNav,
    slideshow: s.slideshow
      ? {
          autoPlay: Boolean(s.slideshow.autoPlay),
          intervalMs: Math.min(15000, Math.max(2500, Math.round(Number(s.slideshow.intervalMs) || 6000))),
          showIndicators: Boolean(s.slideshow.showIndicators),
          showArrows: Boolean(s.slideshow.showArrows),
          showActiveOffersInHero:
            s.slideshow.showActiveOffersInHero !== undefined
              ? Boolean(s.slideshow.showActiveOffersInHero)
              : cur.slideshow.showActiveOffersInHero !== false,
        }
      : cur.slideshow,
    theme: s.theme
      ? {
          bgColor: sanitizeHexColor(s.theme.bgColor, cur.theme.bgColor),
          surfaceColor: sanitizeHexColor(s.theme.surfaceColor, cur.theme.surfaceColor),
          elevatedColor: sanitizeHexColor(s.theme.elevatedColor, cur.theme.elevatedColor),
          accentColor: sanitizeHexColor(s.theme.accentColor, cur.theme.accentColor),
          accentHoverColor: sanitizeHexColor(s.theme.accentHoverColor, cur.theme.accentHoverColor),
          textColor: sanitizeHexColor(s.theme.textColor, cur.theme.textColor),
          mutedTextColor: sanitizeHexColor(s.theme.mutedTextColor, cur.theme.mutedTextColor),
          displayFont: (ALLOWED_HEADING_FONTS as readonly string[]).includes(
            String(s.theme.displayFont),
          )
            ? s.theme.displayFont
            : cur.theme.displayFont,
          bodyFont: (ALLOWED_BODY_FONTS as readonly string[]).includes(String(s.theme.bodyFont))
            ? s.theme.bodyFont
            : cur.theme.bodyFont,
          headingScale: ['compact', 'normal', 'bold'].includes(s.theme.headingScale)
            ? s.theme.headingScale
            : cur.theme.headingScale,
          bodySize: ['sm', 'md', 'lg'].includes(s.theme.bodySize) ? s.theme.bodySize : cur.theme.bodySize,
          borderRadius: ['sharp', 'rounded', 'soft'].includes(s.theme.borderRadius)
            ? s.theme.borderRadius
            : cur.theme.borderRadius,
          buttonStyle: ['solid', 'outline', 'elevated'].includes(s.theme.buttonStyle)
            ? s.theme.buttonStyle
            : cur.theme.buttonStyle,
          sectionSpacing: ['compact', 'normal', 'spacious'].includes(s.theme.sectionSpacing)
            ? s.theme.sectionSpacing
            : cur.theme.sectionSpacing,
          cardLayout: ['standard', 'minimal', 'bordered'].includes(s.theme.cardLayout)
            ? s.theme.cardLayout
            : cur.theme.cardLayout,
          typography: s.theme.typography
            ? sanitizeTypographySettings(
                s.theme.typography,
                cur.theme.typography || INITIAL_SETTINGS.theme.typography!,
              )
            : cur.theme.typography || structuredClone(INITIAL_SETTINGS.theme.typography!),
          palette: s.theme.palette
            ? sanitizeExtendedPalette(s.theme.palette, cur.theme.palette || DEFAULT_MINT_PALETTE)
            : cur.theme.palette,
          actionButtons: s.theme.actionButtons
            ? sanitizeActionButtonSystem(
                s.theme.actionButtons,
                cur.theme.actionButtons || DEFAULT_ACTION_BUTTON_SYSTEM,
              )
            : cur.theme.actionButtons || structuredClone(DEFAULT_ACTION_BUTTON_SYSTEM),
        }
      : cur.theme,
    typographyDraft:
      s.typographyDraft === null
        ? null
        : s.typographyDraft
          ? sanitizeTypographySettings(
              s.typographyDraft,
              cur.typographyDraft || cur.theme.typography || INITIAL_SETTINGS.theme.typography!,
            )
          : cur.typographyDraft ?? null,
    colorDraft:
      s.colorDraft === null
        ? null
        : s.colorDraft
          ? sanitizeExtendedPalette(
              s.colorDraft,
              cur.colorDraft || cur.theme.palette || DEFAULT_MINT_PALETTE,
            )
          : cur.colorDraft ?? null,
    actionButtonsDraft:
      s.actionButtonsDraft === null
        ? null
        : s.actionButtonsDraft
          ? sanitizeActionButtonSystem(
              s.actionButtonsDraft,
              cur.actionButtonsDraft || cur.theme.actionButtons || DEFAULT_ACTION_BUTTON_SYSTEM,
            )
          : cur.actionButtonsDraft ?? null,
    featureCards: Array.isArray(s.featureCards)
      ? sanitizeFeatureCards(s.featureCards, cur.featureCards || INITIAL_FEATURE_CARDS)
      : cur.featureCards || structuredClone(INITIAL_FEATURE_CARDS),
    announcementLoyaltyLabel:
      s.announcementLoyaltyLabel !== undefined
        ? sanitizeText(s.announcementLoyaltyLabel, 40) || 'Loyalty Programme'
        : cur.announcementLoyaltyLabel,
    announcementLoyaltyDestination:
      s.announcementLoyaltyDestination !== undefined
        ? sanitizeText(s.announcementLoyaltyDestination, 120) || '#/account'
        : cur.announcementLoyaltyDestination,
    whatsappConfig: s.whatsappConfig
      ? {
          enabled: Boolean(s.whatsappConfig.enabled),
          number: sanitizeText(s.whatsappConfig.number, 24) || cur.whatsappConfig.number,
          welcomeMessage: sanitizeText(s.whatsappConfig.welcomeMessage, 240),
          productMessageTemplate: sanitizeText(s.whatsappConfig.productMessageTemplate, 300),
          buttonLabel: sanitizeText(s.whatsappConfig.buttonLabel, 40) || 'Chat on WhatsApp',
          buttonColor: sanitizeHexColor(s.whatsappConfig.buttonColor, '#25D366'),
          phoneEnabled: Boolean(s.whatsappConfig.phoneEnabled),
          phoneNumber: sanitizeText(s.whatsappConfig.phoneNumber, 32),
        }
      : cur.whatsappConfig,
    mapConfig: s.mapConfig
      ? {
          storeName: sanitizeText(s.mapConfig.storeName, 100) || cur.mapConfig.storeName,
          fullAddress: sanitizeText(s.mapConfig.fullAddress, 280) || cur.mapConfig.fullAddress,
          mapsUrl: isSafeExternalUrl(s.mapConfig.mapsUrl) ? String(s.mapConfig.mapsUrl).trim() : cur.mapConfig.mapsUrl,
          embedUrl: isSafeEmbedUrl(s.mapConfig.embedUrl)
            ? String(s.mapConfig.embedUrl).trim()
            : s.mapConfig.embedUrl === ''
              ? ''
              : cur.mapConfig.embedUrl,
          phone: sanitizeText(s.mapConfig.phone, 32),
          openingHours: sanitizeText(s.mapConfig.openingHours, 200),
          holidays: sanitizeText(s.mapConfig.holidays, 200),
          landmark: sanitizeText(s.mapConfig.landmark, 180),
          photos: Array.isArray(s.mapConfig.photos)
            ? s.mapConfig.photos.filter(isSafeMediaPath).slice(0, 8)
            : cur.mapConfig.photos,
        }
      : cur.mapConfig,
    socialConfig: s.socialConfig
      ? {
          facebookUrl: isSafeExternalUrl(s.socialConfig.facebookUrl) ? String(s.socialConfig.facebookUrl).trim() : '',
          instagramUrl: isSafeExternalUrl(s.socialConfig.instagramUrl) ? String(s.socialConfig.instagramUrl).trim() : '',
          tiktokUrl: isSafeExternalUrl(s.socialConfig.tiktokUrl) ? String(s.socialConfig.tiktokUrl).trim() : '',
          youtubeUrl: isSafeExternalUrl(s.socialConfig.youtubeUrl) ? String(s.socialConfig.youtubeUrl).trim() : '',
          whatsappBusinessUrl: isSafeExternalUrl(s.socialConfig.whatsappBusinessUrl)
            ? String(s.socialConfig.whatsappBusinessUrl).trim()
            : cur.socialConfig.whatsappBusinessUrl,
          enableShareButtons: Boolean(s.socialConfig.enableShareButtons),
          embeds: Array.isArray(s.socialConfig.embeds)
            ? s.socialConfig.embeds
                .filter((e: unknown) => e && typeof e === 'object')
                .map((e: Record<string, unknown>, i: number) => ({
                  id: sanitizeText(e.id, 40) || `soc-${i}`,
                  platform: ['instagram', 'tiktok', 'youtube', 'facebook'].includes(String(e.platform))
                    ? (e.platform as 'instagram' | 'tiktok' | 'youtube' | 'facebook')
                    : 'instagram',
                  title: sanitizeText(e.title, 100) || 'Social Post',
                  url: isSafeExternalUrl(e.url) ? String(e.url).trim() : 'https://instagram.com/tursasports',
                  embedUrl: isSafeEmbedUrl(e.embedUrl) ? String(e.embedUrl).trim() : undefined,
                  thumbnailUrl: isSafeMediaPath(e.thumbnailUrl) ? String(e.thumbnailUrl).trim() : undefined,
                  enabled: e.enabled !== false,
                }))
                .slice(0, 12)
            : cur.socialConfig.embeds,
        }
      : cur.socialConfig,
    trackingConfig: s.trackingConfig
      ? {
          metaPixelId: /^[0-9]{0,24}$/.test(String(s.trackingConfig.metaPixelId || '').trim())
            ? String(s.trackingConfig.metaPixelId || '').trim()
            : cur.trackingConfig.metaPixelId,
          ga4MeasurementId: /^(G-[A-Z0-9]{6,16})?$/.test(String(s.trackingConfig.ga4MeasurementId || '').trim().toUpperCase())
            ? String(s.trackingConfig.ga4MeasurementId || '').trim().toUpperCase()
            : cur.trackingConfig.ga4MeasurementId,
          gtmContainerId: /^(GTM-[A-Z0-9]{5,12})?$/.test(String(s.trackingConfig.gtmContainerId || '').trim().toUpperCase())
            ? String(s.trackingConfig.gtmContainerId || '').trim().toUpperCase()
            : cur.trackingConfig.gtmContainerId,
          enableServerCapi: Boolean(s.trackingConfig.enableServerCapi),
        }
      : cur.trackingConfig,
    paymentDeliveryConfig: s.paymentDeliveryConfig
      ? {
          codEnabled: Boolean(s.paymentDeliveryConfig.codEnabled),
          codNote: sanitizeText(s.paymentDeliveryConfig.codNote, 200),
          onlinePaymentEnabled: Boolean(s.paymentDeliveryConfig.onlinePaymentEnabled),
          onlinePaymentLabel: sanitizeText(s.paymentDeliveryConfig.onlinePaymentLabel, 80),
          onlinePaymentInstructions: sanitizeText(s.paymentDeliveryConfig.onlinePaymentInstructions, 300),
          insideDhakaLabel: sanitizeText(s.paymentDeliveryConfig.insideDhakaLabel, 60) || 'Inside Dhaka Delivery',
          outsideDhakaLabel: sanitizeText(s.paymentDeliveryConfig.outsideDhakaLabel, 60) || 'Outside Dhaka Courier',
          estimatedDhakaDays: sanitizeText(s.paymentDeliveryConfig.estimatedDhakaDays, 40),
          estimatedOutsideDays: sanitizeText(s.paymentDeliveryConfig.estimatedOutsideDays, 40),
          freeDeliveryThresholdBDT: Math.max(
            0,
            Math.round(Number(s.paymentDeliveryConfig.freeDeliveryThresholdBDT) || 0),
          ),
        }
      : cur.paymentDeliveryConfig,
    seoConfig: s.seoConfig
      ? {
          siteTitle: sanitizeText(s.seoConfig.siteTitle, 120) || cur.seoConfig.siteTitle,
          metaDescription: sanitizeText(s.seoConfig.metaDescription, 260) || cur.seoConfig.metaDescription,
          ogImageUrl: isSafeMediaPath(s.seoConfig.ogImageUrl) ? String(s.seoConfig.ogImageUrl).trim() : cur.seoConfig.ogImageUrl,
          keywords: sanitizeText(s.seoConfig.keywords, 300),
          canonicalNote: sanitizeText(s.seoConfig.canonicalNote, 160),
        }
      : cur.seoConfig,
  };

  // Sync legacy fields with new sub-configs so older callers remain consistent
  updated.whatsappNumber = updated.whatsappConfig.number;
  updated.shopName = updated.mapConfig.storeName;
  updated.shopAddress = updated.mapConfig.fullAddress;
  updated.shopPhone = updated.mapConfig.phone;
  updated.shopHours = updated.mapConfig.openingHours;
  updated.shopLandmark = updated.mapConfig.landmark;
  updated.facebookUrl = updated.socialConfig.facebookUrl;
  updated.instagramUrl = updated.socialConfig.instagramUrl;

  store.settings = updated;
  logAudit('SETTINGS_UPDATED', 'settings', 'Updated website settings / CMS configuration.');
  persistStore();
  res.json({ settings: publicSettings() });
});

app.get('/api/admin/audit-logs', requireSellerAuth, (_req, res) => {
  res.json({ auditLogs: store.auditLogs });
});

// --- Gift Box Designs CRUD ---
app.post('/api/admin/gift-boxes', requireSellerAuth, (req, res) => {
  const name = sanitizeText(req.body?.name, 80);
  if (name.length < 2) {
    res.status(400).json({ error: 'Gift box name is required.' });
    return;
  }
  const giftBox: GiftBoxDesign = {
    id: `gift-${slugify(name)}-${crypto.randomBytes(2).toString('hex')}`,
    name,
    description: sanitizeText(req.body?.description, 260),
    priceBDT: Math.max(0, Math.round(Number(req.body?.priceBDT) || 0)),
    stock: Math.max(0, Math.round(Number(req.body?.stock) || 0)),
    imageUrl: isSafeMediaPath(req.body?.imageUrl) ? String(req.body.imageUrl).trim() : undefined,
    images: Array.isArray(req.body?.images)
      ? req.body.images.filter(isSafeMediaPath).slice(0, 6)
      : undefined,
    packagingType: sanitizeText(req.body?.packagingType, 80) || undefined,
    boxSize: sanitizeText(req.body?.boxSize, 60) || undefined,
    assignedProductIds: Array.isArray(req.body?.assignedProductIds)
      ? req.body.assignedProductIds.filter((x: unknown) => typeof x === 'string').slice(0, 100)
      : undefined,
    assignedCategoryIds: Array.isArray(req.body?.assignedCategoryIds)
      ? req.body.assignedCategoryIds.filter((x: unknown) => typeof x === 'string').slice(0, 50)
      : undefined,
    active: req.body?.active !== false,
    order: Number.isFinite(Number(req.body?.order))
      ? Math.round(Number(req.body.order))
      : store.giftBoxes.length + 1,
  };
  store.giftBoxes.push(giftBox);
  logAudit('GIFT_BOX_CREATED', giftBox.id, `Created gift box "${giftBox.name}".`);
  persistStore();
  res.status(201).json({ giftBox });
});

app.put('/api/admin/gift-boxes/:id', requireSellerAuth, (req, res) => {
  const idx = store.giftBoxes.findIndex((g) => g.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Gift box design not found.' });
    return;
  }
  const cur = store.giftBoxes[idx];
  const updated: GiftBoxDesign = {
    ...cur,
    name: req.body?.name ? sanitizeText(req.body.name, 80) : cur.name,
    description:
      req.body?.description !== undefined ? sanitizeText(req.body.description, 260) : cur.description,
    priceBDT:
      req.body?.priceBDT !== undefined ? Math.max(0, Math.round(Number(req.body.priceBDT))) : cur.priceBDT,
    stock: req.body?.stock !== undefined ? Math.max(0, Math.round(Number(req.body.stock))) : cur.stock,
    imageUrl:
      req.body?.imageUrl !== undefined
        ? isSafeMediaPath(req.body.imageUrl)
          ? String(req.body.imageUrl).trim()
          : undefined
        : cur.imageUrl,
    images: Array.isArray(req.body?.images)
      ? req.body.images.filter(isSafeMediaPath).slice(0, 6)
      : cur.images,
    packagingType:
      req.body?.packagingType !== undefined
        ? sanitizeText(req.body.packagingType, 80) || undefined
        : cur.packagingType,
    boxSize:
      req.body?.boxSize !== undefined
        ? sanitizeText(req.body.boxSize, 60) || undefined
        : cur.boxSize,
    assignedProductIds: Array.isArray(req.body?.assignedProductIds)
      ? req.body.assignedProductIds.filter((x: unknown) => typeof x === 'string').slice(0, 100)
      : cur.assignedProductIds,
    assignedCategoryIds: Array.isArray(req.body?.assignedCategoryIds)
      ? req.body.assignedCategoryIds.filter((x: unknown) => typeof x === 'string').slice(0, 50)
      : cur.assignedCategoryIds,
    active: req.body?.active !== undefined ? Boolean(req.body.active) : cur.active,
    order: req.body?.order !== undefined ? Math.round(Number(req.body.order)) : cur.order,
  };
  store.giftBoxes[idx] = updated;
  logAudit('GIFT_BOX_UPDATED', updated.id, `Updated gift box "${updated.name}".`);
  persistStore();
  res.json({ giftBox: updated });
});

app.delete('/api/admin/gift-boxes/:id', requireSellerAuth, (req, res) => {
  store.giftBoxes = store.giftBoxes.filter((g) => g.id !== req.params.id);
  logAudit('GIFT_BOX_DELETED', req.params.id, `Deleted gift box ${req.params.id}.`);
  persistStore();
  res.json({ deleted: true });
});

// --- Blog Posts CRUD ---
app.post('/api/admin/blog-posts', requireSellerAuth, (req, res) => {
  const title = sanitizeText(req.body?.title, 160);
  if (title.length < 3) {
    res.status(400).json({ error: 'Article title is required.' });
    return;
  }
  const slug = slugify(req.body?.slug || title);
  const now = new Date().toISOString();
  const post: BlogPost = {
    id: `blog-${slug}-${crypto.randomBytes(2).toString('hex')}`,
    slug,
    title,
    excerpt: sanitizeText(req.body?.excerpt, 320),
    content: sanitizeMultiline(req.body?.content, 12000),
    category: sanitizeText(req.body?.category, 60) || 'Guides',
    coverImageUrl: isSafeMediaPath(req.body?.coverImageUrl)
      ? String(req.body.coverImageUrl).trim()
      : undefined,
    author: sanitizeText(req.body?.author, 80) || 'TURSA SPORTS Editorial',
    keywords: sanitizeText(req.body?.keywords, 300) || undefined,
    seoTitle: sanitizeText(req.body?.seoTitle, 140) || undefined,
    seoDescription: sanitizeText(req.body?.seoDescription, 240) || undefined,
    featured: Boolean(req.body?.featured),
    published: req.body?.published !== false,
    publishedAt:
      req.body?.publishedAt && Number.isFinite(Date.parse(req.body.publishedAt))
        ? new Date(req.body.publishedAt).toISOString()
        : now,
    updatedAt: now,
  };
  store.blogPosts.unshift(post);
  logAudit('BLOG_CREATED', post.id, `Created blog article "${post.title}".`);
  persistStore();
  res.status(201).json({ post });
});

app.put('/api/admin/blog-posts/:id', requireSellerAuth, (req, res) => {
  const idx = store.blogPosts.findIndex((b) => b.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Article not found.' });
    return;
  }
  const cur = store.blogPosts[idx];
  const updated: BlogPost = {
    ...cur,
    title: req.body?.title ? sanitizeText(req.body.title, 160) : cur.title,
    slug: req.body?.slug ? slugify(req.body.slug) : cur.slug,
    excerpt: req.body?.excerpt !== undefined ? sanitizeText(req.body.excerpt, 320) : cur.excerpt,
    content: req.body?.content !== undefined ? sanitizeMultiline(req.body.content, 12000) : cur.content,
    category: req.body?.category ? sanitizeText(req.body.category, 60) : cur.category,
    coverImageUrl:
      req.body?.coverImageUrl !== undefined
        ? isSafeMediaPath(req.body.coverImageUrl)
          ? String(req.body.coverImageUrl).trim()
          : undefined
        : cur.coverImageUrl,
    author: req.body?.author ? sanitizeText(req.body.author, 80) : cur.author,
    keywords: req.body?.keywords !== undefined ? sanitizeText(req.body.keywords, 300) || undefined : cur.keywords,
    seoTitle: req.body?.seoTitle !== undefined ? sanitizeText(req.body.seoTitle, 140) || undefined : cur.seoTitle,
    seoDescription:
      req.body?.seoDescription !== undefined
        ? sanitizeText(req.body.seoDescription, 240) || undefined
        : cur.seoDescription,
    featured: req.body?.featured !== undefined ? Boolean(req.body.featured) : cur.featured,
    published: req.body?.published !== undefined ? Boolean(req.body.published) : cur.published,
    publishedAt:
      req.body?.publishedAt && Number.isFinite(Date.parse(req.body.publishedAt))
        ? new Date(req.body.publishedAt).toISOString()
        : cur.publishedAt,
    updatedAt: new Date().toISOString(),
  };
  store.blogPosts[idx] = updated;
  logAudit('BLOG_UPDATED', updated.id, `Updated blog article "${updated.title}".`);
  persistStore();
  res.json({ post: updated });
});

app.delete('/api/admin/blog-posts/:id', requireSellerAuth, (req, res) => {
  store.blogPosts = store.blogPosts.filter((b) => b.id !== req.params.id);
  logAudit('BLOG_DELETED', req.params.id, `Deleted blog article ${req.params.id}.`);
  persistStore();
  res.json({ deleted: true });
});

// --- Official Meta Marketing API OAuth, Discovery, Catalog Sync, CAPI & Social Publishing ---
const REQUIRED_META_PERMISSIONS = [
  'ads_management',
  'ads_read',
  'pages_show_list',
  'pages_read_engagement',
  'pages_manage_posts',
  'instagram_basic',
  'instagram_content_publish',
  'business_management',
  'catalog_management',
];

const OAUTH_STATE_COOKIE = 'oauth_state_nonce';
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;
const metaGlobalStore = globalThis as typeof globalThis & {
  __tursaMetaOAuthStates?: Map<string, { nonceHash: string; expiresAt: number }>;
};
const metaPendingStates = (metaGlobalStore.__tursaMetaOAuthStates ??= new Map());

function getMetaBaseUrl(): string {
  return APP_URL || 'http://localhost:3000';
}

function getMetaRedirectUri(): string {
  return `${getMetaBaseUrl()}/auth/callback`;
}

function createMetaOAuthState(): { state: string; nonce: string } {
  const now = Date.now();
  for (const [k, v] of metaPendingStates.entries()) {
    if (v.expiresAt <= now) metaPendingStates.delete(k);
  }
  while (metaPendingStates.size >= 500) {
    const oldest = metaPendingStates.keys().next().value;
    if (!oldest) break;
    metaPendingStates.delete(oldest);
  }
  const state = crypto.randomBytes(32).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  metaPendingStates.set(state, {
    nonceHash: crypto.createHash('sha256').update(nonce, 'utf8').digest('hex'),
    expiresAt: now + OAUTH_STATE_TTL_MS,
  });
  return { state, nonce };
}

function consumeMetaOAuthState(incomingState: string, cookieNonce: string): boolean {
  if (!incomingState || !cookieNonce) return false;
  const entry = metaPendingStates.get(incomingState);
  if (!entry) return false;
  metaPendingStates.delete(incomingState);
  if (entry.expiresAt <= Date.now()) return false;
  const expected = Buffer.from(entry.nonceHash, 'utf8');
  const actual = Buffer.from(crypto.createHash('sha256').update(cookieNonce, 'utf8').digest('hex'), 'utf8');
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

function renderMetaOAuthPopupHtml(success: boolean, errorMessage?: string): string {
  const payload = success
    ? { type: 'OAUTH_AUTH_SUCCESS' }
    : { type: 'OAUTH_AUTH_ERROR', error: errorMessage || 'Meta authentication failed.' };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const text = success
    ? 'Meta Business account connected successfully. This window will close automatically.'
    : 'Meta authentication could not be completed. You can close this window and try again.';
  return `<!doctype html>
<html>
  <head><meta charset="utf-8" /><title>Meta OAuth Callback</title></head>
  <body style="font-family:system-ui,sans-serif;background:#0A0B0A;color:#F5F5F0;padding:32px;text-align:center;">
    <script>
      (function () {
        var msg = ${safeJson};
        if (window.opener) {
          window.opener.postMessage(msg, window.location.origin);
          window.close();
        } else {
          window.location.href = '/#/admin';
        }
      })();
    </script>
    <p>${text}</p>
  </body>
</html>`;
}

function activeMetaCredentials() {
  const decryptedUserToken = decryptMetaToken(store.metaOAuth.accessToken);
  const decryptedPageToken = decryptMetaToken(store.metaOAuth.pageAccessToken);
  const token = ENV_META_ACCESS_TOKEN || decryptedUserToken || '';
  const pageToken = decryptedPageToken || token;
  const tokenSource: 'env' | 'oauth' | 'none' = ENV_META_ACCESS_TOKEN
    ? 'env'
    : decryptedUserToken
      ? 'oauth'
      : 'none';
  const adAccountId = ENV_META_AD_ACCOUNT_ID || store.metaOAuth.adAccountId || '';
  const pageId = ENV_META_PAGE_ID || store.metaOAuth.pageId || '';
  const igAccountId = ENV_META_IG_ACCOUNT_ID || store.metaOAuth.instagramAccountId || '';
  const businessId = ENV_META_BUSINESS_ID || store.metaOAuth.businessId || '';
  const catalogId = ENV_META_CATALOG_ID || store.metaOAuth.catalogId || '';
  const pixelId = (store.metaOAuth.pixelId || store.settings.trackingConfig.metaPixelId || '').trim();
  return { token, pageToken, tokenSource, adAccountId, pageId, igAccountId, businessId, catalogId, pixelId };
}

function buildCatalogSyncStatus(): MetaCatalogSyncStatus {
  const { catalogId } = activeMetaCredentials();
  const baseUrl = getMetaBaseUrl();
  const activeProducts = store.products.filter((p) => p.active);
  const inStockCount = activeProducts.filter((p) => p.stock > 0).length;
  const outOfStockCount = activeProducts.length - inStockCount;
  return {
    catalogId: catalogId || null,
    feedCsvUrl: `${baseUrl}/api/catalog/meta-feed.csv`,
    feedJsonUrl: `${baseUrl}/api/catalog/meta-feed.json`,
    lastSyncedAt: store.metaCatalogSync.lastSyncedAt,
    lastMode: store.metaCatalogSync.lastMode,
    totalProducts: activeProducts.length,
    inStockCount,
    outOfStockCount,
    pendingChanges: store.metaCatalogSync.pendingChanges,
    lastUpdatedCount: store.metaCatalogSync.lastUpdatedCount,
    lastDeletedCount: store.metaCatalogSync.lastDeletedCount,
    lastError: store.metaCatalogSync.lastError,
  };
}

function parseMetaInsightRow(
  row: Record<string, unknown>,
  currency: string,
  datePreset: string,
): MetaInsightsMetrics {
  const actions = Array.isArray(row.actions)
    ? (row.actions as Array<{ action_type?: string; value?: string }>)
    : [];
  const actionValues = Array.isArray(row.action_values)
    ? (row.action_values as Array<{ action_type?: string; value?: string }>)
    : [];
  const findAction = (names: string[]) =>
    Number(actions.find((a) => a.action_type && names.includes(a.action_type))?.value || 0);
  const findActionValue = (names: string[]) =>
    Number(actionValues.find((a) => a.action_type && names.includes(a.action_type))?.value || 0);

  const spend = Number(row.spend || 0);
  const purchases = findAction(['purchase', 'offsite_conversion.fb_pixel_purchase', 'omni_purchase']);
  const revenue = findActionValue(['purchase', 'offsite_conversion.fb_pixel_purchase', 'omni_purchase']);
  const linkClicks = findAction(['link_click']) || Number(row.inline_link_clicks || 0);
  return {
    spend,
    impressions: Number(row.impressions || 0),
    reach: Number(row.reach || 0),
    clicks: Number(row.clicks || 0),
    linkClicks,
    ctr: Number(row.ctr || 0),
    cpc: Number(row.cpc || 0),
    cpm: Number(row.cpm || 0),
    addToCart: findAction(['add_to_cart', 'offsite_conversion.fb_pixel_add_to_cart', 'omni_add_to_cart']),
    initiateCheckout: findAction([
      'initiate_checkout',
      'offsite_conversion.fb_pixel_initiate_checkout',
      'omni_initiated_checkout',
    ]),
    purchases,
    revenue,
    roas: spend > 0 ? Number((revenue / spend).toFixed(2)) : 0,
    currency: currency || 'BDT',
    datePreset,
  };
}

async function discoverMetaAssets(userToken: string): Promise<{
  error?: string;
  grantedPermissions: string[];
  businesses: MetaAssetOption[];
  pages: MetaAssetOption[];
  adAccounts: MetaAssetOption[];
  catalogs: MetaAssetOption[];
  pixels: MetaAssetOption[];
  primaryPageToken?: string;
}> {
  const grantedPermissions: string[] = [];
  const businesses: MetaAssetOption[] = [];
  const pages: MetaAssetOption[] = [];
  const adAccounts: MetaAssetOption[] = [];
  const catalogs: MetaAssetOption[] = [];
  const pixels: MetaAssetOption[] = [];
  let primaryPageToken: string | undefined;

  try {
    // 1. Validate token & permissions
    const permRes = await fetch(
      `https://graph.facebook.com/${META_API_VERSION}/me/permissions?access_token=${encodeURIComponent(userToken)}`,
    );
    const permJson = (await permRes.json()) as {
      data?: Array<{ permission: string; status: string }>;
      error?: { message?: string };
    };
    if (!permRes.ok || permJson.error) {
      return {
        error: permJson.error?.message || `Meta token validation failed (HTTP ${permRes.status})`,
        grantedPermissions,
        businesses,
        pages,
        adAccounts,
        catalogs,
        pixels,
      };
    }
    for (const p of permJson.data || []) {
      if (p.status === 'granted') grantedPermissions.push(p.permission);
    }

    // 2. Fetch Facebook Pages + linked Instagram Business Accounts
    const pagesRes = await fetch(
      `https://graph.facebook.com/${META_API_VERSION}/me/accounts?fields=id,name,category,access_token,instagram_business_account{id,username}&limit=50&access_token=${encodeURIComponent(userToken)}`,
    );
    const pagesJson = (await pagesRes.json()) as {
      data?: Array<{
        id: string;
        name: string;
        category?: string;
        access_token?: string;
        instagram_business_account?: { id: string; username?: string };
      }>;
    };
    for (const pg of pagesJson.data || []) {
      pages.push({
        id: pg.id,
        name: pg.name,
        extra: pg.category,
        instagramAccountId: pg.instagram_business_account?.id,
        instagramUsername: pg.instagram_business_account?.username,
      });
      if (!primaryPageToken && pg.access_token) {
        if (!store.metaOAuth.pageId || store.metaOAuth.pageId === pg.id) {
          primaryPageToken = pg.access_token;
        }
      }
    }

    // 3. Fetch Meta Ad Accounts
    const adsRes = await fetch(
      `https://graph.facebook.com/${META_API_VERSION}/me/adaccounts?fields=id,name,account_id,currency,account_status,business_country_code&limit=50&access_token=${encodeURIComponent(userToken)}`,
    );
    const adsJson = (await adsRes.json()) as {
      data?: Array<{
        id: string;
        name: string;
        currency?: string;
        account_status?: number;
        business_country_code?: string;
      }>;
    };
    for (const acct of adsJson.data || []) {
      adAccounts.push({
        id: acct.id,
        name: acct.name || acct.id,
        currency: acct.currency || 'USD',
        countryCode: acct.business_country_code || 'BD',
        status: acct.account_status === 1 ? 'ACTIVE' : `STATUS_${acct.account_status || 0}`,
      });
    }

    // 4. Fetch Meta Business Portfolios & Owned Catalogs
    if (grantedPermissions.includes('business_management')) {
      const bizRes = await fetch(
        `https://graph.facebook.com/${META_API_VERSION}/me/businesses?fields=id,name&limit=25&access_token=${encodeURIComponent(userToken)}`,
      );
      const bizJson = (await bizRes.json()) as { data?: Array<{ id: string; name: string }> };
      for (const b of bizJson.data || []) {
        businesses.push({ id: b.id, name: b.name });
        const catRes = await fetch(
          `https://graph.facebook.com/${META_API_VERSION}/${encodeURIComponent(b.id)}/owned_product_catalogs?fields=id,name,product_count&limit=25&access_token=${encodeURIComponent(userToken)}`,
        );
        const catJson = (await catRes.json()) as {
          data?: Array<{ id: string; name: string; product_count?: number }>;
        };
        for (const c of catJson.data || []) {
          catalogs.push({
            id: c.id,
            name: c.name,
            extra: typeof c.product_count === 'number' ? `${c.product_count} items` : undefined,
          });
        }
      }
    }

    // 5. Fetch Pixels / Datasets from primary Ad Account
    const activeAdId = ENV_META_AD_ACCOUNT_ID || store.metaOAuth.adAccountId || adAccounts[0]?.id;
    if (activeAdId) {
      const norm = activeAdId.startsWith('act_') ? activeAdId : `act_${activeAdId}`;
      const pxRes = await fetch(
        `https://graph.facebook.com/${META_API_VERSION}/${encodeURIComponent(norm)}/adspixels?fields=id,name&limit=25&access_token=${encodeURIComponent(userToken)}`,
      );
      const pxJson = (await pxRes.json()) as { data?: Array<{ id: string; name: string }> };
      for (const px of pxJson.data || []) {
        pixels.push({ id: px.id, name: px.name });
      }
    }
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Unable to query Meta assets.',
      grantedPermissions,
      businesses,
      pages,
      adAccounts,
      catalogs,
      pixels,
      primaryPageToken,
    };
  }

  return {
    grantedPermissions,
    businesses,
    pages,
    adAccounts,
    catalogs,
    pixels,
    primaryPageToken,
  };
}

async function fetchLiveMetaInsights(
  token: string,
  adAccountId: string,
  datePreset = 'last_30d',
): Promise<{
  account: MetaInsightsMetrics | null;
  campaigns: MetaCampaignInsightRow[];
  error?: string;
}> {
  const safePreset = ['last_7d', 'last_14d', 'last_30d', 'last_90d', 'maximum'].includes(datePreset)
    ? datePreset
    : 'last_30d';
  const normalizedId = adAccountId.startsWith('act_') ? adAccountId : `act_${adAccountId}`;
  const currency = store.metaOAuth.adAccountCurrency || 'BDT';
  const fields = 'spend,impressions,reach,clicks,inline_link_clicks,ctr,cpc,cpm,actions,action_values';

  try {
    const [acctRes, campRes] = await Promise.all([
      fetch(
        `https://graph.facebook.com/${META_API_VERSION}/${encodeURIComponent(normalizedId)}/insights?date_preset=${encodeURIComponent(safePreset)}&fields=${fields}&access_token=${encodeURIComponent(token)}`,
      ),
      fetch(
        `https://graph.facebook.com/${META_API_VERSION}/${encodeURIComponent(normalizedId)}/insights?level=campaign&date_preset=${encodeURIComponent(safePreset)}&fields=campaign_id,campaign_name,${fields}&limit=50&access_token=${encodeURIComponent(token)}`,
      ),
    ]);
    const acctJson = (await acctRes.json()) as {
      data?: Array<Record<string, unknown>>;
      error?: { message?: string };
    };
    if (!acctRes.ok || acctJson.error) {
      return { account: null, campaigns: [], error: acctJson.error?.message || `Meta API HTTP ${acctRes.status}` };
    }
    const account = acctJson.data?.[0] ? parseMetaInsightRow(acctJson.data[0], currency, safePreset) : null;
    const campJson = (await campRes.json()) as { data?: Array<Record<string, unknown>> };
    const campaigns: MetaCampaignInsightRow[] = (campJson.data || []).map((row) => ({
      campaignId: String(row.campaign_id || ''),
      campaignName: String(row.campaign_name || 'Campaign'),
      ...parseMetaInsightRow(row, currency, safePreset),
    }));
    return { account, campaigns };
  } catch (err) {
    return { account: null, campaigns: [], error: err instanceof Error ? err.message : 'Unable to reach Meta Graph API.' };
  }
}

async function buildMetaStatus(fetchLiveInsights: boolean, datePreset = 'last_30d'): Promise<MetaConnectionStatus> {
  const { token, tokenSource, adAccountId, pageId, igAccountId, businessId, catalogId, pixelId } =
    activeMetaCredentials();
  const missingEnvKeys: string[] = [];
  if (!META_APP_ID) missingEnvKeys.push('META_APP_ID');
  if (!META_APP_SECRET) missingEnvKeys.push('META_APP_SECRET');
  if (!token) missingEnvKeys.push('META_ACCESS_TOKEN');
  if (!adAccountId) missingEnvKeys.push('META_AD_ACCOUNT_ID');
  if (!pageId) missingEnvKeys.push('META_PAGE_ID');

  const granted = store.metaOAuth.grantedPermissions || [];
  const missingPermissions = token
    ? REQUIRED_META_PERMISSIONS.filter((p) => !granted.includes(p))
    : REQUIRED_META_PERMISSIONS;

  const countryCode = store.metaOAuth.businessCountryCode || 'BD';
  const status: MetaConnectionStatus = {
    appConfigured: Boolean(META_APP_ID && META_APP_SECRET),
    oauthConnected: Boolean(token),
    tokenSource,
    tokenEncryptedAtRest: Boolean(store.metaOAuth.accessToken?.startsWith('enc:v1:')),
    tokenExpiresAt: store.metaOAuth.tokenExpiresAt || null,
    connectedAt: store.metaOAuth.connectedAt || null,
    lastValidatedAt: store.metaOAuth.lastValidatedAt || null,
    businessId: businessId || null,
    businessName: store.metaOAuth.businessName || null,
    adAccountId: adAccountId || null,
    adAccountName: store.metaOAuth.adAccountName || null,
    adAccountCurrency: store.metaOAuth.adAccountCurrency || null,
    businessCountryCode: countryCode,
    websiteDestinationOnly: countryCode === 'BD' || countryCode === '' || !countryCode,
    pageId: pageId || null,
    pageName: store.metaOAuth.pageName || null,
    instagramAccountId: igAccountId || null,
    instagramUsername: store.metaOAuth.instagramUsername || null,
    catalogId: catalogId || null,
    catalogName: store.metaOAuth.catalogName || null,
    pixelId: pixelId || null,
    grantedPermissions: granted,
    missingPermissions,
    availablePages: store.metaOAuth.availablePages || [],
    availableAdAccounts: store.metaOAuth.availableAdAccounts || [],
    availableBusinesses: store.metaOAuth.availableBusinesses || [],
    availableCatalogs: store.metaOAuth.availableCatalogs || [],
    availablePixels: store.metaOAuth.availablePixels || [],
    apiVersion: META_API_VERSION,
    missingEnvKeys,
    callbackUrl: getMetaRedirectUri(),
    capiConfigured: META_CAPI_ACCESS_TOKEN.length > 0,
    catalogSync: buildCatalogSyncStatus(),
    insights: null,
    campaignInsights: [],
  };

  if (fetchLiveInsights && token && adAccountId) {
    const live = await fetchLiveMetaInsights(token, adAccountId, datePreset);
    status.insights = live.account;
    status.campaignInsights = live.campaigns;
    status.insightsError = live.error;
  }
  return status;
}

app.get('/api/admin/meta/status', requireSellerAuth, async (_req, res) => {
  res.json(await buildMetaStatus(true));
});

app.get('/api/admin/meta/oauth/start', requireSellerAuth, (_req, res) => {
  if (!META_APP_ID || !META_APP_SECRET) {
    res.status(503).json({
      error: 'META_APP_ID and META_APP_SECRET must be configured in Settings > Secrets before connecting via Meta OAuth.',
    });
    return;
  }
  const redirectUri = getMetaRedirectUri();
  const { state, nonce } = createMetaOAuthState();
  res.cookie(OAUTH_STATE_COOKIE, nonce, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    path: '/',
    maxAge: OAUTH_STATE_TTL_MS,
  });
  const scopes = REQUIRED_META_PERMISSIONS.join(',');
  const authUrl = `https://www.facebook.com/${META_API_VERSION}/dialog/oauth?client_id=${encodeURIComponent(META_APP_ID)}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&state=${encodeURIComponent(state)}&scope=${encodeURIComponent(scopes)}`;
  res.json({ authUrl, redirectUri });
});

async function handleMetaOAuthCallback(req: Request, res: Response) {
  const code = String(req.query.code || '');
  const state = String(req.query.state || '');
  const errorDesc = String(req.query.error_description || req.query.error || '');
  const cookies = parseCookieHeader(req.headers.cookie);
  const nonce = cookies[OAUTH_STATE_COOKIE] || '';

  res.clearCookie(OAUTH_STATE_COOKIE, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    path: '/',
  });

  if (errorDesc) {
    res.status(400).type('html').send(renderMetaOAuthPopupHtml(false, errorDesc));
    return;
  }
  if (!code || !state || !META_APP_ID || !META_APP_SECRET || !consumeMetaOAuthState(state, nonce)) {
    res
      .status(400)
      .type('html')
      .send(renderMetaOAuthPopupHtml(false, 'Invalid or expired OAuth state cookie. Please retry inside the Seller Dashboard.'));
    return;
  }

  try {
    const redirectUri = getMetaRedirectUri();
    const tokenRes = await fetch(
      `https://graph.facebook.com/${META_API_VERSION}/oauth/access_token?client_id=${encodeURIComponent(META_APP_ID)}&redirect_uri=${encodeURIComponent(redirectUri)}&client_secret=${encodeURIComponent(META_APP_SECRET)}&code=${encodeURIComponent(code)}`,
    );
    const tokenJson = (await tokenRes.json()) as {
      access_token?: string;
      expires_in?: number;
      error?: { message?: string };
    };
    if (!tokenRes.ok || !tokenJson.access_token) {
      res
        .status(400)
        .type('html')
        .send(renderMetaOAuthPopupHtml(false, tokenJson.error?.message || `Meta HTTP ${tokenRes.status}`));
      return;
    }

    // Upgrade to long-lived user token (60 days)
    let activeUserToken = tokenJson.access_token;
    let expiresAt: string | null = tokenJson.expires_in
      ? new Date(Date.now() + tokenJson.expires_in * 1000).toISOString()
      : null;
    try {
      const llRes = await fetch(
        `https://graph.facebook.com/${META_API_VERSION}/oauth/access_token?grant_type=fb_exchange_token&client_id=${encodeURIComponent(META_APP_ID)}&client_secret=${encodeURIComponent(META_APP_SECRET)}&fb_exchange_token=${encodeURIComponent(activeUserToken)}`,
      );
      const llJson = (await llRes.json()) as { access_token?: string; expires_in?: number };
      if (llRes.ok && llJson.access_token) {
        activeUserToken = llJson.access_token;
        expiresAt = llJson.expires_in
          ? new Date(Date.now() + llJson.expires_in * 1000).toISOString()
          : expiresAt;
      }
    } catch {
      // Keep short-lived token if exchange fails
    }

    const assets = await discoverMetaAssets(activeUserToken);
    const firstPage = assets.pages[0];
    const firstAd = assets.adAccounts[0];
    const firstBiz = assets.businesses[0];
    const firstCat = assets.catalogs[0];
    const firstPx = assets.pixels[0];

    store.metaOAuth = {
      accessToken: encryptMetaToken(activeUserToken),
      pageAccessToken: assets.primaryPageToken ? encryptMetaToken(assets.primaryPageToken) : null,
      tokenExpiresAt: expiresAt,
      connectedAt: new Date().toISOString(),
      lastValidatedAt: new Date().toISOString(),
      businessId: firstBiz?.id || null,
      businessName: firstBiz?.name || null,
      adAccountId: firstAd?.id || null,
      adAccountName: firstAd?.name || null,
      adAccountCurrency: firstAd?.currency || 'BDT',
      businessCountryCode: firstAd?.countryCode || 'BD',
      pageId: firstPage?.id || null,
      pageName: firstPage?.name || null,
      instagramAccountId: firstPage?.instagramAccountId || null,
      instagramUsername: firstPage?.instagramUsername || null,
      catalogId: firstCat?.id || null,
      catalogName: firstCat?.name || null,
      pixelId: firstPx?.id || store.settings.trackingConfig.metaPixelId || null,
      grantedPermissions: assets.grantedPermissions,
      availablePages: assets.pages,
      availableAdAccounts: assets.adAccounts,
      availableBusinesses: assets.businesses,
      availableCatalogs: assets.catalogs,
      availablePixels: assets.pixels,
    };
    logAudit(
      'META_OAUTH_CONNECTED',
      'meta',
      `Connected Meta OAuth (${assets.pages.length} page(s), ${assets.adAccounts.length} ad account(s), encrypted at rest).`,
    );
    persistStore();
    res.status(200).type('html').send(renderMetaOAuthPopupHtml(true));
  } catch (err) {
    res
      .status(500)
      .type('html')
      .send(renderMetaOAuthPopupHtml(false, err instanceof Error ? err.message : 'OAuth exchange error.'));
  }
}

app.get('/auth/callback', handleMetaOAuthCallback);
app.get('/auth/callback/', handleMetaOAuthCallback);
app.get('/api/admin/meta/oauth/callback', handleMetaOAuthCallback);

app.post('/api/admin/meta/validate', requireSellerAuth, async (_req, res) => {
  const { token } = activeMetaCredentials();
  if (!token) {
    const status = await buildMetaStatus(false);
    res.json({ valid: false, status, message: 'No Meta access token configured or connected yet.' });
    return;
  }
  const assets = await discoverMetaAssets(token);
  if (assets.error) {
    const status = await buildMetaStatus(false);
    status.validationError = assets.error;
    res.status(200).json({ valid: false, status, message: assets.error });
    return;
  }
  store.metaOAuth = {
    ...store.metaOAuth,
    lastValidatedAt: new Date().toISOString(),
    grantedPermissions: assets.grantedPermissions,
    availablePages: assets.pages,
    availableAdAccounts: assets.adAccounts,
    availableBusinesses: assets.businesses,
    availableCatalogs: assets.catalogs,
    availablePixels: assets.pixels,
    pageAccessToken: assets.primaryPageToken
      ? encryptMetaToken(assets.primaryPageToken)
      : store.metaOAuth.pageAccessToken,
  };
  logAudit('META_VALIDATED', 'meta', `Validated Meta token & discovered ${assets.pages.length} page(s).`);
  persistStore();
  const status = await buildMetaStatus(true);
  res.json({
    valid: true,
    status,
    message: `Meta connection verified (${assets.grantedPermissions.length} permissions granted).`,
  });
});

app.post('/api/admin/meta/accounts/select', requireSellerAuth, async (req, res) => {
  const { pageId, adAccountId, businessId, catalogId, pixelId, instagramAccountId } = req.body || {};
  const pages = store.metaOAuth.availablePages || [];
  const ads = store.metaOAuth.availableAdAccounts || [];
  const biz = store.metaOAuth.availableBusinesses || [];
  const cats = store.metaOAuth.availableCatalogs || [];

  if (pageId !== undefined) {
    const found = pages.find((p) => p.id === pageId);
    store.metaOAuth.pageId = pageId ? String(pageId).trim() : null;
    store.metaOAuth.pageName = found?.name || null;
    if (found?.instagramAccountId && !instagramAccountId) {
      store.metaOAuth.instagramAccountId = found.instagramAccountId;
      store.metaOAuth.instagramUsername = found.instagramUsername || null;
    }
    // Fetch fresh page token if possible
    const { token } = activeMetaCredentials();
    if (token && pageId) {
      try {
        const r = await fetch(
          `https://graph.facebook.com/${META_API_VERSION}/${encodeURIComponent(String(pageId))}?fields=access_token,name&access_token=${encodeURIComponent(token)}`,
        );
        const j = (await r.json()) as { access_token?: string; name?: string };
        if (j.access_token) store.metaOAuth.pageAccessToken = encryptMetaToken(j.access_token);
        if (j.name) store.metaOAuth.pageName = j.name;
      } catch {
        // Keep existing token
      }
    }
  }
  if (instagramAccountId !== undefined) {
    store.metaOAuth.instagramAccountId = instagramAccountId ? String(instagramAccountId).trim() : null;
  }
  if (adAccountId !== undefined) {
    const found = ads.find((a) => a.id === adAccountId);
    store.metaOAuth.adAccountId = adAccountId ? String(adAccountId).trim() : null;
    store.metaOAuth.adAccountName = found?.name || null;
    if (found?.currency) store.metaOAuth.adAccountCurrency = found.currency;
    if (found?.countryCode) store.metaOAuth.businessCountryCode = found.countryCode;
  }
  if (businessId !== undefined) {
    const found = biz.find((b) => b.id === businessId);
    store.metaOAuth.businessId = businessId ? String(businessId).trim() : null;
    store.metaOAuth.businessName = found?.name || null;
  }
  if (catalogId !== undefined) {
    const found = cats.find((c) => c.id === catalogId);
    store.metaOAuth.catalogId = catalogId ? String(catalogId).trim() : null;
    store.metaOAuth.catalogName = found?.name || null;
  }
  if (pixelId !== undefined) {
    const clean = pixelId ? String(pixelId).trim() : '';
    if (!clean || /^\d{6,24}$/.test(clean)) {
      store.metaOAuth.pixelId = clean || null;
      if (clean) store.settings.trackingConfig.metaPixelId = clean;
    }
  }
  logAudit('META_ASSETS_SELECTED', 'meta', 'Updated active Meta Page, IG, Ad Account, Catalog, or Pixel selection.');
  persistStore();
  res.json({ status: await buildMetaStatus(true) });
});

app.post('/api/admin/meta/disconnect', requireSellerAuth, async (_req, res) => {
  const { token, tokenSource } = activeMetaCredentials();
  let revokedOnMeta = false;
  if (token && tokenSource === 'oauth') {
    try {
      const r = await fetch(
        `https://graph.facebook.com/${META_API_VERSION}/me/permissions?access_token=${encodeURIComponent(token)}`,
        { method: 'DELETE' },
      );
      revokedOnMeta = r.ok;
    } catch {
      revokedOnMeta = false;
    }
  }
  store.metaOAuth = {
    accessToken: null,
    pageAccessToken: null,
    tokenExpiresAt: null,
    connectedAt: null,
    lastValidatedAt: null,
    businessId: null,
    businessName: null,
    adAccountId: null,
    adAccountName: null,
    adAccountCurrency: null,
    businessCountryCode: null,
    pageId: null,
    pageName: null,
    instagramAccountId: null,
    instagramUsername: null,
    catalogId: null,
    catalogName: null,
    pixelId: null,
    grantedPermissions: [],
    availablePages: [],
    availableAdAccounts: [],
    availableBusinesses: [],
    availableCatalogs: [],
    availablePixels: [],
  };
  logAudit('META_OAUTH_DISCONNECTED', 'meta', `Cleared encrypted Meta credentials (revokedOnMeta=${revokedOnMeta}).`);
  persistStore();
  res.json({ disconnected: true, revokedOnMeta });
});

// --- Public Meta Product Catalog Feeds (CSV & JSON) ---
function buildCatalogFeedRows() {
  const baseUrl = getMetaBaseUrl();
  const brand = store.settings.brandName || 'TURSA SPORTS';
  const toAbsoluteUrl = (u?: string) => {
    if (!u) return '';
    if (/^https?:\/\//i.test(u)) return u;
    return `${baseUrl}${u.startsWith('/') ? u : `/${u}`}`;
  };
  return store.products
    .filter((p) => p.active)
    .map((p) => {
      const hasDiscount = p.compareAtPriceBDT && p.compareAtPriceBDT > p.basePriceBDT;
      const regularPrice = hasDiscount ? p.compareAtPriceBDT! : p.basePriceBDT;
      const salePrice = hasDiscount ? p.basePriceBDT : undefined;
      return {
        id: p.id,
        title: `${p.clubOrNation} ${p.name}`.slice(0, 150),
        description: (p.description || `${p.clubOrNation} ${p.name} - ${p.season}`).slice(0, 5000),
        availability: p.stock > 0 ? 'in stock' : 'out of stock',
        condition: 'new',
        price: `${regularPrice.toFixed(2)} BDT`,
        sale_price: salePrice !== undefined ? `${salePrice.toFixed(2)} BDT` : '',
        link: `${baseUrl}/#/product/${encodeURIComponent(p.slug)}`,
        image_link: toAbsoluteUrl(p.images[0]),
        additional_image_link: p.images.slice(1, 5).map(toAbsoluteUrl).filter(Boolean).join(','),
        brand,
        product_type: p.category,
        google_product_category: 'Apparel & Accessories > Clothing > Shirts & Tops',
        size: p.availableSizes.join('/'),
        custom_label_0: p.season,
        custom_label_1: p.kitType || p.category,
      };
    });
}

app.get('/api/catalog/meta-feed.json', (_req, res) => {
  res.json({
    brand: store.settings.brandName,
    currency: 'BDT',
    generatedAt: new Date().toISOString(),
    items: buildCatalogFeedRows(),
  });
});

app.get('/api/catalog/meta-feed.csv', (_req, res) => {
  const rows = buildCatalogFeedRows();
  const headers = [
    'id',
    'title',
    'description',
    'availability',
    'condition',
    'price',
    'sale_price',
    'link',
    'image_link',
    'additional_image_link',
    'brand',
    'product_type',
    'google_product_category',
    'size',
    'custom_label_0',
    'custom_label_1',
  ];
  const escCsv = (val: string) => `"${String(val || '').replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`;
  const lines = [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => escCsv(String((r as Record<string, string>)[h] || ''))).join(',')),
  ];
  res.type('text/csv; charset=utf-8').send(lines.join('\n'));
});

app.post('/api/admin/meta/catalog/sync', requireSellerAuth, async (_req, res) => {
  const { token, catalogId } = activeMetaCredentials();
  const feedRows = buildCatalogFeedRows();
  const deletedIds = [...(store.metaDeletedProductIds || [])];

  if (!token || !catalogId) {
    store.metaCatalogSync = {
      lastSyncedAt: new Date().toISOString(),
      lastMode: 'feed_ready',
      pendingChanges: true,
      lastUpdatedCount: feedRows.length,
      lastDeletedCount: deletedIds.length,
      lastError: 'Meta Catalog ID or OAuth token not connected. Use the live CSV/JSON feed URL in Meta Commerce Manager, or connect OAuth and select a catalog.',
    };
    persistStore();
    res.json({
      synced: false,
      mode: 'feed_ready',
      message: store.metaCatalogSync.lastError,
      catalogSync: buildCatalogSyncStatus(),
    });
    return;
  }

  try {
    const requests = [
      ...feedRows.map((item) => ({
        method: 'UPDATE',
        retailer_id: item.id,
        data: {
          title: item.title,
          description: item.description,
          availability: item.availability,
          condition: item.condition,
          price: item.price,
          ...(item.sale_price ? { sale_price: item.sale_price } : {}),
          url: item.link,
          image_url: item.image_link,
          brand: item.brand,
          category: item.product_type,
        },
      })),
      ...deletedIds.map((id) => ({
        method: 'DELETE',
        retailer_id: id,
      })),
    ];

    const r = await fetch(
      `https://graph.facebook.com/${META_API_VERSION}/${encodeURIComponent(catalogId)}/items_batch`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          item_type: 'PRODUCT_ITEM',
          allow_upsert: true,
          requests,
          access_token: token,
        }),
      },
    );
    const json = (await r.json()) as { validation_status?: unknown; error?: { message?: string } };
    if (!r.ok || json.error) {
      store.metaCatalogSync = {
        ...store.metaCatalogSync,
        lastSyncedAt: new Date().toISOString(),
        lastMode: 'failed',
        pendingChanges: true,
        lastError: json.error?.message || `Meta Catalog HTTP ${r.status}`,
      };
      persistStore();
      res.status(502).json({
        synced: false,
        mode: 'failed',
        message: store.metaCatalogSync.lastError,
        catalogSync: buildCatalogSyncStatus(),
      });
      return;
    }

    store.metaDeletedProductIds = [];
    store.metaCatalogSync = {
      lastSyncedAt: new Date().toISOString(),
      lastMode: 'meta_batch',
      pendingChanges: false,
      lastUpdatedCount: feedRows.length,
      lastDeletedCount: deletedIds.length,
      lastError: undefined,
    };
    logAudit(
      'META_CATALOG_SYNCED',
      catalogId,
      `Synced ${feedRows.length} product(s) and ${deletedIds.length} deletion(s) to Meta Catalog.`,
    );
    persistStore();
    res.json({
      synced: true,
      mode: 'meta_batch',
      message: `Catalog synchronized with Meta (${feedRows.length} updated, ${deletedIds.length} deleted).`,
      catalogSync: buildCatalogSyncStatus(),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Meta catalog sync error.';
    store.metaCatalogSync = {
      ...store.metaCatalogSync,
      lastMode: 'failed',
      lastError: msg,
    };
    persistStore();
    res.status(502).json({ synced: false, mode: 'failed', message: msg, catalogSync: buildCatalogSyncStatus() });
  }
});

// --- Real Meta CAPI Test Event Endpoint ---
app.post('/api/admin/meta/capi/test', requireSellerAuth, async (req, res) => {
  const testEventCode = sanitizeText(req.body?.testEventCode, 60) || undefined;
  const result = await maybeForwardMetaCapi('ViewContent', {
    eventId: `test_capi_${crypto.randomBytes(6).toString('hex')}`,
    valueBDT: 950,
    productId: store.products[0]?.id,
    userAgent: String(req.headers['user-agent'] || ''),
    eventSourceUrl: `${getMetaBaseUrl()}/#/shop`,
    testEventCode,
  });
  logAudit('META_CAPI_TEST', 'pixel', result.sent ? `Test CAPI event accepted (${result.eventId}).` : `Test CAPI skipped: ${result.error}`);
  res.json({
    sent: result.sent,
    eventsReceived: result.eventsReceived,
    eventId: result.eventId,
    message: result.sent
      ? `Meta Conversions API accepted test event (${result.eventId}). Check Events Manager → Test Events.`
      : result.error || 'Could not send test event.',
  });
});

// --- Real Meta Insights (Account + Per-Campaign) ---
app.get('/api/admin/meta/insights', requireSellerAuth, async (req, res) => {
  const datePreset = String(req.query.datePreset || 'last_30d');
  const { token, adAccountId } = activeMetaCredentials();
  if (!token || !adAccountId) {
    res.json({
      available: false,
      datePreset,
      account: null,
      campaigns: [],
      error: 'Connect a Meta Ad Account to load live campaign performance metrics.',
    });
    return;
  }
  const live = await fetchLiveMetaInsights(token, adAccountId, datePreset);
  res.json({
    available: !live.error,
    datePreset,
    account: live.account,
    campaigns: live.campaigns,
    error: live.error,
  });
});

// --- Real Meta Reach Estimate (never fabricates estimates) ---
app.post('/api/admin/meta/reach-estimate', requireSellerAuth, async (req, res) => {
  const { token, adAccountId } = activeMetaCredentials();
  if (!token || !adAccountId) {
    res.json({
      available: false,
      reason: 'Connect your Meta Ad Account to request a live audience reach estimate from Meta.',
    });
    return;
  }
  try {
    const normalizedId = adAccountId.startsWith('act_') ? adAccountId : `act_${adAccountId}`;
    const ageMin = Math.min(65, Math.max(13, Math.round(Number(req.body?.ageMin) || 18)));
    const ageMax = Math.min(65, Math.max(ageMin, Math.round(Number(req.body?.ageMax) || 35)));
    const targetingSpec = JSON.stringify({
      geo_locations: { countries: ['BD'] },
      age_min: ageMin,
      age_max: ageMax,
    });
    const r = await fetch(
      `https://graph.facebook.com/${META_API_VERSION}/${encodeURIComponent(normalizedId)}/reachestimate?targeting_spec=${encodeURIComponent(targetingSpec)}&access_token=${encodeURIComponent(token)}`,
    );
    const json = (await r.json()) as {
      data?: { users_lower_bound?: number; users_upper_bound?: number; estimate_ready?: boolean };
      error?: { message?: string };
    };
    if (!r.ok || json.error || !json.data) {
      res.json({
        available: false,
        reason: json.error?.message || `Meta reach estimate unavailable (HTTP ${r.status}).`,
      });
      return;
    }
    res.json({
      available: true,
      lowerBound: json.data.users_lower_bound,
      upperBound: json.data.users_upper_bound,
      estimateReady: Boolean(json.data.estimate_ready),
    });
  } catch (err) {
    res.json({
      available: false,
      reason: err instanceof Error ? err.message : 'Unable to reach Meta API.',
    });
  }
});

// --- Ad Campaigns CRUD + Full Meta Graph Publishing & Lifecycle ---
app.post('/api/admin/ad-campaigns', requireSellerAuth, (req, res) => {
  const name = sanitizeText(req.body?.name, 120);
  if (name.length < 2) {
    res.status(400).json({ error: 'Campaign name is required.' });
    return;
  }
  const objRaw = String(req.body?.objective || 'SALES');
  const objective: AdObjective = ['SALES', 'TRAFFIC', 'AWARENESS', 'LEADS'].includes(objRaw)
    ? (objRaw as AdObjective)
    : 'SALES';
  const sourceType =
    req.body?.sourceType === 'product' || req.body?.sourceType === 'offer'
      ? req.body.sourceType
      : 'custom';
  if (sourceType === 'offer' && req.body?.offerId) {
    const linkedOffer = store.offers.find((o) => o.id === req.body.offerId);
    if (linkedOffer && (!linkedOffer.active || Date.parse(linkedOffer.endsAt) < Date.now())) {
      res.status(400).json({ error: 'Cannot create an active ad draft for an expired or inactive offer.' });
      return;
    }
  }
  const now = new Date().toISOString();
  const campaign: AdCampaign = {
    id: `ad-${crypto.randomBytes(4).toString('hex')}`,
    name,
    objective,
    sourceType,
    sourceId: sanitizeText(req.body?.sourceId, 80) || undefined,
    productIds: Array.isArray(req.body?.productIds)
      ? req.body.productIds.filter((x: unknown) => typeof x === 'string').slice(0, 20)
      : undefined,
    offerId: sanitizeText(req.body?.offerId, 80) || undefined,
    adFormat: ['single_image', 'video', 'carousel'].includes(req.body?.adFormat)
      ? req.body.adFormat
      : req.body?.mediaKind === 'video'
        ? 'video'
        : 'single_image',
    headline: sanitizeText(req.body?.headline, 120) || name,
    primaryText: sanitizeMultiline(req.body?.primaryText, 1200),
    description: sanitizeText(req.body?.description, 260),
    ctaType: ['SHOP_NOW', 'LEARN_MORE', 'ORDER_NOW', 'SEND_MESSAGE'].includes(req.body?.ctaType)
      ? req.body.ctaType
      : 'SHOP_NOW',
    destinationUrl: isSafeDestination(req.body?.destinationUrl)
      ? String(req.body.destinationUrl).trim()
      : `${getMetaBaseUrl()}/#/shop`,
    mediaUrl: isSafeMediaPath(req.body?.mediaUrl) ? String(req.body.mediaUrl).trim() : undefined,
    mediaKind: req.body?.mediaKind === 'video' ? 'video' : 'image',
    targetingRegions: Array.isArray(req.body?.targetingRegions)
      ? req.body.targetingRegions.map((x: unknown) => sanitizeText(x, 60)).filter(Boolean).slice(0, 12)
      : ['Bangladesh'],
    ageMin: Math.min(65, Math.max(13, Math.round(Number(req.body?.ageMin) || 18))),
    ageMax: Math.min(65, Math.max(18, Math.round(Number(req.body?.ageMax) || 35))),
    placements: Array.isArray(req.body?.placements)
      ? req.body.placements.map((x: unknown) => sanitizeText(x, 40)).filter(Boolean).slice(0, 8)
      : ['facebook_feed', 'instagram_feed', 'instagram_stories', 'instagram_reels'],
    budgetType: req.body?.budgetType === 'lifetime' ? 'lifetime' : 'daily',
    dailyBudgetBDT: Math.max(50, Math.round(Number(req.body?.dailyBudgetBDT) || 500)),
    totalBudgetBDT: Number(req.body?.totalBudgetBDT) > 0 ? Math.round(Number(req.body.totalBudgetBDT)) : undefined,
    startDate: req.body?.startDate ? sanitizeText(req.body.startDate, 32) : undefined,
    endDate: req.body?.endDate ? sanitizeText(req.body.endDate, 32) : undefined,
    ownerApproved: Boolean(req.body?.ownerApproved),
    ownerApprovedAt: req.body?.ownerApproved ? now : undefined,
    status: 'draft',
    createdAt: now,
    updatedAt: now,
  };
  store.adCampaigns.unshift(campaign);
  logAudit('AD_CAMPAIGN_CREATED', campaign.id, `Created ad campaign draft "${campaign.name}".`);
  persistStore();
  res.status(201).json({ campaign });
});

app.put('/api/admin/ad-campaigns/:id', requireSellerAuth, (req, res) => {
  const idx = store.adCampaigns.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Ad campaign not found.' });
    return;
  }
  const cur = store.adCampaigns[idx];
  const updated: AdCampaign = {
    ...cur,
    name: req.body?.name ? sanitizeText(req.body.name, 120) : cur.name,
    objective: ['SALES', 'TRAFFIC', 'AWARENESS', 'LEADS'].includes(req.body?.objective)
      ? (req.body.objective as AdObjective)
      : cur.objective,
    adFormat: ['single_image', 'video', 'carousel'].includes(req.body?.adFormat)
      ? req.body.adFormat
      : cur.adFormat,
    headline: req.body?.headline !== undefined ? sanitizeText(req.body.headline, 120) : cur.headline,
    primaryText:
      req.body?.primaryText !== undefined ? sanitizeMultiline(req.body.primaryText, 1200) : cur.primaryText,
    description:
      req.body?.description !== undefined ? sanitizeText(req.body.description, 260) : cur.description,
    ctaType: ['SHOP_NOW', 'LEARN_MORE', 'ORDER_NOW', 'SEND_MESSAGE'].includes(req.body?.ctaType)
      ? req.body.ctaType
      : cur.ctaType,
    destinationUrl:
      req.body?.destinationUrl && isSafeDestination(req.body.destinationUrl)
        ? String(req.body.destinationUrl).trim()
        : cur.destinationUrl,
    mediaUrl:
      req.body?.mediaUrl !== undefined
        ? isSafeMediaPath(req.body.mediaUrl)
          ? String(req.body.mediaUrl).trim()
          : undefined
        : cur.mediaUrl,
    mediaKind: req.body?.mediaKind === 'video' ? 'video' : cur.mediaKind || 'image',
    targetingRegions: Array.isArray(req.body?.targetingRegions)
      ? req.body.targetingRegions.map((x: unknown) => sanitizeText(x, 60)).filter(Boolean).slice(0, 12)
      : cur.targetingRegions,
    ageMin: req.body?.ageMin !== undefined ? Math.min(65, Math.max(13, Math.round(Number(req.body.ageMin)))) : cur.ageMin,
    ageMax: req.body?.ageMax !== undefined ? Math.min(65, Math.max(18, Math.round(Number(req.body.ageMax)))) : cur.ageMax,
    placements: Array.isArray(req.body?.placements)
      ? req.body.placements.map((x: unknown) => sanitizeText(x, 40)).filter(Boolean).slice(0, 8)
      : cur.placements,
    budgetType: req.body?.budgetType === 'lifetime' ? 'lifetime' : cur.budgetType || 'daily',
    dailyBudgetBDT:
      req.body?.dailyBudgetBDT !== undefined
        ? Math.max(50, Math.round(Number(req.body.dailyBudgetBDT)))
        : cur.dailyBudgetBDT,
    totalBudgetBDT:
      req.body?.totalBudgetBDT !== undefined
        ? Number(req.body.totalBudgetBDT) > 0
          ? Math.round(Number(req.body.totalBudgetBDT))
          : undefined
        : cur.totalBudgetBDT,
    startDate: req.body?.startDate !== undefined ? sanitizeText(req.body.startDate, 32) || undefined : cur.startDate,
    endDate: req.body?.endDate !== undefined ? sanitizeText(req.body.endDate, 32) || undefined : cur.endDate,
    updatedAt: new Date().toISOString(),
  };
  store.adCampaigns[idx] = updated;
  logAudit('AD_CAMPAIGN_UPDATED', updated.id, `Updated ad campaign "${updated.name}".`);
  persistStore();
  res.json({ campaign: updated });
});

app.post('/api/admin/ad-campaigns/:id/publish', requireSellerAuth, async (req, res) => {
  const idx = store.adCampaigns.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Ad campaign not found.' });
    return;
  }
  const campaign = store.adCampaigns[idx];
  if (!req.body?.ownerApproved) {
    res.status(400).json({ error: 'Explicit Owner approval is required before publishing a paid campaign to Meta.' });
    return;
  }
  if (campaign.sourceType === 'offer' && campaign.offerId) {
    const linkedOffer = store.offers.find((o) => o.id === campaign.offerId);
    if (linkedOffer && (!linkedOffer.active || Date.parse(linkedOffer.endsAt) < Date.now())) {
      res.status(400).json({ error: 'Cannot publish an advertisement for an expired or inactive offer.' });
      return;
    }
  }
  const { token, adAccountId, pageId } = activeMetaCredentials();
  if (!token || !adAccountId || !pageId) {
    campaign.status = 'ready_for_meta';
    campaign.ownerApproved = true;
    campaign.ownerApprovedAt = new Date().toISOString();
    campaign.lastError =
      'Meta Marketing API is not connected yet (requires access token, Ad Account ID, and Facebook Page ID). Draft saved as ready_for_meta — no campaign was sent or charged.';
    campaign.updatedAt = new Date().toISOString();
    persistStore();
    res.json({ campaign, published: false, message: campaign.lastError });
    return;
  }
  try {
    const normalizedId = adAccountId.startsWith('act_') ? adAccountId : `act_${adAccountId}`;
    const metaObjMap: Record<AdObjective, string> = {
      SALES: 'OUTCOME_SALES',
      TRAFFIC: 'OUTCOME_TRAFFIC',
      AWARENESS: 'OUTCOME_AWARENESS',
      LEADS: 'OUTCOME_LEADS',
    };

    // Step 1: Create Campaign (always PAUSED for spend safety)
    const campRes = await fetch(
      `https://graph.facebook.com/${META_API_VERSION}/${encodeURIComponent(normalizedId)}/campaigns`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: campaign.name,
          objective: metaObjMap[campaign.objective],
          status: 'PAUSED',
          special_ad_categories: [],
          access_token: token,
        }),
      },
    );
    const campJson = (await campRes.json()) as { id?: string; error?: { message?: string } };
    if (!campRes.ok || !campJson.id) {
      campaign.status = 'failed';
      campaign.lastError = campJson.error?.message || `Meta Campaign HTTP ${campRes.status}`;
      campaign.updatedAt = new Date().toISOString();
      persistStore();
      res.status(502).json({ error: campaign.lastError, campaign });
      return;
    }

    campaign.metaCampaignId = campJson.id;
    campaign.ownerApproved = true;
    campaign.ownerApprovedAt = new Date().toISOString();

    // Step 2: Create Ad Set (PAUSED) with BD targeting + budget in minor units
    const budgetMinor = Math.max(100, Math.round((campaign.budgetType === 'lifetime' ? campaign.totalBudgetBDT || campaign.dailyBudgetBDT * 7 : campaign.dailyBudgetBDT) * 100));
    const optGoal = campaign.objective === 'AWARENESS' ? 'REACH' : campaign.objective === 'TRAFFIC' ? 'LINK_CLICKS' : 'OFFSITE_CONVERSIONS';
    const adSetPayload: Record<string, unknown> = {
      name: `${campaign.name} — Ad Set`,
      campaign_id: campJson.id,
      billing_event: 'IMPRESSIONS',
      optimization_goal: optGoal,
      bid_strategy: 'LOWEST_COST_WITHOUT_CAP',
      targeting: {
        geo_locations: { countries: ['BD'] },
        age_min: campaign.ageMin,
        age_max: campaign.ageMax,
      },
      status: 'PAUSED',
      access_token: token,
    };
    if (campaign.budgetType === 'lifetime') {
      adSetPayload.lifetime_budget = budgetMinor;
      if (campaign.endDate) adSetPayload.end_time = new Date(campaign.endDate).toISOString();
    } else {
      adSetPayload.daily_budget = budgetMinor;
    }
    const adSetRes = await fetch(
      `https://graph.facebook.com/${META_API_VERSION}/${encodeURIComponent(normalizedId)}/adsets`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(adSetPayload),
      },
    );
    const adSetJson = (await adSetRes.json()) as { id?: string; error?: { message?: string } };
    if (adSetRes.ok && adSetJson.id) {
      campaign.metaAdSetId = adSetJson.id;
    } else {
      campaign.status = 'paused';
      campaign.lastError = `Campaign created (${campJson.id}), but Ad Set needs review: ${adSetJson.error?.message || `HTTP ${adSetRes.status}`}`;
      campaign.updatedAt = new Date().toISOString();
      logAudit('AD_CAMPAIGN_PARTIAL_META', campaign.id, campaign.lastError);
      persistStore();
      res.json({ campaign, published: true, message: campaign.lastError });
      return;
    }

    // Step 3: Create Ad Creative
    const linkData: Record<string, unknown> = {
      link: /^https?:\/\//i.test(campaign.destinationUrl)
        ? campaign.destinationUrl
        : `${getMetaBaseUrl()}/${campaign.destinationUrl.replace(/^\/+/, '')}`,
      message: campaign.primaryText,
      name: campaign.headline,
      description: campaign.description,
      call_to_action: { type: campaign.ctaType },
    };
    if (campaign.mediaUrl && /^https?:\/\//i.test(campaign.mediaUrl) && campaign.mediaKind !== 'video') {
      linkData.picture = campaign.mediaUrl;
    }
    const crRes = await fetch(
      `https://graph.facebook.com/${META_API_VERSION}/${encodeURIComponent(normalizedId)}/adcreatives`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `${campaign.name} — Creative`,
          object_story_spec: {
            page_id: pageId,
            link_data: linkData,
          },
          access_token: token,
        }),
      },
    );
    const crJson = (await crRes.json()) as { id?: string; error?: { message?: string } };
    if (crRes.ok && crJson.id) {
      campaign.metaCreativeId = crJson.id;
      // Step 4: Create Ad (PAUSED)
      const adRes = await fetch(
        `https://graph.facebook.com/${META_API_VERSION}/${encodeURIComponent(normalizedId)}/ads`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: `${campaign.name} — Ad`,
            adset_id: adSetJson.id,
            creative: { creative_id: crJson.id },
            status: 'PAUSED',
            access_token: token,
          }),
        },
      );
      const adJson = (await adRes.json()) as { id?: string; error?: { message?: string } };
      if (adRes.ok && adJson.id) {
        campaign.metaAdId = adJson.id;
        campaign.lastError = undefined;
      } else {
        campaign.lastError = `Campaign & Ad Set created; Ad step needs review: ${adJson.error?.message || `HTTP ${adRes.status}`}`;
      }
    } else {
      campaign.lastError = `Campaign & Ad Set created; Creative step needs review: ${crJson.error?.message || `HTTP ${crRes.status}`}`;
    }

    campaign.status = 'paused';
    campaign.updatedAt = new Date().toISOString();
    logAudit(
      'AD_CAMPAIGN_PUBLISHED_META',
      campaign.id,
      `Created Meta campaign ${campJson.id} (AdSet: ${campaign.metaAdSetId || '—'}, Ad: ${campaign.metaAdId || '—'}) in PAUSED review mode.`,
    );
    persistStore();
    res.json({
      campaign,
      published: true,
      message: campaign.lastError || `Full campaign created on Meta (${campJson.id}) in PAUSED status for safe final review.`,
    });
  } catch (err) {
    campaign.status = 'failed';
    campaign.lastError = err instanceof Error ? err.message : 'Meta publish error.';
    persistStore();
    res.status(502).json({ error: campaign.lastError, campaign });
  }
});

app.post('/api/admin/ad-campaigns/:id/status', requireSellerAuth, async (req, res) => {
  const campaign = store.adCampaigns.find((c) => c.id === req.params.id);
  if (!campaign) {
    res.status(404).json({ error: 'Ad campaign not found.' });
    return;
  }
  const action = String(req.body?.action || '');
  if (!['pause', 'resume', 'stop'].includes(action)) {
    res.status(400).json({ error: 'Action must be pause, resume, or stop.' });
    return;
  }
  if (action === 'resume' && !req.body?.ownerConfirmed) {
    res.status(400).json({ error: 'Explicit Owner confirmation is required to resume spending on Meta.' });
    return;
  }
  const { token } = activeMetaCredentials();
  const metaStatus = action === 'resume' ? 'ACTIVE' : action === 'pause' ? 'PAUSED' : 'ARCHIVED';
  let updatedOnMeta = false;

  if (campaign.metaCampaignId && token) {
    try {
      const r = await fetch(
        `https://graph.facebook.com/${META_API_VERSION}/${encodeURIComponent(campaign.metaCampaignId)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: metaStatus, access_token: token }),
        },
      );
      const j = (await r.json()) as { success?: boolean; error?: { message?: string } };
      if (!r.ok || j.error) {
        res.status(502).json({ error: j.error?.message || `Meta status update HTTP ${r.status}` });
        return;
      }
      updatedOnMeta = true;
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Meta API error.' });
      return;
    }
  }

  campaign.status = action === 'resume' ? (updatedOnMeta ? 'published' : 'ready_for_meta') : action === 'pause' ? 'paused' : 'stopped';
  campaign.updatedAt = new Date().toISOString();
  logAudit(`AD_CAMPAIGN_${action.toUpperCase()}`, campaign.id, `Campaign "${campaign.name}" set to ${campaign.status} (onMeta=${updatedOnMeta}).`);
  persistStore();
  res.json({
    campaign,
    updatedOnMeta,
    message: updatedOnMeta
      ? `Meta campaign updated to ${metaStatus}.`
      : `Local campaign status updated to ${campaign.status}. Connect Meta to apply live.`,
  });
});

app.delete('/api/admin/ad-campaigns/:id', requireSellerAuth, (req, res) => {
  store.adCampaigns = store.adCampaigns.filter((c) => c.id !== req.params.id);
  logAudit('AD_CAMPAIGN_DELETED', req.params.id, `Deleted ad campaign ${req.params.id}.`);
  persistStore();
  res.json({ deleted: true });
});

// --- Organic Social Content Planner CRUD & Real FB/IG Publishing ---
app.post('/api/admin/social-posts', requireSellerAuth, (req, res) => {
  const title = sanitizeText(req.body?.title, 120);
  if (title.length < 2) {
    res.status(400).json({ error: 'Post title is required.' });
    return;
  }
  const platformsRaw = Array.isArray(req.body?.platforms)
    ? req.body.platforms.filter((p: unknown) => p === 'facebook' || p === 'instagram')
    : [];
  const post: SocialPost = {
    id: `socp-${crypto.randomBytes(4).toString('hex')}`,
    platform: ['facebook', 'instagram', 'tiktok', 'youtube', 'whatsapp'].includes(req.body?.platform)
      ? req.body.platform
      : platformsRaw[0] || 'facebook',
    platforms: platformsRaw.length > 0 ? (platformsRaw as ('facebook' | 'instagram')[]) : undefined,
    sourceType: ['product', 'offer', 'custom'].includes(req.body?.sourceType) ? req.body.sourceType : 'custom',
    productIds: Array.isArray(req.body?.productIds)
      ? req.body.productIds.filter((x: unknown) => typeof x === 'string').slice(0, 10)
      : undefined,
    offerId: sanitizeText(req.body?.offerId, 80) || undefined,
    title,
    caption: sanitizeMultiline(req.body?.caption, 2000),
    hashtags: sanitizeText(req.body?.hashtags, 400),
    destinationUrl:
      req.body?.destinationUrl && isSafeDestination(req.body.destinationUrl)
        ? String(req.body.destinationUrl).trim()
        : undefined,
    storyLinkStickerUrl:
      req.body?.storyLinkStickerUrl && isSafeDestination(req.body.storyLinkStickerUrl)
        ? String(req.body.storyLinkStickerUrl).trim()
        : undefined,
    mediaUrl: isSafeMediaPath(req.body?.mediaUrl) ? String(req.body.mediaUrl).trim() : undefined,
    mediaKind: req.body?.mediaKind === 'video' ? 'video' : 'image',
    format: ['post', 'reel', 'story', 'short'].includes(req.body?.format) ? req.body.format : 'post',
    scheduledFor:
      req.body?.scheduledFor && Number.isFinite(Date.parse(req.body.scheduledFor))
        ? new Date(req.body.scheduledFor).toISOString()
        : undefined,
    status: ['draft', 'scheduled', 'ready_manual', 'published', 'failed'].includes(req.body?.status)
      ? req.body.status
      : 'draft',
    createdAt: new Date().toISOString(),
  };
  store.socialPosts.unshift(post);
  logAudit('SOCIAL_POST_CREATED', post.id, `Prepared ${post.platform} ${post.format}: "${post.title}".`);
  persistStore();
  res.status(201).json({ post });
});

app.put('/api/admin/social-posts/:id', requireSellerAuth, (req, res) => {
  const idx = store.socialPosts.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Social post not found.' });
    return;
  }
  const cur = store.socialPosts[idx];
  const updated: SocialPost = {
    ...cur,
    platform: ['facebook', 'instagram', 'tiktok', 'youtube', 'whatsapp'].includes(req.body?.platform)
      ? req.body.platform
      : cur.platform,
    platforms: Array.isArray(req.body?.platforms)
      ? (req.body.platforms.filter((p: unknown) => p === 'facebook' || p === 'instagram') as ('facebook' | 'instagram')[])
      : cur.platforms,
    sourceType: ['product', 'offer', 'custom'].includes(req.body?.sourceType) ? req.body.sourceType : cur.sourceType,
    productIds: Array.isArray(req.body?.productIds)
      ? req.body.productIds.filter((x: unknown) => typeof x === 'string').slice(0, 10)
      : cur.productIds,
    offerId: req.body?.offerId !== undefined ? sanitizeText(req.body.offerId, 80) || undefined : cur.offerId,
    title: req.body?.title ? sanitizeText(req.body.title, 120) : cur.title,
    caption: req.body?.caption !== undefined ? sanitizeMultiline(req.body.caption, 2000) : cur.caption,
    hashtags: req.body?.hashtags !== undefined ? sanitizeText(req.body.hashtags, 400) : cur.hashtags,
    destinationUrl:
      req.body?.destinationUrl !== undefined
        ? isSafeDestination(req.body.destinationUrl)
          ? String(req.body.destinationUrl).trim()
          : undefined
        : cur.destinationUrl,
    storyLinkStickerUrl:
      req.body?.storyLinkStickerUrl !== undefined
        ? isSafeDestination(req.body.storyLinkStickerUrl)
          ? String(req.body.storyLinkStickerUrl).trim()
          : undefined
        : cur.storyLinkStickerUrl,
    mediaUrl:
      req.body?.mediaUrl !== undefined
        ? isSafeMediaPath(req.body.mediaUrl)
          ? String(req.body.mediaUrl).trim()
          : undefined
        : cur.mediaUrl,
    mediaKind: req.body?.mediaKind === 'video' ? 'video' : cur.mediaKind || 'image',
    format: ['post', 'reel', 'story', 'short'].includes(req.body?.format) ? req.body.format : cur.format,
    status: ['draft', 'scheduled', 'ready_manual', 'published', 'failed'].includes(req.body?.status)
      ? req.body.status
      : cur.status,
    scheduledFor:
      req.body?.scheduledFor !== undefined
        ? req.body.scheduledFor && Number.isFinite(Date.parse(req.body.scheduledFor))
          ? new Date(req.body.scheduledFor).toISOString()
          : undefined
        : cur.scheduledFor,
  };
  store.socialPosts[idx] = updated;
  persistStore();
  res.json({ post: updated });
});

app.post('/api/admin/social-posts/:id/publish', requireSellerAuth, async (req, res) => {
  const post = store.socialPosts.find((p) => p.id === req.params.id);
  if (!post) {
    res.status(404).json({ error: 'Social post not found.' });
    return;
  }
  const targets: string[] =
    post.platforms && post.platforms.length > 0 ? post.platforms : [post.platform];
  const { pageToken, pageId, igAccountId } = activeMetaCredentials();
  const message = `${post.caption}${post.hashtags ? `\n\n${post.hashtags}` : ''}`.trim();
  const absoluteMediaUrl = post.mediaUrl
    ? /^https?:\/\//i.test(post.mediaUrl)
      ? post.mediaUrl
      : `${getMetaBaseUrl()}${post.mediaUrl.startsWith('/') ? post.mediaUrl : `/${post.mediaUrl}`}`
    : '';
  const results: SocialPostPublishResult[] = [];
  const now = new Date().toISOString();

  for (const platform of targets) {
    if (platform === 'facebook') {
      if (!pageToken || !pageId) {
        results.push({
          platform: 'facebook',
          status: 'manual_required',
          error: 'Facebook Page not connected via Meta OAuth. Connect your Page in Social Connections to publish automatically.',
          at: now,
        });
        continue;
      }
      try {
        let fbUrl = `https://graph.facebook.com/${META_API_VERSION}/${encodeURIComponent(pageId)}/feed`;
        const body: Record<string, unknown> = { message, access_token: pageToken };
        if (absoluteMediaUrl && post.mediaKind === 'video') {
          fbUrl = `https://graph.facebook.com/${META_API_VERSION}/${encodeURIComponent(pageId)}/videos`;
          body.file_url = absoluteMediaUrl;
          body.description = message;
        } else if (absoluteMediaUrl) {
          fbUrl = `https://graph.facebook.com/${META_API_VERSION}/${encodeURIComponent(pageId)}/photos`;
          body.url = absoluteMediaUrl;
          body.caption = message;
        } else if (post.destinationUrl && /^https?:\/\//i.test(post.destinationUrl)) {
          body.link = post.destinationUrl;
        }
        const r = await fetch(fbUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const j = (await r.json()) as { id?: string; post_id?: string; error?: { message?: string } };
        if (!r.ok || (!j.id && !j.post_id)) {
          results.push({
            platform: 'facebook',
            status: 'failed',
            error: j.error?.message || `Facebook Graph HTTP ${r.status}`,
            at: now,
          });
        } else {
          results.push({
            platform: 'facebook',
            status: 'published',
            externalPostId: j.post_id || j.id,
            at: now,
          });
        }
      } catch (err) {
        results.push({
          platform: 'facebook',
          status: 'failed',
          error: err instanceof Error ? err.message : 'Facebook publish error.',
          at: now,
        });
      }
    } else if (platform === 'instagram') {
      if (!pageToken || !igAccountId) {
        results.push({
          platform: 'instagram',
          status: 'manual_required',
          error: 'Instagram Professional account not connected. Connect an IG account linked to your FB Page.',
          at: now,
        });
        continue;
      }
      if (!absoluteMediaUrl) {
        results.push({
          platform: 'instagram',
          status: 'failed',
          error: 'Instagram publishing requires an image or video URL (text-only posts are not supported by Instagram API).',
          at: now,
        });
        continue;
      }
      try {
        const containerPayload: Record<string, unknown> = {
          caption: message,
          access_token: pageToken,
        };
        if (post.mediaKind === 'video' || post.format === 'reel') {
          containerPayload.media_type = 'REELS';
          containerPayload.video_url = absoluteMediaUrl;
        } else {
          containerPayload.image_url = absoluteMediaUrl;
        }
        const cRes = await fetch(
          `https://graph.facebook.com/${META_API_VERSION}/${encodeURIComponent(igAccountId)}/media`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(containerPayload),
          },
        );
        const cJson = (await cRes.json()) as { id?: string; error?: { message?: string } };
        if (!cRes.ok || !cJson.id) {
          results.push({
            platform: 'instagram',
            status: 'failed',
            error: cJson.error?.message || `IG container HTTP ${cRes.status}`,
            at: now,
          });
          continue;
        }
        const pubRes = await fetch(
          `https://graph.facebook.com/${META_API_VERSION}/${encodeURIComponent(igAccountId)}/media_publish`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ creation_id: cJson.id, access_token: pageToken }),
          },
        );
        const pubJson = (await pubRes.json()) as { id?: string; error?: { message?: string } };
        if (!pubRes.ok || !pubJson.id) {
          results.push({
            platform: 'instagram',
            status: 'failed',
            error: pubJson.error?.message || `IG publish HTTP ${pubRes.status}`,
            at: now,
          });
        } else {
          results.push({
            platform: 'instagram',
            status: 'published',
            externalPostId: pubJson.id,
            at: now,
          });
        }
      } catch (err) {
        results.push({
          platform: 'instagram',
          status: 'failed',
          error: err instanceof Error ? err.message : 'Instagram publish error.',
          at: now,
        });
      }
    } else {
      results.push({
        platform,
        status: 'manual_required',
        error: `Direct API publishing for ${platform} is not connected. Copy caption & publish manually.`,
        at: now,
      });
    }
  }

  const anyPublished = results.some((r) => r.status === 'published');
  const anyFailed = results.some((r) => r.status === 'failed');
  const firstId = results.find((r) => r.externalPostId)?.externalPostId;
  post.publishResults = results;
  post.externalPostId = firstId || post.externalPostId;
  post.status = anyPublished ? 'published' : anyFailed ? 'failed' : 'ready_manual';
  post.lastError = results.find((r) => r.error)?.error;
  logAudit('SOCIAL_POST_PUBLISH_ATTEMPT', post.id, `Publish result for "${post.title}": ${post.status}`);
  persistStore();
  res.json({
    post,
    published: anyPublished,
    message: anyPublished
      ? `Published to ${results.filter((r) => r.status === 'published').map((r) => r.platform).join(', ')}.`
      : post.lastError || 'Connect Meta accounts to publish automatically.',
  });
});

app.delete('/api/admin/social-posts/:id', requireSellerAuth, (req, res) => {
  store.socialPosts = store.socialPosts.filter((p) => p.id !== req.params.id);
  logAudit('SOCIAL_POST_DELETED', req.params.id, `Deleted social post ${req.params.id}.`);
  persistStore();
  res.json({ deleted: true });
});

// --- Order Cancel / Refund & Optional Stock Restock ---
app.post('/api/admin/orders/:id/cancel', requireSellerAuth, (req, res) => {
  const order = store.orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  const alreadyCancelled = order.status === 'Cancelled';
  const reason = sanitizeText(req.body?.reason, 240) || 'Cancelled by seller.';
  const restock = req.body?.restock !== false && !alreadyCancelled && order.type === 'retail';
  const refundAmountBDT =
    Number(req.body?.refundAmountBDT) > 0
      ? Math.min(order.finalTotalBDT, Math.round(Number(req.body.refundAmountBDT)))
      : undefined;

  if (restock) {
    for (const line of order.items) {
      const prod = store.products.find((p) => p.id === line.productId);
      if (prod) prod.stock += line.quantity;
      if (line.giftBox && line.giftBoxId) {
        const box = store.giftBoxes.find((g) => g.id === line.giftBoxId);
        if (box) box.stock += line.quantity;
      }
    }
  }

  order.status = 'Cancelled';
  order.cancellationReason = reason;
  if (refundAmountBDT !== undefined) {
    order.refundAmountBDT = refundAmountBDT;
    order.paymentStatus = 'refunded';
  }
  order.trackingNote = `Cancelled: ${reason}${restock ? ' (Inventory restocked)' : ''}`;
  order.notificationsSent = [
    ...(order.notificationsSent || []),
    { at: new Date().toISOString(), channel: 'system', message: order.trackingNote },
  ];
  logAudit('ORDER_CANCELLED', order.orderNumber, order.trackingNote);
  persistStore();
  res.json({ order });
});

// --- Sanitized Database JSON Backup (never exports hashes, salts, or tokens!) ---
app.get('/api/admin/security/backup', requireSellerAuth, (_req, res) => {
  logAudit('BACKUP_EXPORTED', 'database', 'Seller exported sanitized JSON store backup.');
  persistStore();
  res.json({
    exportedAt: new Date().toISOString(),
    brand: store.settings.brandName,
    products: store.products,
    categories: store.categories,
    filterAttributes: store.filterAttributes,
    giftBoxes: store.giftBoxes,
    offers: store.offers,
    heroSlides: store.heroSlides,
    homepageSections: store.homepageSections,
    campaigns: store.campaigns,
    infoPages: store.infoPages,
    blogPosts: store.blogPosts,
    adCampaigns: store.adCampaigns,
    socialPosts: store.socialPosts,
    customDesigns: store.customDesigns,
    fabrics: store.fabrics,
    reviews: store.reviews,
    orders: store.orders,
    customers: store.customers.map(publicCustomer),
    settings: publicSettings(),
  });
});

app.use('/api/admin', requireSellerAuth, (_req, res) => {
  res.status(404).json({ error: 'Admin endpoint not found.' });
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Global error handler — returns clean JSON errors without HTML stack traces
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const e = err as { type?: string; status?: number; statusCode?: number; message?: string };
  if (e?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Invalid JSON request payload.' });
    return;
  }
  if (e?.type === 'entity.too.large') {
    res.status(413).json({ error: 'Request payload is too large.' });
    return;
  }
  console.error('Unhandled server error:', e?.message || err);
  const status = typeof e?.status === 'number' && e.status >= 400 && e.status < 600 ? e.status : 500;
  res.status(status).json({
    error: status === 500 ? 'An unexpected server error occurred.' : e?.message || 'Request failed.',
  });
});

async function start() {
  const httpServer = http.createServer(app);
  if (IS_PRODUCTION) {
    if (!HAS_SESSION_SECRET_ENV) {
      console.warn(
        '[TURSA WARNING] SESSION_SECRET is missing or shorter than 16 chars; sessions will reset on restart.',
      );
    }
    if (!HAS_META_ENC_KEY_ENV || (process.env.META_TOKEN_ENCRYPTION_KEY || '').length < 16) {
      console.warn(
        '[TURSA WARNING] META_TOKEN_ENCRYPTION_KEY is missing or shorter than 16 chars; set a permanent key in production.',
      );
    }
    if (!ENV_ADMIN_PASSCODE && !(store.adminPasscodeHash && store.adminPasscodeSalt)) {
      console.warn(
        '[TURSA WARNING] No ADMIN_PASSCODE configured. Set ADMIN_PASSCODE in host environment variables to sign into /admin.',
      );
    }
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { maxAge: '1h' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(
      `TURSA SPORTS server listening on http://localhost:${PORT} (${IS_PRODUCTION ? 'production' : 'development'})`,
    );
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
