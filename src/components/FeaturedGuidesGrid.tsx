import { ArrowRightIcon, BookOpenIcon, ClockIcon } from "@heroicons/react/24/outline";

export interface TopGuideItem {
  slug: string;
  title: string;
  category: string;
  budget: string;
  summary: string;
  authorName: string;
  updatedAt: string;
}

export const TOP_SIX_GUIDES: TopGuideItem[] = [
  {
    slug: "/guides/best-wireless-earbuds-under-1500",
    title: "Best Wireless Earbuds Under ₹1,500 in India",
    category: "Audio & Wearables",
    budget: "Under ₹1,500",
    summary:
      "Comparing battery endurance, call mic clarity in traffic, and bass tuning across top budget TWS picks.",
    authorName: "Aravind Nair",
    updatedAt: "Dec 2026",
  },
  {
    slug: "/guides/best-budget-smartphones-under-20000",
    title: "Best Budget Smartphones Under ₹20,000 in India",
    category: "Mobiles & Tech",
    budget: "Under ₹20,000",
    summary:
      "5G band support, display quality, charging speed, and software cleanliness ranked for daily buyers.",
    authorName: "Aravind Nair",
    updatedAt: "Dec 2026",
  },
  {
    slug: "/guides/best-laptops-under-50000-for-students",
    title: "Best Laptops Under ₹50,000 for Students in India",
    category: "Computers & Tech",
    budget: "Under ₹50,000",
    summary:
      "16GB RAM, NVMe SSD speeds, keyboard comfort, and thermals tested for coding and coursework.",
    authorName: "Meera Iyer",
    updatedAt: "Dec 2026",
  },
  {
    slug: "/guides/best-noise-cancelling-headphones",
    title: "Best Noise Cancelling Headphones in India",
    category: "Audio & Wearables",
    budget: "ANC Over-Ear",
    summary:
      "Cabin drone attenuation, multipoint Bluetooth stability, and long-haul comfort compared.",
    authorName: "Aravind Nair",
    updatedAt: "Dec 2026",
  },
  {
    slug: "/guides/best-smartwatch-under-2000",
    title: "Best Smartwatches Under ₹2,000 in India",
    category: "Fitness & Sports",
    budget: "Under ₹2,000",
    summary:
      "Step tracking consistency, display readability in sunlight, and realistic multi-day battery life.",
    authorName: "Rohan Deshmukh",
    updatedAt: "Dec 2026",
  },
  {
    slug: "/guides/best-smartphones-under-15000",
    title: "Best 5G Smartphones Under ₹15,000 in India",
    category: "Mobiles & Tech",
    budget: "Under ₹15,000",
    summary:
      "Entry-level 5G phones evaluated for clean UI, battery endurance, and reliable everyday performance.",
    authorName: "Aravind Nair",
    updatedAt: "Dec 2026",
  },
];

export default function FeaturedGuidesGrid() {
  return (
    <section
      id="top-guides"
      aria-label="Top Buyer Guides"
      className="w-full px-3 sm:px-6 lg:px-12 py-6 sm:py-8 font-poppins"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F25C05] bg-orange-50 border border-orange-200/80 px-2.5 py-0.5 rounded-full mb-1.5">
            <BookOpenIcon className="w-3.5 h-3.5" />
            <span>Start With Our Tested Rankings</span>
          </div>
          <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            Top 6 Buyer Guides
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
            Every guide includes a side-by-side comparison table, clear pros and cons, who should buy, and FAQs.
          </p>
        </div>

        <a
          href="/guides"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition no-underline self-start sm:self-auto flex-shrink-0"
        >
          <span>View All 21 Guides</span>
          <ArrowRightIcon className="w-3.5 h-3.5" />
        </a>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {TOP_SIX_GUIDES.map((guide) => (
          <a
            key={guide.slug}
            href={guide.slug}
            className="group bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs hover:shadow-lg hover:border-[#F25C05]/60 transition-all duration-200 flex flex-col justify-between no-underline"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#F25C05] bg-orange-50 px-2.5 py-0.5 rounded-full">
                  {guide.category}
                </span>
                <span className="text-[11px] font-bold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full">
                  {guide.budget}
                </span>
              </div>

              <h3 className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-[#F25C05] transition-colors leading-snug mb-2">
                {guide.title}
              </h3>

              <p className="text-xs text-slate-600 leading-relaxed mb-4">
                {guide.summary}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1">
                <ClockIcon className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  {guide.authorName} • {guide.updatedAt}
                </span>
              </span>
              <span className="font-bold text-[#007185] group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-1">
                Read Guide →
              </span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
