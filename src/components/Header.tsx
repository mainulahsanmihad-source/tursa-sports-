import { useState } from 'react';
import { Menu, Moon, Search, ShieldCheck, ShoppingBag, Sun, User, X } from 'lucide-react';
import type { RouteView, SiteSettings } from '../types.ts';
import type { ThemeMode } from '../lib/theme.ts';

interface HeaderProps {
  route: RouteView;
  settings: SiteSettings;
  bagCount: number;
  searchQuery: string;
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  onSearchChange: (q: string) => void;
  onNavigate: (view: RouteView, slug?: string) => void;
  onNavigateDestination: (destination: string) => void;
  onOpenBag: () => void;
  onOpenMore: () => void;
}

export function Header({
  route,
  settings,
  bagCount,
  searchQuery,
  themeMode,
  onToggleTheme,
  onSearchChange,
  onNavigate,
  onNavigateDestination,
  onOpenBag,
  onOpenMore,
}: HeaderProps) {
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const showAnnouncement =
    settings.announcementActive && !bannerDismissed && settings.announcementText;

  const navItems = (settings.headerNav || []).filter((n) => n.enabled);

  const isNavActive = (dest: string) => {
    const clean = dest.replace(/^#\/?/, '').split('/')[0] || 'home';
    if (clean === route) return true;
    if (clean === 'shop' && route === 'product') return true;
    return false;
  };

  return (
    <div className="sticky top-0 z-40 w-full">
      {showAnnouncement && (
        <div
          data-tursa-section="announcement"
          className="flex h-8 items-center justify-between gap-4 border-b border-[#38342F] px-4 text-[11px] text-[#AAA49A] sm:px-6"
          style={{ backgroundColor: 'var(--tursa-surface)' }}
        >
          <div className="mx-auto truncate text-center font-medium tracking-wide">
            {settings.announcementText}
          </div>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Dismiss announcement"
            className="shrink-0 p-1 text-[#AAA49A] transition-colors hover:text-[#E9E2D5]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <header
        data-tursa-section="header"
        className="border-b border-[#38342F] backdrop-blur-md"
        style={{ backgroundColor: 'color-mix(in srgb, var(--tursa-bg) 92%, transparent)' }}
      >
        <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between gap-2 px-3 sm:px-6 md:h-16 md:gap-6 lg:px-10">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="font-display shrink-0 whitespace-nowrap text-[17px] font-medium uppercase tracking-[0.22em] transition-opacity hover:opacity-85 sm:text-[19px]"
            style={{ color: 'var(--tursa-heading-color)' }}
          >
            {settings.brandName}
          </button>

          {/* Zone 2: CMS-managed nav links */}
          <nav
            aria-label="Primary"
            className="hidden items-center gap-4 text-[10.5px] font-medium uppercase tracking-[0.14em] md:flex lg:gap-7 lg:text-[11px] lg:tracking-[0.16em]"
          >
            {navItems.map((item) => {
              const active = isNavActive(item.destination);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigateDestination(item.destination)}
                  className="relative shrink-0 whitespace-nowrap py-1 transition-colors hover:text-[#E9E2D5]"
                  style={{ color: active ? 'var(--tursa-heading-color)' : 'var(--tursa-muted)' }}
                >
                  {item.label}
                  {active && (
                    <span
                      className="absolute inset-x-0 -bottom-[2px] h-[1px]"
                      style={{ backgroundColor: 'var(--tursa-accent)' }}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Compact action group */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={themeMode === 'night' ? 'Switch to day theme' : 'Switch to night theme'}
              title={themeMode === 'night' ? 'Day Theme' : 'Night Theme'}
              className="flex h-11 w-11 items-center justify-center rounded-md text-[#AAA49A] transition-colors hover:bg-white/[0.06] hover:text-[#E9E2D5] md:h-10 md:w-10"
            >
              {themeMode === 'night' ? (
                <Sun className="h-[18px] w-[18px]" strokeWidth={1.75} />
              ) : (
                <Moon className="h-[18px] w-[18px]" strokeWidth={1.75} />
              )}
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search jerseys"
              className="flex h-11 w-11 items-center justify-center rounded-md text-[#AAA49A] transition-colors hover:bg-white/[0.06] hover:text-[#E9E2D5] md:h-10 md:w-10"
            >
              <Search className="h-[19px] w-[19px]" strokeWidth={1.8} />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('account')}
              aria-label="Customer account & tracking"
              title="Order Tracking & Account"
              className={`hidden h-10 w-10 items-center justify-center rounded-md transition-colors md:flex ${
                route === 'account' || route === 'track'
                  ? 'bg-white/[0.08] text-[var(--tursa-accent)]'
                  : 'text-[#AAA49A] hover:bg-white/[0.06] hover:text-[#E9E2D5]'
              }`}
            >
              <User className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('admin')}
              aria-label="Seller dashboard"
              title="Seller Dashboard"
              className={`hidden h-10 w-10 items-center justify-center rounded-md transition-colors md:flex ${
                route === 'admin'
                  ? 'bg-white/[0.08] text-[var(--tursa-accent)]'
                  : 'text-[#AAA49A] hover:bg-white/[0.06] hover:text-[#E9E2D5]'
              }`}
            >
              <ShieldCheck className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </button>

            <button
              type="button"
              onClick={onOpenBag}
              aria-label={`Open order bag (${bagCount} items)`}
              className="relative flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#38342F] px-2.5 text-xs font-semibold transition-colors hover:border-[var(--tursa-accent)] md:h-10 md:gap-2 md:px-3"
              style={{ backgroundColor: 'var(--tursa-surface)', color: 'var(--tursa-text)' }}
            >
              <ShoppingBag className="h-[17px] w-[17px]" style={{ color: 'var(--tursa-accent)' }} strokeWidth={1.8} />
              <span className="font-mono tabular-nums">{bagCount}</span>
            </button>

            <button
              type="button"
              onClick={onOpenMore}
              aria-label="Open menu"
              className="flex h-11 w-11 items-center justify-center rounded-md text-[#AAA49A] hover:bg-white/[0.06] md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Inline search bar */}
        {searchOpen && (
          <div className="border-t border-[#38342F]" style={{ backgroundColor: 'var(--tursa-surface)' }}>
            <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-4 py-3 sm:px-6 lg:px-10">
              <Search className="h-4 w-4 shrink-0 text-[#AAA49A]" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  if (route !== 'shop' && e.target.value.trim()) {
                    onNavigate('shop');
                  }
                }}
                placeholder="Search clubs, nations, SKU, retro years..."
                className="w-full bg-transparent text-base text-[#E9E2D5] placeholder-[#AAA49A] focus:outline-none sm:text-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="shrink-0 min-h-[36px] px-1.5 text-xs text-[#AAA49A] hover:text-[#E9E2D5]"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="shrink-0 min-h-[36px] px-1.5 text-xs font-medium hover:underline"
                style={{ color: 'var(--tursa-accent)' }}
              >
                Done
              </button>
            </div>
          </div>
        )}
      </header>
    </div>
  );
}
