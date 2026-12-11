import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowDownIcon, BeakerIcon } from "@heroicons/react/24/outline";
import { CheckBadgeIcon, ClockIcon, ShieldCheckIcon } from "@heroicons/react/24/solid";
import type { Product } from "../data/products";
import { getProductPath, DEFAULT_LAST_UPDATED } from "../data/products";
import { calculateProductPricing } from "../utils/pricing";

interface HeroBannerProps {
  onExploreClick: () => void;
  /** Highest-scored product, shown as the hero visual */
  featured?: Product;
  reviewCount: number;
}

export default function HeroBanner({ onExploreClick, featured, reviewCount }: HeroBannerProps) {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden rounded-3xl bg-ink-950 text-white shadow-card">
      {/* Ambient brand glow (decorative) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 -top-32 h-80 w-80 rounded-full bg-brand-600/30 blur-3xl" />
        <div className="absolute -bottom-40 right-0 h-96 w-96 rounded-full bg-fuchsia-500/20 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgb(255_255_255/0.06)_1px,transparent_0)] [background-size:22px_22px]" />
      </div>

      <div className="relative grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-[1.25fr_1fr] lg:gap-12 lg:p-14">
        <div className="space-y-6">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] sm:text-xs font-semibold text-ink-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_0_3px_rgb(52_211_153/0.25)]" />
            Independent reviews for Indian buyers
          </p>

          <h1 id="hero-title" className="text-[28px] leading-[1.15] sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
            The best earbuds, phones &amp; laptops for every budget,{" "}
            <span className="bg-gradient-to-r from-brand-300 via-fuchsia-300 to-amber-300 bg-clip-text text-transparent">
              tested and ranked.
            </span>
          </h1>

          <p className="max-w-xl text-sm sm:text-base leading-relaxed text-ink-200">
            Side-by-side comparisons, honest pros and cons, and Amazon.in prices with an “as of” timestamp, written by named
            editors. No sponsored rankings, ever.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onExploreClick}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-ink-950 shadow-[0_8px_24px_-6px_rgb(251_191_36/0.5)] transition hover:bg-amber-300 active:scale-[0.98]"
            >
              Browse reviewed products
              <ArrowDownIcon className="h-4 w-4 stroke-2" />
            </button>
            <Link
              to="/how-we-test"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              <BeakerIcon className="h-4 w-4 text-brand-300" />
              How we test
            </Link>
          </div>

          <dl className="grid max-w-lg grid-cols-3 gap-3 sm:gap-4 border-t border-white/10 pt-5 text-ink-300">
            <Stat icon={<CheckBadgeIcon className="h-4 w-4 text-emerald-400" />} value={`${reviewCount}+`} label="products reviewed" />
            <Stat icon={<ShieldCheckIcon className="h-4 w-4 text-brand-300" />} value="0" label="sponsored rankings" />
            <Stat icon={<ClockIcon className="h-4 w-4 text-amber-300" />} value={DEFAULT_LAST_UPDATED.replace(/^\d+\s/, "")} label="prices last checked" />
          </dl>
        </div>

        {featured && <FeaturedPick product={featured} />}
      </div>
    </section>
  );
}

function Stat({ icon, value, label }: { icon: ReactNode; value: string; label: string }) {
  return (
    <div>
      <dt className="sr-only">{label}</dt>
      <dd className="flex items-center gap-1.5 whitespace-nowrap text-base sm:text-xl font-extrabold text-white">
        {icon}
        {value}
      </dd>
      <dd className="mt-0.5 text-[11px] sm:text-xs leading-tight" aria-hidden="true">{label}</dd>
    </div>
  );
}

function FeaturedPick({ product }: { product: Product }) {
  const pricing = calculateProductPricing(product.price, product.mrp);
  return (
    <Link
      to={getProductPath(product)}
      state={{ product }}
      className="group relative mx-auto hidden w-full max-w-sm sm:block"
      aria-label={`Editor's top pick: ${product.name}`}
    >
      <div aria-hidden="true" className="absolute -inset-3 rounded-[28px] bg-gradient-to-br from-brand-500/40 via-fuchsia-500/20 to-amber-400/30 blur-xl transition group-hover:opacity-90" />
      <div className="relative rounded-3xl border border-white/10 bg-white p-5 text-ink-900 shadow-2xl transition duration-300 group-hover:-translate-y-1">
        <div className="mb-3 flex items-center justify-between">
          <span className="rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-700">
            Editor’s top pick
          </span>
          {product.yearnitScore && (
            <span className="rounded-lg bg-ink-950 px-2 py-1 text-sm font-black text-amber-300">
              {product.yearnitScore.toFixed(1)}
              <span className="text-[10px] font-semibold text-ink-300">/10</span>
            </span>
          )}
        </div>
        <div className="aspect-[4/3] rounded-2xl bg-gradient-to-b from-ink-50 to-white p-4">
          <img
            src={product.image}
            alt=""
            loading="eager"
            fetchPriority="high"
            className="h-full w-full object-contain mix-blend-multiply transition duration-500 group-hover:scale-105"
          />
        </div>
        <p className="mt-4 line-clamp-2 text-sm font-bold leading-snug">{product.name}</p>
        {product.verdictLine && <p className="mt-1 line-clamp-2 text-xs text-ink-500">{product.verdictLine}</p>}
        <div className="mt-3 flex items-center justify-between">
          {pricing.formattedPrice && <span className="text-lg font-black">{pricing.formattedPrice}</span>}
          <span className="text-xs font-bold text-brand-700 group-hover:underline">Read the review →</span>
        </div>
      </div>
    </Link>
  );
}
