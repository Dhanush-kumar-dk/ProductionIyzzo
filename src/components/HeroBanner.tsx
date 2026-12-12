import { Link } from "react-router-dom";
import { ArrowRightIcon } from "@heroicons/react/24/outline";
import type { Product } from "../data/products";
import { getProductPath, DEFAULT_LAST_UPDATED } from "../data/products";
import { calculateProductPricing } from "../utils/pricing";

interface HeroBannerProps {
  onExploreClick: () => void;
  /** Highest-scored product, shown as the hero visual */
  featured?: Product;
  reviewCount: number;
}

/**
 * Minimal storefront hero: big calm headline, one black call to action,
 * and the editor's pick shown like a featured product on a soft tile.
 */
export default function HeroBanner({ onExploreClick, featured, reviewCount }: HeroBannerProps) {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden rounded-3xl bg-yn-sunken text-yn-ink">
      <div className="grid items-center gap-10 px-6 py-12 sm:px-10 sm:py-16 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:px-16 lg:py-20">
        <div className="flex flex-col gap-6">
          <p className="text-xs font-semibold uppercase tracking-label text-yn-subtle">Independent buyer guides · India</p>

          <h1
            id="hero-title"
            className="text-[34px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[44px] lg:text-[56px]"
          >
            Better things,
            <br className="hidden sm:block" /> honestly reviewed.
          </h1>

          <p className="max-w-md text-[15px] leading-7 text-yn-muted sm:text-base">
            Earbuds, phones and laptops for every budget. Honest pros and cons, and Amazon.in prices with an “as of” date. No
            sponsored rankings, ever.
          </p>

          <div className="flex flex-col gap-3 xs:flex-row xs:items-center">
            <button
              type="button"
              onClick={onExploreClick}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-yn-action px-7 text-[15px] font-medium text-white transition hover:bg-yn-action-hover active:scale-[0.98]"
            >
              Shop the picks
              <ArrowRightIcon className="h-4 w-4 stroke-2" />
            </button>
            <Link
              to="/how-we-test"
              className="inline-flex min-h-12 items-center justify-center rounded-full px-5 text-[15px] font-medium text-yn-ink underline-offset-4 hover:underline"
            >
              How we test
            </Link>
          </div>

          <dl className="mt-2 grid grid-cols-3 gap-4 border-t border-yn-line pt-6 sm:flex sm:gap-x-10">
            <Stat value={`${reviewCount}+`} label="Products reviewed" />
            <Stat value="0" label="Sponsored rankings" />
            <Stat value={DEFAULT_LAST_UPDATED.replace(/\s\d{4}$/, "")} label="Prices checked" />
          </dl>
        </div>

        {featured && <FeaturedPick product={featured} />}
      </div>
    </section>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="mt-1 text-xs uppercase tracking-label text-yn-subtle">{label}</dt>
      <dd className="whitespace-nowrap text-xl font-semibold tracking-tight">{value}</dd>
    </div>
  );
}

function FeaturedPick({ product }: { product: Product }) {
  const pricing = calculateProductPricing(product.price, product.mrp);
  return (
    <Link
      to={getProductPath(product)}
      state={{ product }}
      className="group hidden w-full max-w-[440px] justify-self-end lg:block"
      aria-label={`Editor's top pick: ${product.name}`}
    >
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-white p-10">
        <span className="absolute left-4 top-4 rounded-full bg-yn-ink px-3 py-1 text-[11px] font-medium uppercase tracking-label text-white">
          Editor’s pick
        </span>
        {product.yearnitScore && (
          <span className="absolute right-4 top-4 text-sm font-semibold">
            {product.yearnitScore.toFixed(1)}
            <span className="text-yn-subtle">/10</span>
          </span>
        )}
        <img
          src={product.image}
          alt=""
          loading="eager"
          {...{ fetchpriority: "high" } /* React 18 only passes the lowercase attribute through */}
          className="h-full w-full object-contain mix-blend-multiply transition duration-700 group-hover:scale-[1.04] motion-reduce:transition-none"
        />
      </div>
      <div className="mt-4 flex items-start justify-between gap-4">
        <p className="line-clamp-2 text-[15px] font-medium leading-6 group-hover:underline group-hover:underline-offset-4">
          {product.name}
        </p>
        {pricing.formattedPrice && <span className="whitespace-nowrap text-[15px] font-semibold">{pricing.formattedPrice}</span>}
      </div>
    </Link>
  );
}
