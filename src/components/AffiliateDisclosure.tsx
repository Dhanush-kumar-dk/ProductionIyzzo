import { useState, useEffect } from "react";
import TopBar from "./TopBar";
import Footer from "./Footer";
import LogIn from "./Login";
import { updateSEO } from "../utils/seo";
import {
  ChevronRightIcon,
  PrinterIcon,
  HandThumbUpIcon,
  HandThumbDownIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/outline";

export default function AffiliateDisclosure() {
  const [feedbackGiven, setFeedbackGiven] = useState(false);
  const [openLogIn, setOpenLogIn] = useState(false);

  useEffect(() => {
    updateSEO({
      title: "Amazon Associates Affiliate Disclosure & Transparency Policy | Yearnit",
      description:
        "Official Amazon Associates Operating Agreement disclosure and referral mechanics statement for Yearnit. Transparency in product recommendations and monetization.",
      url: "https://yearnit.in/affiliate-disclosure",
      type: "article",
      keywords: [
        "Amazon Affiliate Disclosure",
        "Associates Program Statement",
        "Yearnit Transparency",
        "Referral Commissions Notice",
      ],
    });
  }, []);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-surface-page flex flex-col font-sans text-ink">
      {openLogIn && (
        <div className="fixed inset-0 backdrop-blur-sm bg-overlay z-modal flex items-center justify-center p-3 sm:p-4">
          <LogIn onClose={() => setOpenLogIn(false)} />
        </div>
      )}
      <TopBar openLogIn={() => setOpenLogIn(true)} />

      <main className="flex-1 py-6 yn-container w-full">
        {/* Breadcrumb Bar */}
        <nav className="text-caption text-ink-muted mb-4 flex items-center gap-1.5 flex-wrap">
          <a href="/" className="text-link hover:underline">
            Home
          </a>
          <ChevronRightIcon className="w-3.5 h-3.5 text-ink-subtle" />
          <a href="/about" className="text-link hover:underline">
            Help &amp; customer service
          </a>
          <ChevronRightIcon className="w-3.5 h-3.5 text-ink-subtle" />
          <span className="text-ink font-semibold">
            Amazon Associates Operating Agreement &amp; affiliate disclosure
          </span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Sidebar: Help Topics & Legal Navigation */}
          <aside className="lg:col-span-3 yn-card p-4 space-y-4">
            <h3 className="text-h3 font-bold text-ink pb-2 border-b border-border">
              Disclosure topics
            </h3>

            <ul className="space-y-1.5 text-caption text-link">
              <li>
                <a
                  href="#operating-statement"
                  className="block py-1 px-2 rounded hover:bg-surface-sunken font-semibold text-ink bg-surface-sunken"
                >
                  › 1. Statutory Associates declaration
                </a>
              </li>
              <li>
                <a
                  href="#referral-mechanics"
                  className="block py-1 px-2 rounded hover:bg-surface-sunken hover:underline"
                >
                  › 2. How affiliate links work
                </a>
              </li>
              <li>
                <a
                  href="#pricing-availability"
                  className="block py-1 px-2 rounded hover:bg-surface-sunken hover:underline"
                >
                  › 3. Pricing &amp; availability disclaimer
                </a>
              </li>
              <li>
                <a
                  href="#non-affiliation-trademarks"
                  className="block py-1 px-2 rounded hover:bg-surface-sunken hover:underline"
                >
                  › 4. Non-affiliation &amp; trademarks
                </a>
              </li>
              <li>
                <a
                  href="#editorial-independence"
                  className="block py-1 px-2 rounded hover:bg-surface-sunken hover:underline"
                >
                  › 5. Editorial integrity policy
                </a>
              </li>
              <li>
                <a
                  href="#merchant-fulfillment"
                  className="block py-1 px-2 rounded hover:bg-surface-sunken hover:underline"
                >
                  › 6. Merchant fulfillment &amp; support
                </a>
              </li>
              <li>
                <a
                  href="#compliance-contact"
                  className="block py-1 px-2 rounded hover:bg-surface-sunken hover:underline"
                >
                  › 7. Inquiries &amp; compliance contact
                </a>
              </li>
            </ul>

            <div className="pt-3 border-t border-border text-caption space-y-2">
              <span className="font-bold text-ink block">Related policies:</span>
              <a href="/about" className="text-link hover:underline block">
                • About Yearnit &amp; Conditions of Use
              </a>
              <a href="/privacy-policy" className="text-link hover:underline block">
                • Privacy Notice
              </a>
              <a href="/terms" className="text-link hover:underline block">
                • Terms of Service
              </a>
              <a href="/contact" className="text-link hover:underline block">
                • Customer Support
              </a>
            </div>

            <div className="pt-3 border-t border-border text-caption space-y-2">
              <span className="font-bold text-ink block">Featured product guides:</span>
              <a href="/product/boat-airdopes-141-true-wireless-earbuds-with-42h-playtime-B09N3ZNHTY" className="text-link hover:underline block">
                • boAt Airdopes 141 Review
              </a>
              <a href="/product/apple-iphone-15-128-gb-dynamic-island-and-48mp-camera-B0CHX1W1XY" className="text-link hover:underline block">
                • Apple iPhone 15 Breakdown
              </a>
              <a href="/product/sony-wh-1000xm5-wireless-active-noise-cancelling-headphones-B09G9FPHP6" className="text-link hover:underline block">
                • Sony WH-1000XM5 ANC Review
              </a>
              <a href="/product/oneplus-nord-ce-3-lite-5g-8gb-ram-128gb-storage-B0C7771Z11" className="text-link hover:underline block">
                • OnePlus Nord CE 3 Lite Guide
              </a>
              <a href="/#featured-catalog" className="text-action hover:underline font-semibold block pt-1">
                Explore full store catalog →
              </a>
            </div>
          </aside>

          {/* Main Document Content */}
          <article className="lg:col-span-9 yn-card p-6 sm:p-10 space-y-8 leading-relaxed">
            {/* Header & Print Control */}
            <div className="border-b border-border pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="yn-h1 font-bold text-ink tracking-tight">
                  Amazon Associates Operating Agreement &amp; affiliate disclosure
                </h1>
                <p className="text-caption text-ink-subtle mt-1">
                  Last updated: <strong>11 Dec 2026</strong> · Official transparency document for Yearnit (https://yearnit.in)
                </p>
              </div>

              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 px-3 min-h-[36px] border border-border-control rounded-lg text-caption font-semibold text-ink hover:bg-surface-sunken shadow-xs self-start sm:self-auto transition"
              >
                <PrinterIcon className="w-4 h-4 text-ink-muted" />
                <span>Print document</span>
              </button>
            </div>

            {/* Formal Intro Paragraph */}
            <p className="text-body text-ink">
              In strict accordance with the <strong>Amazon Associates Program Operating Agreement</strong> and the <strong>Amazon Associates Program Policies</strong>, Yearnit publishes this detailed disclosure regarding its commercial relationships, affiliate link mechanisms, and editorial review policies.
            </p>

            {/* Section 1: Statutory Operating Agreement Statement */}
            <section id="operating-statement" className="space-y-3 pt-2">
              <h2 className="text-h3 font-bold text-ink border-b border-border pb-1.5">
                1. Statutory operating agreement declaration
              </h2>
              <p className="text-body text-ink-muted">
                As required under Section 5 of the Amazon Associates Program Operating Agreement:
              </p>

              {/* Amazon Callout Box */}
              <div className="bg-warning-bg border border-border rounded-lg p-4 text-body text-ink space-y-2">
                <p className="yn-overline font-bold text-warning">
                  Mandatory Operating Agreement Disclosure
                </p>
                <p className="text-body-lg font-extrabold italic text-ink">
                  &ldquo;As an Amazon Associate I earn from qualifying purchases.&rdquo;
                </p>
                <p className="text-caption text-ink-muted leading-relaxed pt-1">
                  Yearnit (https://yearnit.in) is a participant in the Amazon Associates Program, an affiliate advertising initiative designed to provide a means for websites to earn advertising fees by linking to Amazon.in and affiliated marketplaces.
                </p>
              </div>
            </section>

            {/* Section 2: How Affiliate Links Work */}
            <section id="referral-mechanics" className="space-y-3 pt-2">
              <h2 className="text-h3 font-bold text-ink border-b border-border pb-1.5">
                2. How affiliate referral links work
              </h2>
              <p className="text-body text-ink-muted">
                When you click an outbound product link on Yearnit that directs to Amazon.in, a designated tracking identifier (Associate Partner Tag: <code className="bg-surface-sunken px-1.5 py-0.5 rounded text-caption font-mono text-ink border border-border">tag=dk29112306-21</code>) is appended to the destination URL.
              </p>
              <ul className="list-disc pl-5 text-body text-ink-muted space-y-1.5">
                <li>
                  <strong className="text-ink">Qualifying Purchases:</strong> If you navigate to Amazon through our link and add a qualifying product to your cart within the standard referral session window, Amazon pays Yearnit a nominal advertising referral commission.
                </li>
                <li>
                  <strong className="text-ink">Zero Additional Cost to You:</strong> The commission paid to Yearnit is disbursed exclusively by Amazon from their marketing budget. The price you pay on Amazon is 100% identical whether you use our link or browse directly to Amazon.com or Amazon.in.
                </li>
                <li>
                  <strong className="text-ink">No Cloaking or Misdirection:</strong> Every affiliate link on Yearnit directs openly and directly to the official Amazon.in product detail page with transparent <code className="bg-surface-sunken px-1 rounded text-caption border border-border">rel=&quot;sponsored nofollow noopener&quot;</code> attributes.
                </li>
              </ul>
            </section>

            {/* Section 3: Pricing & Availability Disclaimer */}
            <section id="pricing-availability" className="space-y-3 pt-2">
              <h2 className="text-h3 font-bold text-ink border-b border-border pb-1.5">
                3. Product pricing &amp; availability terms
              </h2>
              <p className="text-body text-ink-muted">
                In accordance with Amazon Program Participation Requirements regarding accurate representation of price and stock:
              </p>

              {/* Amazon Callout Box */}
              <div className="bg-warning-bg border border-border rounded-lg p-3.5 text-body text-ink leading-relaxed italic">
                &ldquo;Product prices and availability are accurate as of the date/time indicated and are subject to change. Any price and availability information displayed on Amazon at the time of purchase will apply to the purchase of this product.&rdquo;
              </div>

              <p className="text-body text-ink-muted">
                Merchant prices, coupon redemptions, and warehouse availability fluctuate continuously based on merchant inventories. While Yearnit monitors catalog updates, Yearnit cannot guarantee that any displayed price or discount is current at the moment of your visit. Always confirm the final binding price on the official Amazon checkout page.
              </p>
            </section>

            {/* Section 4: Non-Affiliation & Trademarks */}
            <section id="non-affiliation-trademarks" className="space-y-3 pt-2">
              <h2 className="text-h3 font-bold text-ink border-b border-border pb-1.5">
                4. Non-affiliation &amp; trademarks notice
              </h2>
              <div className="bg-surface-sunken border border-border rounded-lg p-3.5 text-body text-ink font-semibold">
                Yearnit is an independent review and consumer guidance platform. Yearnit is not affiliated with, endorsed by, or sponsored by Amazon.com, Inc. or Amazon Seller Services Pvt. Ltd.
              </div>
              <p className="text-body text-ink-muted">
                Amazon, Kindle, Echo, Alexa, and the Amazon logo are registered trademarks of Amazon.com, Inc. or its affiliates. All other product names, logos, and brands featured on this website are the trademarks of their respective owners. Their mention on Yearnit does not imply endorsement or commercial affiliation.
              </p>
            </section>

            {/* Section 5: Editorial Integrity Policy */}
            <section id="editorial-independence" className="space-y-3 pt-2">
              <h2 className="text-h3 font-bold text-ink border-b border-border pb-1.5">
                5. Editorial independence &amp; integrity policy
              </h2>
              <p className="text-body text-ink-muted">
                Yearnit operates with complete editorial autonomy. Our editorial policy enforces the following commitments:
              </p>
              <ul className="list-disc pl-5 text-body text-ink-muted space-y-1.5">
                <li>
                  <strong className="text-ink">No Paid Placements:</strong> We do not accept payment, free review samples, or sponsorship to fabricate positive evaluations or prioritize specific sellers.
                </li>
                <li>
                  <strong className="text-ink">Transparent Tradeoffs:</strong> We routinely point out product weaknesses, ergonomic flaws, and budget alternatives to help consumers avoid poor purchases.
                </li>
                <li>
                  <strong className="text-ink">No Copied Reviews:</strong> All summaries and evaluation breakdowns on Yearnit represent independent synthesis by our research staff, never scraped Amazon customer reviews or copied star ratings.
                </li>
              </ul>
            </section>

            {/* Section 6: Merchant Order Fulfillment & Support */}
            <section id="merchant-fulfillment" className="space-y-3 pt-2">
              <h2 className="text-h3 font-bold text-ink border-b border-border pb-1.5">
                6. Customer support, shipping &amp; merchant responsibilities
              </h2>
              <p className="text-body text-ink-muted">
                Yearnit does not process orders or accept consumer payments. When you purchase an item via our Amazon referral link:
              </p>
              <ul className="list-disc pl-5 text-body text-ink-muted space-y-1.5">
                <li>
                  All payment processing, order fulfillment, shipping, and delivery are performed exclusively by Amazon or authorized marketplace sellers.
                </li>
                <li>
                  Product warranties, returns, cancellations, and customer service inquiries are handled directly through your Amazon Customer Account.
                </li>
              </ul>
            </section>

            {/* Section 7: Inquiries & Compliance Contact */}
            <section id="compliance-contact" className="space-y-3 pt-2">
              <h2 className="text-h3 font-bold text-ink border-b border-border pb-1.5">
                7. Inquiries &amp; compliance contact information
              </h2>
              <p className="text-body text-ink-muted">
                If you have questions regarding our participation in the Amazon Associates Program or our affiliate disclosures, please direct your inquiry to our compliance desk:
              </p>
              <div className="bg-surface-sunken border border-border rounded-lg p-4 text-body text-ink-muted space-y-1">
                <p><strong className="text-ink">Entity:</strong> Yearnit Editorial &amp; Compliance Team</p>
                <p><strong className="text-ink">Official Website:</strong> <a href="https://yearnit.in" className="text-link hover:underline">https://yearnit.in</a></p>
                <p><strong className="text-ink">Direct Inquiries:</strong> <a href="mailto:support@yearnit.in" className="text-link hover:underline font-semibold">support@yearnit.in</a></p>
                <p><strong className="text-ink">Jurisdiction:</strong> Tamil Nadu, India</p>
              </div>
            </section>

            {/* Helpful Widget */}
            <div className="pt-6 border-t border-border bg-surface-sunken rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-caption text-ink-muted">
              {feedbackGiven ? (
                <div className="flex items-center gap-2 text-success font-semibold">
                  <CheckCircleIcon className="w-5 h-5 text-success" />
                  <span>Thank you for your feedback!</span>
                </div>
              ) : (
                <>
                  <span>Was this information helpful?</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFeedbackGiven(true)}
                      className="px-4 min-h-[36px] bg-surface border border-border-control hover:bg-surface-page rounded-md font-semibold text-ink shadow-xs flex items-center gap-1.5 transition"
                    >
                      <HandThumbUpIcon className="w-4 h-4" />
                      <span>Yes</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFeedbackGiven(true)}
                      className="px-4 min-h-[36px] bg-surface border border-border-control hover:bg-surface-page rounded-md font-semibold text-ink shadow-xs flex items-center gap-1.5 transition"
                    >
                      <HandThumbDownIcon className="w-4 h-4" />
                      <span>No</span>
                    </button>
                  </div>
                </>
              )}

              <span className="text-caption text-ink-subtle">
                Amazon Associates Disclosure · Document ID: YN-AAD-2026
              </span>
            </div>
          </article>
        </div>
      </main>

      <Footer />
    </div>
  );
}
