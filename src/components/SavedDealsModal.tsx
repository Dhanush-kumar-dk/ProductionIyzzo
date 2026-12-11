import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { getSavedDeals, toggleSaveDeal } from "../utils/wishlist";
import type { SavedProduct } from "../utils/wishlist";
import { buildAffiliateUrl } from "../utils/affiliate";
import { getProductPath } from "../utils/productUrl";
import { calculateProductPricing } from "../utils/pricing";
import { DEFAULT_PRICE_AS_OF } from "../data/products";
import { metaEvents, parsePriceValue } from "../utils/tracking";
import { XMarkIcon, TrashIcon, ArrowTopRightOnSquareIcon, HeartIcon } from "@heroicons/react/24/outline";

interface SavedDealsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const FALLBACK_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400' fill='%23f3f4f6'%3E%3Crect width='400' height='400'/%3E%3Cpath d='M160 160h80v80h-80z' fill='%23d1d5db'/%3E%3C/svg%3E";
const UNDO_MS = 5000;

// Saved items may or may not carry these fields, depending on when they were saved.
type SavedDeal = SavedProduct & { mrp?: string; priceTimestamp?: string; category?: string };

export default function SavedDealsModal({ isOpen, onClose }: SavedDealsModalProps) {
  if (!isOpen) return null;
  // Mounting only while open means listeners, storage reads and scroll lock
  // exist only while the drawer is visible.
  return createPortal(<SavedDealsDrawer onClose={onClose} />, document.body);
}

