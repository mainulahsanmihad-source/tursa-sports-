import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Boxes,
  Calendar,
  CalendarClock,
  Database,
  ExternalLink,
  FileText,
  FolderTree,
  Gift,
  Globe,
  LayoutDashboard,
  LayoutTemplate,
  Link2,
  Lock,
  LogOut,
  MapPin,
  Megaphone,
  Menu,
  MessageCircle,
  MessageSquare,
  MousePointerClick,
  Palette,
  RefreshCw,
  Settings,
  Share2,
  Shield,
  Shirt,
  ShoppingCart,
  SlidersHorizontal,
  Tag,
  Truck,
  Type,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type { AdCampaign, Offer, Product, SiteSettings } from '../types.ts';
import {
  api,
  getAdminToken,
  setAdminToken,
  type AdminOverviewPayload,
} from '../lib/api.ts';
import { signInWithGoogleSeller } from '../lib/firebase.ts';
import { formatBDT } from '../lib/pricing.ts';
import { HomepageModule } from './admin/HomepageModule.tsx';
import {
  CategoryManagerModule,
  FilterAttributesModule,
  InventoryManagerModule,
  ProductManagerModule,
} from './admin/CatalogModules.tsx';
import {
  CampaignManagerModule,
  OfferManagerModule,
  ReviewManagerModule,
  SocialManagerModule,
} from './admin/MarketingModules.tsx';
import {
  CustomerManagerModule,
  GoogleMapsModule,
  OrderManagerModule,
  WebsiteInfoModule,
} from './admin/OperationsModules.tsx';
import {
  AnalyticsModule,
  DesignCustomizationModule,
  PaymentDeliveryModule,
  SecuritySettingsModule,
  SeoSettingsModule,
  WebsiteSettingsModule,
  WhatsAppSettingsModule,
} from './admin/SystemModules.tsx';
import {
  BlogManagerModule,
  GiftBoxManagerModule,
} from './admin/GrowthModules.tsx';
import {
  CampaignAnalyticsModule,
  CatalogSyncModule,
  MetaAdsManagerModule,
  MetaConnectionModule,
  OrganicSocialManagerModule,
  SocialCalendarModule,
} from './admin/SocialCommerceModules.tsx';
import { ColorThemeModule } from './admin/ColorThemeModule.tsx';
import { ActionButtonModule } from './admin/ActionButtonModule.tsx';
import { TypographySettingsModule } from './admin/TypographyModule.tsx';
import { btnSecondaryCls, cardCls } from './admin/ui.tsx';

type AdminTab =
  | 'overview'
  | 'homepage'
  | 'products'
  | 'categories'
  | 'filters'
  | 'inventory'
  | 'gift_boxes'
  | 'offers'
  | 'flash_sales'
  | 'campaigns'
  | 'ads'
  | 'meta_connect'
  | 'meta_catalog'
  | 'ad_analytics'
  | 'social_content'
  | 'social_calendar'
  | 'social'
  | 'blog'
  | 'reviews'
  | 'orders'
  | 'customers'
  | 'custom_jerseys'
  | 'wholesale_mgr'
  | 'delivery'
  | 'info_pages'
  | 'maps'
  | 'design'
  | 'colors'
  | 'buttons'
  | 'typography'
  | 'seo'
  | 'analytics'
  | 'whatsapp'
  | 'payments'
  | 'security'
  | 'settings';

interface AdminDashboardViewProps {
  onStoreChanged: () => void;
  onExitAdmin?: () => void;
}

