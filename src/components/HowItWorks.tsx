import type { ComponentType, SVGProps } from "react";
import { Link } from "react-router-dom";
import { ClipboardDocumentCheckIcon, ScaleIcon, ShoppingBagIcon } from "@heroicons/react/24/outline";

const STEPS: {
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  desc: string;
  link: { to: string; label: string };
}[] = [
  {
    Icon: ClipboardDocumentCheckIcon,
    title: "We test it",
    desc: "Every product is evaluated on real specifications, Indian use-case fit, and long-term reliability.",
    link: { to: "/how-we-test", label: "How we test →" },
  },
  {
    Icon: ScaleIcon,
    title: "We rank it honestly",
    desc: "Named editors weigh real tradeoffs and say who should skip a product. No ranking is ever sponsored.",
    link: { to: "/authors", label: "Meet the editors →" },
  },
  {
    Icon: ShoppingBagIcon,
    title: "You buy on Amazon.in",
    desc: "Nothing is bought on Yearnit. Every price carries an “as of” date and links straight to Amazon.in.",
    link: { to: "/affiliate-disclosure", label: "Affiliate disclosure →" },
  },
];

/** "How Yearnit works": three numbered steps. Stacked on phones, three across from `md`. */
export default function HowItWorks() {
  return (
    <section aria-labelledby="how-title" className="font-poppins">
      <p className="mb-1 text-xs font-bold uppercase tracking-[0.06em] text-yn-action">How Yearnit works</p>
      <h2 id="how-title" className="text-xl font-bold leading-7 tracking-[-0.01em] text-yn-ink sm:text-2xl sm:leading-8">
        Three steps to a better buy
      </h2>

      <ol className="mt-4 grid gap-3 md:grid-cols-3 md:gap-4">
        {STEPS.map(({ Icon, title, desc, link }, i) => (
          <li key={title} className="relative overflow-hidden rounded-2xl border border-yn-line bg-white p-5">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-4 top-2 select-none text-[56px] font-extrabold leading-none text-yn-sunken"
            >
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="relative grid h-11 w-11 place-items-center rounded-xl bg-yn-action text-white">
              <Icon className="h-5 w-5 stroke-2" aria-hidden="true" />
            </span>
            <h3 className="relative mt-4 text-lg font-bold leading-[26px] text-yn-ink">
              <span className="sr-only">Step {i + 1}: </span>
              {title}
            </h3>
            <p className="relative mt-1.5 text-sm leading-[22px] text-yn-muted">{desc}</p>
            <Link to={link.to} className="relative mt-3 inline-block py-1 text-sm font-semibold text-yn-link hover:underline">
              {link.label}
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
