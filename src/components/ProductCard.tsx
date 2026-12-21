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
      ? 'group flex h-full flex-col bg-[#202020]/60 transition-colors duration-200 hover:bg-[#202020]'
      : cardLayout === 'standard'
        ? 'group flex h-full flex-col rounded-[2px] bg-[#202020] transition-colors duration-200'
        : 'group flex h-full flex-col rounded-[2px] border border-[#38342F] bg-[#202020] transition-colors duration-200 hover:border-[#B9A98B]';

  return (
    <article
      data-tursa-card={product.productType === 'other' ? 'product-other' : 'product'}
      className={wrapperClass}
    >
      <button
        type="button"
        onClick={() => onOpenProduct(product.slug)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#171717] text-left"
      >
        <KitArtwork
          src={product.images[0]}
          svgVisual={product.svgVisual}
          alt={`${product.clubOrNation} ${product.name}`}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />

        {/* Single subtle top-left offer/status label */}
        <div
          data-tursa-overlay="dark"
          className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1 sm:left-3 sm:top-3"
        >
          {discountPercent > 0 && (
            <span
              data-tursa-badge="discount"
              className="bg-[#713C42] px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums tracking-wide text-[#E9E2D5]"
            >
              -{discountPercent}%
            </span>
          )}
          {!discountPercent && product.badge && (
            <span
              data-tursa-badge="new"
              className="border border-[#38342F] bg-[#0D0D0D]/85 px-2 py-0.5 text-[9.5px] font-medium uppercase tracking-[0.14em] text-[#E9E2D5]"
            >
              {product.badge}
            </span>
          )}
        </div>

        {/* Out of stock overlay */}
        {outOfStock && (
          <div
            data-tursa-overlay="dark"
            className="absolute inset-0 flex items-center justify-center bg-[#0D0D0D]/70"
          >
            <span
              data-tursa-badge="out-of-stock"
              className="border border-[#713C42] bg-[#0D0D0D]/90 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-[#E9E2D5]"
            >
              Out of Stock
            </span>
          </div>
        )}
      </button>

      <div className="flex flex-1 flex-col justify-between p-3 sm:p-4">
        <div>
          <button
            type="button"
            onClick={() => onOpenProduct(product.slug)}
            className="block w-full text-left"
          >
            <p className="truncate text-[10px] font-medium uppercase tracking-[0.16em] text-[#AAA49A]">
              {product.clubOrNation} · {product.season}
            </p>
            <h3
              data-tursa-product-name
              className="mt-1 line-clamp-2 min-h-[2.3rem] text-[13.5px] font-medium leading-snug tracking-[0.01em] text-[#E9E2D5] transition-colors group-hover:text-[#B9A98B] sm:min-h-0 sm:line-clamp-1 sm:text-[14.5px]"
            >
              {product.name}
            </h3>
          </button>

          <p
            className={`mt-1 text-[10.5px] font-normal tracking-[0.04em] ${
              outOfStock ? 'text-[#C8848B]' : 'text-[#AAA49A]'
            }`}
          >
            {availabilityLabel}
            {product.kitType ? ` · ${product.kitType}` : ''}
          </p>

          {/* Compact Size Picker */}
          <div
            className="no-scrollbar mt-2.5 flex items-center gap-1 overflow-x-auto pb-0.5 sm:mt-3 sm:flex-wrap sm:gap-1.5 sm:overflow-visible sm:pb-0"
            role="group"
            aria-label="Choose size"
          >
            {product.availableSizes.map((size) => (
              <button
                key={size}
                type="button"
                data-tursa-size-btn={selectedSize === size ? 'active' : 'idle'}
                disabled={outOfStock}
                onClick={() => setSelectedSize(size)}
                className={`h-7 min-w-[28px] shrink-0 rounded-[2px] border px-1.5 text-[10.5px] font-medium tracking-[0.06em] transition-colors ${
                  selectedSize === size
                    ? 'border-[#B9A98B] bg-[#E9E2D5] text-[#111111]'
                    : 'border-[#38342F] text-[#AAA49A] hover:border-[#B9A98B] hover:text-[#E9E2D5]'
                } disabled:cursor-not-allowed disabled:opacity-40`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[#38342F] pt-3 sm:mt-4">
          <div className="flex min-w-0 flex-col sm:flex-row sm:items-baseline sm:gap-2">
            <span className="font-sans text-[14.5px] font-medium tabular-nums tracking-[0.02em] text-[#E9E2D5] sm:text-[15px]">
              {formatBDT(product.basePriceBDT)}
            </span>
            {hasDiscount && (
              <span
                data-tursa-price-original
                className="text-[11px] tabular-nums text-[#AAA49A] line-through sm:text-xs"
              >
                {formatBDT(product.compareAtPriceBDT as number)}
              </span>
            )}
          </div>

          <button
            type="button"
            data-tursa-btn="addToCart"
            disabled={outOfStock}
            onClick={() => onQuickAdd(product, selectedSize)}
            aria-label={`Add ${product.clubOrNation} ${product.name} size ${selectedSize} to cart`}
            title={`Add size ${selectedSize} to bag`}
            className="inline-flex h-9 min-w-[38px] shrink-0 items-center justify-center gap-1.5 rounded-[2px] border border-[#38342F] bg-[#E9E2D5] px-2.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#111111] transition-colors hover:bg-[#D8CDBA] hover:border-[#B9A98B] disabled:cursor-not-allowed disabled:opacity-40 sm:h-8 sm:min-w-0 sm:px-3"
          >
            <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span className="hidden sm:inline">Add</span>
          </button>
        </div>
      </div>
    </article>
  );
}
