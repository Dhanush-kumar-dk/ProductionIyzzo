import { Link } from "react-router-dom";
import {
  ArrowDownIcon,
  BeakerIcon,
  CheckBadgeIcon,
  ClockIcon,
} from "@heroicons/react/24/outline";

interface HeroBannerProps {
  onExploreClick: () => void;
}

export default function HeroBanner({ onExploreClick }: HeroBannerProps) {
  return (
    <section
      aria-label="Yearnit editorial introduction"
      className="w-full px-3 sm:px-6 lg:px-12 pt-4 sm:pt-6 font-sans"
    >
      <div className="yn-container relative overflow-hidden rounded-2xl bg-gradient-to-br from-surface-inverse via-surface-inverse-raised to-surface-inverse text-ink-inverse p-6 sm:p-10 lg:p-12 shadow-md border border-border-inverse">
        {/* Single blurred brand glow at 15% opacity in corner */}
        <div
          aria-hidden="true"
          className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-brand/15 blur-3xl pointer-events-none"
        />

        <div className="relative z-10 max-w-4xl space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/15 border border-brand-soft/30 yn-overline text-brand-soft">
            <CheckBadgeIcon className="w-4 h-4 text-brand-soft flex-shrink-0" />
            <span>Independent Indian buyer guides · Updated 11 Dec 2026</span>
          </div>

          <h1 className="yn-display text-ink-inverse">
            Best earbuds, phones and laptops for every budget, tested and ranked
          </h1>

          <p className="text-body-lg text-ink-inverse-muted max-w-2xl">
            Clear buying guides with side-by-side comparison tables, honest pros and cons, and transparent Amazon.in pricing timestamps — written by named editors with zero sponsored rankings.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onExploreClick}
              className="yn-btn yn-btn--action shadow-action"
            >
              <span>Browse top 6 guides</span>
              <ArrowDownIcon className="w-4 h-4 flex-shrink-0" />
            </button>

            <Link
              to="/how-we-test"
              className="yn-btn bg-surface-inverse-raised hover:bg-border-inverse border border-border-inverse text-ink-inverse"
            >
              <BeakerIcon className="w-4 h-4 text-brand-soft flex-shrink-0" />
              <span>How we test →</span>
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-4 border-t border-border-inverse text-caption text-ink-inverse-muted">
            <span className="inline-flex items-center gap-1.5">
              <CheckBadgeIcon className="w-4 h-4 text-success flex-shrink-0" />
              Named reviewers &amp; public methodology
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ClockIcon className="w-4 h-4 text-star flex-shrink-0" />
              Every price carries an &ldquo;as of&rdquo; timestamp
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
