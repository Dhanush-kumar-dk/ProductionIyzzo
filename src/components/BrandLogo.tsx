import { useId } from "react";
import { Link } from "react-router-dom";

/**
 * Yearnit brand mark as inline SVG (violet bag + orbit ring + gold spark),
 * matching src/assets/yearnit_logo.png. Replaces the orange "Y" tile that
 * didn't match the real logo, and costs ~1 KB instead of the 520 KB PNG.
 */
export function BrandMark({ className = "w-8 h-8" }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-bag`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8B7BFF" />
          <stop offset="1" stopColor="#7C2BE0" />
        </linearGradient>
        <linearGradient id={`${id}-ring`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FF9A4D" />
          <stop offset="0.55" stopColor="#E0569C" />
          <stop offset="1" stopColor="#9B5CF6" />
        </linearGradient>
      </defs>
      <g transform="rotate(-20 20 25)">
        <path d="M2.5 25 A17.5 5.5 0 0 1 37.5 25" fill="none" stroke={`url(#${id}-ring)`} strokeWidth="2.4" strokeLinecap="round" opacity="0.9" />
      </g>
      <path d="M14.5 13V10.5a5.5 5.5 0 0 1 11 0V13" fill="none" stroke="#8B7BFF" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M9.6 13h20.8a1.6 1.6 0 0 1 1.6 1.5l1.3 17.8a2 2 0 0 1-2 2.2H8.7a2 2 0 0 1-2-2.2L8 14.5A1.6 1.6 0 0 1 9.6 13Z" fill={`url(#${id}-bag)`} />
      <circle cx="15.5" cy="18" r="1.3" fill="#0B1033" />
      <circle cx="24.5" cy="18" r="1.3" fill="#0B1033" />
      <g transform="rotate(-20 20 25)">
        <path d="M2.5 25 A17.5 5.5 0 0 0 37.5 25" fill="none" stroke={`url(#${id}-ring)`} strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function Spark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 10 10" className={className} aria-hidden="true" focusable="false">
      <path d="M5 0 C5.4 3.4 6.6 4.6 10 5 C6.6 5.4 5.4 6.6 5 10 C4.6 6.6 3.4 5.4 0 5 C3.4 4.6 4.6 3.4 5 0Z" fill="#FBBF24" />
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
    <Link to="/" aria-label="Yearnit home" onClick={onClick} className={`group inline-flex items-center gap-2 flex-shrink-0 ${className}`}>
      <BrandMark className={`${s.mark} transition-transform duration-300 group-hover:-rotate-6`} />
      <span className={`relative font-extrabold tracking-tight ${s.text} ${tone === "light" ? "text-white" : "text-ink-900"}`}>
        Yearnit
        <Spark className={`absolute -right-2.5 ${s.spark}`} />
      </span>
    </Link>
  );
}
