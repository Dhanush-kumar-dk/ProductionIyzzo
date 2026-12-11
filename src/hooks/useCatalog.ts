import { useEffect, useState } from "react";
import type { Product } from "../data/products";
import { getAllCatalogProducts, syncProductsFromSupabase } from "../data/products";

let syncStarted = false;

/**
 * Catalog products (curated + synced), re-read whenever the catalog changes.
 * Starts one Supabase sync per page load, however many components use it.
 */
export function useCatalog(): Product[] {
  const [products, setProducts] = useState<Product[]>(getAllCatalogProducts);

  useEffect(() => {
    const reload = () => setProducts(getAllCatalogProducts());
    window.addEventListener("catalogUpdated", reload);
    if (!syncStarted) {
      syncStarted = true;
      syncProductsFromSupabase().catch(() => {
        syncStarted = false; // allow a retry on the next mount
      });
    }
    return () => window.removeEventListener("catalogUpdated", reload);
  }, []);

  return products;
}
