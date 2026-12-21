import type {
  AdCampaign,
  AnalyticsSummary,
  AuditLogEntry,
  BlogPost,
  Campaign,
  Category,
  CustomDesign,
  CustomerAccountPublic,
  EditionType,
  FabricOption,
  FilterAttribute,
  GiftBoxDesign,
  HeroSlide,
  HomepageSection,
  InfoPage,
  MetaCampaignInsightRow,
  MetaConnectionStatus,
  MetaInsightsMetrics,
  Offer,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
  PublicStorePayload,
  Review,
  ReviewStatus,
  ServerQuote,
  SiteSettings,
  SizeType,
  SleeveType,
  SocialPost,
} from '../types.ts';

let memoryAdminToken: string | null = null;
let memoryCustomerToken: string | null = null;

export function setAdminToken(token: string | null) {
  memoryAdminToken = token;
}

export function getAdminToken(): string | null {
  return memoryAdminToken;
}

export function setCustomerToken(token: string | null) {
  memoryCustomerToken = token;
}

export function getCustomerToken(): string | null {
  return memoryCustomerToken;
}

async function request<T>(
  url: string,
  options: RequestInit = {},
  authMode: 'none' | 'admin' | 'customer' = 'none',
): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (authMode === 'admin' && memoryAdminToken) {
    headers['Authorization'] = `Bearer ${memoryAdminToken}`;
  } else if (authMode === 'customer' && memoryCustomerToken) {
    headers['Authorization'] = `Bearer ${memoryCustomerToken}`;
  }

  const res = await fetch(url, { ...options, headers });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof data?.error === 'string'
        ? data.error
        : `Request failed (${res.status})`,
    );
  }
  return data as T;
}

