import { useCallback, useSyncExternalStore } from "react";
import { getSavedDeals, subscribeToWishlist, toggleSaveDeal } from "../utils/wishlist";
import type { SavedProduct } from "../utils/wishlist";
import type { Product } from "../data/products";

const EMPTY: SavedProduct[] = [];

/** Saved items, kept in sync across components and browser tabs. */
export function useSavedDeals(): SavedProduct[] {
  return useSyncExternalStore(subscribeToWishlist, getSavedDeals, () => EMPTY);
}

export function toSavedProduct(p: Product): SavedProduct {
  return {
    id: p.id,
    name: p.name,
    price: p.price ?? "",
    mrp: p.mrp,
    image: p.image,
    url: p.url,
    priceTimestamp: p.priceTimestamp,
    category: p.category,
  };
}

/** Saved state + toggle for one product. */
export function useIsSaved(product: Product) {
  const deals = useSavedDeals();
  const saved = deals.some((d) => d.id === product.id);
  const toggle = useCallback(() => toggleSaveDeal(toSavedProduct(product)), [product]);
  return [saved, toggle] as const;
}
