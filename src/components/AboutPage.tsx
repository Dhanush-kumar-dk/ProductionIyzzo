import { useState, useEffect } from "react";
import TopBar from "./TopBar";
import Footer from "./Footer";
import LogIn from "./Login";
import { updateSEO } from "../utils/seo";
import { ChevronRightIcon, PrinterIcon, HandThumbUpIcon, HandThumbDownIcon, CheckCircleIcon } from "@heroicons/react/24/outline";

export default function AboutPage() {
  const [feedbackGiven, setFeedbackGiven] = useState(false);
  const [openLogIn, setOpenLogIn] = useState(false);

  useEffect(() => {
    updateSEO({
      title: "About Yearnit - Editorial Standards, Methodology & Mission",
      description:
        "Learn about Yearnit's independent product review process, hands-on evaluation methodology, transparent Amazon Associates disclosure, and consumer advocacy mission.",
      url: "https://yearnit.in/about",
      type: "article",
      keywords: [
        "About Yearnit",
        "Editorial Standards",
        "Review Methodology",
        "Independent Testing",
        "Amazon Affiliate India",
      ],
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "AboutPage",
        "name": "About Yearnit",
        "url": "https://yearnit.in/about",
        "description": "Editorial standards, research methodology, and mission of Yearnit.",
        "publisher": {
          "@type": "Organization",
          "name": "Yearnit",
          "logo": "https://yearnit.in/logo.png",
        },
      },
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
            Conditions of use, editorial standards &amp; about Yearnit
          </span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Sidebar: Help Topics & Legal Navigation */}
          <aside className="lg:col-span-3 yn-card p-4 space-y-4">
            <h3 className="text-h3 font-bold text-ink pb-2 border-b border-border">
              Help &amp; policy topics
            </h3>

            <ul className="space-y-1.5 text-caption text-link">
              <li>
                <a
                  href="#overview"
                  className="block py-1 px-2 rounded hover:bg-surface-sunken font-semibold text-ink bg-surface-sunken"
                >
                  › 1. Overview &amp; service mission
                </a>
              </li>
              <li>
                <a
                  href="#affiliate-disclosure"
                  className="block py-1 px-2 rounded hover:bg-surface-sunken hover:underline"
                >
                  › 2. Associates operating disclosure
                </a>
              </li>
              <li>
                <a
                  href="#non-affiliation"
                  className="block py-1 px-2 rounded hover:bg-surface-sunken hover:underline"
                >
                  › 3. Non-affiliation &amp; trademarks
                </a>
              </li>
              <li>
                <a
                  href="#pricing-disclaimer"
                  className="block py-1 px-2 rounded hover:bg-surface-sunken hover:underline"
                >
                  › 4. Pricing &amp; availability terms
                </a>
              </li>
              <li>
                <a
                  href="#methodology"
                  className="block py-1 px-2 rounded hover:bg-surface-sunken hover:underline"
                >
                  › 5. Editorial review methodology
                </a>
              </li>
              <li>
                <a
                  href="#age-eligibility"
                  className="block py-1 px-2 rounded hover:bg-surface-sunken hover:underline"
                >
                  › 6. Children&apos;s privacy (under 13)
                </a>
              </li>
              <li>
                <a
                  href="#liability"
                  className="block py-1 px-2 rounded hover:bg-surface-sunken hover:underline"
                >
                  › 7. Disclaimer of warranties
                </a>
              </li>
              <li>
                <a
                  href="#contact"
                  className="block py-1 px-2 rounded hover:bg-surface-sunken hover:underline"
                >
                  › 8. Grievance &amp; contact info
                </a>
              </li>
            </ul>

            <div className="pt-3 border-t border-border text-caption space-y-2">
              <span className="font-bold text-ink block">Related documents:</span>
              <a href="/privacy-policy" className="text-link hover:underline block">
                • Privacy Notice
              </a>
              <a href="/terms" className="text-link hover:underline block">
                • Terms of Service
              </a>
              <a href="/affiliate-disclosure" className="text-link hover:underline block">
                • Affiliate Disclosure
              </a>
              <a href="/contact" className="text-link hover:underline block">
                • Customer Support
              </a>
            </div>

            <div className="pt-3 border-t border-border text-caption space-y-2">
              <span className="font-bold text-ink block">Featured product guides:</span>
              <a href="/guides" className="text-link hover:underline font-semibold block">
                • All 21 buyer guides hub
              </a>
              <a href="/how-we-test" className="text-link hover:underline block">
                • How we test products
              </a>
              <a href="/authors" className="text-link hover:underline block">
                • Meet our reviewers
              </a>
              <a href="/product/boat-airdopes-141-true-wireless-earbuds-with-42h-playtime" className="text-link hover:underline block">
                • boAt Airdopes 141 Review
              </a>
              <a href="/product/apple-iphone-15-128-gb-dynamic-island-and-48mp-camera" className="text-link hover:underline block">
                • Apple iPhone 15 Breakdown
              </a>
              <a href="/product/sony-wh-1000xm5-wireless-active-noise-cancelling-headphones" className="text-link hover:underline block">
                • Sony WH-1000XM5 ANC Review
              </a>
              <a href="/product/oneplus-nord-ce-3-lite-5g-8gb-ram-128gb-storage" className="text-link hover:underline block">
                • OnePlus Nord CE 3 Lite Guide
              </a>
              <a href="/product/lenovo-ideapad-slim-3-12th-gen-intel-core-i5-laptop-16gb-512gb" className="text-link hover:underline block">
                • Lenovo IdeaPad Slim 3 Specs
              </a>
              <a href="/#featured-catalog" className="text-action hover:underline font-semibold block pt-1">
                Explore all reviewed products →
              </a>
            </div>
          </aside>

          {/* Main Document Content */}
          <article className="lg:col-span-9 yn-card p-6 sm:p-10 space-y-8 leading-relaxed">
            {/* Header & Print Control */}
            <div className="border-b border-border pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="yn-h1 font-bold text-ink tracking-tight">
                  About Yearnit: conditions of use &amp; editorial standards
                </h1>
                <p className="text-caption text-ink-subtle mt-1">
                  Last updated: <strong>11 Dec 2026</strong> · Applies to Yearnit (https://yearnit.in)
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
              Welcome to <strong>Yearnit.in</strong>. Yearnit provides independent product reviews, in-depth buying guides, and consumer recommendation services to you subject to the following operating conditions. If you visit, read, or purchase through referral links on Yearnit.in, you accept these terms. Please review them carefully.
            </p>

            {/* Section 1: Overview & Service Mission */}
            <section id="overview" className="space-y-3 pt-2">
              <h2 className="text-h3 font-bold text-ink border-b border-border pb-1.5">
                1. Overview &amp; service mission
              </h2>
              <p className="text-body text-ink-muted">
                Yearnit (<strong>https://yearnit.in</strong>) is an independent consumer guidance and editorial publication registered in India. In an online environment saturated with algorithmic link farms and artificial product ratings, Yearnit&apos;s mission is to provide rigorous, human-evaluated product assessments across consumer electronics, home lifestyle gear, mobile accessories, audio hardware, and personal tech.
              </p>
              <p className="text-body text-ink-muted">
                Yearnit operates strictly as an information resource and review publisher. Yearnit does not sell, package, warehouse, ship, or process payments for any physical retail merchandise directly. All transactions initiated through our site are conducted directly on authorized third-party retail partner storefronts.
              </p>
            </section>

            {/* Section 2: Amazon Associates Operating Disclosure */}
            <section id="affiliate-disclosure" className="space-y-3 pt-2">
              <h2 className="text-h3 font-bold text-ink border-b border-border pb-1.5">
                2. Amazon Associates program operating disclosure
              </h2>
              <p className="text-body text-ink-muted">
                In compliance with the Amazon Associates Program Operating Agreement, Yearnit provides the following explicit statement:
              </p>

              {/* Amazon Callout Box */}
              <div className="bg-warning-bg border border-border rounded-lg p-4 text-body text-ink space-y-2">
                <p className="yn-overline font-bold text-warning">
                  Statutory Operating Agreement Statement
                </p>
                <p className="text-body-lg font-extrabold italic text-ink">
                  &ldquo;As an Amazon Associate I earn from qualifying purchases.&rdquo;
                </p>
                <p className="text-caption text-ink-muted leading-relaxed pt-1">
                  Yearnit participates in the Amazon Associates Program, an affiliate advertising initiative designed to provide a means for websites to earn advertising fees by linking to Amazon.in and affiliated marketplaces.
                </p>
              </div>

              <p className="text-body text-ink-muted">
                When visitors click an outbound product link on Yearnit and make a purchase on Amazon, Amazon pays our website a small referral commission at <strong>absolutely zero additional cost to the buyer</strong>. Product purchase prices, promotions, shipping fees, and customer rights are identical regardless of whether a purchase is made through our referral links or navigated to directly.
              </p>
            </section>

            {/* Section 3: Non-Affiliation & Trademarks */}
            <section id="non-affiliation" className="space-y-3 pt-2">
              <h2 className="text-h3 font-bold text-ink border-b border-border pb-1.5">
                3. Non-affiliation &amp; trademark notice
              </h2>
              <div className="bg-surface-sunken border border-border rounded-lg p-3.5 text-body text-ink font-semibold">
                Yearnit is an independent review website. Yearnit is not affiliated with, endorsed by, or sponsored by Amazon.com, Inc. or Amazon Seller Services Pvt. Ltd.
              </div>
              <p className="text-body text-ink-muted">
                Amazon, Kindle, Echo, Alexa, and the Amazon logo are registered trademarks of Amazon.com, Inc. or its affiliates. All other trademarks, trade dress, product titles, and brand names referenced on Yearnit remain the exclusive property of their respective trademark owners. References to specific brands or commercial products do not constitute an endorsement, recommendation, or partnership.
              </p>
            </section>

            {/* Section 4: Pricing & Availability Terms */}
            <section id="pricing-disclaimer" className="space-y-3 pt-2">
              <h2 className="text-h3 font-bold text-ink border-b border-border pb-1.5">
                4. Pricing &amp; product availability terms
              </h2>
              <div className="bg-warning-bg border border-border rounded-lg p-3.5 text-body text-ink leading-relaxed italic">
                &ldquo;Product prices and availability are accurate as of the date/time indicated and are subject to change. Any price and availability information displayed on Amazon at the time of purchase will apply to the purchase of this product.&rdquo;
              </div>
              <p className="text-body text-ink-muted">
                Online merchant prices and inventory fluctuate frequently due to dynamic pricing algorithms, promotional windows, and seller restocks. While Yearnit strives to display current and accurate catalog information, Yearnit cannot guarantee any price, coupon, or stock availability. The final binding purchase price is always the price displayed on the Amazon storefront at the moment of checkout.
              </p>
            </section>

            {/* Section 5: Editorial Review Methodology */}
            <section id="methodology" className="space-y-3 pt-2">
              <h2 className="text-h3 font-bold text-ink border-b border-border pb-1.5">
                5. Editorial review methodology &amp; standards
              </h2>
              <p className="text-body text-ink-muted">
                Our editorial team operates with strict journalistic independence. Product inclusions and evaluation summaries adhere to a standardized 4-part research framework:
              </p>
              <ul className="list-disc pl-5 text-body text-ink-muted space-y-1.5">
                <li>
                  <strong className="text-ink">Technical Specification Verification:</strong> Auditing manufacturer marketing claims against technical whitepapers, laboratory teardowns, component benchmarks, and endurance figures.
                </li>
                <li>
                  <strong className="text-ink">Long-Term Durability Analysis:</strong> Reviewing historical customer failure reports and verified long-term consumer feedback (3–12 months post-purchase) to identify structural build weaknesses.
                </li>
                <li>
                  <strong className="text-ink">Balanced Tradeoff Reporting:</strong> Documenting honest product shortcomings, missing features, and ergonomic compromises alongside positive selling points.
                </li>
                <li>
                  <strong className="text-ink">Target Audience Suitability:</strong> Explicitly identifying the specific user demographic (e.g. daily commuters, university students, home chefs) who will derive maximum value from the item.
                </li>
              </ul>
              <p className="text-body text-ink-muted">
                Yearnit does not accept monetary compensation or sponsored incentives in exchange for favorable reviews or placement on our recommendation guides.
              </p>
            </section>

            {/* Section 6: Children's Online Privacy & User Age */}
            <section id="age-eligibility" className="space-y-3 pt-2">
              <h2 className="text-h3 font-bold text-ink border-b border-border pb-1.5">
                6. Children&apos;s online privacy &amp; user age eligibility
              </h2>
              <p className="text-body text-ink-muted">
                <strong className="text-ink">Yearnit is strictly not directed at children under 13 years of age.</strong> In adherence with the Children&apos;s Online Privacy Protection Act (COPPA) and international consumer privacy regulations, we do not knowingly market to, target, or solicit personal data from children under 13.
              </p>
              <p className="text-body text-ink-muted">
                Access to and use of this website is intended solely for adult consumers aged 18 and older who are legally capable of entering binding retail transactions.
              </p>
            </section>

            {/* Section 7: Disclaimer of Warranties & Limitation of Liability */}
            <section id="liability" className="space-y-3 pt-2">
              <h2 className="text-h3 font-bold text-ink border-b border-border pb-1.5">
                7. Disclaimer of warranties &amp; limitation of liability
              </h2>
              <p className="text-body text-ink-muted">
                THIS SITE AND ALL INFORMATION, CONTENT, MATERIALS, AND RECOMMENDATIONS INCLUDED ON OR OTHERWISE MADE AVAILABLE TO YOU THROUGH THIS SITE ARE PROVIDED BY YEARNIT ON AN &ldquo;AS IS&rdquo; AND &ldquo;AS AVAILABLE&rdquo; BASIS, UNLESS OTHERWISE SPECIFIED IN WRITING.
              </p>
              <p className="text-body text-ink-muted">
                TO THE FULL EXTENT PERMISSIBLE BY APPLICABLE LAW, YEARNIT DISCLAIMS ALL WARRANTIES, EXPRESS OR IMPLIED, INCLUDING, BUT NOT LIMITED TO, IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE. YEARNIT WILL NOT BE LIABLE FOR ANY DAMAGES OF ANY KIND ARISING FROM THE USE OF ANY PRODUCT PURCHASED FROM THIRD-PARTY RETAILERS LINKED FROM THIS SITE, INCLUDING, BUT NOT LIMITED TO DIRECT, INDIRECT, INCIDENTAL, PUNITIVE, AND CONSEQUENTIAL DAMAGES.
              </p>
            </section>

            {/* Section 8: Grievance Officer & Contact Information */}
            <section id="contact" className="space-y-3 pt-2">
              <h2 className="text-h3 font-bold text-ink border-b border-border pb-1.5">
                8. Grievance officer &amp; contact information
              </h2>
              <p className="text-body text-ink-muted">
                For editorial inquiries, compliance clarifications, copyright claims, or consumer grievances under the Information Technology Act, 2000, please contact our designated representative:
              </p>
              <div className="bg-surface-sunken border border-border rounded-lg p-4 text-body text-ink-muted space-y-1">
                <p><strong className="text-ink">Entity:</strong> Yearnit Editorial &amp; Compliance Team</p>
                <p><strong className="text-ink">Official Domain:</strong> <a href="https://yearnit.in" className="text-link hover:underline">https://yearnit.in</a></p>
                <p><strong className="text-ink">Direct Email:</strong> <a href="mailto:support@yearnit.in" className="text-link hover:underline font-semibold">support@yearnit.in</a></p>
                <p><strong className="text-ink">Jurisdiction:</strong> Tamil Nadu, India</p>
                <p><strong className="text-ink">Response Turnaround:</strong> Typically within 24–48 business hours</p>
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
                Yearnit Conditions of Use · Document ID: YN-COU-2026
              </span>
            </div>
          </article>
        </div>
      </main>

      <Footer />
    </div>
  );
}
