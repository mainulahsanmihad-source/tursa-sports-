import { useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Clock,
  Gift,
  History,
  Info,
  LayoutGrid,
  MapPin,
  MessageCircle,
  Moon,
  Package,
  Phone,
  ShieldCheck,
  Shirt,
  Star,
  Sun,
  Tag,
  Truck,
  User,
  X,
} from 'lucide-react';
import type { Category, RouteView, SiteSettings } from '../types.ts';
import type { ThemeMode } from '../lib/theme.ts';
import { buildWhatsappUrl } from '../lib/pricing.ts';

interface MobileMoreDrawerProps {
  open: boolean;
  settings: SiteSettings;
  categories: Category[];
  route: RouteView;
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  onClose: () => void;
  onNavigate: (view: RouteView, slug?: string) => void;
  onNavigateDestination: (destination: string) => void;
  onSelectCategorySlug: (slug: string) => void;
}

export function MobileMoreDrawer({
  open,
  settings,
  categories,
  route,
  themeMode,
  onToggleTheme,
  onClose,
  onNavigate,
  onNavigateDestination,
  onSelectCategorySlug,
}: MobileMoreDrawerProps) {
  const [catsOpen, setCatsOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const activeCategories = categories
    .filter((c) => c.active)
    .sort((a, b) => a.order - b.order);
  const dynamicNav = (settings.headerNav || []).filter((n) => n.enabled);
  const waHref = buildWhatsappUrl(
    settings.whatsappConfig?.number || settings.whatsappNumber,
    settings.whatsappConfig?.welcomeMessage || 'Hello TURSA SPORTS! I need help with an order.',
  );

  const go = (fn: () => void) => {
    fn();
    onClose();
  };

  const linkRow = (
    label: string,
    Icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>,
    onClick: () => void,
    active = false,
    subtitle?: string,
  ) => (
    <button
      key={label}
      type="button"
      onClick={() => go(onClick)}
      className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors ${
        active
          ? 'bg-white/[0.08] text-[#F6F2E9]'
          : 'text-[#DCE0DC] hover:bg-white/[0.05] active:bg-white/[0.08]'
      }`}
    >
      <span className="flex min-w-0 items-center gap-3">
        <Icon
          className="h-[18px] w-[18px] shrink-0"
          style={{ color: active ? 'var(--tursa-accent)' : '#9C9890' }}
        />
        <span className="min-w-0">
          <span
            className="block truncate text-sm font-medium"
            style={active ? { color: 'var(--tursa-accent)' } : undefined}
          >
            {label}
          </span>
          {subtitle && (
            <span className="block truncate text-[11px] text-[#7D847F]">{subtitle}</span>
          )}
        </span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-[#68706A]" />
    </button>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm md:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="More navigation menu"
    >
      <div
        className="flex h-full w-full max-w-[360px] flex-col border-l border-white/[0.1] bg-[#0C0E0C] text-[#F6F2E9] shadow-2xl"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        {/* Header */}
        <div
          className="flex h-16 shrink-0 items-center justify-between border-b border-white/[0.08] px-4"
          style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
        >
          <div>
            <p className="font-display text-lg font-medium uppercase tracking-[0.2em] text-[#FAF8F3]">
              {settings.brandName}
            </p>
            <p className="tursa-eyebrow mt-0.5 text-[9.5px]" style={{ color: 'var(--tursa-accent)' }}>
              {settings.slogan}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/[0.12] bg-[#141714] text-[#E4E7E4]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {/* Night / Day Appearance Switcher */}
          <div className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.1] bg-[#141714] px-3 py-2.5">
            <span className="text-xs font-medium uppercase tracking-[0.14em] text-[#AAA49A]">
              Appearance
            </span>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex min-h-[36px] items-center gap-2 rounded-md border border-[#38342F] bg-[#0D0D0D] px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#E9E2D5] transition-colors hover:border-[#B9A98B]"
            >
              {themeMode === 'night' ? (
                <>
                  <Moon className="h-3.5 w-3.5 text-[#B9A98B]" />
                  <span>Night</span>
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5 text-[#B9A98B]" />
                  <span>Day</span>
                </>
              )}
            </button>
          </div>

          {/* Primary Storefront Links */}
          <div className="space-y-1">
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#747B76]">
              Explore Store
            </p>
            {linkRow('Shop All Products', LayoutGrid, () => onNavigate('shop'), route === 'shop')}

            {/* Expandable Categories and Teams */}
            <div>
              <button
                type="button"
                onClick={() => setCatsOpen((v) => !v)}
                className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-[#DCE0DC] transition-colors hover:bg-white/[0.05]"
              >
                <span className="flex items-center gap-3">
                  <Shirt className="h-[18px] w-[18px] shrink-0 text-[#9C9890]" />
                  <span className="text-sm font-medium">Categories &amp; Teams</span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[#68706A] transition-transform ${
                    catsOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {catsOpen && (
                <div className="ml-9 mt-1 space-y-1 border-l border-white/[0.08] pl-3">
                  {activeCategories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() =>
                        go(() => {
                          if (cat.targetRoute && cat.targetRoute !== 'shop') {
                            onNavigate(cat.targetRoute);
                          } else {
                            onSelectCategorySlug(cat.slug);
                          }
                        })
                      }
                      className="flex min-h-[40px] w-full items-center justify-between rounded-md px-2 text-left text-xs font-medium text-[#C8CFCB] hover:bg-white/[0.05] hover:text-[#F6F2E9]"
                    >
                      <span className="truncate">{cat.name}</span>
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#5C635E]" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {linkRow('Special Offers', Tag, () => onNavigate('offers'), route === 'offers', 'Automatic discounts · No codes')}
            {linkRow('Custom Jersey', Shirt, () => onNavigate('custom'), route === 'custom', 'Teamwear studio · 10+ pcs')}
            {linkRow('Wholesale Orders', Truck, () => onNavigate('wholesale'), route === 'wholesale', 'Bulk supply · 10+ pcs')}
            {linkRow('Gift Box Collection', Gift, () => onNavigate('gifts'), route === 'gifts', 'Collector packaging & gift notes')}
          </div>

          {/* Community & Info */}
          <div className="space-y-1 border-t border-white/[0.08] pt-4">
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#747B76]">
              Brand &amp; Community
            </p>
            {linkRow('Customer Reviews', Star, () => onNavigate('reviews'), route === 'reviews')}
            {linkRow('Jersey History', History, () => onNavigate('history'), route === 'history')}
            {linkRow('Guides & Blog', BookOpen, () => onNavigate('blog'), route === 'blog')}
            {linkRow('Our Shop Location', MapPin, () => onNavigate('location'), route === 'location', settings.mapConfig?.landmark || 'Rampura, Dhaka')}
            {linkRow('About Us', Info, () => onNavigate('page', 'about'))}
            {linkRow('Contact Us', Phone, () => onNavigate('page', 'contact'))}
          </div>

          {/* Seller-Managed Navigation Links (dynamic from settings.headerNav) */}
          {dynamicNav.length > 0 && (
            <div className="space-y-1 border-t border-white/[0.08] pt-4">
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#747B76]">
                Quick Links
              </p>
              <div className="grid grid-cols-2 gap-2 px-1">
                {dynamicNav.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => go(() => onNavigateDestination(item.destination))}
                    className="flex min-h-[44px] items-center justify-center rounded-lg border border-white/[0.1] bg-[#131614] px-3 text-center text-xs font-medium text-[#E4E7E4] hover:border-[var(--tursa-accent)]"
                  >
                    <span className="truncate">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Account & Orders */}
          <div className="space-y-1 border-t border-white/[0.08] pt-4">
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#747B76]">
              Account &amp; Support
            </p>
            {linkRow('My Account', User, () => onNavigate('account'), route === 'account')}
            {linkRow('My Orders', Package, () => onNavigate('track'), route === 'track', 'Track delivery status')}
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-lg border border-[#25D366]/35 bg-[#25D366]/10 px-3 py-2 text-left text-[#F6F2E9]"
            >
              <span className="flex items-center gap-3">
                <MessageCircle className="h-[18px] w-[18px] shrink-0 text-[#25D366]" />
                <span>
                  <span className="block text-sm font-semibold">WhatsApp Support</span>
                  <span className="block text-[11px] text-[#9EEAB9]">Fast order help</span>
                </span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#25D366]" />
            </a>
            {linkRow('Seller Dashboard', ShieldCheck, () => onNavigate('admin'), route === 'admin', 'Store control & orders')}
          </div>
        </div>

        {/* Bottom Store Hours Strip */}
        <div className="flex shrink-0 items-center gap-2 border-t border-white/[0.08] bg-[#090B09] px-4 py-3 text-[11px] text-[#8E9590]">
          <Clock className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--tursa-accent)' }} />
          <span className="truncate">{settings.mapConfig?.openingHours || settings.shopHours}</span>
        </div>
      </div>
    </div>
  );
}
