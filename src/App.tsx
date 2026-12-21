import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_BLOG_POSTS,
  INITIAL_CAMPAIGNS,
  INITIAL_CATEGORIES,
  INITIAL_CUSTOM_DESIGNS,
  INITIAL_FABRICS,
  INITIAL_FILTER_ATTRIBUTES,
  INITIAL_GIFT_BOXES,
  INITIAL_HERO_SLIDES,
  INITIAL_HOMEPAGE_SECTIONS,
  INITIAL_INFO_PAGES,
  INITIAL_OFFERS,
  INITIAL_PRODUCTS,
  INITIAL_REVIEWS,
  INITIAL_SETTINGS,
} from './data/seed.ts';
import type {
  CartItem,
  EditionType,
  Product,
  PublicStorePayload,
  RouteView,
  SizeType,
  SleeveType,
} from './types.ts';
import { api } from './lib/api.ts';
import { testConnection } from './lib/firebase.ts';
import { isSafeHttpUrl, previewVariantUnitPrice } from './lib/pricing.ts';
import { applySeoMeta, applyThemeToDocument, type ThemeMode } from './lib/theme.ts';
import { initTrackingScripts, trackEvent } from './lib/tracking.ts';
import { Header } from './components/Header.tsx';
import { Footer } from './components/Footer.tsx';
import { HomeView } from './components/HomeView.tsx';
import { ShopView } from './components/ShopView.tsx';
import { ProductDetailView } from './components/ProductDetailView.tsx';
import { OffersView } from './components/OffersView.tsx';
import { CustomJerseyView } from './components/CustomJerseyView.tsx';
import { WholesaleView } from './components/WholesaleView.tsx';
import { HistoryView } from './components/HistoryView.tsx';
import { InfoPageView } from './components/InfoPageView.tsx';
import { CampaignView } from './components/CampaignView.tsx';
import { OrderTrackingView } from './components/OrderTrackingView.tsx';
import { BlogView } from './components/BlogView.tsx';
import {
  GiftBoxCollectionView,
  LocationView,
  ReviewsView,
} from './components/StoreCommunityViews.tsx';
import { FloatingContactButtons } from './components/FloatingContactButtons.tsx';
import { AdminDashboardView } from './components/AdminDashboardView.tsx';
import { OrderBagDrawer } from './components/OrderBagDrawer.tsx';
import { MobileBottomNav } from './components/MobileBottomNav.tsx';
import { MobileMoreDrawer } from './components/MobileMoreDrawer.tsx';

const BAG_STORAGE_KEY = 'tursa_sports_order_bag_v1';
const THEME_MODE_STORAGE_KEY = 'tursa_theme_mode_v1';

const SIMPLE_ROUTES: RouteView[] = [
  'shop',
  'offers',
  'custom',
  'wholesale',
  'history',
  'gifts',
  'reviews',
  'location',
  'blog',
  'admin',
  'track',
  'account',
];

