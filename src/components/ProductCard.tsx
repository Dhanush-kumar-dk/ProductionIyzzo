import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { InformationCircleIcon, XMarkIcon, ArrowTopRightOnSquareIcon } from "@heroicons/react/24/outline";
import { buildAffiliateUrl } from "../utils/affiliate";
import { getProductPath, DEFAULT_PRICE_AS_OF } from "../data/products";
import type { Product } from "../data/products";
import { calculateProductPricing, formatIndianCount } from "../utils/pricing";
import { metaEvents, parsePriceValue } from "../utils/tracking";

export type { Product };

interface ProductCardProps {
  product: Product;
}

const FALLBACK_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400' fill='%23f1f5f9'%3E%3Crect width='400' height='400'/%3E%3Cpath d='M160 160h80v80h-80z' fill='%23cbd5e1'/%3E%3C/svg%3E";

const STAR_PATH =
  "M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z";

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function useInView<T extends Element>(rootMargin = "100px") {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin });
    obs.observe(el);
    return () => obs.disconnect();
  }, [rootMargin]);
  return [ref, inView] as const;
}

function ProductCard({ product }: ProductCardProps) {
  const navigate = useNavigate();
  const [cardRef, inView] = useInView<HTMLDivElement>();

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [showDisclosure, setShowDisclosure] = useState(false);
  const [brokenImages, setBrokenImages] = useState<ReadonlySet<string>>(() => new Set());

  const productPath = getProductPath(product);
  const affiliateUrl = useMemo(() => buildAffiliateUrl(product.url), [product.url]);
  const pricing = useMemo(() => calculateProductPricing(product.price, product.mrp), [product.price, product.mrp]);

  const images = useMemo(() => {
    const raw = [product.image, product.image1, product.image2, ...(product.additionalImages ?? [])];
    const clean = raw.filter((img): img is string => typeof img === "string" && img.trim() !== "" && !brokenImages.has(img));
    return Array.from(new Set(clean));
  }, [product.image, product.image1, product.image2, product.additionalImages, brokenImages]);

  const seed = useMemo(() => hashString(product.id || product.name), [product.id, product.name]);
  const safeIndex = activeIndex < images.length ? activeIndex : 0;

  useEffect(() => {
    if (images.length <= 1 || isPaused || !inView || prefersReducedMotion()) return;

    const initialDelay = 1200 + (seed % 6) * 1100;
    const intervalTime = 4000 + (seed % 4) * 900;
    const next = () => {
      if (document.visibilityState === "visible") setActiveIndex((i) => (i + 1) % images.length);
    };

    let interval: ReturnType<typeof setInterval> | undefined;
    const timeout = setTimeout(() => {
      next();
      interval = setInterval(next, intervalTime);
    }, initialDelay);

    return () => {
      clearTimeout(timeout);
      if (interval) clearInterval(interval);
    };
  }, [images.length, isPaused, inView, seed]);

  const markBroken = useCallback((url: string) => {
    setBrokenImages((prev) => (prev.has(url) ? prev : new Set(prev).add(url)));
  }, []);

  const handleCardClick = (e: MouseEvent<HTMLDivElement>) => {
    if (e.metaKey || e.ctrlKey) {
      window.open(productPath, "_blank", "noopener");
      return;
    }
    navigate(productPath, { state: { product } });
  };

  const handleAmazonClick = (e: MouseEvent<HTMLAnchorElement>) => {
    e.stopPropagation();
    try {
      metaEvents.initiateCheckout({
        content_ids: [product.id],
        content_name: product.name,
        content_category: product.category || "General",
        content_type: "product",
        num_items: 1,
        value: parsePriceValue(product.price),
        currency: "INR",
      });
    } catch (err) {
      console.warn("Tracking failed:", err);
    }
  };

  const rating = typeof product.rating === "number" && product.rating > 0 ? product.rating : null;
  const reviewCount = typeof product.ratingCount === "number" && product.ratingCount > 0 ? product.ratingCount : null;
  const priceAsOf = product.priceTimestamp || DEFAULT_PRICE_AS_OF;
  const summary = product.shortDetail || product.summary;
  const badge = product.category || product.editorBadge;

  return (
    <>
      <div
        ref={cardRef}
        onClick={handleCardClick}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocus={() => setIsPaused(true)}
        onBlur={() => setIsPaused(false)}
        className="group relative yn-card yn-card-hover hover:border-brand/60 flex flex-col h-full overflow-hidden font-sans cursor-pointer"
      >
        {/* Badge + disclosure button */}
        <div className="absolute top-2 inset-x-2 z-card-overlay flex items-center justify-between pointer-events-none gap-1">
          {badge ? (
            <span
              className={`text-caption px-2.5 py-0.5 rounded-full shadow-xs truncate max-w-[130px] sm:max-w-[170px] ${
                product.category
                  ? "bg-surface-inverse text-ink-inverse font-semibold"
                  : "bg-brand-tint text-action font-semibold"
              }`}
            >
              {badge}
            </span>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowDisclosure(true);
            }}
            className="pointer-events-auto p-1.5 rounded-full bg-surface hover:bg-surface-sunken text-ink-muted hover:text-action shadow-xs border border-border transition flex-shrink-0"
            title="Affiliate disclosure"
            aria-label="Affiliate disclosure info"
            aria-haspopup="dialog"
          >
            <InformationCircleIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Image well */}
        <div className="relative w-full aspect-square bg-surface-sunken overflow-hidden flex items-center justify-center">
          {images.length > 0 ? (
            <div
              className="flex h-full w-full transition-transform duration-700 ease-in-out motion-reduce:transition-none"
              style={{ transform: `translateX(-${safeIndex * 100}%)` }}
            >
              {images.map((url, idx) => (
                <div key={url} className="w-full h-full flex-shrink-0 flex items-center justify-center p-3 sm:p-4">
                  <img
                    src={url}
                    alt={idx === 0 ? product.name : `${product.name} - view ${idx + 1}`}
                    aria-hidden={idx !== safeIndex}
                    className="h-full w-full object-contain mix-blend-multiply group-hover:scale-105 transition-transform duration-300 motion-reduce:transition-none"
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    onError={() => markBroken(url)}
                  />
                </div>
              ))}
            </div>
          ) : (
            <img src={FALLBACK_IMAGE} alt="" className="h-full w-full object-contain p-3 sm:p-4" />
          )}

          {images.length > 1 && (
            <div className="absolute bottom-2 inset-x-0 flex justify-center items-center gap-1.5 z-10">
              {images.map((url, idx) => (
                <button
                  key={url}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveIndex(idx);
                  }}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    safeIndex === idx ? "bg-brand w-4 shadow-xs" : "bg-border-control/60 hover:bg-border-control w-1.5"
                  }`}
                  aria-label={`Show image ${idx + 1} of ${images.length}`}
                  aria-current={safeIndex === idx}
                />
              ))}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-3 sm:p-4 flex flex-col flex-1 justify-between bg-surface">
          <div>
            <h3 className="text-title-card text-ink group-hover:text-link transition-colors line-clamp-2 mb-1.5 min-h-[2.6rem]">
              <Link
                to={productPath}
                state={{ product }}
                onClick={(e: MouseEvent) => e.stopPropagation()}
                className="text-inherit hover:text-link no-underline"
              >
                {product.name}
              </Link>
            </h3>

            {rating !== null && (
              <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
                <div
                  className="flex items-center"
                  role="img"
                  aria-label={`Rated ${rating.toFixed(1)} out of 5${reviewCount ? ` from ${reviewCount} ratings` : ""}`}
                >
                  {Array.from({ length: 5 }, (_, i) => (
                    <svg
                      key={i}
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      className={`w-3.5 h-3.5 ${
                        i < Math.floor(rating)
                          ? "fill-star"
                          : i < rating
                            ? "fill-star/60"
                            : "fill-border"
                      }`}
                    >
                      <path d={STAR_PATH} />
                    </svg>
                  ))}
                </div>
                <span aria-hidden="true" className="font-semibold text-ink text-caption yn-numeral">
                  {rating.toFixed(1)}
                </span>
                {reviewCount !== null && (
                  <span aria-hidden="true" className="text-caption text-ink-subtle yn-numeral">
                    ({formatIndianCount(reviewCount)})
                  </span>
                )}
              </div>
            )}

            {summary && (
              <p className="text-caption text-ink-muted line-clamp-2 mb-2.5 hidden xs:block">{summary}</p>
            )}
          </div>

          <div>
            {pricing.formattedPrice && (
              <div className="mb-2.5">
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className="text-price text-ink yn-numeral">{pricing.formattedPrice}</span>
                  {pricing.formattedMrp && (
                    <span className="text-caption text-ink-subtle line-through yn-numeral">
                      <span className="sr-only">MRP </span>
                      {pricing.formattedMrp}
                    </span>
                  )}
                  {pricing.discountPercent && (
                    <span className="text-caption font-semibold text-success bg-success-bg px-1.5 py-0.5 rounded-sm yn-numeral">
                      ↓ {pricing.discountPercent}%
                    </span>
                  )}
                </div>
                <p className="text-caption text-ink-subtle mt-0.5">Price as of {priceAsOf}</p>
              </div>
            )}

            <a
              href={affiliateUrl}
              target="_blank"
              rel="sponsored nofollow noopener"
              onClick={handleAmazonClick}
              className="yn-btn yn-btn--retail w-full"
              title="Check price on Amazon.in"
            >
              <span>Check price</span>
              <span className="sr-only"> on Amazon (opens in a new tab)</span>
              <ArrowTopRightOnSquareIcon className="w-4 h-4 flex-shrink-0" />
            </a>
          </div>
        </div>
      </div>

      {showDisclosure && <DisclosureModal onClose={() => setShowDisclosure(false)} />}
    </>
  );
}

function DisclosureModal({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-modal flex items-center justify-center p-3 sm:p-4 bg-overlay backdrop-blur-sm animate-fade-in font-sans"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="affiliate-disclosure-title"
        className="relative w-full max-w-sm bg-surface rounded-xl p-5 shadow-xl border border-border text-ink"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <h2 id="affiliate-disclosure-title" className="flex items-center gap-2 text-action font-bold text-label">
            <InformationCircleIcon className="w-5 h-5 flex-shrink-0" />
            <span>Affiliate disclosure</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-full text-ink-muted hover:text-ink hover:bg-surface-sunken transition"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="py-3 text-caption text-ink-muted space-y-2 leading-relaxed">
          <p>
            <strong className="text-ink">Amazon Associates Program:</strong> Yearnit participates in the Amazon Associates Program, an
            affiliate marketing program designed to provide a means for sites to earn commissions by linking to Amazon.in.
          </p>
          <p>
            <strong className="text-ink">Pricing &amp; live terms:</strong> Product prices and availability are accurate as of the date
            indicated and are subject to change. Any price displayed on Amazon at the time of purchase will apply.
          </p>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            autoFocus
            className="yn-btn yn-btn--action yn-btn--sm"
          >
            Understood
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default memo(ProductCard);
