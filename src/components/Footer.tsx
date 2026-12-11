import { Link } from "react-router-dom";
export default function Footer() {
  return (
    <footer className="w-full font-sans text-gray-300 antialiased selection:bg-amber-400 selection:text-gray-950">
      {/* Main Multi-Column Links Section */}
      <div className="bg-[#0F172A] text-white pt-10 sm:pt-12 pb-8 px-4 sm:px-6 lg:px-12 border-b border-white/10">
        <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 sm:gap-10 text-[13px]">
          {/* Column 1: Get to Know Us */}
          <div className="space-y-3">
            <h4 className="font-bold text-white text-[14px] sm:text-[15px] tracking-tight">
              Get to Know Us
            </h4>
            <ul className="space-y-2.5">
              <li>
                <a
                  href="/about"
                  style={{ color: "#DDD", textDecoration: "none" }}
                  className="hover:underline hover:!text-white transition block"
                >
                  About Yearnit
                </a>
              </li>
              <li>
                <Link
                  to="/how-we-test"
                  style={{ color: "#DDD", textDecoration: "none" }}
                  className="hover:underline hover:!text-white transition block"
                >
                  How We Test
                </Link>
              </li>
              <li>
                <Link
                  to="/authors"
                  style={{ color: "#DDD", textDecoration: "none" }}
                  className="hover:underline hover:!text-white transition block"
                >
                  Editorial Team &amp; Authors
                </Link>
              </li>
              <li>
                <a
                  href="/about#methodology"
                  style={{ color: "#DDD", textDecoration: "none" }}
                  className="hover:underline hover:!text-white transition block"
                >
                  Editorial Standards
                </a>
              </li>
              <li>
                <a
                  href="/contact"
                  style={{ color: "#DDD", textDecoration: "none" }}
                  className="hover:underline hover:!text-white transition block"
                >
                  Contact Us
                </a>
              </li>
            </ul>
          </div>

          {/* Column 2: Product Guides */}
          <div className="space-y-3">
            <h4 className="font-bold text-white text-[14px] sm:text-[15px] tracking-tight">
              Buyer Guides
            </h4>
            <ul className="space-y-2.5">
              <li>
                <a
                  href="/guides"
                  style={{ color: "#DDD", textDecoration: "none" }}
                  className="hover:underline hover:!text-white transition block font-semibold text-[#FF8A00]"
                >
                  All 21 Buyer Guides →
                </a>
              </li>
              <li>
                <a
                  href="/guides/best-wireless-earbuds-under-1500"
                  style={{ color: "#DDD", textDecoration: "none" }}
                  className="hover:underline hover:!text-white transition block"
                >
                  Earbuds Under ₹1,500
                </a>
              </li>
              <li>
                <a
                  href="/guides/best-budget-smartphones-under-20000"
                  style={{ color: "#DDD", textDecoration: "none" }}
                  className="hover:underline hover:!text-white transition block"
                >
                  Smartphones Under ₹20,000
                </a>
              </li>
              <li>
                <a
                  href="/guides/best-laptops-under-50000-for-students"
                  style={{ color: "#DDD", textDecoration: "none" }}
                  className="hover:underline hover:!text-white transition block"
                >
                  Student Laptops Under ₹50,000
                </a>
              </li>
              <li>
                <a
                  href="/guides/best-noise-cancelling-headphones"
                  style={{ color: "#DDD", textDecoration: "none" }}
                  className="hover:underline hover:!text-white transition block"
                >
                  ANC Headphones Guide
                </a>
              </li>
              <li>
                <a
                  href="/guides/best-smartwatch-under-2000"
                  style={{ color: "#DDD", textDecoration: "none" }}
                  className="hover:underline hover:!text-white transition block"
                >
                  Smartwatches Under ₹2,000
                </a>
              </li>
              <li>
                <a
                  href="/guides/best-tech-gifts-under-5000"
                  style={{ color: "#DDD", textDecoration: "none" }}
                  className="hover:underline hover:!text-white transition block"
                >
                  Tech Gifts Under ₹5,000
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: Affiliate Information */}
          <div className="space-y-3">
            <h4 className="font-bold text-white text-[14px] sm:text-[15px] tracking-tight">
              Affiliate Programs
            </h4>
            <ul className="space-y-2.5">
              <li>
                <a
                  href="/affiliate-disclosure"
                  style={{ color: "#DDD", textDecoration: "none" }}
                  className="hover:underline hover:!text-white transition block"
                >
                  Affiliate Disclosure
                </a>
              </li>
              <li>
                <a
                  href="/affiliate-disclosure#referral-mechanics"
                  style={{ color: "#DDD", textDecoration: "none" }}
                  className="hover:underline hover:!text-white transition block"
                >
                  How Referral Links Work
                </a>
              </li>
              <li>
                <a
                  href="/affiliate-disclosure#operating-statement"
                  style={{ color: "#DDD", textDecoration: "none" }}
                  className="hover:underline hover:!text-white transition block"
                >
                  Associates Statement
                </a>
              </li>
              <li>
                <a
                  href="/affiliate-disclosure#non-affiliation-trademarks"
                  style={{ color: "#DDD", textDecoration: "none" }}
                  className="hover:underline hover:!text-white transition block"
                >
                  Non-Affiliation Notice
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Help & Policies */}
          <div className="space-y-3">
            <h4 className="font-bold text-white text-[14px] sm:text-[15px] tracking-tight">
              Help & Policies
            </h4>
            <ul className="space-y-2.5">
              <li>
                <a
                  href="/privacy-policy"
                  style={{ color: "#DDD", textDecoration: "none" }}
                  className="hover:underline hover:!text-white transition block"
                >
                  Privacy Notice
                </a>
              </li>
              <li>
                <a
                  href="/terms"
                  style={{ color: "#DDD", textDecoration: "none" }}
                  className="hover:underline hover:!text-white transition block"
                >
                  Conditions of Use
                </a>
              </li>
              <li>
                <a
                  href="/about#pricing-disclaimer"
                  style={{ color: "#DDD", textDecoration: "none" }}
                  className="hover:underline hover:!text-white transition block"
                >
                  Pricing & Availability
                </a>
              </li>
              <li>
                <a
                  href="/contact"
                  style={{ color: "#DDD", textDecoration: "none" }}
                  className="hover:underline hover:!text-white transition block"
                >
                  Customer Support
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Brand Divider */}
        <div className="max-w-6xl mx-auto pt-8 mt-8 border-t border-white/10 flex items-center justify-center">
          <a
            href="/"
            aria-label="Yearnit home"
            className="flex items-center gap-2.5 hover:opacity-90 transition no-underline"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-gradient-to-br from-[#F25C05] to-[#FF8A00] text-white font-extrabold text-lg">
              Y
            </span>
            <span className="text-white font-extrabold text-xl tracking-tight">
              Yearnit
            </span>
          </a>
        </div>
      </div>

      {/* Dark Bottom Legal Strip */}
      <div className="legal-strip bg-[#0B1120] text-[#9E9E9E] py-8 px-4 text-center text-xs space-y-3">
        {/* Legal Link Row */}
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[12px]">
          <a
            href="/terms"
            style={{ color: "#9E9E9E", textDecoration: "none" }}
            className="hover:underline hover:!text-white transition"
          >
            Conditions of Use & Sale
          </a>
          <a
            href="/privacy-policy"
            style={{ color: "#9E9E9E", textDecoration: "none" }}
            className="hover:underline hover:!text-white transition"
          >
            Privacy Notice
          </a>
          <a
            href="/affiliate-disclosure"
            style={{ color: "#9E9E9E", textDecoration: "none" }}
            className="hover:underline hover:!text-white transition"
          >
            Affiliate Disclosure
          </a>
          <a
            href="/guides"
            style={{ color: "#9E9E9E", textDecoration: "none" }}
            className="hover:underline hover:!text-white transition"
          >
            Buyer Guides Hub
          </a>
          <a
            href="/about"
            style={{ color: "#9E9E9E", textDecoration: "none" }}
            className="hover:underline hover:!text-white transition"
          >
            About Yearnit
          </a>
          <a
            href="/contact"
            style={{ color: "#9E9E9E", textDecoration: "none" }}
            className="hover:underline hover:!text-white transition"
          >
            Support & Grievances
          </a>
        </div>

        {/* Mandatory Amazon Associates Operating Agreement Statement */}
        <p className="text-[11px] text-[#CCCCCC] max-w-3xl mx-auto leading-relaxed">
          As an Amazon Associate I earn from qualifying purchases. Yearnit is an independent review platform and is not affiliated with, endorsed by, or sponsored by Amazon.com, Inc. or Amazon Seller Services Pvt. Ltd.
        </p>

        {/* Copyright */}
        <p className="text-[11px] text-[#B0B8C1]">
          © {new Date().getFullYear()}, Yearnit.in, Inc. or its affiliates
        </p>
      </div>
    </footer>
  );
}