export default function App() {
  const [route, setRoute] = useState<RouteView>('home');
  const [activeSlug, setActiveSlug] = useState<string>('');
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [bagOpen, setBagOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string>('');
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    try {
      return localStorage.getItem(THEME_MODE_STORAGE_KEY) === 'day' ? 'day' : 'night';
    } catch {
      return 'night';
    }
  });

  const handleToggleTheme = useCallback(() => {
    setThemeMode((prev) => {
      const next: ThemeMode = prev === 'night' ? 'day' : 'night';
      try {
        localStorage.setItem(THEME_MODE_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const [storeData, setStoreData] = useState<PublicStorePayload>({
    products: INITIAL_PRODUCTS,
    categories: INITIAL_CATEGORIES,
    filterAttributes: INITIAL_FILTER_ATTRIBUTES,
    giftBoxes: INITIAL_GIFT_BOXES,
    offers: INITIAL_OFFERS,
    heroSlides: INITIAL_HERO_SLIDES,
    homepageSections: INITIAL_HOMEPAGE_SECTIONS,
    campaigns: INITIAL_CAMPAIGNS,
    infoPages: INITIAL_INFO_PAGES,
    blogPosts: INITIAL_BLOG_POSTS,
    customDesigns: INITIAL_CUSTOM_DESIGNS,
    fabrics: INITIAL_FABRICS,
    reviews: INITIAL_REVIEWS,
    settings: INITIAL_SETTINGS,
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [bag, setBag] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(BAG_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(bag));
    } catch {
      // Ignore storage quota errors
    }
  }, [bag]);

  const fetchStore = useCallback(async () => {
    try {
      setLoadError('');
      const payload = await api.getStore();
      setStoreData(payload);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to reach store server.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStore();
    testConnection().catch(() => {});
  }, [fetchStore]);

  // Apply CMS design tokens & Night/Day theme mode dynamically whenever settings or mode update
  useEffect(() => {
    if (storeData.settings?.theme) {
      applyThemeToDocument(storeData.settings.theme, undefined, undefined, undefined, themeMode);
    }
  }, [storeData.settings?.theme, themeMode]);

  // Initialize optional third-party analytics pixels only once after live store loads
  useEffect(() => {
    if (!loading && storeData.settings?.trackingConfig) {
      initTrackingScripts(storeData.settings.trackingConfig);
    }
  }, [loading, storeData.settings?.trackingConfig]);

  // Client-side hash routing for back/forward & shareable CMS links
  useEffect(() => {
    const syncFromHash = () => {
      const rawHash = window.location.hash.replace(/^#\/?/, '').trim();
      if (!rawHash || rawHash === 'home') {
        setRoute('home');
        setActiveSlug('');
        return;
      }
      if (rawHash.startsWith('product/')) {
        setActiveSlug(decodeURIComponent(rawHash.slice(8)));
        setRoute('product');
        return;
      }
      if (rawHash.startsWith('page/')) {
        setActiveSlug(decodeURIComponent(rawHash.slice(5)));
        setRoute('page');
        return;
      }
      if (rawHash.startsWith('campaign/')) {
        setActiveSlug(decodeURIComponent(rawHash.slice(9)));
        setRoute('campaign');
        return;
      }
      if (rawHash.startsWith('blog/')) {
        setActiveSlug(decodeURIComponent(rawHash.slice(5)));
        setRoute('blog');
        return;
      }
      if (rawHash.startsWith('category/')) {
        setSelectedCategorySlug(decodeURIComponent(rawHash.slice(9)) || 'all');
        setRoute('shop');
        return;
      }
      if (SIMPLE_ROUTES.includes(rawHash as RouteView)) {
        setRoute(rawHash as RouteView);
        setActiveSlug('');
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 2400);
  };

  const navigate = useCallback((view: RouteView, slug?: string) => {
    if (view === 'product' && slug) {
      setActiveSlug(slug);
      setRoute('product');
      window.location.hash = `#/product/${encodeURIComponent(slug)}`;
    } else if (view === 'page' && slug) {
      setActiveSlug(slug);
      setRoute('page');
      window.location.hash = `#/page/${encodeURIComponent(slug)}`;
    } else if (view === 'campaign' && slug) {
      setActiveSlug(slug);
      setRoute('campaign');
      window.location.hash = `#/campaign/${encodeURIComponent(slug)}`;
    } else if (view === 'blog' && slug) {
      setActiveSlug(slug);
      setRoute('blog');
      window.location.hash = `#/blog/${encodeURIComponent(slug)}`;
    } else {
      if (view === 'shop' && !slug) {
        setSelectedCategorySlug('all');
      }
      setActiveSlug('');
      setRoute(view);
      window.location.hash = view === 'home' ? '#/' : `#/${view}`;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateDestination = useCallback(
    (destination: string) => {
      const dest = (destination || '').trim();
      if (!dest) return;
      if (dest.startsWith('#/')) {
        window.location.hash = dest;
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (dest.startsWith('/')) {
        window.location.hash = `#${dest}`;
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (isSafeHttpUrl(dest)) {
        const anchor = document.createElement('a');
        anchor.href = dest;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        return;
      }
      // Fallback: treat plain route words like "shop" or "offers" as internal views
      if (SIMPLE_ROUTES.includes(dest as RouteView) || dest === 'home') {
        navigate(dest as RouteView);
      }
    },
    [navigate],
  );

  const activeProduct = useMemo(
    () =>
      activeSlug
        ? storeData.products.find((p) => p.slug === activeSlug) || null
        : storeData.products[0] || null,
    [storeData.products, activeSlug],
  );

  const activeInfoPage = useMemo(
    () =>
      storeData.infoPages.find((p) => p.slug === activeSlug) ||
      storeData.infoPages.find((p) => p.published),
    [storeData.infoPages, activeSlug],
  );

  const activeCampaign = useMemo(
    () =>
      storeData.campaigns.find((c) => c.slug === activeSlug) ||
      storeData.campaigns[0],
    [storeData.campaigns, activeSlug],
  );

  // Sync dynamic SEO meta tags per route
  useEffect(() => {
    const seo = storeData.settings.seoConfig;
    const brand = storeData.settings.brandName || 'TURSA SPORTS';
    if (route === 'product' && activeProduct) {
      applySeoMeta(
        activeProduct.seoTitle || `${activeProduct.clubOrNation} ${activeProduct.name} | ${brand}`,
        activeProduct.seoDescription || activeProduct.description || seo.metaDescription,
        activeProduct.images[0] || seo.ogImageUrl,
      );
    } else if (route === 'page' && activeInfoPage) {
      applySeoMeta(
        activeInfoPage.seoTitle || `${activeInfoPage.title} | ${brand}`,
        activeInfoPage.seoDescription || seo.metaDescription,
        seo.ogImageUrl,
      );
    } else if (route === 'campaign' && activeCampaign) {
      applySeoMeta(
        `${activeCampaign.title} | ${brand}`,
        activeCampaign.subtitle || activeCampaign.description || seo.metaDescription,
        activeCampaign.bannerUrl || seo.ogImageUrl,
      );
    } else if (route === 'admin') {
      applySeoMeta(`Seller Dashboard | ${brand}`, 'Store management console.');
    } else {
      applySeoMeta(seo.siteTitle, seo.metaDescription, seo.ogImageUrl);
    }
  }, [route, activeProduct, activeInfoPage, activeCampaign, storeData.settings]);

  const addItemToBag = (payload: {
    product: Product;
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
  }) => {
    const {
      product,
      size,
      sleeve,
      edition,
      giftBox,
      giftBoxId,
      giftBoxName,
      giftBoxPricePreviewBDT,
      giftRecipientName,
      giftNote,
      quantity,
    } = payload;
    const key = `${product.id}__${size}__${sleeve}__${edition}__${giftBox ? giftBoxId || 'gift' : 'std'}`;
    setBag((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) =>
          i.key === key
            ? {
                ...i,
                quantity: Math.min(50, i.quantity + quantity),
                giftRecipientName: giftRecipientName ?? i.giftRecipientName,
                giftNote: giftNote ?? i.giftNote,
              }
            : i,
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          name: product.name,
          clubOrNation: product.clubOrNation,
          season: product.season,
          image: product.images[0],
          svgVisual: product.svgVisual,
          size,
          sleeve,
          edition,
          giftBox,
          giftBoxId: giftBox ? giftBoxId : undefined,
          giftBoxName: giftBox ? giftBoxName : undefined,
          giftBoxPricePreviewBDT: giftBox ? giftBoxPricePreviewBDT : undefined,
          giftRecipientName: giftBox ? giftRecipientName : undefined,
          giftNote: giftBox ? giftNote : undefined,
          quantity,
          unitPricePreviewBDT: previewVariantUnitPrice(product, sleeve, edition),
        },
      ];
    });
    trackEvent({
      type: 'add_to_cart',
      label: `${product.clubOrNation} ${product.name}`,
      productId: product.id,
      valueBDT: previewVariantUnitPrice(product, sleeve, edition) * quantity,
    });
    showToast(`Added ${product.clubOrNation} (${size}) to order bag`);
  };

  const handleQuickAdd = (product: Product, size: SizeType) => {
    addItemToBag({
      product,
      size,
      sleeve: product.availableSleeves.includes('Half Sleeve')
        ? 'Half Sleeve'
        : product.availableSleeves[0] || 'Half Sleeve',
      edition: product.availableEditions.includes('BD Premium')
        ? 'BD Premium'
        : product.availableEditions[0] || 'BD Premium',
      giftBox: false,
      quantity: 1,
    });
    setBagOpen(true);
  };

  const handleSelectOffer = (offerId: string) => {
    setSelectedOfferId(offerId);
    if (bag.length > 0) {
      setBagOpen(true);
    } else {
      navigate('shop');
      showToast('Offer selected — add any jersey to apply it at checkout');
    }
  };

  const bagCount = useMemo(
    () => bag.reduce((sum, item) => sum + item.quantity, 0),
    [bag],
  );

  return (
    <div
      className="flex min-h-screen flex-col"
      style={{
        backgroundColor: 'var(--tursa-bg, #0A0B0A)',
        color: 'var(--tursa-text, #F6F2E9)',
      }}
    >
      <Header
        route={route}
        settings={storeData.settings}
        bagCount={bagCount}
        searchQuery={searchQuery}
        themeMode={themeMode}
        onToggleTheme={handleToggleTheme}
        onSearchChange={setSearchQuery}
        onNavigate={navigate}
        onNavigateDestination={navigateDestination}
        onOpenBag={() => setBagOpen(true)}
        onOpenMore={() => setMoreOpen(true)}
      />

      {loadError && (
        <div className="border-b border-red-500/30 bg-red-950/40 px-4 py-2 text-center text-xs text-red-200">
          Live server sync interrupted ({loadError}). Showing cached catalog.
        </div>
      )}

      <main className="flex-1">
        {loading ? (
          <div className="mx-auto max-w-[1400px] space-y-6 px-4 py-12 sm:px-6 lg:px-10">
            <div className="skeleton-shimmer h-[460px] w-full rounded-lg" />
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="skeleton-shimmer h-80 rounded-lg" />
              ))}
            </div>
          </div>
        ) : route === 'home' ? (
          <HomeView
            products={storeData.products}
            categories={storeData.categories}
            filterAttributes={storeData.filterAttributes}
            offers={storeData.offers}
            heroSlides={storeData.heroSlides}
            settings={storeData.settings}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onNavigate={navigate}
            onNavigateDestination={navigateDestination}
            onQuickAdd={handleQuickAdd}
            onSelectOfferAndShop={handleSelectOffer}
          />
        ) : route === 'shop' ? (
          <ShopView
            key={selectedCategorySlug}
            products={storeData.products}
            categories={storeData.categories}
            filterAttributes={storeData.filterAttributes}
            searchQuery={searchQuery}
            initialCategorySlug={selectedCategorySlug}
            cardLayout={storeData.settings.theme?.cardLayout}
            onSearchChange={setSearchQuery}
            onOpenProduct={(slug) => navigate('product', slug)}
            onQuickAdd={handleQuickAdd}
          />
        ) : route === 'product' && activeProduct ? (
          <ProductDetailView
            product={activeProduct}
            allProducts={storeData.products}
            giftBoxes={storeData.giftBoxes || []}
            offers={storeData.offers || []}
            reviews={storeData.reviews}
            settings={storeData.settings}
            onBack={() => navigate('shop')}
            onOpenProduct={(slug) => navigate('product', slug)}
            onAddToBag={(payload) => {
              addItemToBag(payload);
            }}
            onBuyNow={(payload) => {
              addItemToBag(payload);
              setBagOpen(true);
            }}
            onQuickAdd={handleQuickAdd}
          />
        ) : route === 'product' && !activeProduct ? (
          <div className="mx-auto max-w-xl px-4 py-24 text-center space-y-4">
            <h1 className="font-display text-3xl text-[#FAF8F3]">Product Not Found</h1>
            <p className="text-sm text-[#9C9890]">
              This item may have been removed or is currently unavailable.
            </p>
            <button
              type="button"
              data-tursa-btn="shopNow"
              onClick={() => navigate('shop')}
              className="inline-flex h-11 items-center justify-center rounded-sm tursa-accent-bg px-6 text-xs font-semibold uppercase tracking-[0.16em]"
            >
              Browse All Products
            </button>
          </div>
        ) : route === 'offers' ? (
          <OffersView offers={storeData.offers} onClaimOffer={handleSelectOffer} />
        ) : route === 'custom' ? (
          <CustomJerseyView
            designs={storeData.customDesigns}
            fabrics={storeData.fabrics}
            reviews={storeData.reviews}
            settings={storeData.settings}
          />
        ) : route === 'wholesale' ? (
          <WholesaleView
            products={storeData.products}
            reviews={storeData.reviews}
            settings={storeData.settings}
          />
        ) : route === 'history' ? (
          <HistoryView
            products={storeData.products}
            onOpenProduct={(slug) => navigate('product', slug)}
          />
        ) : route === 'gifts' ? (
          <GiftBoxCollectionView
            giftBoxes={storeData.giftBoxes || []}
            products={storeData.products}
            settings={storeData.settings}
            onOpenProduct={(slug) => navigate('product', slug)}
            onQuickAdd={handleQuickAdd}
            onShopAll={() => navigate('shop')}
          />
        ) : route === 'reviews' ? (
          <ReviewsView
            reviews={storeData.reviews}
            onRefresh={fetchStore}
          />
        ) : route === 'location' ? (
          <LocationView settings={storeData.settings} />
        ) : route === 'page' && activeInfoPage ? (
          <InfoPageView
            page={activeInfoPage}
            allPages={storeData.infoPages}
            settings={storeData.settings}
            onBack={() => navigate('home')}
            onOpenPage={(slug) => navigate('page', slug)}
          />
        ) : route === 'campaign' && activeCampaign ? (
          <CampaignView
            campaign={activeCampaign}
            products={storeData.products}
            offers={storeData.offers}
            onBack={() => navigate('home')}
            onOpenProduct={(slug) => navigate('product', slug)}
            onQuickAdd={handleQuickAdd}
            onClaimOffer={handleSelectOffer}
          />
        ) : route === 'blog' ? (
          <BlogView
            posts={storeData.blogPosts || []}
            activeSlug={activeSlug || undefined}
            settings={storeData.settings}
            onOpenPost={(slug) => navigate('blog', slug)}
            onBackToIndex={() => navigate('blog')}
            onShopNow={() => navigate('shop')}
          />
        ) : route === 'track' ? (
          <OrderTrackingView key="track" initialTab="track" />
        ) : route === 'account' ? (
          <OrderTrackingView key="account" initialTab="account" />
        ) : route === 'admin' ? (
          <AdminDashboardView
            onStoreChanged={fetchStore}
            onExitAdmin={() => navigate('home')}
          />
        ) : null}
      </main>

      <Footer
        settings={storeData.settings}
        infoPages={storeData.infoPages}
        onNavigate={navigate}
      />

      {route !== 'admin' && !bagOpen && !moreOpen && (
        <FloatingContactButtons
          settings={storeData.settings}
          elevatedMode={route === 'product' ? 'product' : 'default'}
        />
      )}

      {route !== 'admin' && route !== 'product' && !bagOpen && !moreOpen && (
        <MobileBottomNav
          route={route}
          bagCount={bagCount}
          moreOpen={moreOpen}
          onNavigate={navigate}
          onOpenBag={() => setBagOpen(true)}
          onOpenMore={() => setMoreOpen(true)}
        />
      )}

      <MobileMoreDrawer
        open={moreOpen}
        settings={storeData.settings}
        categories={storeData.categories}
        route={route}
        themeMode={themeMode}
        onToggleTheme={handleToggleTheme}
        onClose={() => setMoreOpen(false)}
        onNavigate={navigate}
        onNavigateDestination={navigateDestination}
        onSelectCategorySlug={(slug) => {
          setSelectedCategorySlug(slug);
          setActiveSlug('');
          setRoute('shop');
          window.location.hash = `#/category/${encodeURIComponent(slug)}`;
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <OrderBagDrawer
        open={bagOpen}
        items={bag}
        giftBoxes={storeData.giftBoxes || []}
        offers={storeData.offers}
        settings={storeData.settings}
        selectedOfferId={selectedOfferId}
        onSelectOffer={setSelectedOfferId}
        onClose={() => setBagOpen(false)}
        onUpdateQty={(key, delta) =>
          setBag((prev) =>
            prev
              .map((i) => (i.key === key ? { ...i, quantity: i.quantity + delta } : i))
              .filter((i) => i.quantity > 0),
          )
        }
        onToggleGiftBox={(key) => {
          const defaultBox = (storeData.giftBoxes || []).find((g) => g.active && g.stock > 0);
          setBag((prev) =>
            prev.map((i) =>
              i.key === key
                ? {
                    ...i,
                    giftBox: !i.giftBox,
                    giftBoxId: !i.giftBox ? i.giftBoxId || defaultBox?.id : i.giftBoxId,
                    giftBoxName: !i.giftBox ? i.giftBoxName || defaultBox?.name : i.giftBoxName,
                    giftBoxPricePreviewBDT: !i.giftBox
                      ? i.giftBoxPricePreviewBDT ?? defaultBox?.priceBDT
                      : i.giftBoxPricePreviewBDT,
                  }
                : i,
            ),
          );
        }}
        onUpdateGiftDetails={(key, patch) =>
          setBag((prev) => prev.map((i) => (i.key === key ? { ...i, ...patch } : i)))
        }
        onRemove={(key) => setBag((prev) => prev.filter((i) => i.key !== key))}
        onClearBag={() => setBag([])}
        onOrderCreated={fetchStore}
      />

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] left-3 right-3 z-50 rounded-md border border-[#A8E6C1]/40 bg-[#121512] px-4 py-2.5 text-center text-xs font-medium text-[#F6F2E9] shadow-xl md:bottom-5 md:left-5 md:right-auto md:text-left"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
