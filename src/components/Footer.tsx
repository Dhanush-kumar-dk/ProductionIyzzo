import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="w-full font-sans text-ink-inverse-muted antialiased bg-surface-inverse">
      {/* Main Multi-Column Links Section */}
      <div className="pt-10 sm:pt-12 pb-8 px-3 sm:px-6 lg:px-12 border-b border-border-inverse">
        <div className="yn-container grid grid-cols-2 md:grid-cols-4 gap-8 sm:gap-10 text-body">
          {/* Column 1: Get to know us */}
          <div className="space-y-3">
            <h4 className="font-bold text-ink-inverse text-label">
              Get to know us
            </h4>
            <ul className="space-y-2.5 list-none p-0 m-0">
              <li>
                <Link to="/about" className="hover:underline block">
                  About Yearnit
                </Link>
              </li>
              <li>
                <Link to="/how-we-test" className="hover:underline block">
                  How we test
                </Link>
              </li>
              <li>
                <Link to="/authors" className="hover:underline block">
                  Editorial team &amp; authors
                </Link>
              </li>
              <li>
                <a href="/about#methodology" className="hover:underline block">
                  Editorial standards
                </a>
              </li>
              <li>
                <Link to="/contact" className="hover:underline block">
                  Contact us
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: Buyer guides */}
          <div className="space-y-3">
            <h4 className="font-bold text-ink-inverse text-label">
              Buyer guides
            </h4>
            <ul className="space-y-2.5 list-none p-0 m-0">
              <li>
                <a
                  href="/guides"
                  className="hover:underline block font-semibold text-brand-soft"
                >
                  All 21 buyer guides →
                </a>
              </li>
              <li>
                <a href="/guides/best-wireless-earbuds-under-1500" className="hover:underline block">
                  Earbuds under ₹1,500
                </a>
              </li>
              <li>
                <a href="/guides/best-budget-smartphones-under-20000" className="hover:underline block">
                  Smartphones under ₹20,000
                </a>
              </li>
              <li>
                <a href="/guides/best-laptops-under-50000-for-students" className="hover:underline block">
                  Student laptops under ₹50,000
                </a>
              </li>
              <li>
                <a href="/guides/best-noise-cancelling-headphones" className="hover:underline block">
                  ANC headphones guide
                </a>
              </li>
              <li>
                <a href="/guides/best-smartwatch-under-2000" className="hover:underline block">
                  Smartwatches under ₹2,000
                </a>
              </li>
              <li>
                <a href="/guides/best-tech-gifts-under-5000" className="hover:underline block">
                  Tech gifts under ₹5,000
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: Affiliate programs */}
          <div className="space-y-3">
            <h4 className="font-bold text-ink-inverse text-label">
              Affiliate programs
            </h4>
            <ul className="space-y-2.5 list-none p-0 m-0">
              <li>
                <Link to="/affiliate-disclosure" className="hover:underline block">
                  Affiliate disclosure
                </Link>
              </li>
              <li>
                <a href="/affiliate-disclosure#referral-mechanics" className="hover:underline block">
                  How referral links work
                </a>
              </li>
              <li>
                <a href="/affiliate-disclosure#operating-statement" className="hover:underline block">
                  Associates statement
                </a>
              </li>
              <li>
                <a href="/affiliate-disclosure#non-affiliation-trademarks" className="hover:underline block">
                  Non-affiliation notice
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Help & policies */}
          <div className="space-y-3">
            <h4 className="font-bold text-ink-inverse text-label">
              Help &amp; policies
            </h4>
            <ul className="space-y-2.5 list-none p-0 m-0">
              <li>
                <Link to="/privacy-policy" className="hover:underline block">
                  Privacy notice
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:underline block">
                  Conditions of use
                </Link>
              </li>
              <li>
                <a href="/about#pricing-disclaimer" className="hover:underline block">
                  Pricing &amp; availability
                </a>
              </li>
              <li>
                <Link to="/contact" className="hover:underline block">
                  Customer support
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Brand Divider */}
        <div className="yn-container pt-8 mt-8 border-t border-border-inverse flex items-center justify-center">
          <Link
            to="/"
            aria-label="Yearnit home"
            className="flex items-center gap-2.5 hover:opacity-90 transition no-underline"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-brand text-ink-inverse font-extrabold text-h3">
              Y
            </span>
            <span className="text-ink-inverse font-extrabold text-h3 tracking-tight">
              Yearnit
            </span>
          </Link>
        </div>
      </div>

      {/* Bottom Legal Strip */}
      <div className="legal-strip bg-surface-inverse-raised text-ink-inverse-muted py-8 px-3 sm:px-6 lg:px-12 text-center text-caption space-y-3">
        <div className="yn-container flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-caption">
          <Link to="/terms" className="hover:underline">
            Conditions of use &amp; sale
          </Link>
          <Link to="/privacy-policy" className="hover:underline">
            Privacy notice
          </Link>
          <Link to="/affiliate-disclosure" className="hover:underline">
            Affiliate disclosure
          </Link>
          <a href="/guides" className="hover:underline">
            Buyer guides hub
          </a>
          <Link to="/about" className="hover:underline">
            About Yearnit
          </Link>
          <Link to="/contact" className="hover:underline">
            Support &amp; grievances
          </Link>
        </div>

        <p className="text-caption text-ink-inverse-muted max-w-3xl mx-auto leading-relaxed">
          As an Amazon Associate I earn from qualifying purchases. Yearnit is an independent review platform and is not affiliated with, endorsed by, or sponsored by Amazon.com, Inc. or Amazon Seller Services Pvt. Ltd.
        </p>

        <p className="text-caption text-ink-inverse-muted">
          © {new Date().getFullYear()}, Yearnit.in, Inc. or its affiliates
        </p>
      </div>
    </footer>
  );
}
