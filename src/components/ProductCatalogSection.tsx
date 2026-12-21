import { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type {
  Category,
  EditionType,
  FilterAttribute,
  KitType,
  Product,
  SizeType,
  SleeveType,
  ThemeConfig,
} from '../types.ts';
import { formatBDT } from '../lib/pricing.ts';
import { ProductCard } from './ProductCard.tsx';

type SortOption =
  | 'popular'
  | 'newest'
  | 'price_asc'
  | 'price_desc'
  | 'discount_desc';

type AvailabilityFilter = 'all' | 'in_stock' | 'out_of_stock';

interface ProductCatalogSectionProps {
  products: Product[];
  categories: Category[];
  filterAttributes: FilterAttribute[];
  searchQuery: string;
  initialCategorySlug?: string;
  cardLayout?: ThemeConfig['cardLayout'];
  headingTag?: 'h1' | 'h2';
  sectionId?: string;
  onSearchChange: (q: string) => void;
  onOpenProduct: (slug: string) => void;
  onQuickAdd: (product: Product, size: SizeType) => void;
}

const ALL_SIZES: SizeType[] = ['S', 'M', 'L', 'XL', 'XXL'];
const ALL_SLEEVES: SleeveType[] = ['Half Sleeve', 'Full Sleeve'];
const ALL_EDITIONS: EditionType[] = ['BD Premium', 'Player Edition'];
const ALL_KIT_TYPES: KitType[] = ['Home', 'Away', 'Third', 'Fourth', 'Retro'];
const PAGE_SIZE = 12;

function inferKitType(product: Product): KitType | null {
  if (product.kitType) return product.kitType;
  const hay = `${product.name} ${product.subcategory || ''}`.toLowerCase();
  if (product.category === 'Retro' || hay.includes('retro')) return 'Retro';
  if (hay.includes('fourth')) return 'Fourth';
  if (hay.includes('third')) return 'Third';
  if (hay.includes('away')) return 'Away';
  if (hay.includes('home')) return 'Home';
  return null;
}

function isNationalProduct(product: Product): boolean {
  if (product.teamType) return product.teamType === 'national';
  return product.category === 'National Team';
}

function isClubProduct(product: Product): boolean {
  if (product.teamType) return product.teamType === 'club';
  return product.category === 'Club' || product.category === 'Special Edition';
}

function getDiscountPercent(product: Product): number {
  if (!product.compareAtPriceBDT || product.compareAtPriceBDT <= product.basePriceBDT) {
    return 0;
  }
  return Math.round(
    ((product.compareAtPriceBDT - product.basePriceBDT) / product.compareAtPriceBDT) * 100,
  );
}

function getPopularityScore(product: Product): number {
  if (typeof product.popularityScore === 'number') return product.popularityScore;
  let score = 0;
  if (product.isBestSeller) score += 50;
  if (product.isFeatured) score += 30;
  if (product.badge === 'Bestseller') score += 20;
  if (product.isSpecialEdition) score += 10;
  if (product.stock > 0) score += 5;
  return score;
}

function FilterGroup({
  title,
  defaultOpen = true,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-white/[0.08] py-3.5">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D8DDD9]"
      >
        <span>{title}</span>
        {open ? (
          <ChevronUp className="h-3.5 w-3.5 text-[#747B76]" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 text-[#747B76]" />
        )}
      </button>
      {open && <div className="mt-2.5">{children}</div>}
    </div>
  );
}

export function ProductCatalogSection({
  products,
  categories,
  filterAttributes,
  searchQuery,
  initialCategorySlug = 'all',
  cardLayout,
  headingTag = 'h2',
  sectionId = 'shop-all-products',
  onSearchChange,
  onOpenProduct,
  onQuickAdd,
}: ProductCatalogSectionProps) {
  const [selectedCat, setSelectedCat] = useState<string>(initialCategorySlug || 'all');
  const [selectedClubs, setSelectedClubs] = useState<string[]>([]);
  const [selectedNations, setSelectedNations] = useState<string[]>([]);
  const [selectedEditions, setSelectedEditions] = useState<EditionType[]>([]);
  const [selectedSleeves, setSelectedSleeves] = useState<SleeveType[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<SizeType[]>([]);
  const [selectedKitTypes, setSelectedKitTypes] = useState<KitType[]>([]);
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [availability, setAvailability] = useState<AvailabilityFilter>('all');
  const [discountedOnly, setDiscountedOnly] = useState(false);
  const [giftBoxOnly, setGiftBoxOnly] = useState(false);
  const [customSelections, setCustomSelections] = useState<Record<string, string[]>>({});
  const [sortBy, setSortBy] = useState<SortOption>('popular');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Sync if caller navigates directly to a category slug
  useEffect(() => {
    setSelectedCat(initialCategorySlug || 'all');
    setVisibleCount(PAGE_SIZE);
  }, [initialCategorySlug]);

  // Lock body scroll and listen for Escape when mobile filter drawer is open
  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [mobileDrawerOpen]);

  const filterCategories = useMemo(
    () => categories.filter((c) => c.active && (!c.targetRoute || c.targetRoute === 'shop')),
    [categories],
  );

  const clubOptions = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (isClubProduct(p) && p.clubOrNation.trim()) set.add(p.clubOrNation.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const nationalOptions = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (isNationalProduct(p) && p.clubOrNation.trim()) set.add(p.clubOrNation.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const activeCustomAttrs = useMemo(
    () =>
      [...filterAttributes]
        .filter((a) => a.active && a.values.length > 0)
        .sort((a, b) => a.order - b.order),
    [filterAttributes],
  );

  const toggleInArray = <T,>(arr: T[], item: T): T[] =>
    arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];

  const toggleCustomAttr = (key: string, value: string) => {
    setCustomSelections((prev) => {
      const cur = prev[key] || [];
      const next = toggleInArray(cur, value);
      if (next.length === 0) {
        const clone = { ...prev };
        delete clone[key];
        return clone;
      }
      return { ...prev, [key]: next };
    });
    setVisibleCount(PAGE_SIZE);
  };

  const resetAllFilters = () => {
    setSelectedCat('all');
    setSelectedClubs([]);
    setSelectedNations([]);
    setSelectedEditions([]);
    setSelectedSleeves([]);
    setSelectedSizes([]);
    setSelectedKitTypes([]);
    setMinPrice('');
    setMaxPrice('');
    setAvailability('all');
    setDiscountedOnly(false);
    setGiftBoxOnly(false);
    setCustomSelections({});
    onSearchChange('');
    setVisibleCount(PAGE_SIZE);
  };

  // Active filter chips for clear visibility & one-click removal
  const activeChips = useMemo(() => {
    const chips: { id: string; label: string; onRemove: () => void }[] = [];
    if (selectedCat !== 'all') {
      const found = filterCategories.find((c) => c.slug === selectedCat || c.id === selectedCat);
      chips.push({
        id: `cat-${selectedCat}`,
        label: found ? found.name : selectedCat,
        onRemove: () => setSelectedCat('all'),
      });
    }
    selectedClubs.forEach((v) =>
      chips.push({
        id: `club-${v}`,
        label: `Club: ${v}`,
        onRemove: () => setSelectedClubs((p) => p.filter((x) => x !== v)),
      }),
    );
    selectedNations.forEach((v) =>
      chips.push({
        id: `nat-${v}`,
        label: `Nation: ${v}`,
        onRemove: () => setSelectedNations((p) => p.filter((x) => x !== v)),
      }),
    );
    selectedEditions.forEach((v) =>
      chips.push({
        id: `ed-${v}`,
        label: v,
        onRemove: () => setSelectedEditions((p) => p.filter((x) => x !== v)),
      }),
    );
    selectedSleeves.forEach((v) =>
      chips.push({
        id: `sl-${v}`,
        label: v,
        onRemove: () => setSelectedSleeves((p) => p.filter((x) => x !== v)),
      }),
    );
    selectedSizes.forEach((v) =>
      chips.push({
        id: `sz-${v}`,
        label: `Size ${v}`,
        onRemove: () => setSelectedSizes((p) => p.filter((x) => x !== v)),
      }),
    );
    selectedKitTypes.forEach((v) =>
      chips.push({
        id: `kt-${v}`,
        label: `${v} Kit`,
        onRemove: () => setSelectedKitTypes((p) => p.filter((x) => x !== v)),
      }),
    );
    if (minPrice !== '' && Number.isFinite(Number(minPrice))) {
      chips.push({
        id: 'min-price',
        label: `Min ${formatBDT(Number(minPrice))}`,
        onRemove: () => setMinPrice(''),
      });
    }
    if (maxPrice !== '' && Number.isFinite(Number(maxPrice))) {
      chips.push({
        id: 'max-price',
        label: `Max ${formatBDT(Number(maxPrice))}`,
        onRemove: () => setMaxPrice(''),
      });
    }
    if (availability === 'in_stock') {
      chips.push({
        id: 'avail-in',
        label: 'In Stock Only',
        onRemove: () => setAvailability('all'),
      });
    } else if (availability === 'out_of_stock') {
      chips.push({
        id: 'avail-out',
        label: 'Out of Stock',
        onRemove: () => setAvailability('all'),
      });
    }
    if (discountedOnly) {
      chips.push({
        id: 'discounted',
        label: 'Discounted',
        onRemove: () => setDiscountedOnly(false),
      });
    }
    if (giftBoxOnly) {
      chips.push({
        id: 'giftbox',
        label: 'Gift Box Available',
        onRemove: () => setGiftBoxOnly(false),
      });
    }
    Object.entries(customSelections).forEach(([key, vals]) => {
      const attr = activeCustomAttrs.find((a) => a.key === key);
      const attrLabel = attr?.label || key;
      vals.forEach((v) =>
        chips.push({
          id: `custom-${key}-${v}`,
          label: `${attrLabel}: ${v}`,
          onRemove: () => toggleCustomAttr(key, v),
        }),
      );
    });
    if (searchQuery.trim()) {
      chips.push({
        id: 'search',
        label: `"${searchQuery.trim()}"`,
        onRemove: () => onSearchChange(''),
      });
    }
    return chips;
  }, [
    selectedCat,
    filterCategories,
    selectedClubs,
    selectedNations,
    selectedEditions,
    selectedSleeves,
    selectedSizes,
    selectedKitTypes,
    minPrice,
    maxPrice,
    availability,
    discountedOnly,
    giftBoxOnly,
    customSelections,
    activeCustomAttrs,
    searchQuery,
    onSearchChange,
  ]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matchedCatObj = filterCategories.find(
      (c) => c.id === selectedCat || c.slug === selectedCat,
    );
    const minP = minPrice !== '' && Number.isFinite(Number(minPrice)) ? Number(minPrice) : null;
    const maxP = maxPrice !== '' && Number.isFinite(Number(maxPrice)) ? Number(maxPrice) : null;

    let list = products.filter((p) => {
      // Category
      if (selectedCat !== 'all') {
        if (matchedCatObj) {
          if (
            matchedCatObj.slug !== 'football-jerseys' &&
            p.categoryId !== matchedCatObj.id &&
            p.category !== matchedCatObj.legacyProductCategory
          ) {
            return false;
          }
        } else if (p.category.toLowerCase() !== selectedCat.toLowerCase()) {
          return false;
        }
      }

      // Clubs OR National Teams (union if both club & nation chosen; otherwise restrict to chosen group)
      if (selectedClubs.length > 0 || selectedNations.length > 0) {
        const matchesClub =
          selectedClubs.length > 0 && isClubProduct(p) && selectedClubs.includes(p.clubOrNation);
        const matchesNation =
          selectedNations.length > 0 &&
          isNationalProduct(p) &&
          selectedNations.includes(p.clubOrNation);
        if (!matchesClub && !matchesNation) return false;
      }

      // Editions
      if (
        selectedEditions.length > 0 &&
        !selectedEditions.some((ed) => p.availableEditions.includes(ed))
      ) {
        return false;
      }

      // Sleeves
      if (
        selectedSleeves.length > 0 &&
        !selectedSleeves.some((sl) => p.availableSleeves.includes(sl))
      ) {
        return false;
      }

      // Sizes
      if (
        selectedSizes.length > 0 &&
        !selectedSizes.some((sz) => p.availableSizes.includes(sz))
      ) {
        return false;
      }

      // Kit Type (Home / Away / Third / Fourth / Retro)
      if (selectedKitTypes.length > 0) {
        const kit = inferKitType(p);
        if (!kit || !selectedKitTypes.includes(kit)) return false;
      }

      // Price bounds
      if (minP !== null && p.basePriceBDT < minP) return false;
      if (maxP !== null && p.basePriceBDT > maxP) return false;

      // Availability
      if (availability === 'in_stock' && p.stock <= 0) return false;
      if (availability === 'out_of_stock' && p.stock > 0) return false;

      // Discounted only
      if (discountedOnly && getDiscountPercent(p) <= 0) return false;

      // Gift box availability
      if (giftBoxOnly && p.giftBoxEligible === false) return false;

      // Dynamic seller-defined filter attributes
      for (const [key, requiredVals] of Object.entries(customSelections)) {
        if (requiredVals.length === 0) continue;
        const prodVals = p.customAttributes?.[key] || [];
        if (!requiredVals.some((val) => prodVals.includes(val))) return false;
      }

      // Search query
      if (q) {
        const hay = [
          p.name,
          p.clubOrNation,
          p.season,
          p.category,
          p.subcategory || '',
          p.sku || '',
          p.kitType || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    if (sortBy === 'price_asc') {
      list = [...list].sort((a, b) => a.basePriceBDT - b.basePriceBDT);
    } else if (sortBy === 'price_desc') {
      list = [...list].sort((a, b) => b.basePriceBDT - a.basePriceBDT);
    } else if (sortBy === 'newest') {
      list = [...list].sort(
        (a, b) =>
          (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0) ||
          Number(Boolean(b.isNewArrival)) - Number(Boolean(a.isNewArrival)),
      );
    } else if (sortBy === 'discount_desc') {
      list = [...list].sort((a, b) => getDiscountPercent(b) - getDiscountPercent(a));
    } else {
      list = [...list].sort((a, b) => getPopularityScore(b) - getPopularityScore(a));
    }

    return list;
  }, [
    products,
    filterCategories,
    selectedCat,
    selectedClubs,
    selectedNations,
    selectedEditions,
    selectedSleeves,
    selectedSizes,
    selectedKitTypes,
    minPrice,
    maxPrice,
    availability,
    discountedOnly,
    giftBoxOnly,
    customSelections,
    searchQuery,
    sortBy,
  ]);

  const visibleProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount],
  );
  const hasMore = visibleProducts.length < filteredProducts.length;

  const renderFilterControls = () => (
    <div className="divide-y divide-transparent">
      {/* 1. Category */}
      <FilterGroup title="Category">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => {
              setSelectedCat('all');
              setVisibleCount(PAGE_SIZE);
            }}
            className={`flex min-h-[40px] w-full items-center justify-between rounded px-2.5 py-2 text-xs transition-colors lg:min-h-0 lg:py-1.5 ${
              selectedCat === 'all'
                ? 'bg-white/[0.08] font-semibold text-[var(--tursa-accent)]'
                : 'text-[#B5BBB7] hover:bg-white/[0.04] hover:text-[#F6F2E9]'
            }`}
          >
            <span>All Products</span>
            <span className="font-mono text-[10px] text-[#747B76]">{products.length}</span>
          </button>
          {filterCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCat(cat.slug);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`flex min-h-[40px] w-full items-center justify-between rounded px-2.5 py-2 text-left text-xs transition-colors lg:min-h-0 lg:py-1.5 ${
                selectedCat === cat.slug || selectedCat === cat.id
                  ? 'bg-white/[0.08] font-semibold text-[var(--tursa-accent)]'
                  : 'text-[#B5BBB7] hover:bg-white/[0.04] hover:text-[#F6F2E9]'
              }`}
            >
              <span className="truncate">{cat.name}</span>
            </button>
          ))}
        </div>
      </FilterGroup>

      {/* 2. Availability, Discount & Gift Box */}
      <FilterGroup title="Availability & Deals">
        <div className="space-y-2 text-xs text-[#C8CFCB]">
          <select
            value={availability}
            onChange={(e) => {
              setAvailability(e.target.value as AvailabilityFilter);
              setVisibleCount(PAGE_SIZE);
            }}
            aria-label="Availability filter"
            className="h-9 w-full rounded-md border border-white/[0.12] bg-[#0B0D0B] px-2.5 text-xs text-[#F6F2E9] focus:border-[var(--tursa-accent)] focus:outline-none"
          >
            <option value="all">All Availability</option>
            <option value="in_stock">In Stock Only</option>
            <option value="out_of_stock">Out of Stock</option>
          </select>
          <label className="flex cursor-pointer items-center gap-2 pt-1">
            <input
              type="checkbox"
              checked={discountedOnly}
              onChange={(e) => {
                setDiscountedOnly(e.target.checked);
                setVisibleCount(PAGE_SIZE);
              }}
              className="accent-[#C5A96A]"
            />
            <span>Discounted Products Only</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={giftBoxOnly}
              onChange={(e) => {
                setGiftBoxOnly(e.target.checked);
                setVisibleCount(PAGE_SIZE);
              }}
              className="accent-[#C5A96A]"
            />
            <span>Gift Box Available</span>
          </label>
        </div>
      </FilterGroup>

      {/* 3. Price Range */}
      <FilterGroup title="Price Range (BDT)">
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            inputMode="numeric"
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder="Min ৳"
            className="h-10 w-full rounded-md border border-white/[0.12] bg-[#0B0D0B] px-2.5 font-mono text-base text-[#F6F2E9] placeholder-[#68706A] focus:border-[var(--tursa-accent)] focus:outline-none lg:h-9 lg:text-xs"
          />
          <input
            type="number"
            min={0}
            inputMode="numeric"
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder="Max ৳"
            className="h-10 w-full rounded-md border border-white/[0.12] bg-[#0B0D0B] px-2.5 font-mono text-base text-[#F6F2E9] placeholder-[#68706A] focus:border-[var(--tursa-accent)] focus:outline-none lg:h-9 lg:text-xs"
          />
        </div>
      </FilterGroup>

      {/* 4. Size */}
      <FilterGroup title="Size">
        <div className="flex flex-wrap gap-1.5">
          {ALL_SIZES.map((sz) => {
            const active = selectedSizes.includes(sz);
            return (
              <button
                key={sz}
                type="button"
                onClick={() => {
                  setSelectedSizes((prev) => toggleInArray(prev, sz));
                  setVisibleCount(PAGE_SIZE);
                }}
                className={`h-10 min-w-[42px] rounded border px-2.5 font-mono text-xs font-medium transition-colors lg:h-8 lg:min-w-[36px] lg:px-2 ${
                  active
                    ? 'border-[var(--tursa-accent)] bg-white/[0.08] text-[var(--tursa-accent)]'
                    : 'border-white/[0.12] text-[#A8AEA9] hover:border-white/[0.3] hover:text-[#F6F2E9]'
                }`}
              >
                {sz}
              </button>
            );
          })}
        </div>
      </FilterGroup>

      {/* 5. Kit Type (Home / Away / Third / Fourth / Retro) */}
      <FilterGroup title="Kit Type">
        <div className="flex flex-wrap gap-1.5">
          {ALL_KIT_TYPES.map((kt) => {
            const active = selectedKitTypes.includes(kt);
            return (
              <button
                key={kt}
                type="button"
                onClick={() => {
                  setSelectedKitTypes((prev) => toggleInArray(prev, kt));
                  setVisibleCount(PAGE_SIZE);
                }}
                className={`h-10 rounded border px-3 text-xs font-medium transition-colors lg:h-8 lg:px-2.5 ${
                  active
                    ? 'border-[var(--tursa-accent)] bg-white/[0.08] text-[var(--tursa-accent)]'
                    : 'border-white/[0.12] text-[#A8AEA9] hover:border-white/[0.3] hover:text-[#F6F2E9]'
                }`}
              >
                {kt}
              </button>
            );
          })}
        </div>
      </FilterGroup>

      {/* 6. Jersey Edition */}
      <FilterGroup title="Jersey Edition">
        <div className="space-y-1.5 text-xs text-[#C8CFCB]">
          {ALL_EDITIONS.map((ed) => (
            <label key={ed} className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={selectedEditions.includes(ed)}
                onChange={() => {
                  setSelectedEditions((prev) => toggleInArray(prev, ed));
                  setVisibleCount(PAGE_SIZE);
                }}
                className="accent-[#C5A96A]"
              />
              <span>{ed}</span>
            </label>
          ))}
        </div>
      </FilterGroup>

      {/* 7. Sleeve Type */}
      <FilterGroup title="Sleeve">
        <div className="space-y-1.5 text-xs text-[#C8CFCB]">
          {ALL_SLEEVES.map((sl) => (
            <label key={sl} className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={selectedSleeves.includes(sl)}
                onChange={() => {
                  setSelectedSleeves((prev) => toggleInArray(prev, sl));
                  setVisibleCount(PAGE_SIZE);
                }}
                className="accent-[#C5A96A]"
              />
              <span>{sl}</span>
            </label>
          ))}
        </div>
      </FilterGroup>

      {/* 8. Football Clubs */}
      {clubOptions.length > 0 && (
        <FilterGroup title="Football Club / Team" defaultOpen={false}>
          <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1 text-xs text-[#C8CFCB]">
            {clubOptions.map((club) => (
              <label key={club} className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={selectedClubs.includes(club)}
                  onChange={() => {
                    setSelectedClubs((prev) => toggleInArray(prev, club));
                    setVisibleCount(PAGE_SIZE);
                  }}
                  className="accent-[#C5A96A]"
                />
                <span className="truncate">{club}</span>
              </label>
            ))}
          </div>
        </FilterGroup>
      )}

      {/* 9. National Teams */}
      {nationalOptions.length > 0 && (
        <FilterGroup title="National Team" defaultOpen={false}>
          <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1 text-xs text-[#C8CFCB]">
            {nationalOptions.map((nat) => (
              <label key={nat} className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={selectedNations.includes(nat)}
                  onChange={() => {
                    setSelectedNations((prev) => toggleInArray(prev, nat));
                    setVisibleCount(PAGE_SIZE);
                  }}
                  className="accent-[#C5A96A]"
                />
                <span className="truncate">{nat}</span>
              </label>
            ))}
          </div>
        </FilterGroup>
      )}

      {/* 10. Dynamic Seller-Created Filter Attributes */}
      {activeCustomAttrs.map((attr) => {
        const picked = customSelections[attr.key] || [];
        return (
          <FilterGroup key={attr.id} title={attr.label} defaultOpen={false}>
            <div className="space-y-1.5 text-xs text-[#C8CFCB]">
              {attr.values.map((val) => (
                <label key={val} className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={picked.includes(val)}
                    onChange={() => toggleCustomAttr(attr.key, val)}
                    className="accent-[#C5A96A]"
                  />
                  <span>{val}</span>
                </label>
              ))}
            </div>
          </FilterGroup>
        );
      })}
    </div>
  );

  const Heading = headingTag;

  return (
    <section
      id={sectionId}
      className="mx-auto max-w-[1440px] px-3.5 pb-24 pt-8 sm:px-6 sm:pb-16 sm:pt-10 lg:px-10"
    >
      {/* Clean Header Row */}
      <div className="flex flex-col gap-4 border-b border-white/[0.08] pb-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p
            className="tursa-eyebrow text-[10px]"
            style={{ color: 'var(--tursa-accent)' }}
          >
            Complete Collection
          </p>
          <Heading className="font-display mt-1 text-3xl font-medium text-[#F6F2E9] sm:text-[2.6rem]">
            Shop All Products
          </Heading>
          <p className="mt-1.5 text-xs tabular-nums tracking-[0.04em] text-[#9C9890]">
            Showing {visibleProducts.length} of {filteredProducts.length}{' '}
            {filteredProducts.length === 1 ? 'product' : 'products'}
            {filteredProducts.length !== products.length ? ` (${products.length} total)` : ''}
          </p>
        </div>

        {/* Search + Mobile Filter Trigger + Sort */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <div className="relative w-full sm:w-64 sm:flex-none">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#747B76]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="Search jerseys, clubs, SKU..."
              className="h-11 w-full rounded-md border border-white/[0.12] bg-[var(--tursa-surface)] pl-9 pr-3 text-base text-[#F6F2E9] placeholder-[#747B76] focus:border-[var(--tursa-accent)] focus:outline-none sm:h-10 sm:text-sm"
            />
          </div>

          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-md border border-white/[0.14] bg-[var(--tursa-surface)] px-3.5 text-xs font-semibold text-[#F6F2E9] transition-colors hover:border-[var(--tursa-accent)] sm:flex-none lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4 text-[var(--tursa-accent)]" />
            <span>Filters</span>
            {activeChips.length > 0 && (
              <span
                className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#0A0B0A]"
                style={{ backgroundColor: 'var(--tursa-accent)' }}
              >
                {activeChips.length}
              </span>
            )}
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort products"
            className="h-11 flex-1 rounded-md border border-white/[0.12] bg-[var(--tursa-surface)] px-3 text-xs text-[#F6F2E9] focus:border-[var(--tursa-accent)] focus:outline-none sm:h-10 sm:flex-none"
          >
            <option value="popular">Sort: Most Popular</option>
            <option value="newest">Sort: Newest First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="discount_desc">Highest Discount</option>
          </select>
        </div>
      </div>

      {/* Active Filter Chips Row */}
      {activeChips.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={chip.onRemove}
              className="inline-flex items-center gap-1.5 rounded border border-white/[0.14] bg-[var(--tursa-surface)] px-2.5 py-1 text-[11px] font-medium text-[#E4E7E4] transition-colors hover:border-[var(--tursa-accent)]"
            >
              <span>{chip.label}</span>
              <X className="h-3 w-3 text-[#8E9590]" />
            </button>
          ))}
          <button
            type="button"
            onClick={resetAllFilters}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold hover:underline"
            style={{ color: 'var(--tursa-accent)' }}
          >
            <RotateCcw className="h-3 w-3" />
            <span>Clear all</span>
          </button>
        </div>
      )}

      {/* Main Split: Desktop Sidebar + Product Grid */}
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Desktop Persistent Filter Sidebar */}
        <aside className="hidden lg:col-span-3 lg:block xl:col-span-2">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-2">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#F6F2E9]">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--tursa-accent)]" />
                <span>Filters</span>
                {activeChips.length > 0 && (
                  <span className="font-mono text-[11px] text-[var(--tursa-accent)]">
                    ({activeChips.length})
                  </span>
                )}
              </div>
              {activeChips.length > 0 && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-[11px] font-medium text-[#9C9890] hover:text-[var(--tursa-accent)]"
                >
                  Clear
                </button>
              )}
            </div>
            {renderFilterControls()}
          </div>
        </aside>

        {/* Responsive Product Grid — 2 columns on mobile! */}
        <div className="min-w-0 lg:col-span-9 xl:col-span-10">
          {visibleProducts.length === 0 ? (
            <div className="rounded-lg border border-white/[0.08] bg-[var(--tursa-surface)] px-6 py-16 text-center">
              <p className="text-base font-semibold text-[#F6F2E9]">
                No products match your current filters
              </p>
              <p className="mt-1.5 text-xs text-[#9C9890]">
                Try clearing a filter or broadening your price range.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-5 inline-flex h-10 items-center gap-2 tursa-btn-radius tursa-accent-bg px-5 text-xs font-semibold"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Clear All Filters</span>
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
                {visibleProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    cardLayout={cardLayout}
                    onOpenProduct={onOpenProduct}
                    onQuickAdd={onQuickAdd}
                  />
                ))}
              </div>

              {hasMore && (
                <div className="mt-10 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                    className="inline-flex h-11 items-center gap-2 tursa-btn-radius border border-white/[0.16] bg-[var(--tursa-surface)] px-8 text-xs font-semibold uppercase tracking-[0.12em] text-[#F6F2E9] transition-colors hover:border-[var(--tursa-accent)] hover:text-[var(--tursa-accent)]"
                  >
                    Load More ({filteredProducts.length - visibleProducts.length} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer / Bottom Sheet */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/75 backdrop-blur-sm lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Product filters"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileDrawerOpen(false);
          }}
        >
          <div className="flex max-h-[88vh] w-full flex-col rounded-t-2xl border-t border-white/[0.12] bg-[#0F120F]">
            <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-white/20" />
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[var(--tursa-accent)]" />
                <h3 className="text-sm font-semibold text-[#F6F2E9]">
                  Filter Products
                  {activeChips.length > 0 ? ` (${activeChips.length})` : ''}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close filters"
                className="flex h-11 w-11 items-center justify-center rounded-md border border-white/[0.12] text-[#C8CFCB]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-2">{renderFilterControls()}</div>

            <div
              className="flex items-center gap-3 border-t border-white/[0.08] bg-[#0A0C0A] px-5 pt-3.5"
              style={{ paddingBottom: 'calc(0.875rem + env(safe-area-inset-bottom, 0px))' }}
            >
              <button
                type="button"
                onClick={resetAllFilters}
                className="h-12 flex-1 tursa-btn-radius border border-white/[0.14] text-xs font-semibold text-[#E4E7E4]"
              >
                Clear All
              </button>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="h-12 flex-[1.5] tursa-btn-radius tursa-accent-bg text-xs font-semibold"
              >
                Apply Filters ({filteredProducts.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
