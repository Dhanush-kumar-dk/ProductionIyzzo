import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toggleSaveDeal } from "../utils/wishlist";
import type { SavedProduct } from "../utils/wishlist";
import { useSavedDeals } from "../hooks/useWishlist";
import { buildAffiliateUrl } from "../utils/affiliate";
import { getProductPath } from "../utils/productUrl";
import { calculateProductPricing } from "../utils/pricing";
import { DEFAULT_PRICE_AS_OF } from "../data/products";
import { metaEvents, parsePriceValue } from "../utils/tracking";
import Modal from "./ui/Modal";
import { XMarkIcon, TrashIcon, ArrowTopRightOnSquareIcon, HeartIcon } from "@heroicons/react/24/outline";

interface SavedDealsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const FALLBACK_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400' fill='%23f3f4f6'%3E%3Crect width='400' height='400'/%3E%3Cpath d='M160 160h80v80h-80z' fill='%23d1d5db'/%3E%3C/svg%3E";
const UNDO_MS = 5000;

export default function SavedDealsModal({ isOpen, onClose }: SavedDealsModalProps) {
  if (!isOpen) return null;
  return (
    <Modal onClose={onClose} placement="right" labelledBy="saved-deals-title" className="w-screen sm:max-w-md">
      <SavedDealsDrawer onClose={onClose} />
    </Modal>
  );
}

function SavedDealsDrawer({ onClose }: { onClose: () => void }) {
  const deals = useSavedDeals();
  const [lastRemoved, setLastRemoved] = useState<SavedProduct | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(undoTimerRef.current), []);

  const handleRemove = (deal: SavedProduct) => {
    toggleSaveDeal(deal);
    setLastRemoved(deal);
    clearTimeout(undoTimerRef.current);
    undoTimerRef.current = setTimeout(() => setLastRemoved(null), UNDO_MS);
  };

  const handleUndo = () => {
    if (!lastRemoved) return;
    toggleSaveDeal(lastRemoved);
    setLastRemoved(null);
    clearTimeout(undoTimerRef.current);
  };

  const count = deals.length;

  return (
    <div className="flex h-full flex-col bg-white font-poppins shadow-2xl">
      <div className="flex items-center justify-between border-b border-ink-100 p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-rose-50">
            <HeartIcon className="h-5 w-5 fill-rose-500 text-rose-500" />
          </span>
          <div>
            <h2 id="saved-deals-title" className="text-lg font-bold text-ink-950">
              Saved deals
            </h2>
            <p className="text-xs text-ink-500" aria-live="polite">
              {count} {count === 1 ? "item" : "items"} saved for later
            </p>
          </div>
        </div>
        <button onClick={onClose} className="rounded-lg p-2 text-ink-400 transition hover:bg-ink-50 hover:text-ink-700" aria-label="Close saved deals">
          <XMarkIcon className="h-6 w-6" />
        </button>
      </div>

      {lastRemoved && (
        <div role="status" className="mx-4 mt-3 flex items-center justify-between gap-3 rounded-xl bg-ink-900 px-3 py-2 text-xs text-white sm:mx-5">
          <span className="truncate">Removed “{lastRemoved.name}”</span>
          <button onClick={handleUndo} className="flex-shrink-0 font-bold text-amber-300 hover:text-amber-200">
            Undo
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5">
        {count === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-12 text-center">
            <span className="mb-4 grid h-16 w-16 place-items-center rounded-full bg-rose-50">
              <HeartIcon className="h-8 w-8 text-rose-400" />
            </span>
            <h3 className="mb-1 text-base font-bold text-ink-900">Nothing saved yet</h3>
            <p className="mb-5 max-w-xs text-sm text-ink-500">Tap the heart on any product to keep it here and come back when you’re ready to buy.</p>
            <button onClick={onClose} className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-700">
              Browse reviews
            </button>
          </div>
        ) : (
          <ul className="space-y-3">
            {deals.map((deal) => (
              <DealRow key={deal.id} deal={deal} onNavigate={onClose} onRemove={handleRemove} />
            ))}
          </ul>
        )}
      </div>

      {count > 0 && (
        <div className="border-t border-ink-100 bg-ink-50 p-4 pb-safe sm:p-5">
          <p className="mb-3 text-center text-[11px] text-ink-400">
            Prices are as of the time shown and may change. As an Amazon Associate, Yearnit earns from qualifying purchases.
          </p>
          <button onClick={onClose} className="w-full rounded-xl bg-ink-900 py-2.5 text-sm font-bold text-white transition hover:bg-ink-800">
            Keep browsing
          </button>
        </div>
      )}
    </div>
  );
}

function DealRow({ deal, onNavigate, onRemove }: { deal: SavedProduct; onNavigate: () => void; onRemove: (deal: SavedProduct) => void }) {
  const affiliateUrl = useMemo(() => buildAffiliateUrl(deal.url), [deal.url]);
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
      console.warn("Tracking failed:", err);
    }
  };

  return (
    <li className="flex items-center gap-3 rounded-2xl border border-ink-100 bg-white p-3 shadow-2xs transition hover:shadow-card">
      <Link to={getProductPath(deal)} onClick={onNavigate} className="flex min-w-0 flex-1 items-center gap-3">
        <img
          src={deal.image || FALLBACK_IMAGE}
          alt=""
          loading="lazy"
          decoding="async"
          onError={(e) => {
            if (e.currentTarget.src !== FALLBACK_IMAGE) e.currentTarget.src = FALLBACK_IMAGE;
          }}
          className="h-16 w-16 flex-shrink-0 rounded-xl bg-ink-50 object-contain p-1.5 mix-blend-multiply"
        />
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 text-sm font-semibold text-ink-900 hover:text-brand-700">{deal.name}</h3>
          {pricing.formattedPrice && (
            <>
              <p className="mt-1 text-sm font-black text-ink-950">
                {pricing.formattedPrice}
                {pricing.discountPercent && <span className="ml-1.5 text-[11px] font-bold text-emerald-600">−{pricing.discountPercent}%</span>}
              </p>
              <p className="text-[10px] leading-tight text-ink-400">as of {priceAsOf}</p>
            </>
          )}
        </div>
      </Link>

      <div className="flex flex-col items-end gap-1">
        <a
          href={affiliateUrl}
          target="_blank"
          rel="sponsored nofollow noopener"
          onClick={handleStoreClick}
          className="rounded-lg bg-amazon p-1.5 text-ink-950 transition hover:bg-amazon-hover"
          title="Check price on Amazon"
          aria-label={`Check price of ${deal.name} on Amazon (opens in a new tab)`}
        >
          <ArrowTopRightOnSquareIcon className="h-4 w-4" />
        </a>
        <button
          onClick={() => onRemove(deal)}
          className="rounded-lg p-1.5 text-ink-400 transition hover:bg-red-50 hover:text-red-500"
          title="Remove from saved"
          aria-label={`Remove ${deal.name} from saved deals`}
        >
          <TrashIcon className="h-4 w-4" />
        </button>
      </div>
    </li>
  );
}
