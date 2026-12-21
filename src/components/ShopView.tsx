import type {
  Category,
  FilterAttribute,
  Product,
  SizeType,
  ThemeConfig,
} from '../types.ts';
import { ProductCatalogSection } from './ProductCatalogSection.tsx';

interface ShopViewProps {
  products: Product[];
  categories: Category[];
  filterAttributes: FilterAttribute[];
  searchQuery: string;
  initialCategorySlug?: string;
  cardLayout?: ThemeConfig['cardLayout'];
  onSearchChange: (q: string) => void;
  onOpenProduct: (slug: string) => void;
  onQuickAdd: (product: Product, size: SizeType) => void;
}

export function ShopView({
  products,
  categories,
  filterAttributes,
  searchQuery,
  initialCategorySlug = 'all',
  cardLayout,
  onSearchChange,
  onOpenProduct,
  onQuickAdd,
}: ShopViewProps) {
  return (
    <div className="animate-tursa-enter">
      <ProductCatalogSection
        products={products}
        categories={categories}
        filterAttributes={filterAttributes}
        searchQuery={searchQuery}
        initialCategorySlug={initialCategorySlug}
        cardLayout={cardLayout}
        headingTag="h1"
        sectionId="shop-catalog"
        onSearchChange={onSearchChange}
        onOpenProduct={onOpenProduct}
        onQuickAdd={onQuickAdd}
      />
    </div>
  );
}
