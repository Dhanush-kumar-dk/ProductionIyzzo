import { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { InformationCircleIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { buildAffiliateUrl } from "../utils/affiliate";
import { Product, getProductPath } from "../data/products";
import { calculateProductPricing } from "../utils/pricing";
import { metaEvents, parsePriceValue } from "../utils/tracking";

export type { Product };

interface ProductCardProps {
  product: Product;
  /** Load the first image eagerly (first row of a grid) */
  priority?: boolean;
  /** "grid" (default): vertical card. "list": horizontal row with a thumbnail on the left. */
  layout?: "grid" | "list";
}

export default function ProductCard({ product, priority = false, layout = "grid" }: ProductCardProps) {
  const isList = layout === "list";
  const [showDisclosureModal, setShowDisclosureModal] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Set<string>>(new Set());
  const navigate = useNavigate();

  // Guarantee valid affiliate tracking URL with active partner tag (tag=dk29112306-21)
  const affiliateUrl = buildAffiliateUrl(product.url);

  // One static image per card: the first candidate that hasn't failed to load.
  const displayImage = useMemo(
    () =>
      [product.image, product.image1, product.image2, ...(product.additionalImages || [])].find(
        (img): img is string => Boolean(img && img.trim().length > 0 && !brokenImages.has(img))
      ),
    [product.image, product.image1, product.image2, product.additionalImages, brokenImages]
  );

  const productPath = getProductPath(product);

  const handleCardClick = () => {
    navigate(productPath, { state: { product } });
  };

  const currentRating =
    typeof product.rating === "number" && product.rating > 0 ? product.rating : null;
  const reviewCount =
    typeof product.ratingCount === "number" && product.ratingCount > 0 ? product.ratingCount : null;
  const pricing = calculateProductPricing(product.price, product.mrp);
  const fallbackPlaceholder = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400' fill='%23f3f4f6'%3E%3Crect width='400' height='400'/%3E%3Cpath d='M160 160h80v80h-80z' fill='%23d1d5db'/%3E%3C/svg%3E";

  return (
    <>
      <div
        onClick={handleCardClick}
        className={
          isList
            ? "group relative flex cursor-pointer flex-row gap-3 rounded-2xl border border-yn-line bg-white p-3 font-poppins transition hover:border-yn-control sm:gap-5 sm:p-4"
            : "group relative flex h-full cursor-pointer flex-col font-poppins"
        }
      >
        {/* Info button. No category/editor pill on cards: it was on every card and added noise;
            the category filter strip and the product page already show that information. */}
        <div className="absolute top-3 inset-x-3 z-20 flex items-center justify-end pointer-events-none gap-1">
          {/* (i) Icon Button to trigger popup disclosure */}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setShowDisclosureModal(true);
            }}
            className="pointer-events-auto flex-shrink-0 rounded-full bg-white p-1.5 text-yn-subtle opacity-80 transition hover:text-yn-ink hover:opacity-100"
            title="Affiliate Disclosure"
            aria-label="Affiliate disclosure info"
          >
            <InformationCircleIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Product image (single, static) */}
        {/* The box takes the image's own shape (no fixed square, no padding); very tall images are capped. */}
        {/* In list view it is a fixed square thumbnail on the left. */}
        <div
          className={
            isList
              ? "relative flex aspect-square w-28 flex-shrink-0 items-center justify-center self-start overflow-hidden rounded-xl bg-yn-sunken xs:w-32 sm:w-44 md:w-52"
              : "relative flex w-full items-center justify-center overflow-hidden rounded-2xl bg-yn-sunken"
          }
        >
          <img
            src={displayImage || fallbackPlaceholder}
            alt={product.name}
            className={`block w-full object-contain mix-blend-multiply transition-transform duration-700 group-hover:scale-[1.04] ${
              isList ? "h-full" : "h-auto max-h-[22rem]"
            }`}
            loading={priority ? "eager" : "lazy"}
            onError={() => {
              // Try the next image; with none left, displayImage becomes undefined -> placeholder.
              if (displayImage) setBrokenImages((prev) => new Set(prev).add(displayImage));
            }}
          />
        </div>

        {/* Card Content */}
        <div
          className={
            isList
              ? "flex min-w-0 flex-1 flex-col justify-between gap-2 pr-8"
              : "flex flex-1 flex-col justify-between pt-3 sm:pt-4"
          }
        >
          <div>
            {/* Title */}
            <h3
              className={`mb-1 line-clamp-2 font-medium text-yn-ink ${
                isList
                  ? "text-sm leading-5 sm:text-base sm:leading-6"
                  : "min-h-[2.5rem] text-[13px] leading-5 sm:min-h-[2.75rem] sm:text-[15px] sm:leading-[22px]"
              }`}
            >
              <Link
                to={productPath}
                state={{ product }}
                onClick={(e) => e.stopPropagation()}
                className="text-inherit no-underline underline-offset-4 group-hover:underline"
              >
                {product.name}
              </Link>
            </h3>

            {/* Star Rating Display (only shown when verified rating exists) */}
            {currentRating !== null && (
              <div className="flex items-center gap-1 mb-1.5 flex-wrap">
                <div className="flex items-center text-yn-ink">
                  {[...Array(5)].map((_, i) => (
                    <svg
                      key={i}
                      className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${
                        i < Math.floor(currentRating)
                          ? "fill-yn-ink"
                          : i < currentRating
                          ? "fill-yn-ink/50"
                          : "fill-yn-line"
                      }`}
                      viewBox="0 0 20 20"
                    >
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ))}
                </div>
                <span className="text-[11px] font-medium text-yn-ink sm:text-xs">
                  {currentRating.toFixed(1)}
                </span>
                {reviewCount !== null && (
                  <span className="text-[10px] text-yn-subtle sm:text-[11px]">
                    ({reviewCount > 999 ? `${(reviewCount / 1000).toFixed(1)}k` : reviewCount})
                  </span>
                )}
              </div>
            )}

            {/* Product Short Detail (only shown when genuine summary/specs exist) */}
            {(product.shortDetail || product.summary) && (
              <p
                className={
                  isList
                    ? "line-clamp-2 text-xs leading-5 text-yn-subtle sm:line-clamp-3 sm:text-sm sm:leading-[22px]"
                    : "mb-3 hidden line-clamp-2 text-xs leading-5 text-yn-subtle xs:block"
                }
              >
                {product.shortDetail || product.summary}
              </p>
            )}
          </div>

          <div className={isList ? "flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between" : undefined}>
            {/* Price display. The "as of" timestamp is shown on the product page, not on cards. */}
            {pricing.formattedPrice && (
              <div className={isList ? undefined : "mb-2"}>
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className="text-[15px] font-semibold tracking-tight text-yn-ink sm:text-base">
                    {pricing.formattedPrice}
                  </span>
                  {pricing.formattedMrp && (
                    <span className="text-xs text-yn-subtle line-through">
                      {pricing.formattedMrp}
                    </span>
                  )}
                  {pricing.discountPercent && (
                    <span className="text-xs font-medium text-yn-sale">
                      {pricing.discountPercent}% off
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* "Buy now" Action Button (opens Amazon) */}
            <a
              href={affiliateUrl}
              target="_blank"
              rel="sponsored nofollow noopener"
              onClick={(e) => {
                // Allow direct Amazon price check without bubbling to card navigation
                e.stopPropagation();
                metaEvents.initiateCheckout({
                  content_ids: [product.id],
                  content_name: product.name,
                  content_category: product.category || "General",
                  content_type: "product",
                  num_items: 1,
                  value: parsePriceValue(product.price),
                  currency: "INR",
                });
              }}
              className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-amazon-border bg-amazon px-3 text-xs font-medium text-yn-ink no-underline transition hover:bg-amazon-hover active:scale-[0.98] active:bg-amazon-active sm:min-h-[44px] sm:text-sm ${
                isList ? "w-full sm:w-auto sm:min-w-[9rem] sm:px-6" : "w-full"
              }`}
              title="Buy now on Amazon.in"
            >
              <span className="whitespace-nowrap">Buy now</span>
            </a>
          </div>
        </div>
      </div>

      {/* Pop-up Affiliate Disclosure Modal triggered on (i) click */}
      {showDisclosureModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-4"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setShowDisclosureModal(false);
          }}
        >
          <div
            className="relative w-full max-w-sm bg-white rounded-2xl p-4 sm:p-5 shadow-2xl border border-gray-200 text-gray-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2 text-xs font-semibold text-yn-ink sm:text-sm">
                <InformationCircleIcon className="w-5 h-5 flex-shrink-0" />
                <span>Affiliate Disclosure</span>
              </div>
              <button
                type="button"
                onClick={() => setShowDisclosureModal(false)}
                className="p-1 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="py-3 text-xs text-gray-600 space-y-2 leading-relaxed">
              <p>
                <strong>Amazon Associates Program:</strong> Yearnit participates
                in the Amazon Associates Program, an affiliate marketing program
                designed to provide a means for sites to earn commissions by
                linking to Amazon.in.
              </p>
              <p>
                <strong>Pricing & Live Terms:</strong> Product prices and
                availability are accurate as of the date/time indicated and are
                subject to change. Any price displayed on Amazon at the time of
                purchase will apply.
              </p>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowDisclosureModal(false)}
                className="rounded-full bg-yn-ink px-5 py-2 text-xs font-medium text-white transition hover:bg-yn-action-hover"
              >
                Understood
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
