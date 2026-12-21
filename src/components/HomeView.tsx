import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pause,
  Play,
  Tag,
} from 'lucide-react';
import type {
  Category,
  FilterAttribute,
  HeroSlide,
  Offer,
  Product,
  RouteView,
  SiteSettings,
  SizeType,
} from '../types.ts';
import {
  formatCountdown,
  formatOfferDiscountLabel,
  isSafeHttpUrl,
} from '../lib/pricing.ts';
import { KitArtwork } from './KitArtwork.tsx';
import { ProductCatalogSection } from './ProductCatalogSection.tsx';

interface HomeViewProps {
  products: Product[];
  categories: Category[];
  filterAttributes: FilterAttribute[];
  offers: Offer[];
  heroSlides: HeroSlide[];
  settings: SiteSettings;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onNavigate: (view: RouteView, slug?: string) => void;
  onNavigateDestination: (destination: string) => void;
  onQuickAdd: (product: Product, size: SizeType) => void;
  onSelectOfferAndShop: (offerId: string) => void;
}

interface UnifiedSlide {
  id: string;
  kind: 'banner' | 'offer';
  eyebrow: string;
  title: string;
  subtitle: string;
  desktopImageUrl: string;
  mobileImageUrl?: string;
  videoUrl?: string;
  ctaLabel: string;
  ctaDestination: string;
  offerId?: string;
  clickableBanner?: boolean;
  featuredLabel?: string;
  featuredPriceText?: string;
  countdownEnd?: string;
  transitionEffect: 'fade' | 'slide' | 'zoom';
}