export interface QuoteItemInput {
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

export interface AdminOverviewPayload {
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
  metaStatus: MetaConnectionStatus;
  customDesigns: CustomDesign[];
  fabrics: FabricOption[];
  reviews: Review[];
  orders: OrderRecord[];
  customers: CustomerAccountPublic[];
  auditLogs: AuditLogEntry[];
  analytics: AnalyticsSummary;
  settings: SiteSettings;
}

export const api = {
  getStore: () => request<PublicStorePayload>('/api/store'),

  calculateQuote: (payload: {
    items: QuoteItemInput[];
    deliveryZone: 'inside_dhaka' | 'outside_dhaka';
    offerId?: string | null;
    triviaAnswer?: string;
    predictionInput?: string;
    ewuStudentId?: string;
  }) =>
    request<ServerQuote>('/api/orders/quote', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  submitRetailOrder: (payload: {
    customerName: string;
    phone: string;
    email?: string;
    deliveryZone: 'inside_dhaka' | 'outside_dhaka';
    address: string;
    items: QuoteItemInput[];
    offerId?: string | null;
    triviaAnswer?: string;
    predictionInput?: string;
    ewuStudentId?: string;
    paymentMethod?: PaymentMethod;
    campaignSlug?: string;
  }) =>
    request<{ order: OrderRecord; googleFormUrl: string; whatsappUrl: string; eventId?: string }>(
      '/api/orders',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      memoryCustomerToken ? 'customer' : 'none',
    ),

  submitCustomOrder: (payload: {
    customerName: string;
    phone: string;
    deliveryZone: 'inside_dhaka' | 'outside_dhaka';
    address: string;
    fabricId: string;
    designId?: string;
    quantity: number;
    referenceImageUrl?: string;
    customRequirements: string;
    deliveryDate?: string;
  }) =>
    request<{ order: OrderRecord; googleFormUrl: string; whatsappUrl: string }>(
      '/api/orders/custom',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      memoryCustomerToken ? 'customer' : 'none',
    ),

  submitWholesaleOrder: (payload: {
    customerName: string;
    phone: string;
    deliveryZone: 'inside_dhaka' | 'outside_dhaka';
    address: string;
    deliveryDate: string;
    productId: string;
    quantity: number;
    additionalRequirements: string;
  }) =>
    request<{ order: OrderRecord; googleFormUrl: string; whatsappUrl: string }>(
      '/api/orders/wholesale',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      memoryCustomerToken ? 'customer' : 'none',
    ),

  trackOrder: (orderNumber: string, phone: string) =>
    request<{
      order: Pick<
        OrderRecord,
        | 'orderNumber'
        | 'type'
        | 'status'
        | 'trackingNote'
        | 'paymentMethod'
        | 'paymentStatus'
        | 'deliveryZone'
        | 'itemsSummary'
        | 'quantityTotal'
        | 'subtotalBDT'
        | 'discountBDT'
        | 'giftBoxTotalBDT'
        | 'deliveryChargeBDT'
        | 'finalTotalBDT'
        | 'offerTitle'
        | 'createdAt'
      >;
    }>(
      `/api/orders/track?orderNumber=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone)}`,
    ),

  registerCustomer: (payload: {
    name: string;
    phone: string;
    email?: string;
    password: string;
    defaultAddress?: string;
  }) =>
    request<{ token: string; customer: CustomerAccountPublic }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  loginCustomer: (payload: { identifier: string; password: string }) =>
    request<{ token: string; customer: CustomerAccountPublic }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getCustomerProfile: () =>
    request<{
      customer: CustomerAccountPublic;
      orders: Array<{
        orderNumber: string;
        type: OrderRecord['type'];
        status: OrderStatus;
        trackingNote?: string;
        itemsSummary: string;
        finalTotalBDT: number;
        createdAt: string;
      }>;
    }>('/api/auth/me', {}, 'customer'),

  submitReview: (payload: {
    productId?: string;
    scope: 'product' | 'custom' | 'wholesale' | 'store';
    customerName: string;
    location: string;
    rating: number;
    comment: string;
    customerPhotoUrl?: string;
  }) =>
    request<{ review: Review; message: string }>('/api/reviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  trackAnalyticsEvent: (payload: {
    type: 'product_view' | 'add_to_cart' | 'begin_checkout' | 'campaign_view' | 'campaign_click' | 'search';
    label: string;
    productId?: string;
    campaignId?: string;
    valueBDT?: number;
    eventId?: string;
  }) =>
    request<void>('/api/analytics/event', {
      method: 'POST',
      body: JSON.stringify(payload),
    }).catch(() => undefined),

  uploadImage: async (file: File, admin = false): Promise<{ url: string; kind?: 'image' | 'video' }> => {
    const formData = new FormData();
    formData.append('media', file);
    const endpoint = admin ? '/api/admin/upload' : '/api/upload/reference';
    return request<{ url: string; kind?: 'image' | 'video' }>(
      endpoint,
      { method: 'POST', body: formData },
      admin ? 'admin' : 'none',
    );
  },

  // --- Admin Auth & Dashboard ---
  getAdminStatus: () =>
    request<{
      configured: boolean;
      envManaged: boolean;
      firebaseAllowlistCount: number;
      metaCapiConfigured: boolean;
      onlineGatewayConfigured: boolean;
      webhookConfigured: boolean;
    }>('/api/admin/auth/status'),

  claimAdminPasscode: (passcode: string) =>
    request<{ token: string; mode: string }>('/api/admin/auth/claim', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  loginAdminPasscode: (passcode: string) =>
    request<{ token: string; mode: string }>('/api/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  changeAdminPasscode: (currentPasscode: string, newPasscode: string) =>
    request<{ updated: boolean }>(
      '/api/admin/auth/change-passcode',
      { method: 'POST', body: JSON.stringify({ currentPasscode, newPasscode }) },
      'admin',
    ),

  logoutAdmin: () => {
    setAdminToken(null);
  },

  getAdminOverview: () => request<AdminOverviewPayload>('/api/admin/overview', {}, 'admin'),

  // Products
  saveProduct: (product: Partial<Product> & { id?: string }) =>
    request<{ product: Product }>(
      product.id ? `/api/admin/products/${encodeURIComponent(product.id)}` : '/api/admin/products',
      {
        method: product.id ? 'PUT' : 'POST',
        body: JSON.stringify(product),
      },
      'admin',
    ),

  duplicateProduct: (id: string) =>
    request<{ product: Product }>(
      `/api/admin/products/${encodeURIComponent(id)}/duplicate`,
      { method: 'POST' },
      'admin',
    ),

  deleteProduct: (id: string) =>
    request<{ deleted: boolean }>(
      `/api/admin/products/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      'admin',
    ),

  // Categories
  saveCategory: (category: Partial<Category> & { id?: string }) =>
    request<{ category: Category }>(
      category.id
        ? `/api/admin/categories/${encodeURIComponent(category.id)}`
        : '/api/admin/categories',
      {
        method: category.id ? 'PUT' : 'POST',
        body: JSON.stringify(category),
      },
      'admin',
    ),

  deleteCategory: (id: string) =>
    request<{ deleted: boolean }>(
      `/api/admin/categories/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      'admin',
    ),

  // Filter Attributes (seller-defined dynamic filters)
  saveFilterAttribute: (attribute: Partial<FilterAttribute> & { id?: string }) =>
    request<{ attribute: FilterAttribute }>(
      attribute.id
        ? `/api/admin/filter-attributes/${encodeURIComponent(attribute.id)}`
        : '/api/admin/filter-attributes',
      {
        method: attribute.id ? 'PUT' : 'POST',
        body: JSON.stringify(attribute),
      },
      'admin',
    ),

  deleteFilterAttribute: (id: string) =>
    request<{ deleted: boolean }>(
      `/api/admin/filter-attributes/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      'admin',
    ),

  // Hero Slides
  saveHeroSlide: (slide: Partial<HeroSlide> & { id?: string }) =>
    request<{ slide: HeroSlide }>(
      slide.id
        ? `/api/admin/hero-slides/${encodeURIComponent(slide.id)}`
        : '/api/admin/hero-slides',
      {
        method: slide.id ? 'PUT' : 'POST',
        body: JSON.stringify(slide),
      },
      'admin',
    ),

  deleteHeroSlide: (id: string) =>
    request<{ deleted: boolean }>(
      `/api/admin/hero-slides/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      'admin',
    ),

  // Homepage Sections
  saveHomepageSections: (sections: HomepageSection[]) =>
    request<{ homepageSections: HomepageSection[] }>(
      '/api/admin/homepage-sections',
      { method: 'PUT', body: JSON.stringify({ sections }) },
      'admin',
    ),

  // Offers
  saveOffer: (offer: Partial<Offer> & { id?: string }) =>
    request<{ offer: Offer }>(
      offer.id ? `/api/admin/offers/${encodeURIComponent(offer.id)}` : '/api/admin/offers',
      {
        method: offer.id ? 'PUT' : 'POST',
        body: JSON.stringify(offer),
      },
      'admin',
    ),

  deleteOffer: (id: string) =>
    request<{ deleted: boolean }>(
      `/api/admin/offers/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      'admin',
    ),

  // Campaigns
  saveCampaign: (campaign: Partial<Campaign> & { id?: string }) =>
    request<{ campaign: Campaign }>(
      campaign.id
        ? `/api/admin/campaigns/${encodeURIComponent(campaign.id)}`
        : '/api/admin/campaigns',
      {
        method: campaign.id ? 'PUT' : 'POST',
        body: JSON.stringify(campaign),
      },
      'admin',
    ),

  deleteCampaign: (id: string) =>
    request<{ deleted: boolean }>(
      `/api/admin/campaigns/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      'admin',
    ),

  // Info Pages
  saveInfoPage: (page: Partial<InfoPage> & { id?: string }) =>
    request<{ page: InfoPage }>(
      page.id
        ? `/api/admin/info-pages/${encodeURIComponent(page.id)}`
        : '/api/admin/info-pages',
      {
        method: page.id ? 'PUT' : 'POST',
        body: JSON.stringify(page),
      },
      'admin',
    ),

  deleteInfoPage: (id: string) =>
    request<{ deleted: boolean }>(
      `/api/admin/info-pages/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      'admin',
    ),

  // Custom Designs
  saveCustomDesign: (design: Partial<CustomDesign> & { id?: string }) =>
    request<{ design: CustomDesign }>(
      design.id
        ? `/api/admin/custom-designs/${encodeURIComponent(design.id)}`
        : '/api/admin/custom-designs',
      {
        method: design.id ? 'PUT' : 'POST',
        body: JSON.stringify(design),
      },
      'admin',
    ),

  deleteCustomDesign: (id: string) =>
    request<{ deleted: boolean }>(
      `/api/admin/custom-designs/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      'admin',
    ),

  // Reviews
  createReviewAdmin: (review: Partial<Review>) =>
    request<{ review: Review }>(
      '/api/admin/reviews',
      { method: 'POST', body: JSON.stringify(review) },
      'admin',
    ),

  updateReviewApproval: (
    id: string,
    payload: boolean | { approved?: boolean; status?: ReviewStatus; featured?: boolean; comment?: string; customerPhotoUrl?: string; screenshotUrl?: string },
  ) =>
    request<{ review: Review }>(
      `/api/admin/reviews/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(typeof payload === 'boolean' ? { approved: payload } : payload),
      },
      'admin',
    ),

  deleteReview: (id: string) =>
    request<{ deleted: boolean }>(
      `/api/admin/reviews/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      'admin',
    ),

  // Orders
  updateOrderStatus: (
    id: string,
    payload: OrderStatus | { status?: OrderStatus; trackingNote?: string; paymentStatus?: PaymentStatus },
  ) =>
    request<{ order: OrderRecord }>(
      `/api/admin/orders/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(typeof payload === 'string' ? { status: payload } : payload),
      },
      'admin',
    ),

  // Gift Boxes
  saveGiftBox: (giftBox: Partial<GiftBoxDesign> & { id?: string }) =>
    request<{ giftBox: GiftBoxDesign }>(
      giftBox.id
        ? `/api/admin/gift-boxes/${encodeURIComponent(giftBox.id)}`
        : '/api/admin/gift-boxes',
      { method: giftBox.id ? 'PUT' : 'POST', body: JSON.stringify(giftBox) },
      'admin',
    ),

  deleteGiftBox: (id: string) =>
    request<{ deleted: boolean }>(
      `/api/admin/gift-boxes/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      'admin',
    ),

  // Blog Posts
  saveBlogPost: (post: Partial<BlogPost> & { id?: string }) =>
    request<{ post: BlogPost }>(
      post.id ? `/api/admin/blog-posts/${encodeURIComponent(post.id)}` : '/api/admin/blog-posts',
      { method: post.id ? 'PUT' : 'POST', body: JSON.stringify(post) },
      'admin',
    ),

  deleteBlogPost: (id: string) =>
    request<{ deleted: boolean }>(
      `/api/admin/blog-posts/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      'admin',
    ),

  // Meta Advertising, OAuth, Catalog Sync, CAPI Test & Real Insights
  getMetaStatus: () => request<MetaConnectionStatus>('/api/admin/meta/status', {}, 'admin'),

  getMetaOAuthStartUrl: () =>
    request<{ authUrl: string; redirectUri: string }>('/api/admin/meta/oauth/start', {}, 'admin'),

  validateMetaConnection: () =>
    request<{ valid: boolean; status: MetaConnectionStatus; message: string }>(
      '/api/admin/meta/validate',
      { method: 'POST' },
      'admin',
    ),

  selectMetaAssets: (payload: {
    businessId?: string | null;
    adAccountId?: string | null;
    pageId?: string | null;
    instagramAccountId?: string | null;
    catalogId?: string | null;
    pixelId?: string | null;
  }) =>
    request<{ status: MetaConnectionStatus }>(
      '/api/admin/meta/accounts/select',
      { method: 'POST', body: JSON.stringify(payload) },
      'admin',
    ),

  disconnectMeta: () =>
    request<{ disconnected: boolean; revokedOnMeta: boolean }>(
      '/api/admin/meta/disconnect',
      { method: 'POST' },
      'admin',
    ),

  syncMetaCatalog: () =>
    request<{
      synced: boolean;
      mode: 'meta_batch' | 'feed_ready' | 'failed';
      message: string;
      catalogSync: MetaConnectionStatus['catalogSync'];
    }>('/api/admin/meta/catalog/sync', { method: 'POST' }, 'admin'),

  sendMetaCapiTest: (testEventCode?: string) =>
    request<{ sent: boolean; message: string; eventsReceived?: number; eventId?: string }>(
      '/api/admin/meta/capi/test',
      { method: 'POST', body: JSON.stringify({ testEventCode }) },
      'admin',
    ),

  getMetaInsights: (datePreset: 'last_7d' | 'last_14d' | 'last_30d' | 'last_90d' | 'maximum' = 'last_30d') =>
    request<{
      available: boolean;
      datePreset: string;
      account: MetaInsightsMetrics | null;
      campaigns: MetaCampaignInsightRow[];
      error?: string;
    }>(`/api/admin/meta/insights?datePreset=${encodeURIComponent(datePreset)}`, {}, 'admin'),

  getMetaReachEstimate: (payload: {
    regions: string[];
    ageMin: number;
    ageMax: number;
    objective: AdCampaign['objective'];
  }) =>
    request<{
      available: boolean;
      lowerBound?: number;
      upperBound?: number;
      estimateReady?: boolean;
      reason?: string;
    }>('/api/admin/meta/reach-estimate', { method: 'POST', body: JSON.stringify(payload) }, 'admin'),

  saveAdCampaign: (campaign: Partial<AdCampaign> & { id?: string }) =>
    request<{ campaign: AdCampaign }>(
      campaign.id
        ? `/api/admin/ad-campaigns/${encodeURIComponent(campaign.id)}`
        : '/api/admin/ad-campaigns',
      { method: campaign.id ? 'PUT' : 'POST', body: JSON.stringify(campaign) },
      'admin',
    ),

  publishAdCampaign: (id: string, ownerApproved: boolean) =>
    request<{ campaign: AdCampaign; published: boolean; message: string }>(
      `/api/admin/ad-campaigns/${encodeURIComponent(id)}/publish`,
      { method: 'POST', body: JSON.stringify({ ownerApproved }) },
      'admin',
    ),

  updateAdCampaignStatus: (id: string, action: 'pause' | 'resume' | 'stop', ownerConfirmed = false) =>
    request<{ campaign: AdCampaign; updatedOnMeta: boolean; message: string }>(
      `/api/admin/ad-campaigns/${encodeURIComponent(id)}/status`,
      { method: 'POST', body: JSON.stringify({ action, ownerConfirmed }) },
      'admin',
    ),

  deleteAdCampaign: (id: string) =>
    request<{ deleted: boolean }>(
      `/api/admin/ad-campaigns/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      'admin',
    ),

  // Organic Social Content Planner & Publishing
  saveSocialPost: (post: Partial<SocialPost> & { id?: string }) =>
    request<{ post: SocialPost }>(
      post.id
        ? `/api/admin/social-posts/${encodeURIComponent(post.id)}`
        : '/api/admin/social-posts',
      { method: post.id ? 'PUT' : 'POST', body: JSON.stringify(post) },
      'admin',
    ),

  publishSocialPost: (id: string) =>
    request<{ post: SocialPost; published: boolean; message: string }>(
      `/api/admin/social-posts/${encodeURIComponent(id)}/publish`,
      { method: 'POST' },
      'admin',
    ),

  deleteSocialPost: (id: string) =>
    request<{ deleted: boolean }>(
      `/api/admin/social-posts/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      'admin',
    ),

  // Order Cancellation & Refund Restock
  cancelOrder: (id: string, payload: { reason: string; restock: boolean; refundAmountBDT?: number }) =>
    request<{ order: OrderRecord }>(
      `/api/admin/orders/${encodeURIComponent(id)}/cancel`,
      { method: 'POST', body: JSON.stringify(payload) },
      'admin',
    ),

  // Database Backup Download (JSON)
  downloadBackup: () => request<Record<string, unknown>>('/api/admin/security/backup', {}, 'admin'),

  // Settings
  saveSettings: (settings: Partial<SiteSettings>) =>
    request<{ settings: SiteSettings }>(
      '/api/admin/settings',
      { method: 'PUT', body: JSON.stringify(settings) },
      'admin',
    ),
};
