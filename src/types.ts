export type SleeveType = 'Half Sleeve' | 'Full Sleeve';
export type EditionType = 'Player Edition' | 'BD Premium';
export type SizeType = 'S' | 'M' | 'L' | 'XL' | 'XXL';
export type ProductCategory =
  | 'Club'
  | 'National Team'
  | 'Retro'
  | 'Special Edition';
export type KitType = 'Home' | 'Away' | 'Third' | 'Fourth' | 'Retro';
export type TeamKind = 'club' | 'national';

export interface FilterAttribute {
  id: string;
  key: string;
  label: string;
  values: string[];
  active: boolean;
  order: number;
}

export type RouteView =
  | 'home'
  | 'shop'
  | 'product'
  | 'offers'
  | 'custom'
  | 'wholesale'
  | 'history'
  | 'page'
  | 'campaign'
  | 'track'
  | 'account'
  | 'blog'
  | 'gifts'
  | 'reviews'
  | 'location'
  | 'admin';

export interface SvgKitVisual {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  pattern: 'stripes' | 'sash' | 'halves' | 'solid' | 'hoops' | 'chevron';
  collarStyle: 'crew' | 'polo' | 'vneck';
  crestLabel: string;
  year?: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  imageUrl?: string;
  parentId?: string | null;
  legacyProductCategory?: ProductCategory;
  targetRoute?: RouteView;
  order: number;
  active: boolean;
  seoTitle?: string;
  seoDescription?: string;
}

export interface GiftBoxDesign {
  id: string;
  name: string;
  description: string;
  priceBDT: number;
  stock: number;
  imageUrl?: string;
  images?: string[];
  packagingType?: string;
  boxSize?: string;
  assignedProductIds?: string[];
  assignedCategoryIds?: string[];
  active: boolean;
  order: number;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  coverImageUrl?: string;
  author: string;
  keywords?: string;
  seoTitle?: string;
  seoDescription?: string;
  featured?: boolean;
  published: boolean;
  publishedAt: string;
  updatedAt: string;
}

export type AdObjective = 'SALES' | 'TRAFFIC' | 'AWARENESS' | 'LEADS';