export function HomeView({
  products,
  categories,
  filterAttributes,
  offers,
  heroSlides,
  settings,
  searchQuery,
  onSearchChange,
  onNavigate,
  onNavigateDestination,
  onQuickAdd,
  onSelectOfferAndShop,
}: HomeViewProps) {
  const [heroIndex, setHeroIndex] = useState(0);
  const [nowMs, setNowMs] = useState(Date.now());
  const [isMobile, setIsMobile] = useState(false);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const indicatorRowRef = useRef<HTMLDivElement | null>(null);
  const indicatorBtnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [indicatorLine, setIndicatorLine] = useState<{
    left: number;
    top: number;
    width: number;
    ready: boolean;
  }>({ left: 0, top: 0, width: 0, ready: false });

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const slides: UnifiedSlide[] = useMemo(() => {
    const now = Date.now();
    const bannerSlides: UnifiedSlide[] = [...heroSlides]
      .filter((s) => {
        if (!s.enabled) return false;
        if (s.scheduledStart && Date.parse(s.scheduledStart) > now) return false;
        if (s.scheduledEnd && Date.parse(s.scheduledEnd) < now) return false;
        return true;
      })
      .sort((a, b) => a.order - b.order)
      .map((s) => ({
        id: s.id,
        kind: 'banner',
        eyebrow: s.eyebrow,
        title: s.title,
        subtitle: s.subtitle,
        desktopImageUrl: s.desktopImageUrl,
        mobileImageUrl: s.mobileImageUrl,
        videoUrl: s.videoUrl,
        ctaLabel: s.ctaLabel || 'Shop All Jerseys',
        ctaDestination: s.ctaDestination || '#shop-all-products',
        clickableBanner: s.clickableBanner,
        featuredLabel: s.featuredLabel,
        featuredPriceText: s.featuredPriceText,
        countdownEnd: s.countdownEnd,
        transitionEffect: s.transitionEffect || 'fade',
      }));

    // Automatically weave active scheduled offers into the hero rotation when enabled
    const includeOffers = settings.slideshow?.showActiveOffersInHero !== false;
    const offerSlides: UnifiedSlide[] = includeOffers
      ? offers
          .filter((o) => {
            if (!o.active) return false;
            if (o.displayInHero === false) return false;
            if (o.startsAt && Date.parse(o.startsAt) > now) return false;
            if (o.endsAt && Date.parse(o.endsAt) < now) return false;
            return true;
          })
          .slice(0, 4)
          .map((offer, idx) => {
            const fallbackImg =
              offer.bannerUrl ||
              bannerSlides[idx % Math.max(1, bannerSlides.length)]?.desktopImageUrl ||
              products[idx % Math.max(1, products.length)]?.images[0] ||
              '';
            return {
              id: `offer-slide-${offer.id}`,
              kind: 'offer',
              eyebrow: `${offer.badgeLabel || 'LIVE OFFER'} · AUTOMATIC DISCOUNT`,
              title: offer.title,
              subtitle: offer.subtitle,
              desktopImageUrl: fallbackImg,
              mobileImageUrl: fallbackImg,
              ctaLabel: `Claim ${formatOfferDiscountLabel(offer)}`,
              ctaDestination: '#/offers',
              offerId: offer.id,
              clickableBanner: true,
              featuredLabel: offer.eligibility,
              featuredPriceText: formatOfferDiscountLabel(offer),
              countdownEnd: offer.countdownEnabled !== false ? offer.endsAt : undefined,
              transitionEffect: 'fade',
            };
          })
      : [];

    const combined = [...bannerSlides, ...offerSlides];
    if (combined.length > 0) return combined;

    return [
      {
        id: 'fallback',
        kind: 'banner',
        eyebrow: settings.slogan,
        title: settings.heroTitle,
        subtitle: settings.heroSubtitle,
        desktopImageUrl: products[0]?.images[0] || '',
        ctaLabel: settings.heroCtaText || 'Shop All Products',
        ctaDestination: '#shop-all-products',
        transitionEffect: 'fade',
      },
    ];
  }, [heroSlides, offers, settings, products]);

  const safeIndex = heroIndex % Math.max(1, slides.length);
  const currentSlide = slides[safeIndex];

  useEffect(() => {
    if (paused || settings.slideshow?.autoPlay === false || slides.length <= 1) return;
    const interval = Math.max(2500, settings.slideshow?.intervalMs || 6000);
    const t = setInterval(() => {
      setHeroIndex((i) => (i + 1) % slides.length);
    }, interval);
    return () => clearInterval(t);
  }, [paused, slides.length, settings.slideshow?.autoPlay, settings.slideshow?.intervalMs]);

  const measureIndicator = useCallback(() => {
    const row = indicatorRowRef.current;
    const btn = indicatorBtnRefs.current[safeIndex];
    if (!row || !btn) {
      setIndicatorLine((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }
    const rowRect = row.getBoundingClientRect();
    const labelEl = btn.querySelector('span');
    const targetRect = labelEl ? labelEl.getBoundingClientRect() : btn.getBoundingClientRect();
    setIndicatorLine({
      left: targetRect.left - rowRect.left,
      top: targetRect.bottom - rowRect.top + 6,
      width: Math.max(18, targetRect.width),
      ready: true,
    });
  }, [safeIndex]);

  useLayoutEffect(() => {
    measureIndicator();
  }, [measureIndicator, slides.length, settings.slideshow?.showIndicators]);

  useEffect(() => {
    const onResize = () => measureIndicator();
    window.addEventListener('resize', onResize);
    if (typeof document !== 'undefined' && 'fonts' in document) {
      (document as Document & { fonts?: FontFaceSet }).fonts?.ready.then(measureIndicator);
    }
    return () => window.removeEventListener('resize', onResize);
  }, [measureIndicator]);

  const triggerSlideAction = (slide: UnifiedSlide) => {
    if (slide.kind === 'offer' && slide.offerId) {
      onSelectOfferAndShop(slide.offerId);
      return;
    }
    const dest = slide.ctaDestination || '#shop-all-products';
    if (dest === '#shop-all-products') {
      document.getElementById('shop-all-products')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    onNavigateDestination(dest);
  };

  const heroImg =
    isMobile && currentSlide.mobileImageUrl
      ? currentSlide.mobileImageUrl
      : currentSlide.desktopImageUrl;
  const slideCd = currentSlide.countdownEnd
    ? formatCountdown(currentSlide.countdownEnd, nowMs)
    : null;

  return (
    <div className="animate-tursa-enter">
      {/* 3. Animated Promotional Hero Section (Only showcase above the product catalog) */}
      <section
        className="relative overflow-hidden border-b border-white/[0.08] touch-pan-y"
        style={{ backgroundColor: 'var(--tursa-bg)' }}
        aria-label="Promotional hero slideshow"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0].clientX;
          touchStartY.current = e.touches[0].clientY;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null || touchStartY.current === null || slides.length <= 1) return;
          const dx = e.changedTouches[0].clientX - touchStartX.current;
          const dy = e.changedTouches[0].clientY - touchStartY.current;
          touchStartX.current = null;
          touchStartY.current = null;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
            setHeroIndex((i) =>
              dx < 0 ? (i + 1) % slides.length : (i - 1 + slides.length) % slides.length,
            );
          }
        }}
      >
        <div className="mx-auto grid min-h-[390px] max-w-[1440px] grid-cols-1 items-stretch transition-opacity duration-500 sm:min-h-[470px] lg:min-h-[520px] lg:grid-cols-12">
          {/* Left Copy Column */}
          <div className="relative z-10 flex flex-col justify-center px-4 pb-7 pt-8 sm:px-6 sm:py-12 lg:col-span-6 lg:px-10 lg:py-16">
            <div key={currentSlide.id}>
            <p
              className="tursa-eyebrow inline-flex items-center gap-2 text-[10px] sm:text-[11px]"
              style={{
                color: currentSlide.kind === 'offer' ? 'var(--tursa-accent)' : 'var(--tursa-muted)',
              }}
            >
              {currentSlide.kind === 'offer' && <Tag className="h-3 w-3 shrink-0" />}
              <span>{currentSlide.eyebrow}</span>
            </p>

            <h1
              className={`${
                currentSlide.kind === 'offer' ? 'font-promo' : 'tursa-hero-title'
              } mt-3.5 max-w-xl break-words`}
              style={
                currentSlide.kind === 'offer'
                  ? {
                      color: 'var(--tursa-heading-color)',
                      fontSize: 'calc(var(--tursa-hero-size) * 0.92 * var(--tursa-heading-scale, 1))',
                      lineHeight: 'var(--tursa-heading-lh)',
                      fontWeight: 'var(--tursa-heading-weight)',
                    }
                  : undefined
              }
            >
              {currentSlide.title}
            </h1>

            {currentSlide.subtitle && (
              <p
                className="mt-4 max-w-md text-[13px] font-normal leading-[1.7] tracking-[0.015em] sm:mt-5 sm:text-[14px]"
                style={{ color: 'var(--tursa-muted)' }}
              >
                {currentSlide.subtitle}
              </p>
            )}

            {slideCd && !slideCd.expired && (
              <div
                className="mt-5 inline-flex w-fit items-center border px-0 py-0"
                style={{
                  borderColor: 'color-mix(in srgb, var(--tursa-accent-secondary, #50C878) 42%, transparent)',
                  backgroundColor: 'color-mix(in srgb, var(--tursa-surface) 88%, transparent)',
                }}
                aria-label="Offer countdown"
              >
                {[
                  { val: slideCd.days, unit: 'Days' },
                  { val: slideCd.hours, unit: 'Hrs' },
                  { val: slideCd.minutes, unit: 'Min' },
                  { val: slideCd.seconds, unit: 'Sec' },
                ].map((seg, i) => (
                  <div
                    key={seg.unit}
                    className={`flex min-w-[54px] flex-col items-center px-2.5 py-2 sm:min-w-[62px] sm:px-3.5 ${
                      i > 0 ? 'border-l border-white/[0.12]' : ''
                    }`}
                  >
                    <span
                      className="font-promo text-base font-medium leading-none tabular-nums sm:text-lg"
                      style={{ color: 'var(--tursa-heading-color)' }}
                    >
                      {String(seg.val).padStart(2, '0')}
                    </span>
                    <span
                      className="mt-1 text-[9px] font-medium uppercase tracking-[0.2em]"
                      style={{ color: 'var(--tursa-accent)' }}
                    >
                      {seg.unit}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3 sm:mt-7">
              <button
                type="button"
                onClick={() => triggerSlideAction(currentSlide)}
                className="inline-flex min-h-[44px] items-center gap-2.5 tursa-btn-radius tursa-accent-bg px-6 text-[11px] font-semibold uppercase tracking-[0.16em] whitespace-nowrap transition-colors sm:h-12 sm:px-8"
              >
                <span>{currentSlide.ctaLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>

              <button
                type="button"
                onClick={() => {
                  document.getElementById('shop-all-products')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex min-h-[44px] items-center gap-2 tursa-btn-radius border border-white/[0.22] px-5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#FAF8F3] whitespace-nowrap transition-colors hover:border-[var(--tursa-accent)] hover:text-[var(--tursa-accent)] sm:h-12 sm:px-6"
              >
                <span>Browse All Kits</span>
              </button>
            </div>

            </div>

            {slides.length > 1 && settings.slideshow?.showIndicators !== false && (
              <div
                ref={indicatorRowRef}
                className="relative mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 sm:mt-8 sm:gap-x-5"
                role="tablist"
                aria-label="Hero slide navigation"
              >
                {slides.map((s, idx) => {
                  const isActive = idx === safeIndex;
                  return (
                    <button
                      key={s.id}
                      ref={(el) => {
                        indicatorBtnRefs.current[idx] = el;
                      }}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-current={isActive ? 'true' : undefined}
                      onClick={() => setHeroIndex(idx)}
                      className={`inline-flex min-h-[40px] min-w-[32px] items-center justify-center px-1 pb-2 pt-1 font-promo text-[12px] leading-none tabular-nums tracking-[0.12em] transition-colors duration-300 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A8E6C1] sm:min-h-[32px] ${
                        isActive
                          ? 'font-medium text-[#A8E6C1]'
                          : 'font-normal text-[#777777] hover:text-[#F6F2E9]'
                      }`}
                      aria-label={`Show slide ${idx + 1}: ${s.title}`}
                    >
                      <span>{String(idx + 1).padStart(2, '0')}</span>
                    </button>
                  );
                })}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 top-0 h-[2px] transition-[transform,width,opacity] duration-300 ease-out"
                  style={{
                    background: 'linear-gradient(90deg, var(--tursa-accent, #A8E6C1), var(--tursa-accent-secondary, #50C878))',
                    width: `${indicatorLine.width}px`,
                    transform: `translate3d(${indicatorLine.left}px, ${indicatorLine.top}px, 0)`,
                    opacity: indicatorLine.ready ? 1 : 0,
                  }}
                />
              </div>
            )}
          </div>

          {/* Right Media Column */}
          <div className="relative flex min-h-[270px] items-center justify-center lg:col-span-6 lg:min-h-full">
            <div
              key={currentSlide.id}
              onClick={() => {
                if (currentSlide.clickableBanner) {
                  triggerSlideAction(currentSlide);
                }
              }}
              className={`relative h-full w-full overflow-hidden ${
                currentSlide.clickableBanner ? 'cursor-pointer' : ''
              }`}
            >
              {currentSlide.videoUrl && isSafeHttpUrl(currentSlide.videoUrl) ? (
                <video
                  src={currentSlide.videoUrl}
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="h-full w-full object-cover"
                />
              ) : (
                <KitArtwork
                  src={heroImg}
                  alt={currentSlide.title}
                  className={`h-full w-full object-cover object-center transition-all duration-700 ${
                    currentSlide.transitionEffect === 'zoom' ? 'scale-[1.04]' : ''
                  }`}
                />
              )}

              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(to right, var(--tursa-bg), color-mix(in srgb, var(--tursa-bg) 28%, transparent), transparent)',
                }}
              />
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background: 'linear-gradient(to top, var(--tursa-bg), transparent 42%)',
                }}
              />
            </div>

            {slides.length > 1 && settings.slideshow?.showArrows !== false && (
              <div className="absolute right-4 top-4 z-10 flex gap-2">
                {settings.slideshow?.autoPlay !== false && (
                  <button
                    type="button"
                    aria-label={paused ? 'Resume slideshow' : 'Pause slideshow'}
                    title={paused ? 'Resume slideshow' : 'Pause slideshow'}
                    onClick={() => setPaused((p) => !p)}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.18] bg-black/55 text-[#FAF8F3] backdrop-blur transition-colors hover:border-[var(--tursa-accent)] sm:h-9 sm:w-9"
                  >
                    {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Previous banner"
                  onClick={() => setHeroIndex((i) => (i - 1 + slides.length) % slides.length)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.18] bg-black/55 text-[#FAF8F3] backdrop-blur transition-colors hover:border-[var(--tursa-accent)] sm:h-9 sm:w-9"
                >
                  <ChevronLeft className="h-4 w-4" strokeWidth={1.6} />
                </button>
                <button
                  type="button"
                  aria-label="Next banner"
                  onClick={() => setHeroIndex((i) => (i + 1) % slides.length)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.18] bg-black/55 text-[#FAF8F3] backdrop-blur transition-colors hover:border-[var(--tursa-accent)] sm:h-9 sm:w-9"
                >
                  <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
                </button>
              </div>
            )}

            {(currentSlide.featuredLabel || currentSlide.featuredPriceText) && (
              <button
                type="button"
                onClick={() => triggerSlideAction(currentSlide)}
                className="absolute bottom-3 right-3 z-10 max-w-[195px] border border-white/[0.18] bg-black/75 px-3.5 py-2.5 text-right backdrop-blur-md transition-colors hover:border-[var(--tursa-accent)] sm:bottom-8 sm:right-8 sm:max-w-[245px] sm:px-4 sm:py-3"
              >
                {currentSlide.featuredLabel && (
                  <p className="line-clamp-2 text-[10px] font-medium uppercase tracking-[0.14em] text-[#F6F2E9] sm:text-[10.5px]">
                    {currentSlide.featuredLabel}
                  </p>
                )}
                {currentSlide.featuredPriceText && (
                  <p
                    className="font-promo mt-1 text-base font-medium tabular-nums sm:text-lg"
                    style={{ color: 'var(--tursa-accent)' }}
                  >
                    {currentSlide.featuredPriceText}
                  </p>
                )}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 4. Complete Shop All Products Collection with Advanced Filtering immediately below hero */}
      <ProductCatalogSection
        products={products}
        categories={categories}
        filterAttributes={filterAttributes}
        searchQuery={searchQuery}
        cardLayout={settings.theme?.cardLayout}
        headingTag="h2"
        sectionId="shop-all-products"
        onSearchChange={onSearchChange}
        onOpenProduct={(slug) => onNavigate('product', slug)}
        onQuickAdd={onQuickAdd}
      />
    </div>
  );
}