interface NavGroup {
  group: string;
  items: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badgeKey?: 'pendingOrders' | 'lowStock' | 'pendingReviews';
  }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    group: 'Command Center',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    group: 'Storefront & CMS',
    items: [
      { id: 'homepage', label: 'Homepage Editor', icon: LayoutTemplate },
      { id: 'design', label: 'Design & Theme', icon: Palette },
      { id: 'colors', label: 'Colour & Theme', icon: Palette },
      { id: 'buttons', label: 'Action Buttons', icon: MousePointerClick },
      { id: 'typography', label: 'Typography Settings', icon: Type },
      { id: 'blog', label: 'Blog & Guides', icon: BookOpen },
      { id: 'info_pages', label: 'Website Info', icon: FileText },
      { id: 'maps', label: 'Google Maps', icon: MapPin },
    ],
  },
  {
    group: 'Catalog & Gifts',
    items: [
      { id: 'products', label: 'Products', icon: Shirt },
      { id: 'categories', label: 'Categories', icon: FolderTree },
      { id: 'filters', label: 'Filter Attributes', icon: SlidersHorizontal },
      { id: 'gift_boxes', label: 'Gift Boxes', icon: Gift },
      { id: 'inventory', label: 'Inventory', icon: Boxes, badgeKey: 'lowStock' },
    ],
  },
  {
    group: 'Marketing & Ads',
    items: [
      { id: 'offers', label: 'Offers Engine', icon: Tag },
      { id: 'flash_sales', label: 'Flash Sales', icon: Zap },
      { id: 'campaigns', label: 'Campaign Pages', icon: Megaphone },
      { id: 'ads', label: 'Meta Ads Manager', icon: Megaphone },
      { id: 'ad_analytics', label: 'Ad Analytics', icon: BarChart3 },
      { id: 'meta_connect', label: 'Meta Connection', icon: Link2 },
      { id: 'meta_catalog', label: 'Catalog Sync', icon: Database },
      { id: 'social_content', label: 'Organic Posts', icon: CalendarClock },
      { id: 'social_calendar', label: 'Content Calendar', icon: Calendar },
      { id: 'social', label: 'Social Profiles', icon: Share2 },
      { id: 'reviews', label: 'Reviews', icon: MessageSquare, badgeKey: 'pendingReviews' },
    ],
  },
  {
    group: 'Orders & Operations',
    items: [
      { id: 'orders', label: 'Orders', icon: ShoppingCart, badgeKey: 'pendingOrders' },
      { id: 'custom_jerseys', label: 'Custom Jerseys', icon: Shirt },
      { id: 'wholesale_mgr', label: 'Wholesale Desk', icon: Boxes },
      { id: 'customers', label: 'Customers', icon: Users },
      { id: 'delivery', label: 'Delivery Rates', icon: Truck },
    ],
  },
  {
    group: 'Settings & Security',
    items: [
      { id: 'seo', label: 'SEO & Sitemap', icon: Globe },
      { id: 'whatsapp', label: 'WhatsApp & Call', icon: MessageCircle },
      { id: 'payments', label: 'Payments', icon: Truck },
      { id: 'security', label: 'Security & Backup', icon: Shield },
      { id: 'settings', label: 'Website Settings', icon: Settings },
    ],
  },
];

const FLAT_NAV = NAV_GROUPS.flatMap((g) => g.items);

