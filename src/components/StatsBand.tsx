import { CheckBadgeIcon, Squares2X2Icon, NoSymbolIcon } from "@heroicons/react/24/outline";
import { SEARCHABLE_CATEGORIES } from "../data/categories";

/** Three headline numbers in an orange-edged band. Every figure comes from the catalog or a site rule, none invented. */
export default function StatsBand({ reviewCount }: { reviewCount: number }) {
  const categoryCount = SEARCHABLE_CATEGORIES.filter((c) => c.id !== "all").length;
  const stats = [
    { Icon: CheckBadgeIcon, value: `${reviewCount}+`, label: "Products reviewed" },
    { Icon: Squares2X2Icon, value: String(categoryCount), label: "Categories covered" },
    { Icon: NoSymbolIcon, value: "0", label: "Sponsored rankings" },
  ];

  return (
    <section aria-label="Yearnit in numbers" className="font-poppins">
      <dl className="grid grid-cols-3 divide-x divide-orange-100 rounded-2xl border border-orange-200 bg-white py-5 sm:py-6">
        {stats.map(({ Icon, value, label }) => (
          <div key={label} className="flex flex-col-reverse items-center gap-1 px-2 text-center">
            <dt className="text-xs leading-[18px] text-yn-muted sm:text-sm">{label}</dt>
            <dd className="flex flex-col items-center gap-1 text-2xl font-extrabold leading-8 tracking-[-0.01em] text-yn-ink sm:text-[32px] sm:leading-10">
              <Icon className="h-5 w-5 text-yn-action" aria-hidden="true" />
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
