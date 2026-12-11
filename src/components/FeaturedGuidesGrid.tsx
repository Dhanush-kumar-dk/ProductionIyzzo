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
    title: "Best wireless earbuds under ₹1,500 in India",
    category: "Audio & Wearables",
    budget: "Under ₹1,500",
    summary:
      "We compare battery endurance, call mic clarity in traffic, and bass tuning across top budget TWS picks.",
    authorName: "Aravind Nair",
    updatedAt: "11 Dec 2026",
  },
  {
    slug: "/guides/best-budget-smartphones-under-20000",
    title: "Best budget smartphones under ₹20,000 in India",
    category: "Mobiles & Tech",
    budget: "Under ₹20,000",
    summary:
      "5G band support, display quality, charging speed, and software cleanliness ranked for daily buyers.",
    authorName: "Aravind Nair",
    updatedAt: "11 Dec 2026",
  },
  {
    slug: "/guides/best-laptops-under-50000-for-students",
    title: "Best laptops under ₹50,000 for students in India",
    category: "Computers & Tech",
    budget: "Under ₹50,000",
    summary:
      "16GB RAM, NVMe SSD speeds, keyboard comfort, and thermals tested for coding and coursework.",
    authorName: "Meera Iyer",
    updatedAt: "11 Dec 2026",
  },
  {
    slug: "/guides/best-noise-cancelling-headphones",
    title: "Best noise cancelling headphones in India",
    category: "Audio & Wearables",
    budget: "ANC Over-Ear",
    summary:
      "Cabin drone attenuation, multipoint Bluetooth stability, and long-haul comfort compared.",
    authorName: "Aravind Nair",
    updatedAt: "11 Dec 2026",
  },
  {
    slug: "/guides/best-smartwatch-under-2000",
    title: "Best smartwatches under ₹2,000 in India",
    category: "Fitness & Sports",
    budget: "Under ₹2,000",
    summary:
      "Step tracking consistency, display readability in sunlight, and realistic multi-day battery life.",
    authorName: "Rohan Deshmukh",
    updatedAt: "11 Dec 2026",
  },
  {
    slug: "/guides/best-smartphones-under-15000",
    title: "Best 5G smartphones under ₹15,000 in India",
    category: "Mobiles & Tech",
    budget: "Under ₹15,000",
    summary:
      "Entry-level 5G phones evaluated for clean UI, battery endurance, and reliable everyday performance.",
    authorName: "Aravind Nair",
    updatedAt: "11 Dec 2026",
  },
];

export default function FeaturedGuidesGrid() {
  return (
    <section
      id="top-guides"
      aria-label="Top buyer guides"
      className="w-full px-3 sm:px-6 lg:px-12 font-sans"
    >
      <div className="yn-container">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 yn-overline text-action bg-brand-tint border border-brand/20 px-2.5 py-1 rounded-full mb-2">
              <BookOpenIcon className="w-3.5 h-3.5 flex-shrink-0" />
              <span>Start with our tested rankings</span>
            </div>
            <h2 className="text-h2 sm:text-h1 text-ink">
              Top 6 buyer guides
            </h2>
            <p className="text-body text-ink-muted mt-1 max-w-2xl">
              Every guide includes a side-by-side comparison table, clear pros and cons, who should buy, and FAQs.
            </p>
          </div>

          <a
            href="/guides"
            className="yn-btn yn-btn--action self-start sm:self-auto flex-shrink-0"
          >
            <span>View all 21 guides</span>
            <ArrowRightIcon className="w-4 h-4 flex-shrink-0" />
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {TOP_SIX_GUIDES.map((guide) => (
            <a
              key={guide.slug}
              href={guide.slug}
              className="group yn-card yn-card-hover p-5 flex flex-col justify-between no-underline hover:border-brand/60"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="yn-overline text-action bg-brand-tint px-2.5 py-1 rounded-full">
                    {guide.category}
                  </span>
                  <span className="text-caption font-semibold text-ink bg-surface-sunken px-2.5 py-1 rounded-full">
                    {guide.budget}
                  </span>
                </div>

                <h3 className="text-h3 text-ink group-hover:text-action transition-colors leading-snug mb-2">
                  {guide.title}
                </h3>

                <p className="text-body text-ink-muted mb-4">
                  {guide.summary}
                </p>
              </div>

              <div className="pt-3 border-t border-border flex items-center justify-between text-caption text-ink-subtle">
                <span className="inline-flex items-center gap-1.5">
                  <ClockIcon className="w-3.5 h-3.5 text-ink-muted flex-shrink-0" />
                  <span>
                    {guide.authorName} · {guide.updatedAt}
                  </span>
                </span>
                <span className="font-semibold text-link group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-1">
                  Read guide →
                </span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