function SavedDealsDrawer({ onClose }: { onClose: () => void }) {
  const [deals, setDeals] = useState<SavedDeal[]>(() => getSavedDeals() as SavedDeal[]);
  const [lastRemoved, setLastRemoved] = useState<SavedDeal | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose; // stable listeners even if the parent passes a new function

  const reload = useCallback(() => setDeals(getSavedDeals() as SavedDeal[]), []);

  /* Keep in sync: this tab (custom event) and other tabs (storage event) */
  useEffect(() => {
    window.addEventListener("wishlistUpdated", reload);
    window.addEventListener("storage", reload);
    return () => {
      window.removeEventListener("wishlistUpdated", reload);
      window.removeEventListener("storage", reload);
    };
  }, [reload]);

  /* Escape to close, lock page scroll, move focus into the drawer and restore it after */
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      previouslyFocused?.focus?.();
    };
  }, []);

  useEffect(() => () => clearTimeout(undoTimerRef.current), []);

  const handleRemove = (deal: SavedDeal) => {
    setDeals((prev) => prev.filter((d) => d.id !== deal.id)); // instant, no flicker
    toggleSaveDeal(deal);
    setLastRemoved(deal);
    clearTimeout(undoTimerRef.current);
    undoTimerRef.current = setTimeout(() => setLastRemoved(null), UNDO_MS);
  };

  const handleUndo = () => {
    if (!lastRemoved) return;
    toggleSaveDeal(lastRemoved); // toggles it back in
    setLastRemoved(null);
    clearTimeout(undoTimerRef.current);
    reload();
  };

  const count = deals.length;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden" role="dialog" aria-modal="true" aria-labelledby="saved-deals-title">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fade-in" onClick={onClose} />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-0 sm:pl-10">
        <div className="w-screen sm:max-w-md bg-white shadow-2xl flex flex-col font-poppins">
          {/* Header */}
          <div className="p-4 sm:p-6 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-blue-50 to-white">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-red-50 rounded-xl">
                <HeartIcon className="w-5 h-5 text-red-500 fill-red-500" />
              </div>
              <div>
                <h2 id="saved-deals-title" className="text-lg font-bold text-gray-900">
                  Saved Deals
                </h2>
                <p className="text-xs text-gray-500" aria-live="polite">
                  {count} {count === 1 ? "deal" : "deals"} saved for later
                </p>
              </div>
            </div>
            <button
              ref={closeBtnRef}
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition"
              aria-label="Close saved deals"
            >
              <XMarkIcon className="w-6 h-6" />
            </button>
          </div>

          {/* Undo bar */}
          {lastRemoved && (
            <div role="status" className="mx-4 sm:mx-6 mt-3 flex items-center justify-between gap-3 rounded-lg bg-gray-900 text-white text-xs px-3 py-2">
              <span className="truncate">Removed "{lastRemoved.name}"</span>
              <button onClick={handleUndo} className="font-bold text-amber-300 hover:text-amber-200 flex-shrink-0">
                Undo
              </button>
            </div>
          )}

          {/* List */}
          <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
            {count === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-12">
                <div className="w-16 h-16 bg-red-50 text-red-400 rounded-full flex items-center justify-center mb-3">
                  <HeartIcon className="w-8 h-8" />
                </div>
                <h3 className="font-semibold text-gray-800 text-base mb-1">Your Wishlist is Empty</h3>
                <p className="text-xs text-gray-500 max-w-xs mb-4">
                  Tap the heart icon on any deal card to save it here and track price drops!
                </p>
                <button
                  onClick={onClose}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition"
                >
                  Explore Deals
                </button>
              </div>
            ) : (
              <ul className="space-y-4">
                {deals.map((deal) => (
                  <DealRow key={deal.id} deal={deal} onNavigate={onClose} onRemove={handleRemove} />
                ))}
              </ul>
            )}
          </div>

          {count > 0 && (
            <div className="p-4 sm:p-6 border-t border-gray-100 bg-gray-50 pb-safe">
              <p className="text-[11px] text-gray-400 text-center mb-3">
                Prices shown are as of the date listed and may change. As an Amazon Associate, Yearnit earns from
                qualifying purchases.
              </p>
              <button
                onClick={onClose}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-md transition"
              >
                Continue Shopping
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── One saved deal ───────────────────────── */

function DealRow({
  deal,
  onNavigate,
  onRemove,
}: {
  deal: SavedDeal;
  onNavigate: () => void;
  onRemove: (deal: SavedDeal) => void;
}) {
  const affiliateUrl = useMemo(() => buildAffiliateUrl(deal.url), [deal.url]);
  // Same formatter as the product cards; the old "₹{deal.price}" showed "₹₹1,299"
  // whenever the stored price was already formatted.
  const pricing = useMemo(() => calculateProductPricing(deal.price, deal.mrp), [deal.price, deal.mrp]);
  const priceAsOf = deal.priceTimestamp || DEFAULT_PRICE_AS_OF;

  const handleStoreClick = () => {
    try {
      metaEvents.initiateCheckout({
        content_ids: [deal.id],
        content_name: deal.name,
        content_category: deal.category || "Wishlist",
        content_type: "product",
        num_items: 1,
        value: parsePriceValue(deal.price),
        currency: "INR",
      });
    } catch (err) {
      console.warn("Tracking failed:", err); // never block the outbound click
    }
  };

  return (
    <li className="flex gap-3 bg-white p-3 rounded-xl border border-gray-100 shadow-sm hover:shadow transition items-center">
      <Link to={getProductPath(deal)} onClick={onNavigate} className="flex gap-3 flex-1 min-w-0 items-center no-underline">
        <img
          src={deal.image || FALLBACK_IMAGE}
          alt=""
          loading="lazy"
          decoding="async"
          onError={(e) => {
            if (e.currentTarget.src !== FALLBACK_IMAGE) e.currentTarget.src = FALLBACK_IMAGE;
          }}
          className="w-16 h-16 object-contain rounded-lg bg-gray-50 p-1 flex-shrink-0"
        />
        <div className="flex-1 min-w-0">
          <h3 className="text-xs sm:text-sm font-semibold text-gray-900 hover:text-blue-600 line-clamp-2">{deal.name}</h3>
          {pricing.formattedPrice && (
            <>
              <p className="text-sm font-bold text-blue-600 mt-1">{pricing.formattedPrice}</p>
              <p className="text-[10px] text-gray-400 leading-tight">Price as of {priceAsOf}</p>
            </>
          )}
        </div>
      </Link>

      <div className="flex flex-col gap-1 items-end">
        <a
          href={affiliateUrl}
          target="_blank"
          rel="sponsored nofollow noopener"
          onClick={handleStoreClick}
          className="p-1.5 bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white rounded-lg transition"
          title="Check price on Amazon"
          aria-label={`Check price of ${deal.name} on Amazon (opens in a new tab)`}
        >
          <ArrowTopRightOnSquareIcon className="w-4 h-4" />
        </a>
        <button
          onClick={() => onRemove(deal)}
          className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition"
          title="Remove from saved"
          aria-label={`Remove ${deal.name} from saved deals`}
        >
          <TrashIcon className="w-4 h-4" />
        </button>
      </div>
    </li>
  );
}