
import SiteLayout from "./layout/SiteLayout";
export default function TermsOfService() {

  return (
    <SiteLayout mainClassName="px-3 py-8 sm:px-6 sm:py-10 lg:px-8">

      {/* Content */}
      <div className="max-w-4xl mx-auto w-full">
        <div className="bg-white rounded-3xl p-6 sm:p-12 shadow-sm border border-gray-100 space-y-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mb-2">
              Terms of Service
            </h1>
            <p className="text-xs text-gray-400">
              Last Updated: October 27, 2026 • Effective for yearnit.in
            </p>
          </div>

          <section className="space-y-4">
            <h2 className="text-base font-bold text-gray-900 border-l-4 border-yn-ink pl-3">
              1. Acceptance of Terms & Eligibility
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              By accessing Yearnit (https://yearnit.in), reviewing our buying guides, or subscribing to our newsletters, you agree to comply with and be bound by these Terms of Service.
            </p>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              <strong>Age Restriction:</strong> You must be at least 18 years of age to access or use this site. <strong>Yearnit is strictly not directed at children under 13 years of age.</strong>
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-base font-bold text-gray-900 border-l-4 border-yn-ink pl-3">
              2. Nature of Service & Amazon Associates Disclosure
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              Yearnit is an independent product research and review publication. We participate in the Amazon Associates Program.
            </p>
            <div className="bg-yn-sunken border border-yn-line rounded-xl p-3 text-xs text-yn-ink font-semibold italic">
              "As an Amazon Associate I earn from qualifying purchases."
            </div>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              When you click on outbound merchant links and make purchases, we may receive an affiliate referral fee from Amazon at no extra cost to you. All product purchases, order transactions, shipping, warranties, and returns are executed directly between you and the respective retailer.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-base font-bold text-gray-900 border-l-4 border-yn-ink pl-3">
              3. Pricing & Availability Disclaimer
            </h2>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 leading-relaxed italic">
              "Product prices and availability are accurate as of the date/time indicated and are subject to change. Any price and availability information displayed on Amazon at the time of purchase will apply to the purchase of this product."
            </div>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              Yearnit does not sell, warehouse, ship, or warranty any physical goods directly. Prices, discounts, and item availability change frequently on merchant websites. Always confirm the final price and terms on Amazon prior to making any purchase.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-base font-bold text-gray-900 border-l-4 border-yn-ink pl-3">
              4. Non-Affiliation & Intellectual Property
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              <strong>Yearnit is not affiliated with Amazon.</strong> Yearnit is an independent platform. Amazon, the Amazon logo, and other related trademarks are the property of Amazon.com, Inc. or its affiliates. All original editorial reviews, summaries, pros and cons, and site designs are the intellectual property of Yearnit.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-base font-bold text-gray-900 border-l-4 border-yn-ink pl-3">
              5. Limitation of Liability
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              To the maximum extent permitted by applicable Indian law, Yearnit, its owners, and its operators shall not be liable for any direct, indirect, incidental, or consequential damages resulting from product purchases made on external partner sites, price fluctuations, out-of-stock items, or merchant delivery delays.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-base font-bold text-gray-900 border-l-4 border-yn-ink pl-3">
              6. Contact Information
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              For any questions regarding these Terms, contact our compliance team at <a href="mailto:support@yearnit.in" className="text-yn-ink font-semibold underline">support@yearnit.in</a>.
            </p>
          </section>
        </div>
      </div>

      </SiteLayout>
  );
}
