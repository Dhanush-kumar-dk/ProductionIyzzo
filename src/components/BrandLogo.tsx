import { Link } from "react-router-dom";

/**
 * Yearnit brand mark as inline SVG (bag + orbit ring), drawn in one colour.
 * It uses `currentColor`, so it follows the text colour: black on light
 * backgrounds, white on dark ones. `cutout` is the eye colour, matching the
 * background so the eyes read as holes in the bag.
 */
export function BrandMark({ className = "w-8 h-8", cutout = "#FFFFFF" }: { className?: string; cutout?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true" focusable="false">
      <g transform="rotate(-20 20 25)">
        <path d="M2.5 25 A17.5 5.5 0 0 1 37.5 25" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" opacity="0.35" />
      </g>
      <path d="M14.5 13V10.5a5.5 5.5 0 0 1 11 0V13" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M9.6 13h20.8a1.6 1.6 0 0 1 1.6 1.5l1.3 17.8a2 2 0 0 1-2 2.2H8.7a2 2 0 0 1-2-2.2L8 14.5A1.6 1.6 0 0 1 9.6 13Z" fill="currentColor" />
      <circle cx="15.5" cy="18" r="1.3" fill={cutout} />
      <circle cx="24.5" cy="18" r="1.3" fill={cutout} />
      <g transform="rotate(-20 20 25)">
        {/* Gap in the background colour so the front of the ring reads over the bag */}
        <path d="M2.5 25 A17.5 5.5 0 0 0 37.5 25" fill="none" stroke={cutout} strokeWidth="5" strokeLinecap="round" />
        <path d="M2.5 25 A17.5 5.5 0 0 0 37.5 25" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function Spark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 10 10" className={className} aria-hidden="true" focusable="false">
      <path d="M5 0 C5.4 3.4 6.6 4.6 10 5 C6.6 5.4 5.4 6.6 5 10 C4.6 6.6 3.4 5.4 0 5 C3.4 4.6 4.6 3.4 5 0Z" fill="currentColor" />
    </svg>
  );
}
interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  /** "light" = white wordmark for dark backgrounds */
  tone?: "light" | "dark";
  onClick?: () => void;
  className?: string;
}

const SIZES = {
  sm: { mark: "w-7 h-7", text: "text-lg", spark: "w-2 h-2 -top-0.5" },
  md: { mark: "w-8 h-8 sm:w-9 sm:h-9", text: "text-lg sm:text-xl", spark: "w-2.5 h-2.5 -top-1" },
  lg: { mark: "w-10 h-10", text: "text-2xl", spark: "w-3 h-3 -top-1" },
} as const;

export default function BrandLogo({ size = "md", tone = "light", onClick, className = "" }: BrandLogoProps) {
  const s = SIZES[size];
  return (
    <Link
      to="/"
      aria-label="Yearnit home"
      onClick={onClick}
      className={`group inline-flex flex-shrink-0 items-center gap-2 ${tone === "light" ? "text-white" : "text-yn-ink"} ${className}`}
    >
      <BrandMark
        className={`${s.mark} transition-transform duration-300 group-hover:-rotate-6`}
        cutout={tone === "light" ? "#111111" : "#FFFFFF"}
      />
      <span className={`relative font-bold tracking-tight ${s.text}`}>
        Yearnit
        <Spark className={`absolute -right-2.5 ${s.spark}`} />
      </span>
    </Link>
  );
}