export interface AdCampaign {
  id: string;
  name: string;
  objective: AdObjective;
  sourceType: 'product' | 'offer' | 'custom';
  sourceId?: string;
  productIds?: string[];
  offerId?: string;
  adFormat?: 'single_image' | 'video' | 'carousel';
  headline: string;
  primaryText: string;
  description: string;
  ctaType: 'SHOP_NOW' | 'LEARN_MORE' | 'ORDER_NOW' | 'SEND_MESSAGE';
  destinationUrl: string;
  mediaUrl?: string;
  mediaKind?: 'image' | 'video';
  targetingRegions: string[];
  ageMin: number;
  ageMax: number;
  placements: string[];
  budgetType?: 'daily' | 'lifetime';
  dailyBudgetBDT: number;
  totalBudgetBDT?: number;
  startDate?: string;
  endDate?: string;
  ownerApproved?: boolean;
  ownerApprovedAt?: string;
  status: 'draft' | 'ready_for_meta' | 'published' | 'paused' | 'stopped' | 'failed';
  metaCampaignId?: string;
  metaAdSetId?: string;
  metaCreativeId?: string;
  metaAdId?: string;
  lastError?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MetaAssetOption {
  id: string;
  name: string;
  extra?: string;
  instagramAccountId?: string;
  instagramUsername?: string;
  currency?: string;
  countryCode?: string;
  status?: string;
}

export interface MetaCatalogSyncStatus {
  catalogId: string | null;
  feedCsvUrl: string;
  feedJsonUrl: string;
  lastSyncedAt?: string;
  lastMode?: 'meta_batch' | 'feed_ready' | 'failed';
  totalProducts: number;
  inStockCount: number;
  outOfStockCount: number;
  pendingChanges: boolean;
  lastUpdatedCount: number;
  lastDeletedCount: number;
  lastError?: string;
}

export interface MetaInsightsMetrics {
  spend: number;
  impressions: number;
  reach: number;
  clicks: number;
  linkClicks: number;
  ctr: number;
  cpc: number;
  cpm: number;
  addToCart: number;
  initiateCheckout: number;
  purchases: number;
  revenue: number;
  roas: number;
  currency: string;
  datePreset: string;
}

export interface MetaCampaignInsightRow extends MetaInsightsMetrics {
  campaignId: string;
  campaignName: string;
  status?: string;
}

export interface MetaConnectionStatus {
  appConfigured: boolean;
  oauthConnected: boolean;
  tokenSource: 'env' | 'oauth' | 'none';
  tokenEncryptedAtRest: boolean;
  tokenExpiresAt?: string | null;
  connectedAt?: string | null;
  lastValidatedAt?: string | null;
  businessId: string | null;
  businessName: string | null;
  adAccountId: string | null;
  adAccountName: string | null;
  adAccountCurrency: string | null;
  businessCountryCode: string | null;
  websiteDestinationOnly: boolean;
  pageId: string | null;
  pageName: string | null;
  instagramAccountId: string | null;
  instagramUsername: string | null;
  catalogId: string | null;
  catalogName: string | null;
  pixelId: string | null;
  grantedPermissions: string[];
  missingPermissions: string[];
  availablePages: MetaAssetOption[];
  availableAdAccounts: MetaAssetOption[];
  availableBusinesses: MetaAssetOption[];
  availableCatalogs: MetaAssetOption[];
  availablePixels: MetaAssetOption[];
  apiVersion: string;
  missingEnvKeys: string[];
  validationError?: string;
  callbackUrl?: string;
  capiConfigured: boolean;
  catalogSync: MetaCatalogSyncStatus;
  insights?: MetaInsightsMetrics | null;
  campaignInsights?: MetaCampaignInsightRow[];
  insightsError?: string;
}

export interface SocialPostPublishResult {
  platform: string;
  status: 'published' | 'failed' | 'manual_required';
  externalPostId?: string;
  error?: string;
  at: string;
}

export interface SocialPost {
  id: string;
  platform: 'facebook' | 'instagram' | 'tiktok' | 'youtube' | 'whatsapp';
  platforms?: ('facebook' | 'instagram')[];
  sourceType?: 'product' | 'offer' | 'custom';
  productIds?: string[];
  offerId?: string;
  title: string;
  caption: string;
  hashtags: string;
  destinationUrl?: string;
  storyLinkStickerUrl?: string;
  mediaUrl?: string;
  mediaKind?: 'image' | 'video';
  format: 'post' | 'reel' | 'story' | 'short';
  scheduledFor?: string;
  status: 'draft' | 'scheduled' | 'ready_manual' | 'published' | 'failed';
  externalPostId?: string;
  publishResults?: SocialPostPublishResult[];
  lastError?: string;
  createdAt: string;
}

export interface Product {
  id: string;
  slug: string;
  sku?: string;
  name: string;
  clubOrNation: string;
  season: string;
  category: ProductCategory;
  categoryId?: string;
  subcategory?: string;
  kitType?: KitType;
  teamType?: TeamKind;
  customAttributes?: Record<string, string[]>;
  popularityScore?: number;
  badge?: 'New' | 'Bestseller' | 'Special Edition' | 'Archive' | 'Low Stock';
  basePriceBDT: number;
  compareAtPriceBDT?: number;
  wholesalePriceBDT: number;
  playerEditionSurchargeBDT: number;
  fullSleeveSurchargeBDT: number;
  stock: number;
  availableSizes: SizeType[];
  availableSleeves: SleeveType[];
  availableEditions: EditionType[];
  images: string[];
  videoUrl?: string;
  svgVisual?: SvgKitVisual;
  description: string;
  fabricNotes: string;
  isFeatured?: boolean;
  isBestSeller?: boolean;
  isLatest?: boolean;
  isNewArrival?: boolean;
  isSpecialEdition?: boolean;
  isHistoryItem?: boolean;
  historyEra?: string;
  historyStory?: string;
  productType?: 'jersey' | 'other';
  customOptionGroups?: { label: string; values: string[] }[];
  giftBoxEligible?: boolean;
  relatedProductIds?: string[];
  seoTitle?: string;
  seoDescription?: string;
  active: boolean;
  updatedAt: string;
}

export type OfferType =
  | 'goal_rush_60'
  | 'couple_goal_15'
  | 'all_kit_10'
  | 'guess_player'
  | 'barca_score'
  | 'ewu_student'
  | 'match_special'
  | 'custom_promo';

export type DiscountType = 'percent' | 'fixed';

export interface Offer {
  id: string;
  type: OfferType;
  title: string;
  subtitle: string;
  bannerUrl?: string;
  discountType?: DiscountType;
  discountPercent: number;
  flatDiscountBDT?: number;
  maxDiscountBDT?: number;
  minQty: number;
  minOrderValueBDT?: number;
  usageLimit?: number;
  priority?: number;
  targetProductIds?: string[];
  targetCategoryIds?: string[];
  stackable?: boolean;
  active: boolean;
  startsAt?: string;
  endsAt: string; // ISO date string
  countdownEnabled?: boolean;
  eligibility: string;
  badgeLabel: string;
  interactivePrompt?: string;
  expectedAnswer?: string; // strictly stripped on public API response
  matchFixture?: string;
  bonusGiftBox?: boolean;
  displayInHero?: boolean;
  seoTitle?: string;
  seoDescription?: string;
  notes?: string;
  viewsCount?: number;
  claimsCount?: number;
  revenueBDT?: number;
}

export interface HeroSlide {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  desktopImageUrl: string;
  mobileImageUrl?: string;
  videoUrl?: string;
  ctaLabel: string;
  ctaDestination: string; // e.g. #/shop, #/offers, #/campaign/summer-drop, https://...
  clickableBanner?: boolean;
  featuredLabel?: string;
  featuredPriceText?: string;
  enabled: boolean;
  order: number;
  scheduledStart?: string;
  scheduledEnd?: string;
  countdownEnd?: string;
  transitionEffect: 'fade' | 'slide' | 'zoom';
}

export type HomepageSectionType =
  | 'hero'
  | 'categories'
  | 'best_sellers'
  | 'latest_arrivals'
  | 'special_editions'
  | 'campaigns'
  | 'offers'
  | 'history'
  | 'custom_jersey'
  | 'wholesale'
  | 'social_feed'
  | 'reviews'
  | 'brand_story'
  | 'location'
  | 'custom_banner';

export interface HomepageSection {
  id: string;
  type: HomepageSectionType;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  enabled: boolean;
  order: number;
  bannerImageUrl?: string;
  ctaLabel?: string;
  ctaDestination?: string;
  bodyText?: string;
  maxItems?: number;
}

export interface Campaign {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  bannerUrl?: string;
  mobileBannerUrl?: string;
  productIds: string[];
  linkedOfferId?: string;
  startsAt?: string;
  endsAt?: string;
  active: boolean;
  featuredOnHome?: boolean;
  viewsCount: number;
  clicksCount: number;
  ordersCount: number;
  createdAt: string;
}

export interface InfoPage {
  id: string;
  slug: string;
  title: string;
  sectionGroup: 'company' | 'policy' | 'support' | 'custom';
  content: string;
  seoTitle?: string;
  seoDescription?: string;
  published: boolean;
  showInFooter: boolean;
  order: number;
  updatedAt: string;
}

export interface CustomDesign {
  id: string;
  title: string;
  teamType: string;
  imageUrl?: string;
  svgVisual?: SvgKitVisual;
  description: string;
  featured: boolean;
}

export interface FabricOption {
  id: string;
  name: string;
  gsm: string;
  pricePerPieceBDT: number;
  feel: string;
  bestFor: string;
}

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export interface Review {
  id: string;
  productId?: string;
  scope: 'product' | 'custom' | 'wholesale' | 'store';
  customerName: string;
  location: string;
  rating: number;
  comment: string;
  customerPhotoUrl?: string;
  screenshotUrl?: string;
  featured?: boolean;
  verifiedPurchase: boolean;
  createdAt: string;
  approved: boolean;
  status?: ReviewStatus;
}

export interface CartItem {
  key: string;
  productId: string;
  name: string;
  clubOrNation: string;
  season: string;
  image?: string;
  svgVisual?: SvgKitVisual;
  size: SizeType;
  sleeve: SleeveType;
  edition: EditionType;
  giftBox: boolean;
  giftBoxId?: string;
  giftBoxName?: string;
  giftBoxPricePreviewBDT?: number;
  giftRecipientName?: string;
  giftNote?: string;
  quantity: number;
  unitPricePreviewBDT: number;
}

export interface ServerQuoteLine {
  productId: string;
  name: string;
  size: SizeType;
  sleeve: SleeveType;
  edition: EditionType;
  giftBox: boolean;
  giftBoxId?: string;
  giftBoxName?: string;
  giftRecipientName?: string;
  giftNote?: string;
  quantity: number;
  unitPriceBDT: number;
  giftBoxFeeBDT: number;
  lineSubtotalBDT: number;
}

export interface ServerQuote {
  lines: ServerQuoteLine[];
  subtotalBDT: number;
  giftBoxTotalBDT: number;
  appliedOfferId: string | null;
  appliedOfferTitle: string | null;
  discountBDT: number;
  deliveryChargeBDT: number;
  finalTotalBDT: number;
  eligibleOfferIds: string[];
  notes: string[];
  googleFormUrl: string;
  whatsappUrl: string;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Printing'
  | 'Dispatched'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'cod' | 'online_pending';
export type PaymentStatus = 'unpaid' | 'pending_verification' | 'paid' | 'refunded';

export interface OrderNotificationEntry {
  at: string;
  channel: 'system' | 'whatsapp_ready' | 'sms_pending';
  message: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  type: 'retail' | 'custom' | 'wholesale';
  customerAccountId?: string;
  customerName: string;
  phone: string;
  email?: string;
  deliveryZone: 'inside_dhaka' | 'outside_dhaka';
  address: string;
  deliveryDate?: string;
  offerId?: string | null;
  offerTitle?: string | null;
  ewuStudentId?: string;
  predictionInput?: string;
  triviaAnswer?: string;
  itemsSummary: string;
  items: ServerQuoteLine[];
  quantityTotal: number;
  subtotalBDT: number;
  discountBDT: number;
  giftBoxTotalBDT: number;
  deliveryChargeBDT: number;
  finalTotalBDT: number;
  paymentMethod?: PaymentMethod;
  paymentStatus?: PaymentStatus;
  trackingNote?: string;
  cancellationReason?: string;
  refundAmountBDT?: number;
  notificationsSent?: OrderNotificationEntry[];
  fabricName?: string;
  referenceImageUrl?: string;
  customRequirements?: string;
  status: OrderStatus;
  createdAt: string;
}

export interface CustomerAccountPublic {
  id: string;
  name: string;
  phone: string;
  email?: string;
  defaultAddress?: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  at: string;
  actor: string;
  action: string;
  target: string;
  summary: string;
}

export interface AnalyticsSummary {
  totalEvents: number;
  productViews: number;
  addToCart: number;
  beginCheckout: number;
  purchases: number;
  campaignViews: number;
  campaignClicks: number;
  conversionRatePercent: number;
  topViewedProducts: { productId: string; name: string; views: number }[];
  recentEvents: { id: string; type: string; label: string; at: string }[];
  metaCapiConfigured: boolean;
  pixelIdConfigured: boolean;
  ga4Configured: boolean;
  gtmConfigured: boolean;
}

export interface NavLinkConfig {
  id: string;
  label: string;
  destination: string; // #/shop, #/offers, #/page/about, etc.
  enabled: boolean;
}

export interface TypographyViewportScale {
  heroSizeRem: number;
  sectionSizeRem: number;
  bodySizePx: number;
  headingWeight: 400 | 500 | 600 | 700;
  bodyWeight: 300 | 400 | 500 | 600;
  headingLineHeight: number;
  bodyLineHeight: number;
  headingLetterSpacingEm: number;
  bodyLetterSpacingEm: number;
}

export type EditorialHeadingFont =
  | 'Cormorant Garamond'
  | 'Playfair Display'
  | 'Libre Baskerville'
  | 'Barlow Condensed'
  | 'Plus Jakarta Sans'
  | 'Space Grotesk'
  | 'Oswald';

export type EditorialPromoFont =
  | 'Playfair Display'
  | 'Cormorant Garamond'
  | 'Libre Baskerville'
  | 'Montserrat'
  | 'Plus Jakarta Sans';

export type EditorialBodyFont =
  | 'Montserrat'
  | 'Plus Jakarta Sans'
  | 'Inter'
  | 'DM Sans'
  | 'System';

export type AltSerifFont =
  | 'Libre Baskerville'
  | 'Cormorant Garamond'
  | 'Playfair Display';

export interface TypographySettings {
  primaryHeadingFont: EditorialHeadingFont;
  promoHeadingFont: EditorialPromoFont;
  bodyFont: EditorialBodyFont;
  altSerifFont: AltSerifFont;
  headingColor: string;
  bodyColor: string;
  mutedColor: string;
  editorialUppercaseEyebrows: boolean;
  desktop: TypographyViewportScale;
  mobile: TypographyViewportScale;
  updatedAt?: string;
}

export interface ButtonColorConfig {
  bg: string;
  text: string;
  border: string;
  hoverBg: string;
  hoverText: string;
  activeBg: string;
  disabledBg: string;
  radiusPx: number;
}

export type ButtonColorKey =
  | 'shopNow'
  | 'buyNow'
  | 'orderNow'
  | 'addToCart'
  | 'whatsapp'
  | 'contact'
  | 'offerClaim'
  | 'login'
  | 'save'
  | 'edit'
  | 'delete'
  | 'publish'
  | 'update'
  | 'submit'
  | 'dashboardAction';

export type GradientDirection = '135deg' | '90deg' | '180deg' | '45deg' | '160deg';
export type ShadowIntensity = 'none' | 'subtle' | 'medium' | 'strong';
export type HoverAnimation = 'none' | 'lift' | 'glow';
export type ButtonWidthMode = 'auto' | 'full' | 'compact';

export interface ButtonStyleConfig {
  useGradient: boolean;
  gradientStart: string;
  gradientMid: string;
  gradientEnd: string;
  gradientDirection: GradientDirection;
  bg: string;
  text: string;
  border: string;
  hoverGradientStart: string;
  hoverGradientEnd: string;
  hoverBg: string;
  hoverText: string;
  activeBg: string;
  disabledBg: string;
  focusColor: string;
  radiusPx: number;
  heightPx: number;
  widthMode: ButtonWidthMode;
  fontSizePx: number;
  fontWeight: 500 | 600 | 700;
  letterSpacingPx: number;
  uppercase: boolean;
  shadowIntensity: ShadowIntensity;
  hoverAnimation: HoverAnimation;
  transitionMs: number;
}

export interface ActionButtonSystemSettings {
  globalPrimary: ButtonStyleConfig;
  applyGlobalToAllPrimary: boolean;
  overrides: Partial<Record<ButtonColorKey, Partial<ButtonStyleConfig>>>;
  updatedAt?: string;
}

export interface GlobalColorTokens {
  primaryBrand: string;
  secondaryBrand: string;
  accent: string;
  mainBg: string;
  secondaryBg: string;
  cardBg: string;
  navBg: string;
  footerBg: string;
  mainText: string;
  secondaryText: string;
  headingText: string;
  border: string;
}

export interface SectionColorTokens {
  heroBg: string;
  heroText: string;
  navBg: string;
  navText: string;
  promoBannerBg: string;
  promoBannerText: string;
  offerSectionBg: string;
  offerSectionText: string;
  countdownBg: string;
  countdownText: string;
  categoriesBg: string;
  jerseyCardsBg: string;
  otherProductsBg: string;
  giftBoxBg: string;
  customJerseyBg: string;
  wholesaleBg: string;
  reviewsBg: string;
  aboutBg: string;
  trustBg: string;
  contactBg: string;
  footerBg: string;
  footerText: string;
}

export interface ProductOfferColorTokens {
  productName: string;
  productDesc: string;
  originalPrice: string;
  discountedPrice: string;
  discountBadgeBg: string;
  discountBadgeText: string;
  newArrivalBadgeBg: string;
  newArrivalBadgeText: string;
  outOfStockBadgeBg: string;
  outOfStockBadgeText: string;
  variantSelectorBg: string;
  variantSelectorBorder: string;
  sizeButtonBg: string;
  sizeButtonActiveBg: string;
  sizeButtonActiveText: string;
  giftBoxCardBg: string;
  offerCardBg: string;
  countdownBg: string;
  countdownText: string;
}

export interface FormColorTokens {
  inputBg: string;
  inputText: string;
  placeholder: string;
  border: string;
  focusBorder: string;
  dropdownBg: string;
  dropdownText: string;
  checkboxAccent: string;
  modalBg: string;
  successBg: string;
  successText: string;
  errorBg: string;
  errorText: string;
}

export interface DashboardColorTokens {
  sidebarBg: string;
  sidebarText: string;
  activeMenuBg: string;
  activeMenuText: string;
  headerBg: string;
  cardBg: string;
  statsCardBg: string;
  tableHeaderBg: string;
  tableBg: string;
  actionButtonBg: string;
  actionButtonText: string;
  statusBadgeBg: string;
  statusBadgeText: string;
}

export interface ExtendedThemeColors {
  presetId?: string;
  global: GlobalColorTokens;
  buttons: Record<ButtonColorKey, ButtonColorConfig>;
  sections: SectionColorTokens;
  productOffer: ProductOfferColorTokens;
  forms: FormColorTokens;
  dashboard: DashboardColorTokens;
}

export interface ThemeConfig {
  bgColor: string;
  surfaceColor: string;
  elevatedColor: string;
  accentColor: string;
  accentHoverColor: string;
  textColor: string;
  mutedTextColor: string;
  displayFont: EditorialHeadingFont;
  bodyFont: EditorialBodyFont;
  headingScale: 'compact' | 'normal' | 'bold';
  bodySize: 'sm' | 'md' | 'lg';
  borderRadius: 'sharp' | 'rounded' | 'soft';
  buttonStyle: 'solid' | 'outline' | 'elevated';
  sectionSpacing: 'compact' | 'normal' | 'spacious';
  cardLayout: 'standard' | 'minimal' | 'bordered';
  typography?: TypographySettings;
  palette?: ExtendedThemeColors;
  actionButtons?: ActionButtonSystemSettings;
}

export interface WhatsAppConfig {
  enabled: boolean;
  number: string;
  welcomeMessage: string;
  productMessageTemplate: string;
  buttonLabel: string;
  buttonColor: string;
  phoneEnabled: boolean;
  phoneNumber: string;
}

export interface MapConfig {
  storeName: string;
  fullAddress: string;
  mapsUrl: string;
  embedUrl: string;
  phone: string;
  openingHours: string;
  holidays: string;
  landmark: string;
  photos: string[];
}

export interface SocialEmbedItem {
  id: string;
  platform: 'instagram' | 'tiktok' | 'youtube' | 'facebook';
  title: string;
  url: string;
  embedUrl?: string;
  thumbnailUrl?: string;
  enabled: boolean;
}

export interface SocialConfig {
  facebookUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  youtubeUrl: string;
  whatsappBusinessUrl: string;
  enableShareButtons: boolean;
  embeds: SocialEmbedItem[];
}

export interface TrackingConfig {
  metaPixelId: string;
  ga4MeasurementId: string;
  gtmContainerId: string;
  enableServerCapi: boolean;
  serverCapiConfigured?: boolean; // read-only flag from server env
}

export interface PaymentDeliveryConfig {
  codEnabled: boolean;
  codNote: string;
  onlinePaymentEnabled: boolean;
  onlinePaymentLabel: string;
  onlinePaymentInstructions: string;
  onlineGatewayConfigured?: boolean; // read-only flag from server env
  insideDhakaLabel: string;
  outsideDhakaLabel: string;
  estimatedDhakaDays: string;
  estimatedOutsideDays: string;
  freeDeliveryThresholdBDT: number;
}

export interface SeoConfig {
  siteTitle: string;
  metaDescription: string;
  ogImageUrl: string;
  keywords: string;
  canonicalNote: string;
}

export interface SlideshowConfig {
  autoPlay: boolean;
  intervalMs: number;
  showIndicators: boolean;
  showArrows: boolean;
  showActiveOffersInHero?: boolean;
}

export interface SiteSettings {
  brandName: string;
  slogan: string;
  announcementText: string;
  announcementActive: boolean;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaText: string;
  whatsappNumber: string;
  googleFormBaseUrl: string;
  googleFormEntries: {
    orderNumber: string;
    customerName: string;
    phone: string;
    itemsSummary: string;
    variants: string;
    giftBox: string;
    offerApplied: string;
    finalTotal: string;
    address: string;
  };
  giftBoxFeeBDT: number;
  insideDhakaDeliveryBDT: number;
  outsideDhakaDeliveryBDT: number;
  wholesaleInsideDhakaFeeBDT: number;
  wholesaleOutsideDhakaFeeBDT: number;
  shopName: string;
  shopAddress: string;
  shopHours: string;
  shopPhone: string;
  shopLandmark: string;
  storyHeadline: string;
  storyBody: string;
  minCustomOrderQty: number;
  minWholesaleOrderQty: number;
  instagramUrl: string;
  facebookUrl: string;
  // Upgraded CMS configurations
  maintenanceMode?: boolean;
  supportEmail?: string;
  currencyLabel?: string;
  footerTagline?: string;
  footerBottomNote?: string;
  headerNav: NavLinkConfig[];
  slideshow: SlideshowConfig;
  theme: ThemeConfig;
  typographyDraft?: TypographySettings | null;
  colorDraft?: ExtendedThemeColors | null;
  actionButtonsDraft?: ActionButtonSystemSettings | null;
  whatsappConfig: WhatsAppConfig;
  mapConfig: MapConfig;
  socialConfig: SocialConfig;
  trackingConfig: TrackingConfig;
  paymentDeliveryConfig: PaymentDeliveryConfig;
  seoConfig: SeoConfig;
  announcementLoyaltyLabel?: string;
  announcementLoyaltyDestination?: string;
  featureCards?: HomepageFeatureCard[];
}

export interface HomepageFeatureCard {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  destination: string;
  enabled: boolean;
  order: number;
}

export interface PublicStorePayload {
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
  customDesigns: CustomDesign[];
  fabrics: FabricOption[];
  reviews: Review[];
  settings: SiteSettings;
}
