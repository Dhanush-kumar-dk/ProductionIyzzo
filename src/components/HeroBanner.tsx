import { Link } from "react-router-dom";
import {
  ArrowDownIcon,
  BeakerIcon,
  CheckBadgeIcon,
  ClockIcon,
} from "@heroicons/react/24/solid";

interface HeroBannerProps {
  onExploreClick: () => void;
}

export default function HeroBanner({ onExploreClick }: HeroBannerProps) {
  return (
    <section
      aria-label="Yearnit Editorial Introduction"
      className="w-full px-3 sm:px-6 lg:px-12 pt-4 sm:pt-6 pb-2 font-poppins"
    >
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#0F172A] via-[#17253B] to-[#0B1120] text-white p-6 sm:p-10 lg:p-12 shadow-lg border border-white/10">
        {/* Subtle ambient accent */}
        <div
          aria-hidden="true"
          className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#F25C05]/15 blur-3xl pointer-events-none"
        />

        <div className="relative z-10 max-w-4xl space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F25C05]/15 border border-[#F25C05]/30 text-[11px] sm:text-xs font-bold text-[#FF9B42]">
            <CheckBadgeIcon className="w-4 h-4 text-[#FF8A00]" />
            <span>Independent Indian Buyer Guides • Updated December 2026</span>
          </div>

          <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-[1.18] text-white">
            Best earbuds, phones and laptops for every budget, tested and ranked
          </h1>

          <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            Clear buying guides with side-by-side comparison tables, honest pros and cons, and transparent Amazon.in pricing timestamps — written by named editors with zero sponsored rankings.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onExploreClick}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#F25C05] to-[#FF8A00] hover:from-[#d94f00] hover:to-[#e67c00] text-white font-bold text-xs sm:text-sm shadow-md shadow-[#F25C05]/25 transition cursor-pointer"
            >
              <span>Browse Reviewed Products</span>
              <ArrowDownIcon className="w-4 h-4" />
            </button>

            <Link
              to="/how-we-test"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-xs sm:text-sm transition no-underline"
            >
              <BeakerIcon className="w-4 h-4 text-[#FF9B42]" />
              <span>How We Test</span>
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 border-t border-white/10 text-[11px] sm:text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <CheckBadgeIcon className="w-4 h-4 text-emerald-400" />
              Named reviewers &amp; public methodology
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ClockIcon className="w-4 h-4 text-amber-400" />
              Every price carries an &ldquo;as of&rdquo; timestamp
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
