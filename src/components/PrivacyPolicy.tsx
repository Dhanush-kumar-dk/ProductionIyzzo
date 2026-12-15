import { useEffect } from "react";
import type { ReactNode } from "react";
import { DocumentTextIcon, EnvelopeIcon } from "@heroicons/react/24/solid";
import { updateSEO } from "../utils/seo";
import SiteLayout from "./layout/SiteLayout";
import { NOTICE_VERSION } from "../utils/consentPrompt";

/**
 * Privacy notice under India's Digital Personal Data Protection Act, 2023 (DPDP Act)
 * and the DPDP Rules, 2025.
 *
 * BUSINESS DETAILS: fill these in before publishing. Everything below reads from here.
 * When the notice changes materially, bump NOTICE_VERSION in src/utils/consentPrompt.ts:
 * signed-in users are then asked to agree again.
 */
const BUSINESS = {
  /** Legal name of the person or company that runs yearnit.in (the "Data Fiduciary"). */
  legalName: "Yearnit",
  /** Postal address for notices. Leave "" to hide the line. */
  address: "",
  state: "Tamil Nadu, India",
  /** Person who answers privacy questions and grievances (DPDP s.8(9), Rule 9). */
  grievanceOfficer: "Grievance Officer, Yearnit",
  privacyEmail: "dhanushkumark62@gmail.com",
  /** We reply to grievances within this many days (Rule 14 caps it at 90). */
  replyDays: 30,
};

const LAST_UPDATED = new Date(NOTICE_VERSION).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 space-y-3">
      <h2 className="text-base sm:text-lg font-bold text-slate-900 border-l-4 border-yn-ink pl-3">{title}</h2>
      <div className="space-y-3 text-xs sm:text-sm text-slate-600 leading-relaxed">{children}</div>
    </section>
  );
}

const Mail = () => (
  <a href={`mailto:${BUSINESS.privacyEmail}`} className="font-semibold text-yn-ink underline">
    {BUSINESS.privacyEmail}
  </a>
);

/** What we collect, why, and how long we keep it (DPDP s.5 / Rule 3: itemised notice). */
const DATA_ROWS: Array<{ data: string; why: string; basis: string; kept: string }> = [
  {
    data: "Account: email address, and your name and photo if you sign in with Google. Passwords are held by Google Firebase, never by us.",
    why: "Create and secure your account, sign you in, save your products and alerts.",
    basis: "Your consent at sign-up",
    kept: "Until you delete your account",
  },
  {
    data: "Profile details you choose to add: username, full name, photo, headline, company, job title, location, website, social links, preferences.",
    why: "Show and personalise your profile.",
    basis: "Your consent (each field is optional)",
    kept: "Until you remove them or delete your account",
  },
  {
    data: "UPI ID, if you add one for payouts.",
    why: "Pay you any rewards you earn.",
    basis: "Your consent",
    kept: "Until you remove it or delete your account",
  },
  {
    data: "Your personal Amazon tracking ID, your unique member number (e.g. YN-001), first and last sign-in time and number of sign-ins.",
    why: "Credit purchases made through your links to you, and keep the account secure.",
    basis: "Your consent at sign-up",
    kept: "Until you delete your account",
  },
  {
    data: "Purchases reported by Amazon against your tracking ID: product, price, commission. Amazon does not tell us who the buyer is.",
    why: "Calculate commission and rewards.",
    basis: "Your consent; accounting law",
    kept: "8 years (Indian tax and accounting rules)",
  },
  {
    data: "Price-alert and newsletter email address, with a scrambled (hashed) version of your IP address.",
    why: "Send the alerts or deals you asked for; stop abuse of the sign-up form.",
    basis: "Your consent when you subscribe",
    kept: "Until you unsubscribe",
  },
  {
    data: "Marketing choice: whether you agreed to deal and offer emails.",
    why: "Send marketing emails only if you said yes.",
    basis: "Your separate, optional consent",
    kept: "Until you change it or delete your account",
  },
  {
    data: "Proof of consent: what you agreed to, which version of this notice, and when.",
    why: "Show that we asked you properly, as the DPDP Act requires.",
    basis: "Legal obligation",
    kept: "As long as your account exists, then up to 1 year",
  },
  {
    data: "Visit counter: a random ID stored in your browser and the pages you open (no name, email or IP).",
    why: "Count daily visitors.",
    basis: "Legitimate use for running the site",
    kept: "13 months",
  },
  {
    data: "Technical logs: IP address, browser and device type, time and page requested.",
    why: "Keep the site secure, stop abuse, investigate problems.",
    basis: "Legal obligation (DPDP Rules require 1 year of logs)",
    kept: "1 year",
  },
  {
    data: "Advertising and analytics cookies (Meta Pixel, Google Analytics and Ads, Microsoft Clarity): pages viewed, clicks, device and, for Meta, a scrambled email or phone you give us.",
    why: "Measure our ads and improve the site.",
    basis: "Only with your consent in the cookie banner",
    kept: "Set by each provider; withdraw any time",
  },
];

