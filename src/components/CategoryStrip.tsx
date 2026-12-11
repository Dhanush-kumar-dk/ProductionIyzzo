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

interface CategoryStripProps {
  selectedCategory: string;
  onSelectCategory: (id: string) => void;
}

/** Horizontally scrolling category chips. Values are category ids from data/categories. */
export default function CategoryStrip({ selectedCategory, onSelectCategory }: CategoryStripProps) {
  const current = selectedCategory || "all";

  return (
    <nav aria-label="Browse by category" className="-mx-4 sm:mx-0">
      <ul className="flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none touch-scroll sm:flex-wrap sm:px-0">
        {CATEGORIES.map((cat) => {
          const Icon = ICONS[cat.id];
          const active = current === cat.id;
          return (
            <li key={cat.id} className="flex-shrink-0">
              <button
                type="button"
                aria-pressed={active}
                onClick={() => onSelectCategory(active && cat.id !== "all" ? "all" : cat.id)}
                className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-xs sm:text-sm font-semibold transition active:scale-95 ${
                  active
                    ? "border-ink-900 bg-ink-900 text-white shadow-xs"
                    : "border-ink-200 bg-white text-ink-700 hover:border-brand-300 hover:text-brand-700"
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? "text-amber-300" : "text-ink-400"}`} />
                {cat.label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
