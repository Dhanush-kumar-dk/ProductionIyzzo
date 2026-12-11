const STAR_PATH =
  "M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z";

/** Five-star rating (previously copy-pasted into ProductCard and ProductDetailPage). */
export default function Stars({ rating, label, className = "w-3 h-3 sm:w-3.5 sm:h-3.5" }: { rating: number; label: string; className?: string }) {
  return (
    <div className="flex items-center" role="img" aria-label={label}>
      {Array.from({ length: 5 }, (_, i) => (
        <svg
          key={i}
          aria-hidden="true"
          viewBox="0 0 20 20"
          className={`${className} ${i < Math.floor(rating) ? "fill-amber-400" : i < rating ? "fill-amber-400/50" : "fill-ink-200"}`}
        >
          <path d={STAR_PATH} />
        </svg>
      ))}
    </div>
  );
}
