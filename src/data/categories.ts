import type { Product } from "./products";
import { parseNumericPrice } from "../utils/pricing";

/**
 * Single source of truth for browse categories.
 * Used by the header search dropdown, the mobile drawer, the category chips and
 * the product-grid filter. Previously each of those kept its own list, with
 * different ids and labels ("Audio" vs "Audio & Wearables" vs "audio"), and
 * the grid filter was a 150-line chain of string checks.
 */

export type CategoryId =
  | "all"
  | "audio"
  | "mobiles"
  | "computers"
  | "home"
  | "books"
  | "health"
  | "budget";

export interface BrowseCategory {
  id: CategoryId;
  label: string;
  /** Value the backend /search endpoint expects as `searchIndex`. */
  searchIndex?: string;
  /** Product.category values that belong here (exact match, case-insensitive). */
  productCategories?: readonly string[];
  /** Name keywords that also place a product here. */
  keywords?: readonly string[];
  /** Custom rule instead of category/keyword matching. */
  match?: (product: Product) => boolean;
  /** Show in the header search dropdown. */
  searchable?: boolean;
}

export const BUDGET_LIMIT = 999;

export const CATEGORIES: readonly BrowseCategory[] = [
  { id: "all", label: "All reviews", searchIndex: "All", searchable: true },
  {
    id: "audio",
    label: "Audio & Wearables",
    searchIndex: "Audio",
    searchable: true,
    productCategories: ["Audio & Wearables", "Fitness & Sports"],
    keywords: ["earbud", "headphone", "airdopes", "neckband", "speaker", "smartwatch", "smart watch"],
  },
  {
    id: "mobiles",
    label: "Mobiles & Tech",
    searchIndex: "Mobiles",
    searchable: true,
    productCategories: ["Mobiles & Tech"],
    keywords: ["iphone", "smartphone", "oneplus", "galaxy", "redmi", "realme", "iqoo"],
  },
  {
    id: "computers",
    label: "Computers & Tech",
    searchIndex: "Computers",
    searchable: true,
    productCategories: ["Computers & Tech"],
    keywords: ["laptop", "macbook", "ideapad", "thinkpad", "vivobook", "monitor"],
  },
  {
    id: "home",
    label: "Home & Kitchen",
    searchIndex: "Home",
    searchable: true,
    productCategories: ["Home & Kitchen"],
    keywords: ["flask", "bottle", "kettle", "air fryer", "mixer"],
  },
  {
    id: "books",
    label: "Books & Mindset",
    searchIndex: "Books",
    searchable: true,
    productCategories: ["Books & Mindset"],
    keywords: ["paperback", "hardcover"],
  },
  {
    id: "health",
    label: "Health & Wellness",
    searchIndex: "Health",
    searchable: true,
    productCategories: ["Health & Wellness"],
    keywords: ["fish oil", "omega", "vitamin", "supplement", "whey"],
  },
  {
    id: "budget",
    label: `Under ₹${BUDGET_LIMIT}`,
    match: (p) => {
      const price = parseNumericPrice(p.price);
      return price !== null && price <= BUDGET_LIMIT;
    },
  },
];

const BY_ID = new Map(CATEGORIES.map((c) => [c.id, c]));

export function getCategory(id: string | null | undefined): BrowseCategory | undefined {
  return id ? BY_ID.get(id as CategoryId) : undefined;
}

export const SEARCHABLE_CATEGORIES = CATEGORIES.filter((c) => c.searchable);

/** True when `product` belongs in category `id`. Unknown ids and "all" match everything. */
export function productInCategory(product: Product, id: string | null | undefined): boolean {
  const cat = getCategory(id);
  if (!cat || cat.id === "all") return true;
  if (cat.match) return cat.match(product);

  const productCat = (product.category || "").toLowerCase();
  if (cat.productCategories?.some((c) => c.toLowerCase() === productCat)) return true;

  const name = product.name.toLowerCase();
  return cat.keywords?.some((k) => name.includes(k)) ?? false;
}
