import type { ComponentType, SVGProps } from "react";
import {
  Squares2X2Icon,
  SpeakerWaveIcon,
  DevicePhoneMobileIcon,
  ComputerDesktopIcon,
  HomeIcon,
  BookOpenIcon,
  HeartIcon,
  TagIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";

interface Category {
  id: string;
  name: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
}

const categories: Category[] = [
  { id: "all", name: "All reviews", Icon: Squares2X2Icon },
  { id: "audio", name: "Audio & Wearables", Icon: SpeakerWaveIcon },
  { id: "mobiles", name: "Mobiles & Tech", Icon: DevicePhoneMobileIcon },
  { id: "computers", name: "Computers & Tech", Icon: ComputerDesktopIcon },
  { id: "home", name: "Home & Kitchen", Icon: HomeIcon },
  { id: "books", name: "Books & Mindset", Icon: BookOpenIcon },
  { id: "health", name: "Health & Wellness", Icon: HeartIcon },
  { id: "budget", name: "Under ₹999", Icon: TagIcon },
];

interface CategoryStripProps {
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
}

export default function CategoryStrip({
  selectedCategory,
  onSelectCategory,
}: CategoryStripProps) {
  const currentCategoryClean = (selectedCategory || "").trim().toLowerCase();

  const handleCategoryClick = (cat: Category) => {
    const isCurrentlyActive =
      cat.id === "all" ||
      currentCategoryClean === cat.name.toLowerCase() ||
      currentCategoryClean === cat.id.toLowerCase();

    if (isCurrentlyActive) {
      onSelectCategory("");
    } else {
      onSelectCategory(cat.name);
    }
  };

  return (
    <section
      aria-label="Filter reviews by category"
      className="w-full px-3 sm:px-6 lg:px-12 font-sans"
    >
      <div className="yn-container">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-h3 text-ink">
            Filter individual product reviews
          </h2>
          {selectedCategory && (
            <button
              type="button"
              onClick={() => onSelectCategory("")}
              className="text-caption text-action hover:underline font-semibold flex items-center gap-1 transition cursor-pointer"
            >
              <span>Reset filter</span>
              <XMarkIcon className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 overflow-x-auto pb-2 scrollbar-none touch-scroll pr-4">
          {categories.map((cat) => {
            const isSelected =
              (cat.id === "all" &&
                (!selectedCategory ||
                  currentCategoryClean === "all" ||
                  currentCategoryClean === "all reviews" ||
                  currentCategoryClean === "all deals")) ||
              (Boolean(selectedCategory) &&
                (currentCategoryClean === cat.name.toLowerCase() ||
                  currentCategoryClean === cat.id.toLowerCase()));

            const Icon = cat.Icon;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryClick(cat)}
                aria-pressed={isSelected}
                className={`flex-shrink-0 inline-flex items-center gap-2 min-h-[44px] px-3.5 sm:px-4 py-2 rounded-lg border transition duration-150 text-label shadow-xs cursor-pointer ${
                  isSelected
                    ? "bg-action hover:bg-action-hover border-action text-on-action"
                    : "bg-surface border-border-control text-ink-muted hover:bg-surface-sunken hover:text-ink"
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span className="whitespace-nowrap">{cat.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
