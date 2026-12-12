import { CATEGORIES } from "../data/categories";

interface CategoryStripProps {
  selectedCategory: string;
  onSelectCategory: (id: string) => void;
}

/**
 * Category chips. One row that scrolls sideways on phones and tablets, wrapping from `lg` up.
 * Values are category ids from data/categories.
 */
export default function CategoryStrip({ selectedCategory, onSelectCategory }: CategoryStripProps) {
  const current = selectedCategory || "all";

  return (
    <nav aria-label="Browse by category" className="-mx-3 sm:-mx-6 lg:mx-0">
      <ul className="flex gap-2 overflow-x-auto px-3 py-0.5 scrollbar-none touch-scroll sm:px-6 lg:flex-wrap lg:px-0">
        {CATEGORIES.map((cat) => {
          const active = current === cat.id;
          return (
            <li key={cat.id} className="flex-shrink-0">
              <button
                type="button"
                aria-pressed={active}
                onClick={() => onSelectCategory(active && cat.id !== "all" ? "all" : cat.id)}
                className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-full border px-4 text-sm font-semibold transition active:scale-95 ${
                  active
                    ? "border-yn-action bg-yn-tint text-yn-action"
                    : "border-yn-line bg-white text-yn-ink hover:border-yn-control"
                }`}
              >
                {cat.label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
