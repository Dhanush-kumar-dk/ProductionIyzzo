import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronDownIcon, ShieldCheckIcon } from "@heroicons/react/24/outline";

// Answers restate what the About, How we test and Affiliate disclosure pages already say.
const FAQS: { q: string; a: ReactNode }[] = [
  {
    q: "Is Yearnit paid to rank products?",
    a: (
      <>
        No. Rankings are never sponsored. Yearnit takes part in the Amazon Associates Program, so it may earn a commission
        when you buy through a link, and that never changes the order.{" "}
        <Link to="/affiliate-disclosure" className="font-semibold text-yn-link hover:underline">
          Read the affiliate disclosure
        </Link>
        .
      </>
    ),
  },
  {
    q: "How do you test products?",
    a: (
      <>
        Every product is evaluated on real specifications, Indian use-case fit, and long-term reliability, with honest pros
        and cons.{" "}
        <Link to="/how-we-test" className="font-semibold text-yn-link hover:underline">
          See how we test
        </Link>
        .
      </>
    ),
  },
  {
    q: "Are the prices live?",
    a: "Each price shows the date and time we last checked it on Amazon.in. Prices can change after that, and the price Amazon shows at checkout is the one that applies.",
  },
  {
    q: "Can I buy products on Yearnit?",
    a: "No, nothing is bought on Yearnit. “Check price on Amazon” takes you straight to the product on Amazon.in.",
  },
  {
    q: "How do WhatsApp price alerts work?",
    a: "Pick a category and add your WhatsApp number. We only message you when a tested pick drops meaningfully during sales or daily deals. Reply STOP any time to pause alerts.",
  },
  {
    q: "Who writes the reviews?",
    a: (
      <>
        Named human editors. Each review carries a byline, a short bio and a last-updated date.{" "}
        <Link to="/authors" className="font-semibold text-yn-link hover:underline">
          Meet the team
        </Link>
        .
      </>
    ),
  },
];

/** "Questions, answered honestly": native <details> accordion, so it works without JavaScript and with the keyboard. */
export default function HomeFaq() {
  return (
    <section aria-labelledby="faq-title" className="mx-auto w-full max-w-3xl font-poppins">
      <p className="mb-2 flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-[0.06em] text-yn-success">
        <ShieldCheckIcon className="h-4 w-4" aria-hidden="true" />
        No sponsored rankings, ever
      </p>
      <h2 id="faq-title" className="text-center text-xl font-bold leading-7 tracking-[-0.01em] text-yn-ink sm:text-2xl sm:leading-8">
        Questions, answered honestly
      </h2>

      <div className="mt-5 divide-y divide-yn-line overflow-hidden rounded-2xl border border-yn-line bg-white">
        {FAQS.map(({ q, a }) => (
          <details key={q} className="group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 text-[15px] font-semibold text-yn-ink transition hover:bg-yn-sunken sm:px-5 [&::-webkit-details-marker]:hidden">
              {q}
              <ChevronDownIcon
                className="h-5 w-5 flex-shrink-0 text-yn-muted transition-transform group-open:rotate-180 motion-reduce:transition-none"
                aria-hidden="true"
              />
            </summary>
            <div className="px-4 pb-4 text-sm leading-[22px] text-yn-muted sm:px-5">{a}</div>
          </details>
        ))}
      </div>
    </section>
  );
}
