import type {
  EditionType,
  Offer,
  Product,
  SiteSettings,
  SleeveType,
} from '../types.ts';

export function formatBDT(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `৳${safe.toLocaleString('en-US')}`;
}

export function previewVariantUnitPrice(
  product: Product,
  sleeve: SleeveType,
  edition: EditionType,
): number {
  const editionAdd =
    edition === 'Player Edition' ? product.playerEditionSurchargeBDT : 0;
  const sleeveAdd =
    sleeve === 'Full Sleeve' ? product.fullSleeveSurchargeBDT : 0;
  return product.basePriceBDT + editionAdd + sleeveAdd;
}

export function buildWhatsappUrl(whatsappNumber: string, message: string): string {
  const digits = whatsappNumber.replace(/[^\d]/g, '') || '8801700000000';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildGoogleFormUrl(
  settings: SiteSettings,
  fields: {
    orderNumber?: string;
    customerName?: string;
    phone?: string;
    itemsSummary?: string;
    variants?: string;
    giftBox?: string;
    offerApplied?: string;
    finalTotal?: string;
    address?: string;
  },
): string {
  const base = settings.googleFormBaseUrl.trim();
  if (!base) return '#';
  const params = new URLSearchParams();
  params.set('usp', 'pp_url');
  const map = settings.googleFormEntries;
  if (fields.orderNumber && map.orderNumber) params.set(map.orderNumber, fields.orderNumber);
  if (fields.customerName && map.customerName) params.set(map.customerName, fields.customerName);
  if (fields.phone && map.phone) params.set(map.phone, fields.phone);
  if (fields.itemsSummary && map.itemsSummary) params.set(map.itemsSummary, fields.itemsSummary);
  if (fields.variants && map.variants) params.set(map.variants, fields.variants);
  if (fields.giftBox && map.giftBox) params.set(map.giftBox, fields.giftBox);
  if (fields.offerApplied && map.offerApplied) params.set(map.offerApplied, fields.offerApplied);
  if (fields.finalTotal && map.finalTotal) params.set(map.finalTotal, fields.finalTotal);
  if (fields.address && map.address) params.set(map.address, fields.address);
  const sep = base.includes('?') ? '&' : '?';
  return `${base}${sep}${params.toString()}`;
}

export function isOfferLive(offer: Offer, nowMs = Date.now()): boolean {
  if (!offer.active) return false;
  if (offer.startsAt) {
    const startMs = Date.parse(offer.startsAt);
    if (Number.isFinite(startMs) && startMs > nowMs) return false;
  }
  const endMs = Date.parse(offer.endsAt);
  return Number.isFinite(endMs) ? endMs > nowMs : false;
}

export function formatOfferDiscountLabel(offer: Offer): string {
  if (offer.discountType === 'fixed' && (offer.flatDiscountBDT || 0) > 0) {
    return `${formatBDT(offer.flatDiscountBDT || 0)} OFF`;
  }
  return `${offer.discountPercent}% OFF`;
}

export function formatCountdown(targetIso: string, nowMs: number) {
  const diff = Math.max(0, Date.parse(targetIso) - nowMs);
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1000);
  return {
    expired: diff === 0,
    days: String(days).padStart(2, '0'),
    hours: String(hours).padStart(2, '0'),
    minutes: String(minutes).padStart(2, '0'),
    seconds: String(seconds).padStart(2, '0'),
  };
}

export function isSafeHttpUrl(raw: string | undefined | null): boolean {
  if (!raw) return false;
  if (raw.startsWith('/') || raw.startsWith('#/')) return true;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeEmbedSrc(raw: string | undefined | null): boolean {
  if (!raw) return false;
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:') return false;
    const h = u.hostname.toLowerCase();
    const p = u.pathname.toLowerCase();
    return (
      ((h === 'www.google.com' || h === 'maps.google.com') && p.startsWith('/maps/embed')) ||
      ((h === 'www.youtube.com' || h === 'www.youtube-nocookie.com') && p.startsWith('/embed/')) ||
      (h === 'www.tiktok.com' && p.startsWith('/embed/')) ||
      (h === 'www.instagram.com' && p.includes('/embed')) ||
      (h === 'www.facebook.com' && p.includes('/plugins/'))
    );
  } catch {
    return false;
  }
}

export function isGiftBoxEligibleForProduct(
  box: {
    active: boolean;
    stock: number;
    assignedProductIds?: string[];
    assignedCategoryIds?: string[];
  },
  product?: { id: string; categoryId?: string } | null,
): boolean {
  if (!box.active || box.stock <= 0) return false;
  if (!product) return true;
  const hasProdScope = Array.isArray(box.assignedProductIds) && box.assignedProductIds.length > 0;
  const hasCatScope = Array.isArray(box.assignedCategoryIds) && box.assignedCategoryIds.length > 0;
  if (!hasProdScope && !hasCatScope) return true;
  const prodMatch = hasProdScope && box.assignedProductIds!.includes(product.id);
  const catMatch =
    hasCatScope && Boolean(product.categoryId) && box.assignedCategoryIds!.includes(product.categoryId!);
  return prodMatch || catMatch;
}

export function previewBestAutomaticOffer(
  offers: Offer[],
  product: Product,
  quantity: number,
  subtotalBDT: number,
  nowMs = Date.now(),
): { offer: Offer | null; discountBDT: number } {
  const autoTypes = new Set(['goal_rush_60', 'couple_goal_15', 'all_kit_10', 'match_special', 'custom_promo']);
  let bestOffer: Offer | null = null;
  let bestDiscount = 0;
  let bestPriority = -Infinity;

  for (const offer of offers) {
    if (!isOfferLive(offer, nowMs)) continue;
    if (!autoTypes.has(offer.type)) continue;
    if (quantity < (offer.minQty || 1)) continue;
    if ((offer.minOrderValueBDT || 0) > 0 && subtotalBDT < (offer.minOrderValueBDT || 0)) continue;
    if ((offer.usageLimit || 0) > 0 && (offer.claimsCount || 0) >= (offer.usageLimit || 0)) continue;

    const hasProdScope = Array.isArray(offer.targetProductIds) && offer.targetProductIds.length > 0;
    const hasCatScope = Array.isArray(offer.targetCategoryIds) && offer.targetCategoryIds.length > 0;
    if (hasProdScope || hasCatScope) {
      const prodMatch = hasProdScope && offer.targetProductIds!.includes(product.id);
      const catMatch =
        hasCatScope && Boolean(product.categoryId) && offer.targetCategoryIds!.includes(product.categoryId!);
      if (!prodMatch && !catMatch) continue;
    }

    let discount = 0;
    if (offer.discountType === 'fixed' && (offer.flatDiscountBDT || 0) > 0) {
      discount = Math.min(subtotalBDT, Math.round(offer.flatDiscountBDT || 0));
    } else if (offer.discountPercent > 0) {
      discount = Math.round((subtotalBDT * offer.discountPercent) / 100);
      if ((offer.maxDiscountBDT || 0) > 0) {
        discount = Math.min(discount, Math.round(offer.maxDiscountBDT!));
      }
      discount = Math.min(subtotalBDT, discount);
    }

    const priority = offer.priority ?? 0;
    if (discount > bestDiscount || (discount === bestDiscount && discount > 0 && priority > bestPriority)) {
      bestOffer = offer;
      bestDiscount = discount;
      bestPriority = priority;
    }
  }

  return { offer: bestOffer, discountBDT: bestDiscount };
}

