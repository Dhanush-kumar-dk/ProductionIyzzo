import { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { InformationCircleIcon, XMarkIcon, ArrowTopRightOnSquareIcon } from "@heroicons/react/24/outline";
import { buildAffiliateUrl } from "../utils/affiliate";
import { Product, getProductPath, DEFAULT_PRICE_AS_OF } from "../data/products";
import { calculateProductPricing } from "../utils/pricing";
import { metaEvents, parsePriceValue } from "../utils/tracking";

export type { Product };

interface ProductCardProps {
  product: Product;
  /** Load the first image eagerly (first row of a grid) */
  priority?: boolean;
}

export default function ProductCard({ product, priority = false }: ProductCardProps) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [showDisclosureModal, setShowDisclosureModal] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Set<string>>(new Set());
  const navigate = useNavigate();

  // Guarantee valid affiliate tracking URL with active partner tag (tag=dk29112306-21)
  const affiliateUrl = buildAffiliateUrl(product.url);

  // Collect available non-empty, working images
  const images = useMemo(() => {
    const raw = [
      product.image,
      product.image1,
      product.image2,
      ...(product.additionalImages || []),
    ].filter((img): img is string => Boolean(img && img.trim().length > 0 && !brokenImages.has(img)));
    return Array.from(new Set(raw));
  }, [product.image, product.image1, product.image2, product.additionalImages, brokenImages]);

  // Generate a deterministic seed from product ID so each card gets unique, staggered timing
  const idSeed = useMemo(() => {
    let hash = 0;
    const str = product.id || product.name;
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash);
  }, [product.id, product.name]);

  // Staggered automatic carousel slide transition (never transitions cards at the same time)
  useEffect(() => {
    if (images.length <= 1 || isHovered) return;

    // Different initial offset per card (between 1.2s and 7.2s)
    const initialDelay = 1200 + (idSeed % 6) * 1100;
    // Different interval per card (e.g. 4.0s, 4.9s, 5.8s, 6.7s)
    const intervalTime = 4000 + (idSeed % 4) * 900;

    let intervalTimer: ReturnType<typeof setInterval> | null = null;

    // Stagger start with a unique initial delay, then advance at an individual card interval
    const timeoutTimer = setTimeout(() => {
      setActiveImageIndex((prevIndex) => (prevIndex + 1) % images.length);

      intervalTimer = setInterval(() => {
        setActiveImageIndex((prevIndex) => (prevIndex + 1) % images.length);
      }, intervalTime);
    }, initialDelay);

    return () => {
      clearTimeout(timeoutTimer);
      if (intervalTimer) clearInterval(intervalTimer);
    };
  }, [images.length, isHovered, idSeed]);

  const productPath = getProductPath(product);

  const handleCardClick = () => {
    navigate(productPath, { state: { product } });
  };

  const currentRating =
    typeof product.rating === "number" && product.rating > 0 ? product.rating : null;
  const reviewCount =
    typeof product.ratingCount === "number" && product.ratingCount > 0 ? product.ratingCount : null;
  const priceAsOf = product.priceTimestamp || DEFAULT_PRICE_AS_OF;
  const pricing = calculateProductPricing(product.price, product.mrp);
  const safeActiveIndex = activeImageIndex < images.length ? activeImageIndex : 0;
  const fallbackPlaceholder = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400' fill='%23f3f4f6'%3E%3Crect width='400' height='400'/%3E%3Cpath d='M160 160h80v80h-80z' fill='%23d1d5db'/%3E%3C/svg%3E";

  return (
    <>
      <div
        onClick={handleCardClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className="group relative flex h-full cursor-pointer flex-col font-poppins"
      >
        {/* Top Badges & Info button */}
        <div className="absolute top-3 inset-x-3 z-20 flex items-center justify-between pointer-events-none gap-1">
          {product.category ? (
            <span className="max-w-[90px] truncate rounded-full bg-white px-2.5 py-1 text-[10px] font-medium uppercase tracking-label text-yn-ink xs:max-w-[130px] sm:max-w-none">
              {product.category}
            </span>
          ) : product.editorBadge ? (
            <span className="max-w-[90px] truncate rounded-full bg-yn-ink px-2.5 py-1 text-[10px] font-medium uppercase tracking-label text-white xs:max-w-[130px] sm:max-w-none">
              {product.editorBadge}
            </span>
          ) : (
            <div />
          )}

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

        {/* Product Image Carousel Area with Staggered Slide Transition */}
        <div className="relative flex aspect-[4/5] w-full items-center justify-center overflow-hidden rounded-2xl bg-yn-sunken">
          {images.length > 0 ? (
            <div
              className="flex h-full w-full transition-transform duration-700 ease-in-out"
              style={{ transform: `translateX(-${safeActiveIndex * 100}%)` }}
            >
              {images.map((imgUrl, idx) => (
                <div
                  key={idx}
                  className="flex h-full w-full flex-shrink-0 items-center justify-center p-6 sm:p-8"
                >
                  <img
                    src={imgUrl}
                    alt={`${product.name} - View ${idx + 1}`}
                    className="h-full w-full object-contain mix-blend-multiply transition-transform duration-700 group-hover:scale-[1.04]"
                    loading={priority && idx === 0 ? "eager" : "lazy"}
                    onError={(e) => {
                      // Fallback gracefully without flashing broken alt text
                      setBrokenImages((prev) => new Set(prev).add(imgUrl));
                      if (e.currentTarget.src !== product.image && !brokenImages.has(product.image)) {
                        e.currentTarget.src = product.image;
                      } else {
                        e.currentTarget.src = fallbackPlaceholder;
                      }
                    }}
                  />
                </div>
              ))}
            </div>
          ) : (
            <img
              src={product.image || fallbackPlaceholder}
              alt={product.name}
              className="h-full w-full object-contain p-6 mix-blend-multiply transition-transform duration-700 group-hover:scale-[1.04] sm:p-8"
              loading="lazy"
              onError={(e) => {
                e.currentTarget.src = fallbackPlaceholder;
              }}
            />
          )}

          {/* Carousel Slide Indicators (Dots) */}
          {images.length > 1 && (
            <div className="absolute bottom-3 inset-x-0 flex justify-center items-center gap-1.5 z-10 pointer-events-auto">
              {images.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setActiveImageIndex(idx);
                  }}
                  className={`h-1 sm:h-1.5 rounded-full transition-all duration-300 ${
                    safeActiveIndex === idx
                      ? "bg-yn-ink w-4"
                      : "bg-yn-control/60 hover:bg-yn-control w-1.5"
                  }`}
                  aria-label={`Switch to image ${idx + 1}`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Card Content */}
        <div className="flex flex-1 flex-col justify-between pt-3 sm:pt-4">
          <div>
            {/* Title */}
            <h3 className="mb-1 line-clamp-2 min-h-[2.5rem] text-[13px] font-medium leading-5 text-yn-ink sm:text-[15px] sm:leading-[22px] sm:min-h-[2.75rem]">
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
              <p className="mb-3 hidden line-clamp-2 text-xs leading-5 text-yn-subtle xs:block">
                {product.shortDetail || product.summary}
              </p>
            )}
          </div>

          <div>
            {/* Price Display with mandatory "as of" timestamp */}
            {pricing.formattedPrice && (
              <div className="mb-2">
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
                <p className="mt-0.5 text-[10px] leading-tight text-yn-subtle">
                  Price as of {priceAsOf}
                </p>
              </div>
            )}

            {/* "Check price on Amazon" Action Button */}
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
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full border border-amazon-border bg-amazon px-3 text-xs font-medium text-yn-ink no-underline transition hover:bg-amazon-hover active:scale-[0.98] active:bg-amazon-active sm:min-h-[44px] sm:text-sm"
              title="Check current price on Amazon.in"
            >
              <span className="whitespace-nowrap">
                Check price<span className="hidden sm:inline"> on Amazon</span>
              </span>
              <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-950 stroke-2 flex-shrink-0" />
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
