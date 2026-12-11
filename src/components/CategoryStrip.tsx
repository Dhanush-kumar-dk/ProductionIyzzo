interface Category {
  id: string;
  name: string;
  icon: string;
}

const categories: Category[] = [
  { id: "all", name: "All Reviews", icon: "📋" },
  { id: "audio", name: "Audio & Wearables", icon: "🎧" },
  { id: "mobiles", name: "Mobiles & Tech", icon: "📱" },
  { id: "computers", name: "Computers & Tech", icon: "💻" },
  { id: "home", name: "Home & Kitchen", icon: "🏠" },
  { id: "books", name: "Books & Mindset", icon: "📚" },
  { id: "health", name: "Health & Wellness", icon: "💊" },
  { id: "budget", name: "Under ₹999", icon: "🏷️" },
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
    <div className="w-full px-3 sm:px-6 lg:px-12 pt-4 pb-2 font-poppins">
      <div className="flex items-center justify-between mb-2.5 sm:mb-3">
        <h2 className="text-sm sm:text-base font-bold text-slate-900">
          Filter Individual Product Reviews
        </h2>
        {selectedCategory && (
          <button
            onClick={() => onSelectCategory("")}
            className="text-xs text-[#F25C05] hover:underline font-semibold flex items-center gap-1 transition cursor-pointer"
          >
            <span>Reset Filter</span>
            <span>✕</span>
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

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryClick(cat)}
              className={`flex-shrink-0 flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl border transition-all duration-200 text-xs sm:text-sm font-semibold shadow-2xs active:scale-95 cursor-pointer ${
                isSelected
                  ? "bg-gradient-to-r from-[#F25C05] to-[#FF8A00] border-transparent text-white shadow-md shadow-orange-500/20"
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300"
              }`}
            >
              <span className="text-sm">{cat.icon}</span>
              <span className="whitespace-nowrap">{cat.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
