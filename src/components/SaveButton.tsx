import { useState } from "react";
import type { MouseEvent } from "react";
import { HeartIcon as HeartOutline } from "@heroicons/react/24/outline";
import { HeartIcon as HeartSolid } from "@heroicons/react/24/solid";
import { useIsSaved } from "../hooks/useWishlist";
import type { Product } from "../data/products";

interface SaveButtonProps {
  product: Product;
  /** "icon" = round floating button for cards; "pill" = labelled button for the product page */
  variant?: "icon" | "pill";
  className?: string;
}

/**
 * Heart toggle that saves a product to the wishlist.
 * The saved-deals drawer told people to "tap the heart on any deal card",
 * but no card had one, so the wishlist could never be filled. This is that heart.
 */
export default function SaveButton({ product, variant = "icon", className = "" }: SaveButtonProps) {
  const [saved, toggle] = useIsSaved(product);
  const [popKey, setPopKey] = useState(0);

  const onClick = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation(); // cards navigate on click
    const nowSaved = toggle();
    if (nowSaved) setPopKey((k) => k + 1);
  };

  const Icon = saved ? HeartSolid : HeartOutline;
  const label = saved ? `Remove ${product.name} from saved deals` : `Save ${product.name} for later`;

  if (variant === "pill") {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={saved}
        aria-label={label}
        className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-bold transition ${
          saved
            ? "border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
            : "border-ink-200 bg-white text-ink-800 hover:border-ink-300 hover:bg-ink-50"
        } ${className}`}
      >
        <Icon key={popKey} className={`h-4 w-4 ${saved ? "text-rose-500 animate-heart-pop" : ""}`} />
        <span>{saved ? "Saved" : "Save for later"}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={label}
      title={saved ? "Saved" : "Save for later"}
      className={`grid place-items-center h-8 w-8 rounded-full bg-white/95 shadow-xs ring-1 ring-ink-900/5 backdrop-blur transition hover:scale-110 active:scale-95 ${
        saved ? "text-rose-500" : "text-ink-500 hover:text-rose-500"
      } ${className}`}
    >
      <Icon key={popKey} className={`h-4 w-4 ${saved ? "animate-heart-pop" : ""}`} />
    </button>
  );
}
