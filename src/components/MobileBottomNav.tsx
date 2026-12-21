import { Home, LayoutGrid, Menu, ShoppingBag, Tag } from 'lucide-react';
import type { RouteView } from '../types.ts';

interface MobileBottomNavProps {
  route: RouteView;
  bagCount: number;
  moreOpen: boolean;
  onNavigate: (view: RouteView, slug?: string) => void;
  onOpenBag: () => void;
  onOpenMore: () => void;
}

export function MobileBottomNav({
  route,
  bagCount,
  moreOpen,
  onNavigate,
  onOpenBag,
  onOpenMore,
}: MobileBottomNavProps) {
  const isHome = route === 'home' && !moreOpen;
  const isShop = (route === 'shop' || route === 'gifts') && !moreOpen;
  const isOffers = route === 'offers' && !moreOpen;

  const items: {
    key: string;
    label: string;
    active: boolean;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    badge?: number;
    onClick: () => void;
  }[] = [
    { key: 'home', label: 'Home', active: isHome, icon: Home, onClick: () => onNavigate('home') },
    { key: 'shop', label: 'Shop', active: isShop, icon: LayoutGrid, onClick: () => onNavigate('shop') },
    { key: 'offers', label: 'Offers', active: isOffers, icon: Tag, onClick: () => onNavigate('offers') },
    { key: 'cart', label: 'Cart', active: false, icon: ShoppingBag, badge: bagCount, onClick: onOpenBag },
    { key: 'more', label: 'More', active: moreOpen, icon: Menu, onClick: onOpenMore },
  ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.1] backdrop-blur-lg md:hidden"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--tursa-bg) 94%, transparent)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      <div className="grid h-16 grid-cols-5">
        {items.map(({ key, label, active, icon: Icon, badge, onClick }) => (
          <button
            key={key}
            type="button"
            onClick={onClick}
            aria-label={key === 'cart' ? `Open cart (${bagCount} items)` : label}
            aria-current={active ? 'page' : undefined}
            className="relative flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-1 transition-colors active:scale-95"
            style={{ color: active ? 'var(--tursa-accent)' : '#9C9890' }}
          >
            {active && (
              <span
                className="absolute inset-x-4 top-0 h-[2px] rounded-b"
                style={{ backgroundColor: 'var(--tursa-accent)' }}
              />
            )}
            <span className="relative flex items-center justify-center">
              <Icon className="h-5 w-5" strokeWidth={active ? 2.2 : 1.75} />
              {typeof badge === 'number' && badge > 0 && (
                <span
                  className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 font-mono text-[10px] font-bold leading-none tabular-nums text-[#0A0B0A]"
                  style={{ backgroundColor: 'var(--tursa-accent)' }}
                >
                  {badge > 99 ? '99+' : badge}
                </span>
              )}
            </span>
            <span className={`text-[10px] leading-none tracking-wide ${active ? 'font-semibold' : 'font-medium'}`}>
              {label}
            </span>
          </button>
        ))}
      </div>
    </nav>
  );
}
