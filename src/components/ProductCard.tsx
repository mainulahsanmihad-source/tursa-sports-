import { useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import type { Product, SizeType, ThemeConfig } from '../types.ts';
import { formatBDT } from '../lib/pricing.ts';
import { KitArtwork } from './KitArtwork.tsx';

interface ProductCardProps {
  product: Product;
  onOpenProduct: (slug: string) => void;
  onQuickAdd: (product: Product, size: SizeType) => void;
  cardLayout?: ThemeConfig['cardLayout'];
}

export function ProductCard({
  product,
  onOpenProduct,
  onQuickAdd,
  cardLayout = 'bordered',
}: ProductCardProps) {
  const [selectedSize, setSelectedSize] = useState<SizeType>(
    product.availableSizes.includes('L')
      ? 'L'
      : product.availableSizes[0] || 'M',
  );

  const outOfStock = product.stock <= 0;
  const lowStock = !outOfStock && product.stock <= 5;
  const hasDiscount =
    Boolean(product.compareAtPriceBDT) &&
    (product.compareAtPriceBDT as number) > product.basePriceBDT;
  const discountPercent = hasDiscount
    ? Math.round(
        (((product.compareAtPriceBDT as number) - product.basePriceBDT) /
          (product.compareAtPriceBDT as number)) *
          100,
      )
    : 0;

  const availabilityLabel = outOfStock
    ? 'Out of Stock'
    : lowStock
      ? `Only ${product.stock} left`
      : 'In Stock';

  const wrapperClass =
    cardLayout === 'minimal'
      ? 'group flex h-full flex-col transition-transform duration-200 hover:-translate-y-0.5'
      : cardLayout === 'standard'
        ? 'group flex h-full flex-col tursa-card-radius bg-[var(--tursa-surface)] shadow-md transition-transform duration-200 hover:-translate-y-0.5'
        : 'group flex h-full flex-col tursa-card-radius border border-white/[0.08] bg-[var(--tursa-surface)] transition-colors duration-200 hover:border-white/[0.2]';

  return (
    <article className={wrapperClass}>
      <button
        type="button"
        onClick={() => onOpenProduct(product.slug)}
        className="relative aspect-[4/3] w-full overflow-hidden tursa-card-radius bg-[#0E100E] text-left"
      >
        <KitArtwork
          src={product.images[0]}
          svgVisual={product.svgVisual}
          alt={`${product.clubOrNation} ${product.name}`}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />

        {/* Top-left subtle status / discount percentage */}
        <div className="absolute left-2 top-2 flex flex-col items-start gap-1 sm:left-3 sm:top-3">
          {discountPercent > 0 && (
            <span
              className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums text-[#0A0B0A] sm:text-[11px]"
              style={{ backgroundColor: 'var(--tursa-accent)' }}
            >
              -{discountPercent}%
            </span>
          )}
          {!discountPercent && product.badge && (
            <span className="rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#F6F2E9] backdrop-blur-sm">
              {product.badge}
            </span>
          )}
        </div>

        {/* Out of stock overlay */}
        {outOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/55">
            <span className="rounded bg-black/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-red-300">
              Out of Stock
            </span>
          </div>
        )}
      </button>

      <div className="flex flex-1 flex-col justify-between p-2.5 sm:p-4">
        <div>
          <button
            type="button"
            onClick={() => onOpenProduct(product.slug)}
            className="block w-full text-left"
          >
            <p
              className="truncate text-[9.5px] font-medium uppercase tracking-[0.16em] sm:text-[10px]"
              style={{ color: 'var(--tursa-muted)' }}
            >
              {product.clubOrNation} · {product.season}
            </p>
            <h3
              className="mt-1 line-clamp-2 min-h-[2.3rem] text-[13px] font-medium leading-snug tracking-[0.01em] transition-colors group-hover:text-[var(--tursa-accent)] sm:mt-1 sm:min-h-0 sm:line-clamp-1 sm:text-[14px]"
              style={{ color: 'var(--tursa-heading-color)' }}
            >
              {product.name}
            </h3>
          </button>

          <p
            className={`mt-1 text-[10px] font-normal tracking-[0.03em] sm:text-[11px] ${
              outOfStock
                ? 'text-red-400'
                : lowStock
                  ? 'text-amber-300'
                  : 'text-[#8C877F]'
            }`}
          >
            {availabilityLabel}
            {product.kitType ? ` · ${product.kitType}` : ''}
          </p>

          {/* Compact Size Picker */}
          <div
            className="no-scrollbar mt-2 flex items-center gap-1 overflow-x-auto pb-0.5 sm:mt-3 sm:flex-wrap sm:gap-1.5 sm:overflow-visible sm:pb-0"
            role="group"
            aria-label="Choose size"
          >
            {product.availableSizes.map((size) => (
              <button
                key={size}
                type="button"
                disabled={outOfStock}
                onClick={() => setSelectedSize(size)}
                className={`h-7 min-w-[28px] shrink-0 tursa-btn-radius border px-1.5 text-[10.5px] font-medium tracking-[0.06em] transition-colors ${
                  selectedSize === size
                    ? 'border-[var(--tursa-accent)] bg-white/[0.06] text-[var(--tursa-accent)]'
                    : 'border-white/[0.12] text-[#A39E95] hover:border-white/[0.3] hover:text-[#FAF8F3]'
                } disabled:cursor-not-allowed disabled:opacity-40`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/[0.07] pt-2.5 sm:mt-4 sm:pt-3">
          <div className="flex min-w-0 flex-col sm:flex-row sm:items-baseline sm:gap-2">
            <span
              className="text-[14px] font-medium tabular-nums tracking-[0.02em] sm:text-[15px]"
              style={{ color: 'var(--tursa-heading-color)' }}
            >
              {formatBDT(product.basePriceBDT)}
            </span>
            {hasDiscount && (
              <span className="text-[11px] tabular-nums text-[#7F7A72] line-through sm:text-xs">
                {formatBDT(product.compareAtPriceBDT as number)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => onQuickAdd(product, selectedSize)}
            aria-label={`Add ${product.clubOrNation} ${product.name} size ${selectedSize} to cart`}
            title={`Add size ${selectedSize} to bag`}
            className="inline-flex h-9 min-w-[38px] shrink-0 items-center justify-center gap-1.5 tursa-btn-radius border border-white/[0.18] px-2.5 text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#FAF8F3] transition-colors hover:border-[var(--tursa-accent)] hover:bg-[var(--tursa-accent)] hover:text-[#0A0A0A] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 sm:h-8 sm:min-w-0 sm:px-3"
          >
            <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.65} />
            <span className="hidden sm:inline">Add</span>
          </button>
        </div>
      </div>
    </article>
  );
}
