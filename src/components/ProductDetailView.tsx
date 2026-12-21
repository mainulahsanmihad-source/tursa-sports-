import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Gift,
  MessageCircle,
  Minus,
  Plus,
  Share2,
  Star,
  Truck,
  Upload,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  EditionType,
  GiftBoxDesign,
  Offer,
  Product,
  Review,
  SiteSettings,
  SizeType,
  SleeveType,
} from '../types.ts';
import { api } from '../lib/api.ts';
import {
  buildWhatsappUrl,
  formatBDT,
  formatOfferDiscountLabel,
  isGiftBoxEligibleForProduct,
  isSafeEmbedSrc,
  isSafeHttpUrl,
  previewBestAutomaticOffer,
  previewVariantUnitPrice,
} from '../lib/pricing.ts';
import { applySeoMeta, setJsonLdSchema } from '../lib/theme.ts';
import { trackEvent } from '../lib/tracking.ts';
import { KitArtwork } from './KitArtwork.tsx';
import { ProductCard } from './ProductCard.tsx';

interface ProductDetailViewProps {
  product: Product;
  allProducts: Product[];
  giftBoxes: GiftBoxDesign[];
  offers?: Offer[];
  reviews: Review[];
  settings: SiteSettings;
  onBack: () => void;
  onOpenProduct: (slug: string) => void;
  onAddToBag: (payload: {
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
  }) => void;
  onBuyNow?: (payload: {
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
  }) => void;
  onQuickAdd: (product: Product, size: SizeType) => void;
}