export function AdminDashboardView({ onStoreChanged, onExitAdmin }: AdminDashboardViewProps) {
  const [authStatus, setAuthStatus] = useState<{
    configured: boolean;
    envManaged: boolean;
    metaCapiConfigured: boolean;
    onlineGatewayConfigured: boolean;
    webhookConfigured: boolean;
    loaded: boolean;
  }>({
    configured: true,
    envManaged: false,
    metaCapiConfigured: false,
    onlineGatewayConfigured: false,
    webhookConfigured: false,
    loaded: false,
  });

  const [authenticated, setAuthenticated] = useState(Boolean(getAdminToken()));
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [firebaseUserEmail, setFirebaseUserEmail] = useState<string | null>(null);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [overview, setOverview] = useState<AdminOverviewPayload | null>(null);
  const [pendingAdDraft, setPendingAdDraft] = useState<Partial<AdCampaign> | null>(null);
  const [toast, setToast] = useState<{ msg: string; isError: boolean } | null>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [mobileMenuOpen]);

  const notify = useCallback((msg: string, isError = false) => {
    setToast({ msg, isError });
    window.setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 3400);
  }, []);

  const handlePromoteProduct = useCallback((product: Product) => {
    const discountPct =
      product.compareAtPriceBDT && product.compareAtPriceBDT > product.basePriceBDT
        ? Math.round(
            ((product.compareAtPriceBDT - product.basePriceBDT) / product.compareAtPriceBDT) * 100,
          )
        : 0;
    const priceLine =
      discountPct > 0
        ? `${formatBDT(product.basePriceBDT)} (was ${formatBDT(product.compareAtPriceBDT!)}, save ${discountPct}%)`
        : formatBDT(product.basePriceBDT);
    const stockLine =
      product.stock > 0 ? `${product.stock} pcs in stock` : 'Currently out of stock';
    setPendingAdDraft({
      name: `Promote: ${product.clubOrNation} ${product.name}`,
      objective: 'SALES',
      sourceType: 'product',
      sourceId: product.id,
      productIds: [product.id],
      adFormat: 'single_image',
      budgetType: 'daily',
      headline: `${product.clubOrNation} ${product.name} — ${formatBDT(product.basePriceBDT)}`,
      primaryText: `Rep ${product.clubOrNation} in ${product.season} matchday quality.\nPrice: ${priceLine}\n${stockLine}. ${product.fabricNotes || 'Breathable athletic polyester.'}\nCash on Delivery across Bangladesh.`,
      description:
        discountPct > 0
          ? `Save ${discountPct}% · Direct from TURSA SPORTS`
          : 'Order direct from TURSA SPORTS · Fast Delivery',
      ctaType: 'SHOP_NOW',
      destinationUrl: `${window.location.origin}/#/product/${encodeURIComponent(product.slug)}`,
      mediaUrl: product.images[0] || '',
      mediaKind: 'image',
      targetingRegions: ['BD'],
      ageMin: 18,
      ageMax: 35,
      placements: ['facebook_feed', 'instagram_feed', 'instagram_stories', 'instagram_reels'],
      dailyBudgetBDT: 500,
      ownerApproved: false,
      status: 'draft',
    });
    setTab('ads');
  }, []);

  const handleCreateOfferAd = useCallback(
    (offer: Offer) => {
      const expired = Boolean(offer.endsAt && new Date(offer.endsAt).getTime() <= Date.now());
      if (expired || !offer.active) {
        notify('Expired or inactive offers cannot be advertised.', true);
        return;
      }
      setPendingAdDraft({
        name: `Offer Ad: ${offer.title}`,
        objective: 'SALES',
        sourceType: 'offer',
        sourceId: offer.id,
        offerId: offer.id,
        adFormat: 'single_image',
        budgetType: 'daily',
        headline: offer.title,
        primaryText: `${offer.subtitle}\n${offer.eligibility}\nValid until ${offer.endsAt.slice(0, 10)}. Automatic discount at checkout — no promo codes needed.`,
        description: `Ends ${offer.endsAt.slice(0, 10)} · Automatic Checkout Offer`,
        ctaType: 'SHOP_NOW',
        destinationUrl: `${window.location.origin}/#/offers`,
        mediaUrl: offer.bannerUrl || '',
        mediaKind: 'image',
        targetingRegions: ['BD'],
        ageMin: 18,
        ageMax: 35,
        placements: ['facebook_feed', 'instagram_feed', 'instagram_stories', 'instagram_reels'],
        dailyBudgetBDT: 600,
        ownerApproved: false,
        status: 'draft',
      });
      setTab('ads');
    },
    [notify],
  );

  useEffect(() => {
    api
      .getAdminStatus()
      .then((s) =>
        setAuthStatus({
          configured: s.configured,
          envManaged: s.envManaged,
          metaCapiConfigured: s.metaCapiConfigured,
          onlineGatewayConfigured: s.onlineGatewayConfigured,
          webhookConfigured: s.webhookConfigured,
          loaded: true,
        }),
      )
      .catch(() =>
        setAuthStatus((prev) => ({
          ...prev,
          configured: true,
          loaded: true,
        })),
      );
  }, []);

  const refreshAll = useCallback(async () => {
    setLoadingData(true);
    try {
      const data = await api.getAdminOverview();
      setOverview(data);
      onStoreChanged();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load dashboard data.';
      if (
        message.toLowerCase().includes('authentication') ||
        message.toLowerCase().includes('unauthorized') ||
        message.toLowerCase().includes('session')
      ) {
        setAdminToken(null);
        setAuthenticated(false);
      }
      notify(message, true);
    } finally {
      setLoadingData(false);
    }
  }, [notify, onStoreChanged]);

  useEffect(() => {
    if (authenticated) {
      refreshAll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = authStatus.configured
        ? await api.loginAdminPasscode(passcodeInput)
        : await api.claimAdminPasscode(passcodeInput);
      setAdminToken(res.token);
      setAuthenticated(true);
      setPasscodeInput('');
      setAuthStatus((prev) => ({ ...prev, configured: true }));
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleConnect = async () => {
    try {
      const user = await signInWithGoogleSeller();
      if (user?.email) {
        setFirebaseUserEmail(user.email);
        notify(`Connected Firebase account: ${user.email}`);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in unavailable.');
    }
  };

  const metrics = useMemo(() => {
    if (!overview) {
      return {
        revenue: 0,
        pendingOrders: 0,
        activeProducts: 0,
        lowStock: 0,
        pendingReviews: 0,
        activeOffers: 0,
        activeCampaigns: 0,
        totalOrders: 0,
      };
    }
    return {
      revenue: overview.orders
        .filter((o) => o.status !== 'Cancelled')
        .reduce((sum, o) => sum + o.finalTotalBDT, 0),
      totalOrders: overview.orders.length,
      pendingOrders: overview.orders.filter((o) => o.status === 'Pending').length,
      activeProducts: overview.products.filter((p) => p.active).length,
      lowStock: overview.products.filter((p) => p.stock <= 10).length,
      pendingReviews: overview.reviews.filter((r) => !r.approved && r.status !== 'rejected').length,
      activeOffers: overview.offers.filter((o) => o.active).length,
      activeCampaigns: overview.campaigns.filter((c) => c.active).length,
    };
  }, [overview]);

  const badgeCounts: Record<'pendingOrders' | 'lowStock' | 'pendingReviews', number> = {
    pendingOrders: metrics.pendingOrders,
    lowStock: metrics.lowStock,
    pendingReviews: metrics.pendingReviews,
  };

  // --- Auth Gate ---
  if (!authenticated) {
    return (
      <div className="mx-auto flex min-h-[72vh] max-w-md items-center px-4 py-16">
        <div className="w-full rounded-lg border border-white/[0.1] bg-[#131614] p-7">
          <div className="flex items-center gap-2 text-[#A8E6C1]">
            <Lock className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-[0.16em]">
              Seller Control Center
            </span>
          </div>
          <h1 className="font-display mt-2 text-3xl font-medium text-[#F6F2E9]">
            {authStatus.loaded && !authStatus.configured
              ? 'Set Up Seller Passcode'
              : 'Seller Dashboard Sign In'}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#9C9890]">
            {authStatus.loaded && !authStatus.configured
              ? 'No ADMIN_PASSCODE secret is set yet. Claim your one-time seller passcode (minimum 6 characters) to lock this dashboard. Setting ADMIN_PASSCODE in environment secrets always overrides it.'
              : 'Enter your server-verified seller passcode. Session tokens remain in memory only and never touch browser storage.'}
          </p>

          <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
            <input
              required
              type="password"
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              placeholder={
                authStatus.configured ? 'Enter seller passcode' : 'Choose new passcode (6+ chars)'
              }
              className="h-11 w-full rounded-md border border-white/[0.14] bg-[#0E100E] px-3 text-sm text-[#F6F2E9] focus:border-[#A8E6C1] focus:outline-none"
            />
            {authError && <p className="text-xs text-red-400">{authError}</p>}
            <button
              type="submit"
              disabled={authLoading}
              data-tursa-btn="login"
              className="tursa-btn-gold h-11 w-full text-xs font-semibold uppercase tracking-[0.12em] disabled:opacity-50"
            >
              {authLoading
                ? 'Verifying...'
                : authStatus.configured
                  ? 'Unlock Seller Dashboard'
                  : 'Claim Passcode & Enter'}
            </button>
          </form>

          <div className="mt-5 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={handleGoogleConnect}
              className="h-10 w-full rounded-md border border-white/[0.12] bg-[#0E100E] text-xs font-medium text-[#D8DDD9] transition-colors hover:border-[#A8E6C1]/60"
            >
              {firebaseUserEmail
                ? `Firebase Connected: ${firebaseUserEmail}`
                : 'Optional: Verify Google Account (Firebase Auth)'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeNavItem = FLAT_NAV.find((i) => i.id === tab) || FLAT_NAV[0];
  const settings: SiteSettings | null = overview?.settings ?? null;

  return (
    <div className="mx-auto max-w-[1480px] px-3.5 pb-12 pt-4 sm:px-6 sm:py-6 lg:px-10">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4 sm:gap-4 sm:pb-5">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open dashboard menu"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-white/[0.14] bg-[#131614] text-[#F6F2E9] transition-colors hover:border-[#A8E6C1] lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <p className="truncate text-[10px] font-semibold uppercase tracking-[0.18em] text-[#A8E6C1] sm:text-[11px]">
              {settings?.brandName || 'TURSA SPORTS'} · Admin
            </p>
            <h1 className="font-display truncate text-2xl font-medium text-[#F6F2E9] sm:text-4xl">
              {activeNavItem.label}
            </h1>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:gap-2.5">
          {toast && (
            <span
              role="status"
              className={`rounded-md border px-3 py-1.5 text-xs font-medium ${
                toast.isError
                  ? 'border-red-500/40 bg-red-950/50 text-red-200'
                  : 'border-[#A8E6C1]/40 bg-[#A8E6C1]/10 text-[#A8E6C1]'
              }`}
            >
              {toast.msg}
            </span>
          )}
          <button
            type="button"
            onClick={() => refreshAll()}
            disabled={loadingData}
            aria-label="Refresh dashboard"
            className={`${btnSecondaryCls} min-h-[40px] px-3 lg:min-h-0`}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          {onExitAdmin && (
            <button
              type="button"
              onClick={onExitAdmin}
              aria-label="View storefront"
              className={`${btnSecondaryCls} min-h-[40px] px-3 lg:min-h-0`}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">View Store</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              api.logoutAdmin();
              setAuthenticated(false);
              setOverview(null);
            }}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-white/[0.14] px-3 text-xs font-medium text-[#D8DDD9] hover:border-red-400/50 hover:text-red-300 lg:h-9 lg:min-h-0 lg:px-3.5"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Lock</span>
          </button>
        </div>
      </div>

      {/* Mobile Collapsible Quick Strip */}
      <div className="mt-3 flex items-center justify-between gap-2 rounded-md border border-white/[0.08] bg-[#121412] px-3 py-2 lg:hidden">
        <span className="truncate text-xs text-[#A8AEA9]">
          Section:{' '}
          <strong className="font-semibold text-[#F6F2E9]">{activeNavItem.label}</strong>
        </span>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded border border-[#A8E6C1]/40 bg-[#A8E6C1]/10 px-2.5 text-[11px] font-semibold text-[#A8E6C1]"
        >
          <span>All Modules ({FLAT_NAV.length})</span>
        </button>
      </div>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/75 backdrop-blur-sm lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Seller dashboard navigation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div
            className="flex h-full w-[86vw] max-w-[330px] flex-col border-r border-white/[0.1] bg-[#0B0D0B] text-[#F6F2E9] shadow-2xl"
            style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
          >
            <div
              className="flex shrink-0 items-center justify-between border-b border-white/[0.08] px-4 py-3.5"
              style={{ paddingTop: 'calc(0.875rem + env(safe-area-inset-top, 0px))' }}
            >
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#A8E6C1]">
                  Seller Control
                </p>
                <p className="font-display text-xl font-medium text-[#F6F2E9]">
                  {settings?.brandName || 'TURSA SPORTS'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close dashboard menu"
                className="flex h-11 w-11 items-center justify-center rounded-md border border-white/[0.12] bg-[#131614] text-[#E4E7E4]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
              {NAV_GROUPS.map((grp) => (
                <div key={grp.group}>
                  <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#747B76]">
                    {grp.group}
                  </p>
                  <div className="space-y-1">
                    {grp.items.map(({ id, label, icon: Icon, badgeKey }) => {
                      const count = badgeKey ? badgeCounts[badgeKey] : 0;
                      const active = tab === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            setTab(id);
                            setMobileMenuOpen(false);
                          }}
                          className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-md px-3 text-left text-sm font-medium transition-colors ${
                            active
                              ? 'bg-[#A8E6C1] font-semibold text-[#0A0B0A]'
                              : 'text-[#C8CFCB] hover:bg-white/[0.06] hover:text-[#F6F2E9]'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <Icon className="h-4 w-4 shrink-0" />
                            <span className="truncate">{label}</span>
                          </span>
                          {count > 0 && (
                            <span
                              className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                                active
                                  ? 'bg-[#0A0B0A]/15 text-[#0A0B0A]'
                                  : 'bg-amber-500/20 text-amber-300'
                              }`}
                            >
                              {count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>

            <div className="grid grid-cols-2 gap-2 border-t border-white/[0.08] bg-[#090B09] p-3">
              {onExitAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onExitAdmin();
                  }}
                  className="flex h-11 items-center justify-center gap-1.5 rounded-md border border-white/[0.12] bg-[#131614] text-xs font-medium text-[#E4E7E4]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>View Store</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  api.logoutAdmin();
                  setAuthenticated(false);
                  setOverview(null);
                }}
                className="flex h-11 items-center justify-center gap-1.5 rounded-md border border-red-500/30 bg-red-950/30 text-xs font-medium text-red-200"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Lock Admin</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mt-5 grid grid-cols-1 gap-6 lg:mt-6 lg:grid-cols-12 lg:gap-7">
        {/* Desktop Grouped Sidebar */}
        <aside data-tursa-admin-sidebar className="hidden lg:col-span-3 lg:block xl:col-span-2 rounded-md p-2">
          <nav className="sticky top-24 space-y-5">
            {NAV_GROUPS.map((grp) => (
              <div key={grp.group}>
                <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#68706A]">
                  {grp.group}
                </p>
                <div className="space-y-0.5">
                  {grp.items.map(({ id, label, icon: Icon, badgeKey }) => {
                    const count = badgeKey ? badgeCounts[badgeKey] : 0;
                    const active = tab === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        data-tursa-admin-nav={active ? 'active' : 'idle'}
                        onClick={() => setTab(id)}
                        className={`flex h-9 w-full items-center justify-between gap-2 rounded-md px-2.5 text-left text-xs font-medium transition-colors ${
                          active
                            ? 'bg-[#A8E6C1] font-semibold text-[#0A0B0A]'
                            : 'text-[#A8AEA9] hover:bg-white/[0.06] hover:text-[#F6F2E9]'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{label}</span>
                        </span>
                        {count > 0 && (
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                              active
                                ? 'bg-[#0A0B0A]/15 text-[#0A0B0A]'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </aside>

        {/* Active Module Content */}
        <main className="min-w-0 lg:col-span-9 xl:col-span-10">
          {!overview ? (
            <div className="space-y-4">
              <div className="skeleton-shimmer h-28 w-full rounded-lg" />
              <div className="skeleton-shimmer h-64 w-full rounded-lg" />
            </div>
          ) : (
            <>
              {/* Module 1: Overview */}
              {tab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                    {[
                      { label: 'Total Revenue', value: formatBDT(metrics.revenue), accent: true },
                      { label: 'Total Orders', value: String(metrics.totalOrders) },
                      {
                        label: 'Pending Orders',
                        value: String(metrics.pendingOrders),
                        warn: metrics.pendingOrders > 0,
                      },
                      { label: 'Active Products', value: String(metrics.activeProducts) },
                      {
                        label: 'Low Stock SKUs (≤10)',
                        value: String(metrics.lowStock),
                        warn: metrics.lowStock > 0,
                      },
                      {
                        label: 'Pending Reviews',
                        value: String(metrics.pendingReviews),
                        warn: metrics.pendingReviews > 0,
                      },
                      { label: 'Active Offers', value: String(metrics.activeOffers) },
                      { label: 'Active Campaigns', value: String(metrics.activeCampaigns) },
                    ].map((kpi) => (
                      <div key={kpi.label} className={`${cardCls} p-3.5 sm:p-5`}>
                        <p className="truncate text-[10px] uppercase tracking-[0.12em] text-[#9C9890] sm:text-[11px]">
                          {kpi.label}
                        </p>
                        <p
                          className={`font-mono mt-1.5 text-xl font-bold tabular-nums sm:mt-2 sm:text-2xl ${
                            kpi.accent
                              ? 'text-[#A8E6C1]'
                              : kpi.warn
                                ? 'text-amber-300'
                                : 'text-[#F6F2E9]'
                          }`}
                        >
                          {kpi.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Quick Jump Actions */}
                  <div className={cardCls}>
                    <div className="flex items-center gap-2">
                      <Activity className="h-4 w-4 text-[#A8E6C1]" />
                      <h2 className="text-sm font-semibold text-[#F6F2E9]">Quick Jump</h2>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {(
                        [
                          { id: 'homepage', label: 'Edit Homepage & Hero' },
                          { id: 'products', label: 'Manage Products' },
                          { id: 'offers', label: 'Configure Offers' },
                          { id: 'campaigns', label: 'Launch Campaign' },
                          { id: 'orders', label: 'Process Orders' },
                          { id: 'design', label: 'Customize Design' },
                          { id: 'colors', label: 'Colour & Theme' },
                          { id: 'buttons', label: 'Action Buttons' },
                          { id: 'maps', label: 'Store Location Map' },
                          { id: 'security', label: 'Audit Logs & Security' },
                        ] as { id: AdminTab; label: string }[]
                      ).map((q) => (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => setTab(q.id)}
                          className="rounded-md border border-white/[0.08] bg-[#0B0D0B] px-3 py-2.5 text-left text-xs font-medium text-[#D8DDD9] transition-colors hover:border-[#A8E6C1]/60 hover:text-[#F6F2E9]"
                        >
                          {q.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Recent Orders + Integration Readiness */}
                  <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                    <div className={`${cardCls} xl:col-span-2`}>
                      <div className="flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-[#F6F2E9]">Recent Orders</h2>
                        <button
                          type="button"
                          onClick={() => setTab('orders')}
                          className="text-xs font-medium text-[#A8E6C1] hover:underline"
                        >
                          View all
                        </button>
                      </div>
                      <div className="mt-4 overflow-x-auto">
                        <table className="w-full min-w-[540px] text-left text-xs">
                          <thead className="border-b border-white/[0.08] text-[#9C9890]">
                            <tr>
                              <th className="py-2 pr-3">Ref</th>
                              <th className="py-2 pr-3">Customer</th>
                              <th className="py-2 pr-3">Type</th>
                              <th className="py-2 pr-3">Total</th>
                              <th className="py-2">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/[0.06]">
                            {overview.orders.slice(0, 7).map((o) => (
                              <tr key={o.id}>
                                <td className="py-2.5 pr-3 font-mono text-[#A8E6C1]">
                                  {o.orderNumber}
                                </td>
                                <td className="py-2.5 pr-3 text-[#F6F2E9]">{o.customerName}</td>
                                <td className="py-2.5 pr-3 capitalize text-[#9C9890]">{o.type}</td>
                                <td className="py-2.5 pr-3 font-mono tabular-nums text-[#F6F2E9]">
                                  {formatBDT(o.finalTotalBDT)}
                                </td>
                                <td className="py-2.5 text-[#D8DDD9]">{o.status}</td>
                              </tr>
                            ))}
                            {overview.orders.length === 0 && (
                              <tr>
                                <td colSpan={5} className="py-6 text-center text-[#747B76]">
                                  No orders recorded yet.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className={cardCls}>
                      <h2 className="text-sm font-semibold text-[#F6F2E9]">
                        Integration Readiness
                      </h2>
                      <p className="mt-1 text-[11px] text-[#747B76]">
                        Real configuration state reported by the server.
                      </p>
                      <div className="mt-4 space-y-2.5 text-xs">
                        {[
                          {
                            label: 'Cash on Delivery (COD)',
                            ready: overview.settings.paymentDeliveryConfig.codEnabled,
                            note: 'Built-in & live',
                          },
                          {
                            label: 'Admin Passcode Secret',
                            ready: authStatus.envManaged,
                            note: authStatus.envManaged
                              ? 'Managed via ADMIN_PASSCODE'
                              : 'Using claimed local hash',
                          },
                          {
                            label: 'Meta Server CAPI',
                            ready: authStatus.metaCapiConfigured,
                            note: authStatus.metaCapiConfigured
                              ? 'Token active'
                              : 'Needs META_CAPI_ACCESS_TOKEN',
                          },
                          {
                            label: 'Online Payment Gateway',
                            ready: authStatus.onlineGatewayConfigured,
                            note: authStatus.onlineGatewayConfigured
                              ? 'Credentials detected'
                              : 'Needs gateway env key',
                          },
                          {
                            label: 'Meta Ads Graph API',
                            ready: Boolean(overview.metaStatus?.oauthConnected),
                            note: overview.metaStatus?.oauthConnected
                              ? `Connected (${overview.metaStatus.apiVersion})`
                              : 'Draft mode (needs META_* keys)',
                          },
                          {
                            label: 'Google Form Webhook',
                            ready: authStatus.webhookConfigured,
                            note: authStatus.webhookConfigured
                              ? 'Webhook ready'
                              : 'Optional pre-filled link active',
                          },
                        ].map((row) => (
                          <div
                            key={row.label}
                            className="flex items-start justify-between gap-3 rounded-md border border-white/[0.06] bg-[#0B0D0B] px-3 py-2"
                          >
                            <div>
                              <p className="font-medium text-[#F6F2E9]">{row.label}</p>
                              <p className="text-[11px] text-[#747B76]">{row.note}</p>
                            </div>
                            <span
                              className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${
                                row.ready
                                  ? 'bg-[#A8E6C1]/15 text-[#A8E6C1]'
                                  : 'bg-white/[0.06] text-[#9C9890]'
                              }`}
                            >
                              {row.ready ? 'Active' : 'Setup'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Module 2: Homepage Editor */}
              {tab === 'homepage' && (
                <HomepageModule
                  heroSlides={overview.heroSlides}
                  sections={overview.homepageSections}
                  settings={overview.settings}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}

              {/* Module 3: Product Manager */}
              {tab === 'products' && (
                <ProductManagerModule
                  products={overview.products}
                  categories={overview.categories}
                  filterAttributes={overview.filterAttributes}
                  customDesigns={overview.customDesigns}
                  onRefresh={refreshAll}
                  notify={notify}
                  onPromoteProduct={handlePromoteProduct}
                />
              )}

              {/* Module 4: Category Manager */}
              {tab === 'categories' && (
                <CategoryManagerModule
                  categories={overview.categories}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}

              {/* Dynamic Filter Attributes Manager */}
              {tab === 'filters' && (
                <FilterAttributesModule
                  filterAttributes={overview.filterAttributes}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}

              {/* Module 5: Inventory Manager */}
              {tab === 'inventory' && (
                <InventoryManagerModule
                  products={overview.products}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}

              {/* Gift Box Manager */}
              {tab === 'gift_boxes' && (
                <GiftBoxManagerModule
                  giftBoxes={overview.giftBoxes || []}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}

              {/* Module 6: Offer Manager & Flash Sales */}
              {(tab === 'offers' || tab === 'flash_sales') && (
                <OfferManagerModule
                  offers={overview.offers}
                  products={overview.products}
                  categories={overview.categories}
                  onRefresh={refreshAll}
                  notify={notify}
                  onCreateOfferAd={handleCreateOfferAd}
                />
              )}

              {/* Module 7: Campaign Manager */}
              {tab === 'campaigns' && (
                <CampaignManagerModule
                  campaigns={overview.campaigns}
                  products={overview.products}
                  offers={overview.offers}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}

              {/* Meta Advertising Manager */}
              {tab === 'ads' && (
                <MetaAdsManagerModule
                  adCampaigns={overview.adCampaigns || []}
                  metaStatus={overview.metaStatus}
                  products={overview.products}
                  offers={overview.offers}
                  initialDraft={pendingAdDraft}
                  onClearDraft={() => setPendingAdDraft(null)}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}

              {/* Meta Campaign Analytics (Meta-reported vs Website first-party) */}
              {tab === 'ad_analytics' && (
                <CampaignAnalyticsModule
                  metaStatus={overview.metaStatus}
                  analytics={overview.analytics}
                  notify={notify}
                />
              )}

              {/* Meta Connection */}
              {tab === 'meta_connect' && (
                <MetaConnectionModule
                  metaStatus={overview.metaStatus}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}

              {/* Meta Product Catalog Sync */}
              {tab === 'meta_catalog' && (
                <CatalogSyncModule
                  metaStatus={overview.metaStatus}
                  products={overview.products}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}

              {/* Organic Social Media Post Manager */}
              {tab === 'social_content' && (
                <OrganicSocialManagerModule
                  socialPosts={overview.socialPosts || []}
                  products={overview.products}
                  offers={overview.offers}
                  metaStatus={overview.metaStatus}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}

              {/* Social Content & Ads Calendar */}
              {tab === 'social_calendar' && (
                <SocialCalendarModule
                  socialPosts={overview.socialPosts || []}
                  adCampaigns={overview.adCampaigns || []}
                  onJumpToTab={(target) => setTab(target)}
                />
              )}

              {/* Blog & Guides CMS */}
              {tab === 'blog' && (
                <BlogManagerModule
                  blogPosts={overview.blogPosts || []}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}

              {/* Module 8: Review Manager */}
              {tab === 'reviews' && (
                <ReviewManagerModule
                  reviews={overview.reviews}
                  products={overview.products}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}

              {/* Module 9: Social Media Manager */}
              {tab === 'social' && (
                <SocialManagerModule
                  settings={overview.settings}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}

              {/* Module 10: Order Manager (also powers Custom Jerseys & Wholesale queues) */}
              {tab === 'orders' && (
                <OrderManagerModule
                  orders={overview.orders}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}
              {tab === 'custom_jerseys' && (
                <OrderManagerModule
                  orders={overview.orders.filter((o) => o.type === 'custom')}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}
              {tab === 'wholesale_mgr' && (
                <OrderManagerModule
                  orders={overview.orders.filter((o) => o.type === 'wholesale')}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}

              {/* Module 11: Customer Manager */}
              {tab === 'customers' && (
                <CustomerManagerModule
                  orders={overview.orders}
                  customers={overview.customers}
                />
              )}

              {/* Module 12: Website Info Editor */}
              {tab === 'info_pages' && (
                <WebsiteInfoModule
                  infoPages={overview.infoPages}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}

              {/* Module 13: Google Maps Settings */}
              {tab === 'maps' && (
                <GoogleMapsModule
                  settings={overview.settings}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}

              {/* Module 14: Design Customization */}
              {tab === 'design' && (
                <DesignCustomizationModule
                  settings={overview.settings}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}

              {/* Module 14a: Global Colour & Theme Customization */}
              {tab === 'colors' && (
                <ColorThemeModule
                  settings={overview.settings}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}

              {/* Module 14a-ii: Action Button Customization */}
              {tab === 'buttons' && (
                <ActionButtonModule
                  settings={overview.settings}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}

              {/* Module 14b: Editorial Typography Settings */}
              {tab === 'typography' && (
                <TypographySettingsModule
                  settings={overview.settings}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}

              {/* Module 15: SEO Settings */}
              {tab === 'seo' && (
                <SeoSettingsModule
                  settings={overview.settings}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}

              {/* Module 16: Analytics */}
              {tab === 'analytics' && (
                <AnalyticsModule
                  analytics={overview.analytics}
                  settings={overview.settings}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}

              {/* Module 17: WhatsApp & Contact Settings */}
              {tab === 'whatsapp' && (
                <WhatsAppSettingsModule
                  settings={overview.settings}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}

              {/* Module 18: Payment & Delivery Settings */}
              {(tab === 'payments' || tab === 'delivery') && (
                <PaymentDeliveryModule
                  settings={overview.settings}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}

              {/* Module 19: Security Settings */}
              {tab === 'security' && (
                <SecuritySettingsModule
                  auditLogs={overview.auditLogs}
                  envManaged={authStatus.envManaged}
                  notify={notify}
                />
              )}

              {/* Module 20: Website Settings */}
              {tab === 'settings' && (
                <WebsiteSettingsModule
                  settings={overview.settings}
                  onRefresh={refreshAll}
                  notify={notify}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
