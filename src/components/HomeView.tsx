import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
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
  isOfferLive,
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

  const isRightWeightedImg = (src: string) =>
    src.includes('hero_white_madrid_jersey') || src.includes('hero_luxury_stadium_kits');

  const heroImg =
    isMobile && currentSlide.mobileImageUrl
      ? currentSlide.mobileImageUrl
      : currentSlide.desktopImageUrl;
  const heroRightWeighted = isRightWeightedImg(heroImg);
  const slideCd = currentSlide.countdownEnd
    ? formatCountdown(currentSlide.countdownEnd, nowMs)
    : null;

  const promoOffer = useMemo(() => {
    return (
      offers.find((o) => o.type === 'goal_rush_60' && isOfferLive(o, nowMs)) ||
      offers.find((o) => isOfferLive(o, nowMs)) ||
      null
    );
  }, [offers, nowMs]);

  const promoProduct = useMemo(() => {
    if (!promoOffer) return null;
    return (
      products.find((p) => p.images?.[0] && !isRightWeightedImg(p.images[0])) ||
      products[0] ||
      null
    );
  }, [promoOffer, products]);

  const promoPhotoUrl = promoOffer
    ? promoOffer.bannerUrl || promoProduct?.images?.[0] || ''
    : '';
  const promoCd = promoOffer?.endsAt ? formatCountdown(promoOffer.endsAt, nowMs) : null;

  const featureCards = useMemo(() => {
    const list = Array.isArray(settings.featureCards) ? settings.featureCards : [];
    return [...list]
      .filter((c) => c && c.enabled !== false)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .slice(0, 4);
  }, [settings.featureCards]);

  return (
    <div className="animate-tursa-enter">
      {/* Split 2-Column Hero Slideshow: text beside photo on desktop, photo under text on mobile */}
      <section
        data-tursa-section="hero"
        className="relative overflow-hidden border-b border-[#38342F] touch-pan-y"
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
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-stretch transition-opacity duration-500 lg:min-h-[540px] lg:grid-cols-12">
          {/* Left Copy Column (top on mobile, left beside photo on desktop) */}
          <div className="order-1 relative z-10 flex flex-col justify-center px-4 pb-6 pt-8 sm:px-6 sm:py-10 lg:col-span-5 lg:px-10 lg:py-14">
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
                  className="mt-5 inline-flex w-fit items-center border border-[#38342F] bg-[#171717] px-0 py-0"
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
                        i > 0 ? 'border-l border-[#38342F]' : ''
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
                  data-tursa-btn="shopNow"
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
                  className="inline-flex min-h-[44px] items-center gap-2 tursa-btn-radius border border-[#38342F] px-5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#E9E2D5] whitespace-nowrap transition-colors hover:border-[#B9A98B] hover:text-[#B9A98B] sm:h-12 sm:px-6"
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
                      className={`inline-flex min-h-[40px] min-w-[32px] items-center justify-center px-1 pb-2 pt-1 font-promo text-[12px] leading-none tabular-nums tracking-[0.12em] transition-colors duration-300 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#B9A98B] sm:min-h-[32px] ${
                        isActive
                          ? 'font-medium text-[#E9E2D5]'
                          : 'font-normal text-[#AAA49A]/70 hover:text-[#E9E2D5]'
                      }`}
                      aria-label={`Show slide ${idx + 1}: ${s.title}`}
                    >
                      <span>{String(idx + 1).padStart(2, '0')}</span>
                    </button>
                  );
                })}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 top-0 h-[2px] bg-[#B9A98B] transition-[transform,width,opacity] duration-300 ease-out"
                  style={{
                    width: `${indicatorLine.width}px`,
                    transform: `translate3d(${indicatorLine.left}px, ${indicatorLine.top}px, 0)`,
                    opacity: indicatorLine.ready ? 1 : 0,
                  }}
                />
              </div>
            )}
          </div>

          {/* Right Media Column (under text on mobile, prominently beside text on desktop) */}
          <div className="order-2 relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-[#0D0D0D] sm:aspect-[16/10] lg:col-span-7 lg:aspect-auto lg:h-full lg:min-h-[540px]">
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
                  className={`h-full w-full object-cover transition-all duration-700 ${
                    heroRightWeighted
                      ? 'object-right scale-[1.06] origin-right'
                      : 'object-center'
                  } ${
                    currentSlide.transitionEffect === 'zoom' && !heroRightWeighted ? 'scale-[1.04]' : ''
                  }`}
                />
              )}

              {/* Minimal desktop seam fade in Night mode so the jersey stays bright and unobstructed */}
              {heroRightWeighted && (
                <div
                  className="pointer-events-none absolute inset-y-0 left-0 hidden w-16 dark:lg:block"
                  style={{
                    background:
                      'linear-gradient(to right, var(--tursa-bg), transparent)',
                  }}
                />
              )}
            </div>

            {slides.length > 1 && settings.slideshow?.showArrows !== false && (
              <div data-tursa-overlay="dark" className="absolute right-4 top-4 z-10 flex gap-2">
                {settings.slideshow?.autoPlay !== false && (
                  <button
                    type="button"
                    aria-label={paused ? 'Resume slideshow' : 'Pause slideshow'}
                    title={paused ? 'Resume slideshow' : 'Pause slideshow'}
                    onClick={() => setPaused((p) => !p)}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-[#38342F] bg-[#0D0D0D]/75 text-[#E9E2D5] backdrop-blur transition-colors hover:border-[#B9A98B] sm:h-9 sm:w-9"
                  >
                    {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Previous banner"
                  onClick={() => setHeroIndex((i) => (i - 1 + slides.length) % slides.length)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#38342F] bg-[#0D0D0D]/75 text-[#E9E2D5] backdrop-blur transition-colors hover:border-[#B9A98B] sm:h-9 sm:w-9"
                >
                  <ChevronLeft className="h-4 w-4" strokeWidth={1.6} />
                </button>
                <button
                  type="button"
                  aria-label="Next banner"
                  onClick={() => setHeroIndex((i) => (i + 1) % slides.length)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#38342F] bg-[#0D0D0D]/75 text-[#E9E2D5] backdrop-blur transition-colors hover:border-[#B9A98B] sm:h-9 sm:w-9"
                >
                  <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
                </button>
              </div>
            )}

            {(currentSlide.featuredLabel || currentSlide.featuredPriceText) && (
              <button
                type="button"
                data-tursa-overlay="dark"
                onClick={() => triggerSlideAction(currentSlide)}
                className="absolute bottom-3 right-3 z-10 max-w-[195px] border border-[#38342F] bg-[#0D0D0D]/80 px-3.5 py-2.5 text-right backdrop-blur-md transition-colors hover:border-[#B9A98B] sm:bottom-6 sm:right-6 sm:max-w-[245px] sm:px-4 sm:py-3"
              >
                {currentSlide.featuredLabel && (
                  <p className="line-clamp-2 text-[10px] font-medium uppercase tracking-[0.14em] text-[#E9E2D5] sm:text-[10.5px]">
                    {currentSlide.featuredLabel}
                  </p>
                )}
                {currentSlide.featuredPriceText && (
                  <p
                    data-tursa-overlay-accent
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

      {/* Unified Promotional & Feature Showcase matching requested layout:
          Full-width 60 Second Goal Rush banner stacked above 2x2 feature grid */}
      {(promoOffer || featureCards.length > 0) && (
        <section
          className="border-b border-[#38342F] bg-[#0D0D0D] py-8 sm:py-10 lg:py-12"
          aria-label="Featured offer and collections"
        >
          <div className="mx-auto max-w-[1440px] space-y-4 px-4 sm:space-y-5 sm:px-6 lg:px-10">
            {/* Row 1: Full-width Live Offer Banner (strictly one featured photo) */}
            {promoOffer && (
              <div
                data-tursa-section="offers"
                className="overflow-hidden tursa-card-radius border border-[#38342F] bg-[#171717]"
              >
                <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
                  <div className="flex flex-col justify-center px-5 py-8 sm:px-8 sm:py-10 lg:col-span-6 lg:px-12 lg:py-12">
                    <div className="inline-flex w-fit items-center gap-2 border border-[#713C42]/70 bg-[#713C42]/20 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E9E2D5]">
                      <Tag className="h-3 w-3 text-[#B9A98B]" />
                      <span>
                        {promoOffer.badgeLabel || 'Live Offer'} · {formatOfferDiscountLabel(promoOffer)}
                      </span>
                    </div>

                    <h2 className="font-promo mt-4 text-3xl font-medium leading-[1.08] tracking-[-0.01em] text-[#E9E2D5] sm:text-4xl lg:text-[42px]">
                      {promoOffer.title}
                    </h2>

                    <p className="mt-3 max-w-lg text-[13px] leading-[1.7] text-[#AAA49A] sm:text-[14px]">
                      {promoOffer.subtitle}
                    </p>

                    {promoCd && !promoCd.expired && (
                      <div
                        className="mt-5 inline-flex w-fit items-center border border-[#38342F] bg-[#0D0D0D]"
                        aria-label="Promotional countdown"
                      >
                        {[
                          { val: promoCd.days, unit: 'Days' },
                          { val: promoCd.hours, unit: 'Hrs' },
                          { val: promoCd.minutes, unit: 'Min' },
                          { val: promoCd.seconds, unit: 'Sec' },
                        ].map((seg, i) => (
                          <div
                            key={seg.unit}
                            className={`flex min-w-[54px] flex-col items-center px-2.5 py-2 sm:min-w-[62px] sm:px-3.5 ${
                              i > 0 ? 'border-l border-[#38342F]' : ''
                            }`}
                          >
                            <span className="font-promo text-base font-medium leading-none tabular-nums text-[#E9E2D5] sm:text-lg">
                              {String(seg.val).padStart(2, '0')}
                            </span>
                            <span className="mt-1 text-[9px] font-medium uppercase tracking-[0.2em] text-[#B9A98B]">
                              {seg.unit}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="mt-6 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        data-tursa-btn="offerClaim"
                        onClick={() => onSelectOfferAndShop(promoOffer.id)}
                        className="inline-flex min-h-[44px] items-center gap-2.5 tursa-btn-radius tursa-accent-bg px-6 text-[11px] font-semibold uppercase tracking-[0.16em] whitespace-nowrap transition-colors sm:h-12 sm:px-8"
                      >
                        <span>Claim Offer</span>
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('offers')}
                        className="inline-flex min-h-[44px] items-center gap-2 tursa-btn-radius border border-[#38342F] px-5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#E9E2D5] whitespace-nowrap transition-colors hover:border-[#B9A98B] hover:text-[#B9A98B] sm:h-12 sm:px-6"
                      >
                        <span>All Offers</span>
                      </button>
                    </div>
                  </div>

                  {promoPhotoUrl && (
                    <div className="relative bg-[#0D0D0D] lg:col-span-6">
                      <button
                        type="button"
                        onClick={() => onSelectOfferAndShop(promoOffer.id)}
                        aria-label={`Claim ${promoOffer.title}`}
                        className="group relative block aspect-[4/3] w-full overflow-hidden sm:aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[340px]"
                      >
                        <KitArtwork
                          src={promoPhotoUrl}
                          alt={promoOffer.title}
                          className={`h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03] ${
                            isRightWeightedImg(promoPhotoUrl)
                              ? 'object-right scale-[1.06] origin-right'
                              : 'object-center'
                          }`}
                        />
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0D0D0D]/85 via-[#0D0D0D]/30 to-transparent" />
                        <div
                          data-tursa-overlay="dark"
                          className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3 text-left sm:bottom-6 sm:left-6 sm:right-6"
                        >
                          <div>
                            <p
                              data-tursa-overlay-accent
                              className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#B9A98B]"
                            >
                              {formatOfferDiscountLabel(promoOffer)}
                            </p>
                            {promoProduct && (
                              <p className="mt-0.5 text-xs font-medium text-[#E9E2D5] sm:text-sm">
                                {promoProduct.clubOrNation} · {promoProduct.name}
                              </p>
                            )}
                          </div>
                          <span className="shrink-0 border border-[#38342F] bg-[#0D0D0D]/80 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-[#E9E2D5] backdrop-blur">
                            Shop Offer
                          </span>
                        </div>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Rows 2 & 3: 2x2 Feature Cards Grid (Jersey History | Special Edition / Custom Jersey | Gift Box) */}
            {featureCards.length > 0 && (
              <div
                data-tursa-section="categories"
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-5"
              >
                {featureCards.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => onNavigateDestination(card.destination)}
                    className="group relative block aspect-[16/9] w-full overflow-hidden tursa-card-radius border border-[#38342F] bg-[#171717] text-left transition-colors duration-300 hover:border-[#B9A98B] sm:aspect-[2/1] lg:aspect-[21/10]"
                  >
                    <KitArtwork
                      src={card.imageUrl}
                      alt={card.title}
                      className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(to top, rgba(13,13,13,0.9) 0%, rgba(13,13,13,0.45) 45%, rgba(13,13,13,0.18) 100%)',
                      }}
                    />
                    <div
                      data-tursa-overlay="dark"
                      className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
                    >
                      <h3 className="font-promo text-2xl font-medium tracking-[0.01em] text-[#E9E2D5] drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)] sm:text-[28px] lg:text-3xl">
                        {card.title}
                      </h3>
                      {card.subtitle && (
                        <p className="mt-1.5 text-[11px] font-medium uppercase tracking-[0.2em] text-[#E9E2D5]/85 drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)]">
                          {card.subtitle}
                        </p>
                      )}
                      <span
                        data-tursa-overlay-accent
                        className="mt-4 inline-flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.2em] text-[#B9A98B] transition-transform duration-300 group-hover:translate-x-1"
                      >
                        <span>Explore</span>
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Complete Shop All Products Collection immediately below hero */}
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
