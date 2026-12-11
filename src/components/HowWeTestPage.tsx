import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import TopBar from "./TopBar";
import Footer from "./Footer";
import LogIn from "./Login";
import { AUTHOR_LIST } from "../data/authors";
import { updateSEO } from "../utils/seo";
import {
  BeakerIcon,
  CheckCircleIcon,
  ShieldCheckIcon,
  ClipboardDocumentCheckIcon,
  ChatBubbleBottomCenterTextIcon,
  ClockIcon,
} from "@heroicons/react/24/solid";

export default function HowWeTestPage() {
  const [openLogIn, setOpenLogIn] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    updateSEO({
      title: "How We Test & Review Products | Yearnit Editorial Methodology",
      description:
        "Learn how Yearnit editors test, verify specs, synthesize long-term buyer feedback, and rank earbuds, phones, laptops, and everyday gear in India.",
      url: "https://yearnit.in/how-we-test",
      type: "article",
      keywords: [
        "How Yearnit tests",
        "Product review methodology India",
        "Independent tech reviews",
        "Yearnit editorial standards",
      ],
    });
  }, []);

  const pillars = [
    {
      icon: <ClipboardDocumentCheckIcon className="w-6 h-6 text-[#F25C05]" />,
      title: "1. Manufacturer Spec & Claim Auditing",
      desc: "We cross-check headline marketing claims (such as total playback hours, fast-charging speeds, driver sizes, display panel type, and IP water-resistance ratings) against spec sheets, certification filings, and real-world constraints.",
    },
    {
      icon: <BeakerIcon className="w-6 h-6 text-blue-600" />,
      title: "2. Practical Indian Use-Case Testing",
      desc: "Products are evaluated for Indian conditions: call mic isolation in city traffic, charger compatibility with standard Indian sockets, outdoor screen legibility, thermal throttling in warm rooms, and service center reach.",
    },
    {
      icon: <ChatBubbleBottomCenterTextIcon className="w-6 h-6 text-emerald-600" />,
      title: "3. Long-Term Reliability Synthesis",
      desc: "Instead of republishing individual store reviews, our editors analyze 3-to-12 month post-purchase owner feedback patterns to spot recurring hinge wear, battery drop-off, or software bugs.",
    },
    {
      icon: <ShieldCheckIcon className="w-6 h-6 text-indigo-600" />,
      title: "4. Honest Tradeoffs & Who Should Skip",
      desc: "Every recommendation lists concrete limitations alongside strengths and defines who should buy — or skip — a product at its current price bracket.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#F7F9FA] flex flex-col font-poppins text-slate-900">
      {openLogIn && (
        <div className="fixed inset-0 backdrop-blur-sm bg-zinc-900/60 z-50 flex items-center justify-center p-3 sm:p-4">
          <LogIn onClose={() => setOpenLogIn(false)} />
        </div>
      )}
      <TopBar openLogIn={() => setOpenLogIn(true)} />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
        <nav className="text-xs text-slate-500 flex items-center gap-1.5">
          <Link to="/" className="text-[#007185] hover:underline">
            Home
          </Link>
          <span>›</span>
          <span className="font-semibold text-slate-900">How We Test</span>
        </nav>

        <header className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/90 shadow-xs space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-xs font-bold text-[#F25C05]">
            <BeakerIcon className="w-4 h-4" />
            <span>Yearnit Testing &amp; Editorial Methodology</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-950 tracking-tight">
            How We Test &amp; Rank Products
          </h1>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl">
            Every guide and single-product review on Yearnit is written and signed by a named editor. We do not accept paid placements, sponsored rankings, or cashback incentives that compromise editorial independence.
          </p>

          <div className="flex items-center gap-4 text-xs text-slate-500 pt-1">
            <span className="inline-flex items-center gap-1">
              <ClockIcon className="w-4 h-4 text-slate-400" />
              Last updated: 03 Dec 2026
            </span>
            <Link to="/authors" className="text-[#007185] font-semibold hover:underline">
              Meet our reviewers →
            </Link>
          </div>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {pillars.map((p) => (
            <div
              key={p.title}
              className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-2xs space-y-2.5"
            >
              <div className="w-11 h-11 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center">
                {p.icon}
              </div>
              <h2 className="text-base sm:text-lg font-bold text-slate-950">{p.title}</h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{p.desc}</p>
            </div>
          ))}
        </section>

        <section className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/90 shadow-2xs space-y-4">
          <h2 className="text-lg sm:text-xl font-bold text-slate-950">
            Pricing Transparency &amp; Affiliate Disclosure
          </h2>
          <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700">
            <li className="flex items-start gap-2">
              <CheckCircleIcon className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              <span>
                <strong>Timestamped Prices:</strong> Every price shown on Yearnit carries a &ldquo;Price as of [date, time]&rdquo; label. Because Amazon.in prices and stock change dynamically, always confirm the live price on Amazon before ordering.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircleIcon className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              <span>
                <strong>No Direct Checkout or Seller Claims:</strong> Yearnit does not sell products, ship orders, or guarantee seller delivery windows. Clicking &ldquo;Check price on Amazon&rdquo; takes you straight to Amazon.in.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircleIcon className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              <span>
                <strong>Reader-Supported Commissions:</strong> As an Amazon Associate, Yearnit earns from qualifying purchases at no additional cost to you. Commissions never influence product scores or ranking order.
              </span>
            </li>
          </ul>
        </section>

        <section className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/90 shadow-2xs space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-lg sm:text-xl font-bold text-slate-950">
              Editorial Review Team
            </h2>
            <Link to="/authors" className="text-xs font-bold text-[#007185] hover:underline">
              Full Author Profiles →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {AUTHOR_LIST.map((author) => (
              <div
                key={author.id}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-full bg-gradient-to-br from-[#F25C05] to-[#FF8A00] text-white font-black text-xs flex items-center justify-center flex-shrink-0">
                    {author.initials}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{author.name}</h3>
                    <p className="text-[11px] text-[#F25C05] font-semibold">{author.role}</p>
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{author.shortBio}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