export function ProductDetailView({
  product,
  allProducts,
  giftBoxes,
  offers = [],
  reviews,
  settings,
  onBack,
  onOpenProduct,
  onAddToBag,
  onBuyNow,
  onQuickAdd,
}: ProductDetailViewProps) {
  const isJersey = product.productType !== 'other';
  const [imageIndex, setImageIndex] = useState(0);
  const [size, setSize] = useState<SizeType>(
    product.availableSizes.includes('L') ? 'L' : product.availableSizes[0] || 'M',
  );
  const [sleeve, setSleeve] = useState<SleeveType>(
    product.availableSleeves.includes('Half Sleeve')
      ? 'Half Sleeve'
      : product.availableSleeves[0] || 'Half Sleeve',
  );
  const [edition, setEdition] = useState<EditionType>(
    product.availableEditions.includes('BD Premium')
      ? 'BD Premium'
      : product.availableEditions[0] || 'BD Premium',
  );
  const [customSelections, setCustomSelections] = useState<Record<string, string>>({});
  const activeGiftBoxes = useMemo(
    () =>
      giftBoxes
        .filter((g) => isGiftBoxEligibleForProduct(g, product))
        .sort((a, b) => a.order - b.order),
    [giftBoxes, product],
  );
  const [giftBox, setGiftBox] = useState(false);
  const [selectedGiftBoxId, setSelectedGiftBoxId] = useState<string>('');
  const [giftRecipientName, setGiftRecipientName] = useState('');
  const [giftNote, setGiftNote] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [addedFlash, setAddedFlash] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const galleryTouchX = useRef<number | null>(null);
  const galleryTouchY = useRef<number | null>(null);

  // Review submission state
  const [revName, setRevName] = useState('');
  const [revLocation, setRevLocation] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revPhotoUrl, setRevPhotoUrl] = useState('');
  const [revUploading, setRevUploading] = useState(false);
  const [revStatus, setRevStatus] = useState('');

  const selectedGiftBox = useMemo(
    () =>
      activeGiftBoxes.find((g) => g.id === selectedGiftBoxId) || activeGiftBoxes[0] || null,
    [activeGiftBoxes, selectedGiftBoxId],
  );

  // Reset variant & gift state cleanly when navigating to a different product
  useEffect(() => {
    setSize(product.availableSizes.includes('L') ? 'L' : product.availableSizes[0] || 'M');
    setSleeve(
      product.availableSleeves.includes('Half Sleeve')
        ? 'Half Sleeve'
        : product.availableSleeves[0] || 'Half Sleeve',
    );
    setEdition(
      product.availableEditions.includes('BD Premium')
        ? 'BD Premium'
        : product.availableEditions[0] || 'BD Premium',
    );
    const nextCustom: Record<string, string> = {};
    for (const grp of product.customOptionGroups || []) {
      if (grp.values[0]) nextCustom[grp.label] = grp.values[0];
    }
    setCustomSelections(nextCustom);
    setGiftBox(false);
    setSelectedGiftBoxId('');
    setGiftRecipientName('');
    setGiftNote('');
    setQuantity(1);
  }, [product.id]);

  useEffect(() => {
    setImageIndex(0);
    setZoomed(false);
    const brand = settings.brandName || 'TURSA SPORTS';
    const url = typeof window !== 'undefined' ? window.location.href : '';
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    applySeoMeta(
      product.seoTitle || `${product.clubOrNation} ${product.name} | ${brand}`,
      product.seoDescription || product.description.slice(0, 160),
      product.images[0] || settings.seoConfig?.ogImageUrl,
    );
    setJsonLdSchema('product-detail', {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: `${product.clubOrNation} ${product.name}`,
      description: product.seoDescription || product.description,
      sku: product.sku || product.id,
      brand: { '@type': 'Brand', name: brand },
      ...(product.images.length > 0 ? { image: product.images.filter(isSafeHttpUrl) } : {}),
      offers: {
        '@type': 'Offer',
        priceCurrency: 'BDT',
        price: product.basePriceBDT,
        availability:
          product.stock > 0
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
        url,
      },
    });
    setJsonLdSchema('breadcrumb', {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/#/` },
        { '@type': 'ListItem', position: 2, name: product.category, item: `${origin}/#/shop` },
        { '@type': 'ListItem', position: 3, name: `${product.clubOrNation} ${product.name}`, item: url },
      ],
    });
    trackEvent({
      type: 'product_view',
      label: `${product.clubOrNation} ${product.name}`,
      productId: product.id,
      valueBDT: product.basePriceBDT,
    });
    return () => {
      setJsonLdSchema('product-detail', null);
      setJsonLdSchema('breadcrumb', null);
    };
  }, [product, settings.brandName, settings.seoConfig?.ogImageUrl]);

  const unitPrice = previewVariantUnitPrice(product, sleeve, edition);
  const compareAt =
    product.compareAtPriceBDT && product.compareAtPriceBDT > product.basePriceBDT
      ? product.compareAtPriceBDT +
        (edition === 'Player Edition' ? product.playerEditionSurchargeBDT : 0) +
        (sleeve === 'Full Sleeve' ? product.fullSleeveSurchargeBDT : 0)
      : null;

  const productReviews = useMemo(
    () => reviews.filter((r) => r.productId === product.id),
    [reviews, product.id],
  );

  const related = useMemo(() => {
    if (product.relatedProductIds && product.relatedProductIds.length > 0) {
      const explicit = allProducts.filter((p) => product.relatedProductIds!.includes(p.id));
      if (explicit.length > 0) return explicit.slice(0, 4);
    }
    return allProducts
      .filter((p) => p.id !== product.id && (p.category === product.category || p.isBestSeller))
      .slice(0, 4);
  }, [allProducts, product]);

  const giftUnitFee = selectedGiftBox ? selectedGiftBox.priceBDT : settings.giftBoxFeeBDT;
  const lineSubtotalBDT = unitPrice * quantity;
  const giftTotalBDT = giftBox ? giftUnitFee * quantity : 0;
  const autoOfferPreview = useMemo(
    () => previewBestAutomaticOffer(offers, product, quantity, lineSubtotalBDT),
    [offers, product, quantity, lineSubtotalBDT],
  );
  const autoDiscountBDT = autoOfferPreview.discountBDT;
  const finalPayablePreview = Math.max(0, lineSubtotalBDT - autoDiscountBDT) + giftTotalBDT;
  const productUrl = typeof window !== 'undefined' ? window.location.href : '';
  const totalPreview = finalPayablePreview;
  const variantLabel = isJersey
    ? `${size} / ${sleeve} / ${edition}`
    : Object.entries(customSelections)
        .map(([k, v]) => `${k}: ${v}`)
        .join(' / ') || size;
  const template =
    settings.whatsappConfig?.productMessageTemplate ||
    'Hello TURSA SPORTS! I want to inquire about {product} ({variant}) priced at {price}. Link: {url}';
  const formattedMsg = template
    .replace('{product}', `${product.clubOrNation} ${product.name}`)
    .replace(
      '{variant}',
      `${variantLabel}${
        giftBox ? ` + Gift Box (${selectedGiftBox?.name || 'Standard'})` : ''
      }`,
    )
    .replace('{price}', formatBDT(totalPreview))
    .replace('{url}', productUrl);

  const waHref = buildWhatsappUrl(
    settings.whatsappConfig?.number || settings.whatsappNumber,
    formattedMsg,
  );

  const buildCartPayload = () => {
    const customNote =
      !isJersey && Object.keys(customSelections).length > 0
        ? `[Options: ${Object.entries(customSelections)
            .map(([k, v]) => `${k}=${v}`)
            .join(', ')}]`
        : '';
    const mergedGiftNote = [customNote, giftBox ? giftNote.trim() : ''].filter(Boolean).join(' ');
    return {
      product,
      size,
      sleeve: isJersey ? sleeve : product.availableSleeves[0] || 'Half Sleeve',
      edition: isJersey ? edition : product.availableEditions[0] || 'BD Premium',
      giftBox,
      giftBoxId: giftBox ? selectedGiftBox?.id : undefined,
      giftBoxName: giftBox ? selectedGiftBox?.name || 'Gift Box' : undefined,
      giftBoxPricePreviewBDT: giftBox ? giftUnitFee : undefined,
      giftRecipientName: giftBox && giftRecipientName.trim() ? giftRecipientName.trim() : undefined,
      giftNote: mergedGiftNote || undefined,
      quantity,
    };
  };

  const handleAdd = () => {
    onAddToBag(buildCartPayload());
    setAddedFlash(true);
    setTimeout(() => setAddedFlash(false), 1600);
  };

  const handleBuyNow = () => {
    const payload = buildCartPayload();
    if (onBuyNow) {
      onBuyNow(payload);
    } else {
      onAddToBag(payload);
    }
  };

  const handlePhotoUpload = async (file: File) => {
    setRevUploading(true);
    try {
      const res = await api.uploadImage(file, false);
      setRevPhotoUrl(res.url);
    } catch (err) {
      setRevStatus(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setRevUploading(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevStatus('');
    try {
      const res = await api.submitReview({
        productId: product.id,
        scope: 'product',
        customerName: revName,
        location: revLocation || 'Dhaka',
        rating: revRating,
        comment: revComment,
        customerPhotoUrl: revPhotoUrl || undefined,
      });
      setRevStatus(res.message);
      setRevName('');
      setRevLocation('');
      setRevComment('');
      setRevPhotoUrl('');
    } catch (err) {
      setRevStatus(err instanceof Error ? err.message : 'Could not submit review.');
    }
  };

  const shareText = `${product.clubOrNation} ${product.name} — ${formatBDT(unitPrice)} at ${settings.brandName}`;

  return (
    <div className="animate-tursa-enter mx-auto max-w-[1400px] px-4 pb-28 pt-6 sm:px-6 md:pb-10 md:pt-10 lg:px-10">
      <button
        type="button"
        onClick={onBack}
        className="mb-5 inline-flex min-h-[40px] items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#9C9890] transition-colors hover:text-[#F6F2E9] md:mb-8"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Jerseys</span>
      </button>

      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:gap-10">
        {/* Sticky left gallery */}
        <div className="space-y-3 lg:col-span-7 lg:sticky lg:top-28 lg:self-start lg:space-y-4">
          <div
            onClick={() => setZoomed((z) => !z)}
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
              const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
              setZoomOrigin({ x, y });
            }}
            onMouseLeave={() => setZoomed(false)}
            onTouchStart={(e) => {
              if (zoomed) return;
              galleryTouchX.current = e.touches[0].clientX;
              galleryTouchY.current = e.touches[0].clientY;
            }}
            onTouchEnd={(e) => {
              if (zoomed || galleryTouchX.current === null || galleryTouchY.current === null || product.images.length <= 1) return;
              const dx = e.changedTouches[0].clientX - galleryTouchX.current;
              const dy = e.changedTouches[0].clientY - galleryTouchY.current;
              galleryTouchX.current = null;
              galleryTouchY.current = null;
              if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
                setImageIndex((i) =>
                  dx < 0
                    ? (i + 1) % product.images.length
                    : (i - 1 + product.images.length) % product.images.length,
                );
              }
            }}
            className={`relative aspect-[4/3] w-full overflow-hidden tursa-card-radius border border-white/[0.08] bg-[var(--tursa-surface)] touch-pan-y ${
              zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
            }`}
          >
            <div
              className="h-full w-full transition-transform duration-200 ease-out"
              style={{
                transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                transform: zoomed ? 'scale(1.9)' : 'scale(1)',
              }}
            >
              <KitArtwork
                src={product.images[imageIndex]}
                svgVisual={product.svgVisual}
                alt={`${product.clubOrNation} ${product.name}`}
                className="transition-opacity duration-300"
              />
            </div>
            {product.images.length > 1 && (
              <span className="pointer-events-none absolute left-3 top-3 rounded bg-black/65 px-2 py-0.5 font-mono text-[11px] tabular-nums text-[#F6F2E9] backdrop-blur">
                {imageIndex + 1} / {product.images.length}
              </span>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setZoomed((z) => !z);
              }}
              aria-label={zoomed ? 'Zoom out' : 'Zoom image'}
              className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.18] bg-black/65 text-white backdrop-blur transition-colors hover:border-[var(--tursa-accent)] md:h-8 md:w-8"
            >
              {zoomed ? <ZoomOut className="h-4 w-4 md:h-3.5 md:w-3.5" /> : <ZoomIn className="h-4 w-4 md:h-3.5 md:w-3.5" />}
            </button>
          </div>

          {product.images.length > 1 && (
            <div className="flex items-center justify-center gap-1.5 sm:hidden">
              {product.images.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`View image ${idx + 1}`}
                  onClick={() => setImageIndex(idx)}
                  className="h-1.5 rounded-full transition-all"
                  style={{
                    width: idx === imageIndex ? 22 : 7,
                    backgroundColor: idx === imageIndex ? 'var(--tursa-accent)' : 'rgba(255,255,255,0.28)',
                  }}
                />
              ))}
            </div>
          )}

          {product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setImageIndex(idx)}
                  className={`h-20 w-24 shrink-0 overflow-hidden rounded-md border transition-colors ${
                    idx === imageIndex
                      ? 'border-[var(--tursa-accent)]'
                      : 'border-white/[0.1] opacity-70 hover:opacity-100'
                  }`}
                >
                  <KitArtwork src={img} alt={`View ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}

          {/* Product video (MP4/WebM or allowlisted embed URL) */}
          {product.videoUrl && (
            <div className="overflow-hidden tursa-card-radius border border-white/[0.08] bg-[var(--tursa-surface)]">
              {isSafeEmbedSrc(product.videoUrl) ? (
                <iframe
                  src={product.videoUrl}
                  title={`${product.name} Video`}
                  className="aspect-video w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : isSafeHttpUrl(product.videoUrl) ? (
                <video
                  src={product.videoUrl}
                  controls
                  playsInline
                  preload="metadata"
                  className="aspect-video w-full bg-black object-contain"
                />
              ) : null}
            </div>
          )}
        </div>

        {/* Right purchase module */}
        <div className="lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: 'var(--tursa-accent)' }}>
              {product.clubOrNation} · {product.season} · {product.category}
            </p>
            {product.sku && (
              <span className="font-mono text-[11px] text-[#747B76]">SKU: {product.sku}</span>
            )}
          </div>
          <h1 data-tursa-product-name className="font-display mt-2 text-4xl font-medium leading-tight text-[#F6F2E9] sm:text-5xl">
            {product.name}
          </h1>

          <div className="mt-4 flex flex-wrap items-baseline gap-3">
            <span
              data-tursa-price-discounted={autoDiscountBDT > 0 ? 'true' : undefined}
              className="font-mono text-3xl font-semibold tabular-nums text-[#F6F2E9]"
            >
              {formatBDT(autoDiscountBDT > 0 ? Math.max(0, unitPrice - Math.round(autoDiscountBDT / quantity)) : unitPrice)}
            </span>
            {(autoDiscountBDT > 0 || compareAt) && (
              <span data-tursa-price-original className="font-mono text-base tabular-nums text-[#747B76] line-through">
                {formatBDT(autoDiscountBDT > 0 ? unitPrice : compareAt!)}
              </span>
            )}
            {autoOfferPreview.offer && autoDiscountBDT > 0 && (
              <span
                data-tursa-badge="discount"
                className="rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] bg-[#A8E6C1] text-[#0A0A0A]"
              >
                {formatOfferDiscountLabel(autoOfferPreview.offer)}
              </span>
            )}
            <span
              data-tursa-badge={product.stock <= 0 ? 'out-of-stock' : undefined}
              className={`ml-auto text-xs font-medium ${
                product.stock > 5
                  ? 'text-[var(--tursa-accent)]'
                  : product.stock > 0
                    ? 'text-amber-400'
                    : 'rounded px-2 py-0.5 text-red-300 bg-red-950/60'
              }`}
            >
              {product.stock > 0 ? `${product.stock} pcs in stock` : 'Out of stock'}
            </span>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-[#B2B8B3]">{product.description}</p>
          <p className="mt-2 text-xs text-[#8C938E]">{product.fabricNotes}</p>

          <div className="mt-7 space-y-6 border-t border-white/[0.08] pt-6">
            {isJersey && (
              <>
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold uppercase tracking-[0.12em] text-[#D8DDD9]">Edition</span>
                    <span className="text-[#9C9890]">Player Edition +{formatBDT(product.playerEditionSurchargeBDT)}</span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                    {product.availableEditions.map((ed) => (
                      <button
                        key={ed}
                        type="button"
                        data-tursa-size-btn={edition === ed ? 'active' : 'idle'}
                        onClick={() => setEdition(ed)}
                        className={`h-11 rounded-md border text-xs font-semibold transition-colors ${
                          edition === ed
                            ? 'border-[var(--tursa-accent)] bg-white/[0.06] text-[var(--tursa-accent)]'
                            : 'border-white/[0.12] bg-[var(--tursa-surface)] text-[#C8CFCB] hover:border-white/[0.3]'
                        }`}
                      >
                        {ed}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold uppercase tracking-[0.12em] text-[#D8DDD9]">Sleeve Length</span>
                    <span className="text-[#9C9890]">Full Sleeve +{formatBDT(product.fullSleeveSurchargeBDT)}</span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                    {product.availableSleeves.map((sl) => (
                      <button
                        key={sl}
                        type="button"
                        data-tursa-size-btn={sleeve === sl ? 'active' : 'idle'}
                        onClick={() => setSleeve(sl)}
                        className={`h-11 rounded-md border text-xs font-semibold transition-colors ${
                          sleeve === sl
                            ? 'border-[var(--tursa-accent)] bg-white/[0.06] text-[var(--tursa-accent)]'
                            : 'border-white/[0.12] bg-[var(--tursa-surface)] text-[#C8CFCB] hover:border-white/[0.3]'
                        }`}
                      >
                        {sl}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {!isJersey && (product.customOptionGroups || []).map((grp) => (
              <div key={grp.label}>
                <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#D8DDD9]">
                  {grp.label}
                </span>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {grp.values.map((val) => {
                    const active = customSelections[grp.label] === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        data-tursa-size-btn={active ? 'active' : 'idle'}
                        onClick={() => setCustomSelections((prev) => ({ ...prev, [grp.label]: val }))}
                        className={`h-10 rounded-md border px-3.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'border-[#C5A36B] bg-[linear-gradient(135deg,#D8BB83_0%,#B08D57_50%,#967442_100%)] text-white shadow-sm'
                            : 'border-white/[0.12] bg-[var(--tursa-surface)] text-[#C8CFCB] hover:border-white/[0.3]'
                        }`}
                      >
                        {val}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {product.availableSizes.length > 0 && (
              <div>
                <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#D8DDD9]">Size</span>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {product.availableSizes.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      data-tursa-size-btn={size === sz ? 'active' : 'idle'}
                      onClick={() => setSize(sz)}
                      className={`h-10 min-w-[52px] rounded-md border font-mono text-xs font-semibold transition-colors ${
                        size === sz
                          ? 'border-[#C5A36B] bg-[linear-gradient(135deg,#D8BB83_0%,#B08D57_50%,#967442_100%)] text-white shadow-sm'
                          : 'border-white/[0.12] bg-[var(--tursa-surface)] text-[#C8CFCB] hover:border-white/[0.3]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {product.giftBoxEligible !== false && (
                <button
                  type="button"
                  onClick={() => {
                    setGiftBox((v) => {
                      const next = !v;
                      if (next && !selectedGiftBoxId && activeGiftBoxes[0]) {
                        setSelectedGiftBoxId(activeGiftBoxes[0].id);
                      }
                      return next;
                    });
                  }}
                  className={`flex h-11 items-center justify-center gap-2 rounded-md border px-3 text-xs font-semibold transition-colors ${
                    giftBox
                      ? 'border-[var(--tursa-accent)] bg-white/[0.06] text-[var(--tursa-accent)]'
                      : 'border-white/[0.12] bg-[var(--tursa-surface)] text-[#C8CFCB] hover:border-white/[0.3]'
                  }`}
                >
                  <Gift className="h-4 w-4" />
                  <span>Gift Box (+{formatBDT(giftUnitFee)})</span>
                </button>
              )}

              <div className="flex h-11 items-center justify-between rounded-md border border-white/[0.12] bg-[var(--tursa-surface)] px-3">
                <span className="text-xs text-[#9C9890]">Qty</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="text-[#C8CFCB] hover:text-[#F6F2E9]"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-6 text-center font-mono text-sm tabular-nums">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                    aria-label="Increase quantity"
                    className="text-[#C8CFCB] hover:text-[#F6F2E9]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {giftBox && product.giftBoxEligible !== false && (
              <div className="space-y-3 rounded-lg border border-[var(--tursa-accent)]/35 bg-[var(--tursa-surface)] p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em]" style={{ color: 'var(--tursa-accent)' }}>
                    Choose Gift Box Design
                  </p>
                  <span className="font-mono text-xs text-[#C8CFCB]">
                    +{formatBDT(giftUnitFee)} / pc
                  </span>
                </div>
                {activeGiftBoxes.length > 0 && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {activeGiftBoxes.map((box) => {
                      const active = (selectedGiftBox?.id || '') === box.id;
                      return (
                        <button
                          key={box.id}
                          type="button"
                          onClick={() => setSelectedGiftBoxId(box.id)}
                          className={`rounded-md border p-2.5 text-left text-xs transition-colors ${
                            active
                              ? 'border-[var(--tursa-accent)] bg-white/[0.06]'
                              : 'border-white/[0.1] bg-[#0E100E] hover:border-white/[0.3]'
                          }`}
                        >
                          {box.imageUrl && isSafeHttpUrl(box.imageUrl) && (
                            <img
                              src={box.imageUrl}
                              alt={box.name}
                              className="mb-2 h-16 w-full rounded object-cover"
                            />
                          )}
                          <p className="line-clamp-1 font-semibold text-[#F6F2E9]">{box.name}</p>
                          <p className="mt-0.5 font-mono text-[11px]" style={{ color: 'var(--tursa-accent)' }}>
                            {formatBDT(box.priceBDT)} · {box.stock} left
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={giftRecipientName}
                    onChange={(e) => setGiftRecipientName(e.target.value)}
                    placeholder="Recipient name (optional)"
                    maxLength={80}
                    className="h-9 w-full rounded-md border border-white/[0.12] bg-[#0E100E] px-3 text-xs text-[#F6F2E9] focus:border-[var(--tursa-accent)] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={giftNote}
                    onChange={(e) => setGiftNote(e.target.value)}
                    placeholder="Gift card message (optional)"
                    maxLength={220}
                    className="h-9 w-full rounded-md border border-white/[0.12] bg-[#0E100E] px-3 text-xs text-[#F6F2E9] focus:border-[var(--tursa-accent)] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* Real-time Price Breakdown */}
            <div className="rounded-lg border border-white/[0.08] bg-[var(--tursa-surface)] p-3.5 text-xs space-y-1.5">
              <div className="flex items-center justify-between text-[#9C9890]">
                <span>Item Price ({quantity} × {formatBDT(unitPrice)})</span>
                <span className={`font-mono tabular-nums ${autoDiscountBDT > 0 ? 'line-through' : 'text-[#F6F2E9]'}`}>
                  {formatBDT(lineSubtotalBDT)}
                </span>
              </div>
              {autoOfferPreview.offer && autoDiscountBDT > 0 && (
                <div className="flex items-center justify-between font-medium" style={{ color: 'var(--tursa-accent)' }}>
                  <span className="truncate pr-2">
                    Auto Offer: {autoOfferPreview.offer.title} ({formatOfferDiscountLabel(autoOfferPreview.offer)})
                  </span>
                  <span className="font-mono tabular-nums">-{formatBDT(autoDiscountBDT)}</span>
                </div>
              )}
              {giftBox && (
                <div className="flex items-center justify-between text-[#9C9890]">
                  <span>Gift Box ({selectedGiftBox?.name || 'Standard'})</span>
                  <span className="font-mono tabular-nums text-[#F6F2E9]">+{formatBDT(giftTotalBDT)}</span>
                </div>
              )}
              <div className="flex items-center justify-between border-t border-white/[0.08] pt-2 text-sm font-semibold">
                <span className="text-[#F6F2E9]">Estimated Total</span>
                <span className="font-mono tabular-nums" style={{ color: 'var(--tursa-accent)' }}>
                  {formatBDT(finalPayablePreview)}
                </span>
              </div>
              <p className="text-[10px] text-[#7D847F]">
                Final total &amp; best eligible offer are confirmed at checkout before delivery charges.
              </p>
            </div>

            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  data-tursa-btn="addToCart"
                  disabled={product.stock <= 0}
                  onClick={handleAdd}
                  className="flex h-12 items-center justify-center gap-2 tursa-btn-radius border border-white/[0.16] bg-[var(--tursa-surface)] text-sm font-semibold text-[#F6F2E9] transition-colors hover:border-[var(--tursa-accent)] disabled:opacity-40"
                >
                  {addedFlash ? (
                    <>
                      <Check className="h-4 w-4" style={{ color: 'var(--tursa-accent)' }} />
                      <span>Added</span>
                    </>
                  ) : (
                    <span>Add to Cart</span>
                  )}
                </button>
                <button
                  type="button"
                  data-tursa-btn="buyNow"
                  disabled={product.stock <= 0}
                  onClick={handleBuyNow}
                  className="flex h-12 items-center justify-center gap-2 tursa-btn-radius tursa-accent-bg text-sm font-semibold disabled:opacity-40"
                >
                  <Zap className="h-4 w-4" />
                  <span>{product.stock <= 0 ? 'Out of Stock' : `Buy Now · ${formatBDT(totalPreview)}`}</span>
                </button>
              </div>

              <a
                href={waHref}
                target="_blank"
                rel="noreferrer"
                data-tursa-btn="whatsapp"
                className="flex h-11 w-full items-center justify-center gap-2 tursa-btn-radius border border-white/[0.14] bg-[var(--tursa-surface)] text-sm font-medium text-[#F6F2E9] transition-colors hover:border-[var(--tursa-accent)]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>WhatsApp Product Inquiry</span>
              </a>

              {/* Delivery Info Summary */}
              <div className="rounded-lg border border-white/[0.08] bg-[var(--tursa-surface)] p-3.5 text-xs">
                <div className="flex items-center gap-2 font-semibold text-[#F6F2E9]">
                  <Truck className="h-4 w-4 shrink-0" style={{ color: 'var(--tursa-accent)' }} />
                  <span>Delivery Across Bangladesh</span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] text-[#A8AEA9]">
                  <div className="rounded bg-[#0D0F0D] px-2.5 py-2">
                    <p className="font-medium text-[#E4E7E4]">
                      {settings.paymentDeliveryConfig?.insideDhakaLabel || 'Inside Dhaka'}
                    </p>
                    <p className="mt-0.5 font-mono text-[#A8E6C1]">
                      {formatBDT(settings.insideDhakaDeliveryBDT)}
                    </p>
                    <p className="text-[10px] text-[#7D847F]">
                      {settings.paymentDeliveryConfig?.estimatedDhakaDays || '1–2 days'}
                    </p>
                  </div>
                  <div className="rounded bg-[#0D0F0D] px-2.5 py-2">
                    <p className="font-medium text-[#E4E7E4]">
                      {settings.paymentDeliveryConfig?.outsideDhakaLabel || 'Outside Dhaka'}
                    </p>
                    <p className="mt-0.5 font-mono text-[#A8E6C1]">
                      {formatBDT(settings.outsideDhakaDeliveryBDT)}
                    </p>
                    <p className="text-[10px] text-[#7D847F]">
                      {settings.paymentDeliveryConfig?.estimatedOutsideDays || '2–4 days'}
                    </p>
                  </div>
                </div>
                <p className="mt-2 text-[11px] text-[#8E9590]">
                  Cash on Delivery available nationwide · Easy size exchange within 3 days.
                </p>
              </div>

              {settings.socialConfig?.enableShareButtons !== false && (
                <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                  <span className="text-[#747B76]">Share:</span>
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(productUrl)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded border border-white/[0.1] px-2.5 py-1 text-[#C8CFCB] hover:border-white/[0.3]"
                  >
                    Facebook
                  </a>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${productUrl}`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded border border-white/[0.1] px-2.5 py-1 text-[#C8CFCB] hover:border-white/[0.3]"
                  >
                    WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(productUrl);
                        setCopiedLink(true);
                        setTimeout(() => setCopiedLink(false), 1800);
                      } catch {
                        // ignore
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded border border-white/[0.1] px-2.5 py-1 text-[#C8CFCB] hover:border-white/[0.3]"
                  >
                    <Share2 className="h-3 w-3" />
                    <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Product Reviews */}
      <section className="mt-20 border-t border-white/[0.08] pt-14">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="font-display text-3xl font-medium text-[#F6F2E9]">
              Customer Reviews
            </h2>
            {productReviews.length === 0 ? (
              <p className="mt-4 text-sm text-[#9C9890]">
                Be the first supporter to review this jersey.
              </p>
            ) : (
              <div className="mt-6 space-y-4">
                {productReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-lg border border-white/[0.08] bg-[var(--tursa-surface)] p-5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#F6F2E9]">
                        {rev.customerName}{' '}
                        <span className="font-normal text-[#9C9890]">· {rev.location}</span>
                      </span>
                      <div className="flex gap-0.5" style={{ color: 'var(--tursa-accent)' }}>
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star key={i} className="h-3.5 w-3.5 fill-current" />
                        ))}
                      </div>
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#C8CFCB]">{rev.comment}</p>
                    {(rev.customerPhotoUrl || rev.screenshotUrl) && (
                      <div className="mt-3 flex gap-3">
                        {rev.customerPhotoUrl && (
                          <img
                            src={rev.customerPhotoUrl}
                            alt="Customer photo"
                            className="h-20 w-20 rounded border border-white/[0.1] object-cover"
                          />
                        )}
                        {rev.screenshotUrl && (
                          <img
                            src={rev.screenshotUrl}
                            alt="Verified screenshot"
                            className="h-20 w-20 rounded border border-white/[0.1] object-cover"
                          />
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={handleReviewSubmit}
            className="space-y-3 rounded-lg border border-white/[0.08] bg-[var(--tursa-surface)] p-6 lg:col-span-5"
          >
            <h3 className="text-base font-semibold text-[#F6F2E9]">Write a Review</h3>
            <input
              required
              type="text"
              value={revName}
              onChange={(e) => setRevName(e.target.value)}
              placeholder="Your name"
              className="h-10 w-full rounded-md border border-white/[0.12] bg-[#0E100E] px-3 text-sm text-[#F6F2E9] focus:border-[var(--tursa-accent)] focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={revLocation}
                onChange={(e) => setRevLocation(e.target.value)}
                placeholder="City / Campus"
                className="h-10 w-full rounded-md border border-white/[0.12] bg-[#0E100E] px-3 text-sm text-[#F6F2E9] focus:border-[var(--tursa-accent)] focus:outline-none"
              />
              <select
                value={revRating}
                onChange={(e) => setRevRating(Number(e.target.value))}
                className="h-10 w-full rounded-md border border-white/[0.12] bg-[#0E100E] px-3 text-sm text-[#F6F2E9] focus:border-[var(--tursa-accent)] focus:outline-none"
              >
                <option value={5}>5 Stars</option>
                <option value={4}>4 Stars</option>
                <option value={3}>3 Stars</option>
                <option value={2}>2 Stars</option>
                <option value={1}>1 Star</option>
              </select>
            </div>
            <textarea
              required
              rows={3}
              value={revComment}
              onChange={(e) => setRevComment(e.target.value)}
              placeholder="How did the fabric, fit, and delivery feel?"
              className="w-full rounded-md border border-white/[0.12] bg-[#0E100E] px-3 py-2 text-sm text-[#F6F2E9] focus:border-[var(--tursa-accent)] focus:outline-none"
            />
            <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-white/[0.16] px-3 py-2 text-xs text-[#9C9890] hover:border-[var(--tursa-accent)]">
              <Upload className="h-3.5 w-3.5" />
              <span>{revUploading ? 'Uploading photo...' : revPhotoUrl ? 'Photo attached ✓' : 'Attach customer photo (optional)'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handlePhotoUpload(f);
                }}
              />
            </label>
            <button
              type="submit"
              data-tursa-btn="submit"
              className="tursa-btn-gold h-11 w-full text-xs font-semibold uppercase tracking-[0.1em]"
            >
              Submit Review
            </button>
            {revStatus && <p className="text-xs" style={{ color: 'var(--tursa-accent)' }}>{revStatus}</p>}
          </form>
        </div>
      </section>

      {related.length > 0 && (
        <section className="mt-20 border-t border-white/[0.08] pt-14">
          <h2 className="font-display text-3xl font-medium text-[#F6F2E9]">
            Related Jerseys
          </h2>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                cardLayout={settings.theme?.cardLayout}
                onOpenProduct={onOpenProduct}
                onQuickAdd={onQuickAdd}
              />
            ))}
          </div>
        </section>
      )}

      {/* Sticky Mobile Bottom Purchase Bar */}
      <div
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.12] px-3 pt-2.5 backdrop-blur-lg md:hidden"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--tursa-bg) 95%, transparent)',
          paddingBottom: 'calc(0.625rem + env(safe-area-inset-bottom, 0px))',
        }}
      >
        <div className="flex items-center gap-2">
          <div className="min-w-0 shrink-0 pr-1">
            <p className="text-[10px] uppercase tracking-wider text-[#9C9890]">
              {size} · {edition === 'Player Edition' ? 'Player' : 'BD Prem'}
            </p>
            <p className="font-mono text-sm font-bold tabular-nums text-[#F6F2E9]">
              {formatBDT(totalPreview)}
            </p>
          </div>
          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={handleAdd}
            className="flex min-h-[44px] flex-1 items-center justify-center rounded-md border border-white/[0.16] bg-[var(--tursa-surface)] px-2.5 text-xs font-semibold text-[#F6F2E9] disabled:opacity-40"
          >
            {addedFlash ? 'Added ✓' : 'Add to Cart'}
          </button>
          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={handleBuyNow}
            data-tursa-btn="buyNow"
            className="tursa-btn-gold flex min-h-[44px] flex-[1.2] items-center justify-center gap-1 px-3 text-xs font-semibold uppercase tracking-[0.06em] disabled:opacity-40"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>{product.stock <= 0 ? 'Sold Out' : 'Buy Now'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
