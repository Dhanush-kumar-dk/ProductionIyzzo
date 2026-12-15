import { Link } from "react-router-dom";
import BrandLogo from "./BrandLogo";
import { openCookieSettings } from "../utils/cookieSettings";

type FooterLink = { label: string; href: string; strong?: boolean };

/** `/guides/*` is served outside the SPA, so those need a full page load (<a>). */
const isSpaRoute = (href: string) => !href.startsWith("/guides");

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: "Yearnit",
    links: [
      { label: "About Yearnit", href: "/about" },
      { label: "How we test", href: "/how-we-test" },
      { label: "Editorial team", href: "/authors" },
      { label: "Editorial standards", href: "/about#methodology" },
      { label: "Contact us", href: "/contact" },
    ],
  },
  {
    title: "Buyer guides",
    links: [
      { label: "All buyer guides →", href: "/guides", strong: true },
      { label: "Earbuds under ₹1,500", href: "/guides/best-wireless-earbuds-under-1500" },
      { label: "Phones under ₹20,000", href: "/guides/best-budget-smartphones-under-20000" },
      { label: "Student laptops under ₹50,000", href: "/guides/best-laptops-under-50000-for-students" },
      { label: "Noise-cancelling headphones", href: "/guides/best-noise-cancelling-headphones" },
      { label: "Smartwatches under ₹2,000", href: "/guides/best-smartwatch-under-2000" },
      { label: "Tech gifts under ₹5,000", href: "/guides/best-tech-gifts-under-5000" },
    ],
  },
  {
    title: "Transparency",
    links: [
      { label: "Affiliate disclosure", href: "/affiliate-disclosure" },
      { label: "How referral links work", href: "/affiliate-disclosure#referral-mechanics" },
      { label: "Associates statement", href: "/affiliate-disclosure#operating-statement" },
      { label: "Non-affiliation notice", href: "/affiliate-disclosure#non-affiliation-trademarks" },
    ],
  },
  {
    title: "Help & policies",
    links: [
      { label: "Privacy notice", href: "/privacy-policy" },
      { label: "Conditions of use", href: "/terms" },
      { label: "Pricing & availability", href: "/about#pricing-disclaimer" },
      { label: "Support & grievances", href: "/contact" },
    ],
  },
];

function FooterAnchor({ link, className }: { link: FooterLink; className: string }) {
  return isSpaRoute(link.href) ? (
    <Link to={link.href} className={className}>
      {link.label}
    </Link>
  ) : (
    <a href={link.href} className={className}>
      {link.label}
    </a>
  );
}

export default function Footer() {
  return (
    <footer className="w-full bg-yn-inverse font-poppins text-yn-inv-muted">
      <div className="mx-auto max-w-none px-3 pb-8 pt-10 sm:px-6 sm:pt-12 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_3fr]">
          <div className="space-y-4">
            <BrandLogo size="lg" />
            <p className="max-w-xs text-sm leading-[22px] text-yn-inv-muted">
              Independent product reviews and buyer guides for India. Named editors, public methodology, no paid rankings.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-8">
            {COLUMNS.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <h2 className="mb-3 text-sm font-bold text-white">{col.title}</h2>
                <ul className="text-sm">
                  {col.links.map((link) => (
                    <li key={link.href + link.label}>
                      <FooterAnchor
                        link={link}
                        className={`inline-block py-2 transition hover:text-white hover:underline underline-offset-4 ${link.strong ? "font-semibold text-yn-action-dark" : "text-yn-inv-muted"}`}
                      />
                    </li>
                  ))}
                  {col.title === "Help & policies" && (
                    <li>
                      <button
                        type="button"
                        onClick={openCookieSettings}
                        className="inline-block py-2 text-left text-yn-inv-muted transition hover:text-white hover:underline underline-offset-4"
                      >
                        Cookie settings
                      </button>
                    </li>
                  )}
                </ul>
              </nav>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-yn-line-inv">
        <div className="mx-auto max-w-none space-y-2 px-3 py-6 text-center text-xs leading-[18px] text-yn-inv-muted sm:px-6 lg:px-8">
          <p className="mx-auto max-w-3xl">
            As an Amazon Associate, Yearnit earns from qualifying purchases. Yearnit is an independent review platform and is not
            affiliated with, endorsed by, or sponsored by Amazon.com, Inc. or Amazon Seller Services Pvt. Ltd.
          </p>
          <p>© {new Date().getFullYear()} Yearnit.in. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
