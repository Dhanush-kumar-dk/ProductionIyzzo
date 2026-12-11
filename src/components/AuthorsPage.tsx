import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import TopBar from "./TopBar";
import Footer from "./Footer";
import LogIn from "./Login";
import { AUTHOR_LIST } from "../data/authors";
import { updateSEO } from "../utils/seo";
import { BeakerIcon, MapPinIcon, BriefcaseIcon } from "@heroicons/react/24/outline";

export default function AuthorsPage() {
  const [openLogIn, setOpenLogIn] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    updateSEO({
      title: "Editorial Team & Reviewers | Yearnit",
      description:
        "Meet the editors and hardware reviewers behind Yearnit's independent buyer guides and product reviews in India.",
      url: "https://yearnit.in/authors",
      type: "website",
      keywords: ["Yearnit authors", "Yearnit reviewers", "Tech editors India"],
    });
  }, []);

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
          <span className="font-semibold text-ink">Editorial team &amp; authors</span>
        </nav>

        <header className="yn-card p-6 sm:p-10 space-y-3">
          <h1 className="yn-h1 text-ink">
            Meet the Yearnit editorial team
          </h1>
          <p className="text-body-lg text-ink-muted max-w-3xl">
            Every buying guide and single-product review on Yearnit is researched, written, and updated by a named specialist on our editorial team.
          </p>
          <Link
            to="/how-we-test"
            className="inline-flex items-center gap-1.5 text-caption font-semibold text-link hover:underline pt-1"
          >
            <BeakerIcon className="w-4 h-4 text-action" />
            <span>Read our 4-pillar testing methodology →</span>
          </Link>
        </header>

        <section className="space-y-5">
          {AUTHOR_LIST.map((author) => (
            <article
              key={author.id}
              id={author.id}
              className="yn-card p-6 sm:p-8 flex flex-col sm:flex-row gap-5 items-start"
            >
              <div className="w-16 h-16 rounded-xl bg-brand text-ink-inverse font-extrabold text-h3 flex items-center justify-center flex-shrink-0 shadow-xs">
                {author.initials}
              </div>

              <div className="flex-1 space-y-2.5">
                <div>
                  <h2 className="text-h2 text-ink">{author.name}</h2>
                  <p className="text-label text-action">{author.role}</p>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-caption text-ink-subtle">
                  <span className="inline-flex items-center gap-1.5">
                    <BriefcaseIcon className="w-4 h-4 text-ink-muted" />
                    {author.experienceYears}+ years reviewing
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPinIcon className="w-4 h-4 text-ink-muted" />
                    {author.location}
                  </span>
                </div>

                <p className="text-body text-ink-muted">
                  {author.fullBio}
                </p>

                <div className="flex flex-wrap gap-2 pt-1">
                  {author.expertise.map((topic) => (
                    <span
                      key={topic}
                      className="px-2.5 py-1 rounded-full bg-surface-sunken border border-border text-ink-muted text-caption font-semibold"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </section>
      </main>

      <Footer />
    </div>
  );
}