const PROCESSORS: Array<[string, string]> = [
  ["Google Firebase", "Sign-in and account security"],
  ["Supabase", "Database for accounts, alerts and tracking IDs"],
  ["Vercel", "Website hosting and server functions"],
  ["Cloudflare R2", "Storage for images you upload"],
  ["Meta, Google, Microsoft", "Advertising and analytics, only if you accept cookies"],
];

export default function PrivacyPolicy() {
  useEffect(() => {
    window.scrollTo(0, 0);
    updateSEO({
      title: "Privacy Notice | Yearnit",
      description:
        "How Yearnit (yearnit.in) collects, uses and protects your personal data under India's Digital Personal Data Protection Act, 2023, and how to use your rights.",
      url: "https://yearnit.in/privacy-policy",
      type: "website",
      keywords: ["Yearnit privacy notice", "DPDP Act", "Digital Personal Data Protection", "Grievance Officer", "yearnit.in"],
    });
  }, []);

  return (
    <SiteLayout mainClassName="px-3 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="max-w-4xl w-full mx-auto">
        <div className="bg-white rounded-3xl p-6 sm:p-12 shadow-[0_4px_24px_rgba(15,23,42,0.06)] border border-slate-200/80 space-y-8">
          <header className="border-b border-slate-100 pb-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-yn-ink/10 text-yn-ink border border-yn-ink/20 text-[11px] font-bold tracking-widest uppercase mb-3">
              <DocumentTextIcon className="w-3.5 h-3.5" />
              <span>Privacy notice</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-2">How we use your personal data</h1>
            <p className="text-xs sm:text-sm text-slate-400 font-medium">
              Last updated <strong>{LAST_UPDATED}</strong> · Applies to yearnit.in · Version {NOTICE_VERSION}
            </p>
          </header>

          <div className="space-y-3 text-xs sm:text-sm text-slate-600 leading-relaxed bg-slate-50/70 p-5 rounded-2xl border border-slate-200/60">
            <p>
              <strong>{BUSINESS.legalName}</strong> runs yearnit.in, a site that reviews products and links to them on Amazon.in. Under India's{" "}
              <strong>Digital Personal Data Protection Act, 2023</strong> (the "DPDP Act") we are the <strong>Data Fiduciary</strong> for your
              personal data: we decide why and how it is used. You are the <strong>Data Principal</strong>.
            </p>
            <p>
              <strong>In short:</strong> you can browse without an account. If you sign up we keep your email and the few details listed below, only
              to run the features you use. We never sell your data. Advertising cookies load only if you accept them. You can see, correct, export or
              delete your data, and withdraw consent, at any time.
            </p>
            <p>
              You can ask for this notice in English or any language in the Eighth Schedule of the Constitution of India by emailing <Mail />.
            </p>
          </div>

          <nav aria-label="Contents" className="text-xs sm:text-sm">
            <ol className="grid sm:grid-flow-col sm:grid-rows-5 gap-x-6 gap-y-1 list-decimal list-inside text-yn-ink font-semibold">
              {[
                ["collect", "What we collect, why, and for how long"],
                ["consent", "Your consent and how to withdraw it"],
                ["share", "Who we share data with"],
                ["rights", "Your rights"],
                ["children", "Children (under 18)"],
                ["security", "Security and data breaches"],
                ["transfer", "Data stored outside India"],
                ["grievance", "Grievances and the Data Protection Board"],
                ["changes", "Changes to this notice"],
              ].map(([id, label]) => (
                <li key={id}>
                  <a href={`#${id}`} className="hover:underline">{label}</a>
                </li>
              ))}
            </ol>
          </nav>

          <Section id="collect" title="1. What we collect, why, and for how long">
            <p>We collect only what each feature needs. We do not collect Aadhaar, PAN, bank card numbers, health data or precise location.</p>
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left text-[11px] sm:text-xs">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="p-3">Personal data</th>
                    <th className="p-3">Purpose</th>
                    <th className="p-3">Basis</th>
                    <th className="p-3">Kept for</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 align-top">
                  {DATA_ROWS.map((r) => (
                    <tr key={r.data}>
                      <td className="p-3 text-slate-800 font-medium min-w-[180px]">{r.data}</td>
                      <td className="p-3 min-w-[150px]">{r.why}</td>
                      <td className="p-3 min-w-[110px]">{r.basis}</td>
                      <td className="p-3 min-w-[100px]">{r.kept}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              Products you save without signing in stay in your own browser and never reach us. When you click a "Buy now" link you go to Amazon.in,
              which handles your purchase under its own privacy notice.
            </p>
            <p>
              If you do not sign in for <strong>3 years</strong>, we will email you and then delete your account, unless you sign in within 48 hours of
              that email.
            </p>
          </Section>

          <Section id="consent" title="2. Your consent and how to withdraw it">
            <p>We ask for consent separately for each purpose, and say no to one does not stop you using the rest:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Account:</strong> when you create an account you confirm you are 18 or older and agree to this notice.</li>
              <li><strong>Marketing emails:</strong> a separate, unticked box. Signing up never depends on it.</li>
              <li><strong>Price alerts:</strong> only for the email you enter for that alert.</li>
              <li><strong>Advertising and analytics cookies:</strong> through the cookie banner. "Essential only" keeps them off.</li>
            </ul>
            <p>
              <strong>Withdrawing is as easy as agreeing.</strong> Use the unsubscribe link in any email, change your choices under{" "}
              <a href="/profile" className="text-yn-ink underline font-semibold">Profile → Notifications</a>, change cookies from the "Cookie
              settings" link at the bottom of every page, or email <Mail />. After you withdraw we stop that use within 7 days. Anything we did
              before you withdrew stays lawful.
            </p>
          </Section>

          <Section id="share" title="3. Who we share data with">
            <p>
              We <strong>never sell</strong> your personal data. We share it only with service providers who process it for us under contract (our
              "Data Processors"), and only as needed for the purpose:
            </p>
            <ul className="grid sm:grid-cols-2 gap-2">
              {PROCESSORS.map(([name, use]) => (
                <li key={name} className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2">
                  <strong className="text-slate-800">{name}</strong>
                  <span className="block text-slate-500">{use}</span>
                </li>
              ))}
            </ul>
            <p>
              We may also share data if Indian law, a court or a government authority requires it, or to protect the safety of users or the public.
            </p>
          </Section>

          <Section id="rights" title="4. Your rights">
            <p>Under the DPDP Act you can:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Access:</strong> get a summary of your data and who we shared it with. Use <em>Profile → Security → Export data</em>.</li>
              <li><strong>Correct and update</strong> your details in your profile, or ask us to.</li>
              <li><strong>Erase:</strong> use <em>Profile → Security → Delete account</em>. We delete your data within 30 days, except what the law makes us keep (see the table above).</li>
              <li><strong>Withdraw consent</strong> at any time (section 2).</li>
              <li><strong>Nominate</strong> someone to use these rights for you if you die or cannot act. Email us their name and contact.</li>
              <li><strong>Complain</strong> to us, and then to the Data Protection Board of India (section 8).</li>
            </ul>
            <p>
              For anything you cannot do yourself in your profile, email <Mail /> from the address on your account. We may ask you to confirm it is
              you. We reply within {BUSINESS.replyDays} days.
            </p>
          </Section>

          <Section id="children" title="5. Children (under 18)">
            <p>
              Under the DPDP Act anyone under 18 is a child. Yearnit accounts, alerts and newsletters are <strong>only for people aged 18 or
              older</strong>, and you confirm your age when you sign up. We do not track children's behaviour or show them targeted ads. If you are a
              parent or guardian and think your child gave us data, email <Mail /> and we will delete it.
            </p>
          </Section>

          <Section id="security" title="6. Security and data breaches">
            <p>
              Data travels over HTTPS. Our databases can be read only by our own servers, not from your browser. Admin access needs a verified
              account, and we keep access logs for at least 1 year. No system is perfectly secure.
            </p>
            <p>
              If a breach affects your personal data we will tell you without delay: what happened, what it could mean for you, what we are doing,
              and what you can do. We will also report it to the Data Protection Board of India as the DPDP Rules require.
            </p>
          </Section>

          <Section id="transfer" title="7. Data stored outside India">
            <p>
              Some of our service providers (section 3) store or process data on servers outside India. We transfer data only to countries the
              Government of India has not restricted under section 16 of the DPDP Act, and the same protections in this notice still apply.
            </p>
          </Section>

          <Section id="grievance" title="8. Grievances and the Data Protection Board">
            <p>
              Contact our Grievance Officer first. We will acknowledge your complaint and resolve it within {BUSINESS.replyDays} days. If you are not
              satisfied, you can complain to the <strong>Data Protection Board of India</strong> through its website.
            </p>
            <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-yn-ink text-white rounded-2xl p-5 sm:p-6 shadow-md space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-yn-action flex items-center justify-center">
                  <EnvelopeIcon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold">{BUSINESS.grievanceOfficer}</h3>
                  <p className="text-[11px] text-slate-300">
                    {BUSINESS.legalName}
                    {BUSINESS.address ? `, ${BUSINESS.address}` : ""}, {BUSINESS.state}
                  </p>
                </div>
              </div>
              <p className="pt-2 border-t border-slate-700/80 text-xs">
                <span className="text-slate-400">Email: </span>
                <a href={`mailto:${BUSINESS.privacyEmail}`} className="font-semibold underline">{BUSINESS.privacyEmail}</a>
              </p>
            </div>
          </Section>

          <Section id="changes" title="9. Changes to this notice">
            <p>
              If we change how we use your data, we will update this page and its version date. For any important change we will ask signed-in users
              to read and agree again before continuing.
            </p>
          </Section>
        </div>
      </div>
    </SiteLayout>
  );
}
