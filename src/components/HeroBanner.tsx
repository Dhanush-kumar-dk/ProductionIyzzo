import { Link } from "react-router-dom";
import { ArrowDownIcon } from "@heroicons/react/24/outline";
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
 * Compact hero (design system 2.0): gets visitors to the product grid fast.
 * The editor's pick card only shows from `lg` up; on phones and tablets the grid follows straight on.
 */
export default function HeroBanner({ onExploreClick, featured, reviewCount }: HeroBannerProps) {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative overflow-hidden rounded-3xl border border-orange-100 bg-gradient-to-br from-yn-tint via-white to-orange-50 text-yn-ink"
    >
      {/* One brand glow, the only decoration the system allows */}
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-36 h-[420px] w-[420px] rounded-full bg-yn-brand-soft/20 blur-[70px]" />

      <div className="relative grid items-center gap-10 p-5 xs:p-6 sm:p-10 lg:grid-cols-[1.3fr_1fr] lg:p-12">
        <div className="flex flex-col gap-4 sm:gap-5">
          <p className="inline-flex w-fit items-center gap-2 rounded-full border border-orange-200 bg-white px-3 py-1 text-xs font-bold uppercase tracking-[0.06em] text-yn-action"><span className="h-1.5 w-1.5 rounded-full bg-yn-brand" aria-hidden="true" />Independent Indian buyer guides</p>

          <h1
            id="hero-title"
            className="text-[28px] font-extrabold leading-9 tracking-[-0.015em] sm:text-[32px] sm:leading-10 lg:text-[42px] lg:leading-[50px] lg:tracking-[-0.02em]"
          >
            Best earbuds, phones and laptops for every budget, <span className="text-yn-action">tested and ranked</span>
          </h1>

          <p className="max-w-xl text-sm leading-[22px] text-yn-muted sm:text-base sm:leading-[26px]">
            <span className="hidden sm:inline">Side-by-side comparisons, honest pros and cons, and </span>
            <span className="sm:hidden">Honest pros and cons, and </span>
            Amazon.in prices with an “as of” date<span className="hidden sm:inline">, written by named editors</span>. No
            sponsored rankings, ever.
          </p>

          <div className="flex flex-col gap-3 xs:flex-row xs:flex-wrap">
            <button
              type="button"
              onClick={onExploreClick}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-yn-action px-4 text-[15px] font-semibold text-white shadow-action transition hover:bg-yn-action-hover active:scale-[0.98] xs:px-6"
            >
              Browse reviewed products
              <ArrowDownIcon className="h-4 w-4 stroke-2" />
            </button>
            <Link
              to="/how-we-test"
              className="inline-flex min-h-12 items-center justify-center rounded-full border border-yn-line bg-white px-6 text-[15px] font-semibold text-yn-ink transition hover:border-yn-control"
            >
              How we test →
            </Link>
          </div>

          <dl className="mt-1 grid max-w-md grid-cols-3 gap-3 border-t border-orange-100 pt-4 sm:gap-6 sm:pt-5">
            <Stat value={`${reviewCount}+`} label="products reviewed" />
            <Stat value="0" label="sponsored rankings" />
            <Stat value={DEFAULT_LAST_UPDATED.replace(/\s\d{4}$/, "")} label="prices last checked" />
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
      <dt className="mt-0.5 text-xs leading-[18px] text-yn-muted">{label}</dt>
      <dd className="whitespace-nowrap text-xl font-bold leading-7 sm:text-2xl">{value}</dd>
    </div>
  );
}

function FeaturedPick({ product }: { product: Product }) {
  const pricing = calculateProductPricing(product.price, product.mrp);
  return (
    <Link
      to={getProductPath(product)}
      state={{ product }}
      className="group hidden w-full max-w-[400px] justify-self-end rounded-2xl border border-yn-line bg-white p-5 text-yn-ink shadow-yn-lg transition duration-300 hover:-translate-y-0.5 motion-reduce:transition-none lg:block"
      aria-label={`Editor's top pick: ${product.name}`}
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="rounded-full bg-yn-tint px-2.5 py-1 text-xs font-bold uppercase tracking-[0.06em] text-yn-action">
          Editor’s top pick
        </span>
        {product.yearnitScore && (
          <span className="rounded-lg bg-yn-ink px-2 py-1 text-[15px] font-extrabold text-white">
            {product.yearnitScore.toFixed(1)}
            <span className="text-xs font-medium text-yn-inv-muted">/10</span>
          </span>
        )}
      </div>
      <div className="aspect-[4/3] rounded-xl bg-yn-sunken p-4">
        <img
          src={product.image}
          alt=""
          loading="eager"
          {...{ fetchpriority: "high" } /* React 18 only passes the lowercase attribute through */}
          className="h-full w-full object-contain mix-blend-multiply transition duration-500 group-hover:scale-105 motion-reduce:transition-none"
        />
      </div>
      <p className="mt-4 line-clamp-2 text-[15px] font-semibold leading-[22px]">{product.name}</p>
      {product.verdictLine && <p className="mt-1 line-clamp-2 text-[13px] leading-5 text-yn-muted">{product.verdictLine}</p>}
      <div className="mt-3.5 flex items-baseline justify-between gap-3">
        {pricing.formattedPrice && <span className="text-lg font-extrabold">{pricing.formattedPrice}</span>}
        <span className="text-sm font-semibold text-yn-action group-hover:underline">Read the review →</span>
      </div>
    </Link>
  );
}
