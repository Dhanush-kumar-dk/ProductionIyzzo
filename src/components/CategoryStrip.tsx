import type { ComponentType, SVGProps } from "react";
import {
  Squares2X2Icon,
  SpeakerWaveIcon,
  DevicePhoneMobileIcon,
  ComputerDesktopIcon,
  HomeModernIcon,
  BookOpenIcon,
  HeartIcon,
  TagIcon,
} from "@heroicons/react/24/outline";
import { CATEGORIES } from "../data/categories";
import type { CategoryId } from "../data/categories";

const ICONS: Record<CategoryId, ComponentType<SVGProps<SVGSVGElement>>> = {
  all: Squares2X2Icon,
  audio: SpeakerWaveIcon,
  mobiles: DevicePhoneMobileIcon,
  computers: ComputerDesktopIcon,
  home: HomeModernIcon,
  books: BookOpenIcon,
  health: HeartIcon,
  budget: TagIcon,
};

/** Short tile labels; the full label stays the button's accessible name. */
const SHORT: Partial<Record<CategoryId, string>> = {
  all: "All",
  audio: "Audio",
  mobiles: "Mobiles",
  computers: "Computers",
  home: "Home",
  books: "Books",
  health: "Health",
};

interface CategoryStripProps {
  selectedCategory: string;
  onSelectCategory: (id: string) => void;
}

/**
 * "Browse by category" icon tiles. One row that scrolls sideways on small screens;
 * from `lg` up all eight fit across. Values are category ids from data/categories.
 */
export default function CategoryStrip({ selectedCategory, onSelectCategory }: CategoryStripProps) {
  const current = selectedCategory || "all";

  return (
    <nav aria-labelledby="browse-title" className="font-poppins">
      <h2 id="browse-title" className="mb-3 text-xs font-bold uppercase tracking-[0.06em] text-yn-muted">
        Browse by category
      </h2>
      <ul className="-mx-3 flex gap-1 overflow-x-auto px-3 pb-1 scrollbar-none touch-scroll sm:-mx-6 sm:gap-2 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-8 lg:px-0">
        {CATEGORIES.map((cat) => {
          const Icon = ICONS[cat.id];
          const active = current === cat.id;
          return (
            <li key={cat.id} className="flex-shrink-0">
              <button
                type="button"
                aria-pressed={active}
                aria-label={cat.label}
                onClick={() => onSelectCategory(active && cat.id !== "all" ? "all" : cat.id)}
                className="group flex w-[76px] flex-col items-center gap-2 rounded-2xl px-1 py-2 transition sm:w-[88px] lg:w-full"
              >
                <span
                  className={`grid h-14 w-14 place-items-center rounded-2xl border transition sm:h-16 sm:w-16 ${
                    active
                      ? "border-yn-action bg-yn-action text-white shadow-action"
                      : "border-yn-line bg-white text-yn-action group-hover:border-orange-200 group-hover:bg-yn-tint"
                  }`}
                >
                  <Icon className="h-6 w-6 stroke-[1.8] sm:h-7 sm:w-7" aria-hidden="true" />
                </span>
                <span
                  className={`whitespace-nowrap text-xs font-semibold sm:text-[13px] ${active ? "text-yn-action" : "text-yn-ink"}`}
                  aria-hidden="true"
                >
                  {SHORT[cat.id] ?? cat.label}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
