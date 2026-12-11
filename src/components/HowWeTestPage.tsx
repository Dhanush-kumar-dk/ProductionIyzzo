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
} from "@heroicons/react/24/outline";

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
      icon: <ClipboardDocumentCheckIcon className="w-6 h-6 text-action" />,
      title: "1. Manufacturer spec & claim auditing",
      desc: "We cross-check headline marketing claims (playback hours, charging speeds, driver sizes, display panel type, and IP water-resistance ratings) against spec sheets, certification filings, and real-world constraints.",
    },
    {
      icon: <BeakerIcon className="w-6 h-6 text-info" />,
      title: "2. Practical Indian use-case testing",
      desc: "Products are evaluated for Indian conditions: call mic isolation in city traffic, charger compatibility with Indian sockets, outdoor screen legibility, thermal throttling in warm rooms, and service center reach.",
    },
    {
      icon: <ChatBubbleBottomCenterTextIcon className="w-6 h-6 text-success" />,
      title: "3. Long-term reliability synthesis",
      desc: "Instead of republishing individual store reviews, we analyze 3-to-12 month post-purchase owner feedback patterns to spot recurring hinge wear, battery drop-off, or software bugs.",
    },
    {
      icon: <ShieldCheckIcon className="w-6 h-6 text-ink-muted" />,
      title: "4. Honest tradeoffs & who should skip",
      desc: "We highlight real tradeoffs and who should skip a product alongside its strengths at its current price bracket.",
    },
  ];

  return (
    <div className="min-h-screen bg-surface-page flex flex-col font-sans text-ink">
      {openLogIn && (
        <div className="fixed inset-0 backdrop-blur-sm bg-overlay z-modal flex items-center justify-center p-3 sm:p-4">
          <LogIn onClose={() => setOpenLogIn(false)} />
        </div>
      )}
      <TopBar openLogIn={() => setOpenLogIn(true)} />

      <main className="flex-1 yn-container px-3 sm:px-6 lg:px-12 py-8 sm:py-10 space-y-8 md:space-y-10">
        <nav className="text-caption text-ink-muted flex items-center gap-1.5">
          <Link to="/" className="text-link hover:underline">
            Home
          </Link>
          <span>›</span>
          <span className="font-semibold text-ink">How we test</span>
        </nav>

        <header className="yn-card p-6 sm:p-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-tint border border-brand/20 yn-overline text-action">
            <BeakerIcon className="w-4 h-4" />
            <span>Yearnit testing &amp; editorial methodology</span>
          </div>

          <h1 className="yn-h1 text-ink">
            How we test &amp; rank products
          </h1>

          <p className="text-body-lg text-ink-muted max-w-3xl">
            Every guide and single-product review on Yearnit is written and signed by a named editor. We do not accept paid placements, sponsored rankings, or cashback incentives that compromise editorial independence.
          </p>

          <div className="flex items-center gap-4 text-caption text-ink-subtle pt-1 flex-wrap">
            <span className="inline-flex items-center gap-1.5">
              <ClockIcon className="w-4 h-4 text-ink-muted" />
              Last updated: 11 Dec 2026
            </span>
            <Link to="/authors" className="text-link font-semibold hover:underline">
              Meet our reviewers →
            </Link>
          </div>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {pillars.map((p) => (
            <div
              key={p.title}
              className="yn-card p-6 space-y-2.5"
            >
              <div className="w-11 h-11 rounded-lg bg-surface-sunken border border-border flex items-center justify-center">
                {p.icon}
              </div>
              <h2 className="text-h3 text-ink">{p.title}</h2>
              <p className="text-body text-ink-muted">{p.desc}</p>
            </div>
          ))}
        </section>

        <section className="yn-card p-6 sm:p-8 space-y-4">
          <h2 className="text-h2 text-ink">
            Pricing transparency &amp; affiliate disclosure
          </h2>
          <ul className="space-y-3 text-body text-ink-muted list-none p-0 m-0">
            <li className="flex items-start gap-2.5">
              <CheckCircleIcon className="w-5 h-5 text-success flex-shrink-0 mt-0.5" />
              <span>
                <strong className="text-ink">Timestamped prices:</strong> Every price shown on Yearnit carries a &ldquo;Price as of [date]&rdquo; label. Because Amazon.in prices and stock change dynamically, always confirm the live price on Amazon before ordering.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircleIcon className="w-5 h-5 text-success flex-shrink-0 mt-0.5" />
              <span>
                <strong className="text-ink">No direct checkout or seller claims:</strong> Yearnit does not sell products, ship orders, or guarantee seller delivery windows. Clicking &ldquo;Check price on Amazon&rdquo; takes you straight to Amazon.in.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircleIcon className="w-5 h-5 text-success flex-shrink-0 mt-0.5" />
              <span>
                <strong className="text-ink">Reader-supported commissions:</strong> As an Amazon Associate, Yearnit earns from qualifying purchases at no additional cost to you. Commissions never influence product scores or ranking order.
              </span>
            </li>
          </ul>
        </section>

        <section className="yn-card p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-h2 text-ink">
              Editorial review team
            </h2>
            <Link to="/authors" className="text-caption font-semibold text-link hover:underline">
              Full author profiles →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {AUTHOR_LIST.map((author) => (
              <div
                key={author.id}
                className="p-4 rounded-xl bg-surface-sunken border border-border space-y-2"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-full bg-brand text-ink-inverse font-bold text-caption flex items-center justify-center flex-shrink-0">
                    {author.initials}
                  </span>
                  <div>
                    <h3 className="text-title-card text-ink">{author.name}</h3>
                    <p className="text-caption text-action font-semibold">{author.role}</p>
                  </div>
                </div>
                <p className="text-caption text-ink-muted leading-relaxed">{author.shortBio}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
