import { useNavigate } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";

export default function TermsOfService() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-surface-page text-ink font-sans flex flex-col">
      {/* Header */}
      <header className="bg-surface-inverse text-ink-inverse py-4 px-3 sm:px-6 lg:px-12 border-b border-border-inverse sticky top-0 z-header">
        <div className="yn-container flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex items-center gap-1.5 min-h-[36px] text-caption text-ink-inverse-muted hover:text-ink-inverse transition font-semibold"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            <span>Back to home</span>
          </button>
          <span className="text-label text-ink-inverse">Yearnit terms of service</span>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 yn-container px-3 sm:px-6 lg:px-12 py-10 w-full">
        <div className="yn-card p-6 sm:p-12 space-y-8">
          <div>
            <h1 className="yn-h1 text-ink mb-2">
              Terms of service
            </h1>
            <p className="text-caption text-ink-subtle">
              Last updated: 11 Dec 2026 · Effective for yearnit.in
            </p>
          </div>

          <section className="space-y-3">
            <h2 className="text-h3 text-ink border-l-4 border-brand pl-3">
              1. Acceptance of terms &amp; eligibility
            </h2>
            <p className="text-body text-ink-muted">
              By accessing Yearnit (https://yearnit.in), reviewing our buying guides, or subscribing to our alerts, you agree to comply with and be bound by these Terms of Service.
            </p>
            <p className="text-body text-ink-muted">
              <strong className="text-ink">Age restriction:</strong> You must be at least 18 years of age to access or use this site. <strong className="text-ink">Yearnit is strictly not directed at children under 13 years of age.</strong>
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-h3 text-ink border-l-4 border-brand pl-3">
              2. Nature of service &amp; Amazon Associates disclosure
            </h2>
            <p className="text-body text-ink-muted">
              Yearnit is an independent product research and review publication. We participate in the Amazon Associates Program.
            </p>
            <div className="bg-warning-bg border border-warning/25 rounded-lg p-3.5 text-caption text-warning font-semibold italic">
              &ldquo;As an Amazon Associate I earn from qualifying purchases.&rdquo;
            </div>
            <p className="text-body text-ink-muted">
              When you click on outbound merchant links and make purchases, we may receive an affiliate referral fee from Amazon at no extra cost to you. All product purchases, order transactions, shipping, warranties, and returns are executed directly between you and the respective retailer.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-h3 text-ink border-l-4 border-brand pl-3">
              3. Pricing &amp; availability disclaimer
            </h2>
            <div className="bg-surface-sunken border border-border rounded-lg p-3.5 text-caption text-ink leading-relaxed italic">
              &ldquo;Product prices and availability are accurate as of the date indicated and are subject to change. Any price and availability information displayed on Amazon at the time of purchase will apply to the purchase of this product.&rdquo;
            </div>
            <p className="text-body text-ink-muted">
              Yearnit does not sell, warehouse, ship, or warranty any physical goods directly. Prices, discounts, and item availability change frequently on merchant websites. Always confirm the final price and terms on Amazon prior to making any purchase.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-h3 text-ink border-l-4 border-brand pl-3">
              4. Non-affiliation &amp; intellectual property
            </h2>
            <p className="text-body text-ink-muted">
              <strong className="text-ink">Yearnit is not affiliated with Amazon.</strong> Yearnit is an independent platform. Amazon, the Amazon logo, and other related trademarks are the property of Amazon.com, Inc. or its affiliates. All original editorial reviews, summaries, pros and cons, and site designs are the intellectual property of Yearnit.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-h3 text-ink border-l-4 border-brand pl-3">
              5. Limitation of liability
            </h2>
            <p className="text-body text-ink-muted">
              To the maximum extent permitted by applicable Indian law, Yearnit, its owners, and its operators shall not be liable for any direct, indirect, incidental, or consequential damages resulting from product purchases made on external partner sites, price fluctuations, out-of-stock items, or merchant delivery delays.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-h3 text-ink border-l-4 border-brand pl-3">
              6. Contact information
            </h2>
            <p className="text-body text-ink-muted">
              For any questions regarding these Terms, contact our compliance team at{" "}
              <a href="mailto:support@yearnit.in" className="text-link font-semibold underline">
                support@yearnit.in
              </a>.
            </p>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-surface-inverse border-t border-border-inverse py-6 text-center text-caption text-ink-inverse-muted">
        <p>© {new Date().getFullYear()} Yearnit (yearnit.in). All rights reserved.</p>
      </footer>
    </div>
  );
}
