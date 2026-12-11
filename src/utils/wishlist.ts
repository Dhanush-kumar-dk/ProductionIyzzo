import { metaEvents, parsePriceValue } from "./tracking";

export type SavedProduct = {
  id: string;
  name: string;
  price: string;
  image: string;
  url: string;
  mrp?: string;
  priceTimestamp?: string;
  category?: string;
};

// Legacy key name kept on purpose so existing visitors don't lose their saved items.
const WISHLIST_KEY = "iyzzo_saved_deals";
const CHANGE_EVENT = "wishlistUpdated";

let cache: SavedProduct[] | null = null;

function read(): SavedProduct[] {
  try {
    const raw = localStorage.getItem(WISHLIST_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((d) => d && typeof d.id === "string") : [];
  } catch {
    return [];
  }
}

/**
 * Current saved items. Returns the same array reference until the list changes,
 * which is what `useSyncExternalStore` needs (see hooks/useWishlist).
 */
export const getSavedDeals = (): SavedProduct[] => {
  if (cache === null) cache = read();
  return cache;
};

export const isDealSaved = (id: string): boolean => getSavedDeals().some((d) => d.id === id);

function write(next: SavedProduct[]) {
  cache = next;
  try {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(next));
  } catch (err) {
    console.error("Failed to persist saved deals", err);
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Add or remove an item. Returns true when the item is now saved. */
export const toggleSaveDeal = (product: SavedProduct): boolean => {
  const deals = getSavedDeals();
  const exists = deals.some((d) => d.id === product.id);

  if (exists) {
    write(deals.filter((d) => d.id !== product.id));
    return false;
  }

  write([product, ...deals]);
  try {
    metaEvents.addToWishlist({
      content_ids: [product.id],
      content_name: product.name,
      content_type: "product",
      value: parsePriceValue(product.price),
      currency: "INR",
    });
  } catch {
    // Tracking must never block saving.
  }
  return true;
};

/** Subscribe to changes from this tab and from other tabs. */
export function subscribeToWishlist(onChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== null && e.key !== WISHLIST_KEY) return;
    cache = null; // another tab changed it
    onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}
