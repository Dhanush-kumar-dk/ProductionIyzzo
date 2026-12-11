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
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400' fill='%23f1f5f9'%3E%3Crect width='400' height='400'/%3E%3Cpath d='M160 160h80v80h-80z' fill='%23cbd5e1'/%3E%3C/svg%3E";
const UNDO_MS = 5000;

type SavedDeal = SavedProduct & { mrp?: string; priceTimestamp?: string; category?: string };

export default function SavedDealsModal({ isOpen, onClose }: SavedDealsModalProps) {
  if (!isOpen) return null;
  return createPortal(<SavedDealsDrawer onClose={onClose} />, document.body);
}

function SavedDealsDrawer({ onClose }: { onClose: () => void }) {
  const [deals, setDeals] = useState<SavedDeal[]>(() => getSavedDeals() as SavedDeal[]);
  const [lastRemoved, setLastRemoved] = useState<SavedDeal | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const reload = useCallback(() => setDeals(getSavedDeals() as SavedDeal[]), []);

  useEffect(() => {
    window.addEventListener("wishlistUpdated", reload);
    window.addEventListener("storage", reload);
    return () => {
      window.removeEventListener("wishlistUpdated", reload);
      window.removeEventListener("storage", reload);
    };
  }, [reload]);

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
    setDeals((prev) => prev.filter((d) => d.id !== deal.id));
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
    reload();
  };

  const count = deals.length;

  return (
    <div className="fixed inset-0 z-modal overflow-hidden" role="dialog" aria-modal="true" aria-labelledby="saved-deals-title">
      <div className="absolute inset-0 bg-overlay backdrop-blur-sm animate-fade-in" onClick={onClose} />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-0 sm:pl-10">
        <div className="w-screen sm:max-w-md bg-surface text-ink shadow-xl border-l border-border flex flex-col font-sans">
          {/* Header */}
          <div className="p-4 sm:p-6 border-b border-border flex items-center justify-between bg-surface-sunken">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-danger-bg rounded-lg">
                <HeartIcon className="w-5 h-5 text-danger fill-danger" />
              </div>
              <div>
                <h2 id="saved-deals-title" className="text-h3 text-ink">
                  Saved deals
                </h2>
                <p className="text-caption text-ink-muted" aria-live="polite">
                  {count} {count === 1 ? "deal" : "deals"} saved for later
                </p>
              </div>
            </div>
            <button
              type="button"
              ref={closeBtnRef}
              onClick={onClose}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center text-ink-muted hover:text-ink rounded-lg hover:bg-border/40 transition"
              aria-label="Close saved deals"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>

          {/* Undo bar */}
          {lastRemoved && (
            <div role="status" className="mx-4 sm:mx-6 mt-3 flex items-center justify-between gap-3 rounded-lg bg-surface-inverse text-ink-inverse text-caption px-3 py-2">
              <span className="truncate">Removed &ldquo;{lastRemoved.name}&rdquo;</span>
              <button type="button" onClick={handleUndo} className="font-bold text-brand-soft hover:underline flex-shrink-0">
                Undo
              </button>
            </div>
          )}

          {/* List */}
          <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
            {count === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-12">
                <div className="w-16 h-16 bg-danger-bg text-danger rounded-full flex items-center justify-center mb-3">
                  <HeartIcon className="w-8 h-8" />
                </div>
                <h3 className="text-h3 text-ink mb-1">Your wishlist is empty</h3>
                <p className="text-caption text-ink-muted max-w-xs mb-4">
                  Save any deal or review here and track price drops across Amazon.in.
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="yn-btn yn-btn--action"
                >
                  Explore reviews
                </button>
              </div>
            ) : (
              <ul className="space-y-3 list-none p-0 m-0">
                {deals.map((deal) => (
                  <DealRow key={deal.id} deal={deal} onNavigate={onClose} onRemove={handleRemove} />
                ))}
              </ul>
            )}
          </div>

          {count > 0 && (
            <div className="p-4 sm:p-6 border-t border-border bg-surface-sunken pb-safe">
              <p className="text-caption text-ink-subtle text-center mb-3">
                Prices shown are as of the date listed and may change. As an Amazon Associate, Yearnit earns from qualifying purchases.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="yn-btn yn-btn--action w-full"
              >
                Continue browsing
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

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
    <li className="yn-card p-3 flex gap-3 items-center">
      <Link to={getProductPath(deal)} onClick={onNavigate} className="flex gap-3 flex-1 min-w-0 items-center no-underline">
        <img
          src={deal.image || FALLBACK_IMAGE}
          alt=""
          loading="lazy"
          decoding="async"
          onError={(e) => {
            if (e.currentTarget.src !== FALLBACK_IMAGE) e.currentTarget.src = FALLBACK_IMAGE;
          }}
          className="w-16 h-16 object-contain mix-blend-multiply rounded-lg bg-surface-sunken p-1.5 flex-shrink-0"
        />
        <div className="flex-1 min-w-0">
          <h3 className="text-title-card text-ink hover:text-link line-clamp-2">{deal.name}</h3>
          {pricing.formattedPrice && (
            <>
              <p className="text-price text-ink mt-1 yn-numeral">{pricing.formattedPrice}</p>
              <p className="text-caption text-ink-subtle leading-tight">Price as of {priceAsOf}</p>
            </>
          )}
        </div>
      </Link>

      <div className="flex flex-col gap-1.5 items-end">
        <a
          href={affiliateUrl}
          target="_blank"
          rel="sponsored nofollow noopener"
          onClick={handleStoreClick}
          className="yn-btn yn-btn--sm yn-btn--retail"
          title="Check price on Amazon"
          aria-label={`Check price of ${deal.name} on Amazon (opens in a new tab)`}
        >
          <ArrowTopRightOnSquareIcon className="w-4 h-4" />
        </a>
        <button
          type="button"
          onClick={() => onRemove(deal)}
          className="yn-btn yn-btn--sm bg-surface-sunken text-ink-muted hover:text-danger hover:bg-danger-bg border border-border"
          title="Remove from saved"
          aria-label={`Remove ${deal.name} from saved deals`}
        >
          <TrashIcon className="w-4 h-4" />
        </button>
      </div>
    </li>
  );
}
