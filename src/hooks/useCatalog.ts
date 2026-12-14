import { useEffect, useState } from "react";
import type { Product } from "../data/products";
import { getAllCatalogProducts, trySyncProducts } from "../data/products";

let syncStarted = false;

/**
 * Catalog products (curated + synced), re-read whenever the catalog changes.
 * Starts one Supabase sync per page load, however many components use it,
 * and allows another attempt on a later mount if that sync could not reach the server.
 */
export function useCatalog(): Product[] {
  const [products, setProducts] = useState<Product[]>(getAllCatalogProducts);

  useEffect(() => {
    const reload = () => setProducts(getAllCatalogProducts());
    window.addEventListener("catalogUpdated", reload);
    if (!syncStarted) {
      syncStarted = true;
      trySyncProducts().then(({ ok }) => {
        if (!ok) syncStarted = false;
      });
    }
    return () => window.removeEventListener("catalogUpdated", reload);
  }, []);

  return products;
}
