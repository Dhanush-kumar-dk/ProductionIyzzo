import { useMemo, useState } from "react";
import { MagnifyingGlassIcon, XMarkIcon, FaceFrownIcon } from "@heroicons/react/24/outline";
import ProductCard from "./ProductCard";
import type { Product } from "../data/products";
import { getCategory, productInCategory } from "../data/categories";
import { calculateProductPricing } from "../utils/pricing";

interface ProductGridProps {
  products: Product[];
  categoryId: string;
  onCategoryChange: (id: string) => void;
}

const SORTS = {
  featured: { label: "Featured", compare: () => 0 },
  score: {
    label: "Highest Yearnit score",
    compare: (a: Product, b: Product) => (b.yearnitScore ?? 0) - (a.yearnitScore ?? 0),
  },
  "price-asc": {
    label: "Price: low to high",
    compare: (a: Product, b: Product) => priceOf(a) - priceOf(b),
  },
  "price-desc": {
    label: "Price: high to low",
    compare: (a: Product, b: Product) => priceOf(b) - priceOf(a),
  },
  discount: {
    label: "Biggest discount",
    compare: (a: Product, b: Product) =>
      (calculateProductPricing(b.price, b.mrp).discountPercent ?? 0) -
      (calculateProductPricing(a.price, a.mrp).discountPercent ?? 0),
  },
} as const;
type SortKey = keyof typeof SORTS;

function priceOf(p: Product): number {
  return calculateProductPricing(p.price).currentPrice ?? Number.POSITIVE_INFINITY;
}

function matchesQuery(p: Product, q: string): boolean {
  return [p.name, p.category, p.summary, p.whoItsFor, p.verdictLine]
    .some((field) => field?.toLowerCase().includes(q));
}

/**
 * Filterable, sortable grid of reviewed products.
 * (Was `Carousel.tsx`, which was not a carousel.)
 */
export default function ProductGrid({ products, categoryId, onCategoryChange }: ProductGridProps) {
  const [sortBy, setSortBy] = useState<SortKey>("featured");
  const [query, setQuery] = useState("");

  const activeCategory = getCategory(categoryId);
  const isFiltered = Boolean(activeCategory && activeCategory.id !== "all");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => productInCategory(p, categoryId) && (!q || matchesQuery(p, q)));
    return sortBy === "featured" ? list : [...list].sort(SORTS[sortBy].compare);
  }, [products, categoryId, query, sortBy]);

  const resetFilters = () => {
    setQuery("");
    onCategoryChange("all");
  };

  return (
    <section id="featured-catalog" aria-labelledby="catalog-title" className="scroll-mt-32 w-full">
      {/* Header + toolbar */}
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 id="catalog-title" className="text-xl font-bold leading-7 tracking-[-0.01em] text-yn-ink sm:text-2xl sm:leading-8">
            {isFiltered ? activeCategory!.label : "Latest reviews"}
          </h2>
          <p className="mt-1 text-sm leading-[22px] text-yn-muted" aria-live="polite">
            {visible.length} {visible.length === 1 ? "product" : "products"} reviewed
            {query.trim() && <> matching “{query.trim()}”</>}
            {isFiltered && (
              <button
                type="button"
                onClick={() => onCategoryChange("all")}
                className="ml-1 inline-flex min-h-8 items-center gap-0.5 rounded-md px-1.5 text-sm font-semibold text-yn-action hover:bg-yn-tint"
              >
                Clear filter <XMarkIcon className="h-3.5 w-3.5" />
              </button>
            )}
          </p>
        </div>

        <div className="flex w-full items-center gap-2 md:w-auto">
          <label className="relative flex-1 md:flex-initial">
            <span className="sr-only">Filter reviews</span>
            <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-yn-muted" />
            <input
              type="search"
              placeholder="Filter reviews…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-11 w-full rounded-xl border border-yn-control bg-white pl-9 pr-3 text-sm text-yn-ink outline-none transition placeholder:text-yn-subtle focus:border-yn-link focus:ring-2 focus:ring-yn-link/30 md:w-56"
            />
          </label>
          <label className="flex-shrink-0">
            <span className="sr-only">Sort products</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="h-11 max-w-[11rem] cursor-pointer rounded-xl border border-yn-control bg-white px-3 text-sm text-yn-ink outline-none transition focus:border-yn-link focus:ring-2 focus:ring-yn-link/30 sm:max-w-none"
            >
              {(Object.keys(SORTS) as SortKey[]).map((key) => (
                <option key={key} value={key}>
                  {SORTS[key].label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-yn-control bg-white px-6 py-14 text-center">
          <FaceFrownIcon className="mx-auto mb-3 h-10 w-10 text-yn-muted" />
          <h3 className="text-lg font-bold text-yn-ink">No reviews match that yet</h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-yn-muted">Try a different word or clear the filters to see everything we’ve tested.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 min-h-11 rounded-xl bg-yn-action px-5 text-sm font-semibold text-white transition hover:bg-yn-action-hover"
          >
            Show all reviews
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2 xs:gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4">
          {visible.map((product, i) => (
            <ProductCard key={product.id} product={product} priority={i < 4} />
          ))}
        </div>
      )}
    </section>
  );
}
