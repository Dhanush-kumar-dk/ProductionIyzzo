import { Link } from "react-router-dom";
import {
  ShieldCheckIcon,
  ArrowTopRightOnSquareIcon,
  ClipboardDocumentCheckIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";

const FEATURES = [
  {
    Icon: ClipboardDocumentCheckIcon,
    title: "Transparent testing method",
    desc: "Every product is evaluated on real specifications, Indian use-case fit, and long-term reliability.",
    link: { to: "/how-we-test", label: "How we test →" },
  },
  {
    Icon: UserGroupIcon,
    title: "Named human editors",
    desc: "Reviews carry a named editor byline, short bio, and last-updated date instead of anonymous boards.",
    link: { to: "/authors", label: "Meet the team →" },
  },
  {
    Icon: ShieldCheckIcon,
    title: "Honest pros and cons",
    desc: "We highlight real tradeoffs and who should skip a product alongside its strengths.",
    link: { to: "/about#methodology", label: "Editorial standards →" },
  },
  {
    Icon: ArrowTopRightOnSquareIcon,
    title: "Honest outbound links",
    desc: "Nothing is bought on Yearnit. Every price carries an “as of” date and links straight to Amazon.in.",
    link: { to: "/affiliate-disclosure", label: "Affiliate disclosure →" },
  },
];

/** "Why you can trust a Yearnit pick": a compact list on phones, cards from `sm` up. */
export default function TrustFeatures() {
  return (
    <section aria-labelledby="trust-title" className="font-poppins">
      <p className="mb-1 text-xs font-bold uppercase tracking-[0.06em] text-yn-action">How we review</p>
      <h2 id="trust-title" className="text-xl font-bold leading-7 tracking-[-0.01em] text-yn-ink sm:text-2xl sm:leading-8">
        Why you can trust a Yearnit pick
      </h2>

      <ul className="mt-4 divide-y divide-yn-line overflow-hidden rounded-2xl border border-yn-line bg-white sm:grid sm:grid-cols-2 sm:gap-4 sm:divide-y-0 sm:overflow-visible sm:rounded-none sm:border-0 sm:bg-transparent lg:grid-cols-4">
        {FEATURES.map(({ Icon, title, desc, link }) => (
          <li
            key={title}
            className="flex gap-3 p-4 sm:flex-col sm:gap-2.5 sm:rounded-2xl sm:border sm:border-yn-line sm:bg-white sm:p-5"
          >
            <span className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-xl bg-yn-tint text-yn-action sm:h-11 sm:w-11">
              <Icon className="h-5 w-5 stroke-[1.8]" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1 sm:gap-2.5">
              <h3 className="text-[15px] font-semibold leading-[22px] text-yn-ink sm:text-lg sm:font-bold sm:leading-[26px]">{title}</h3>
              <p className="text-[13px] leading-5 text-yn-muted sm:text-sm sm:leading-[22px]">{desc}</p>
              <Link to={link.to} className="mt-auto self-start py-1 text-sm font-semibold text-yn-link hover:underline">
                {link.label}
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
