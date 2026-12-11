import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import TopBar from "./TopBar";
import Footer from "./Footer";
import LogIn from "./Login";
import { AUTHOR_LIST } from "../data/authors";
import { updateSEO } from "../utils/seo";
import { BeakerIcon, MapPinIcon, BriefcaseIcon } from "@heroicons/react/24/solid";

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
          <span className="font-semibold text-slate-900">Editorial Team &amp; Authors</span>
        </nav>

        <header className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/90 shadow-xs space-y-3">
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-950 tracking-tight">
            Meet the Yearnit Editorial Team
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-3xl leading-relaxed">
            Every buying guide and single-product review on Yearnit is researched, written, and updated by a named specialist on our editorial team.
          </p>
          <Link
            to="/how-we-test"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#007185] hover:underline pt-1"
          >
            <BeakerIcon className="w-4 h-4 text-[#F25C05]" />
            <span>Read our 4-pillar testing methodology →</span>
          </Link>
        </header>

        <section className="space-y-5">
          {AUTHOR_LIST.map((author) => (
            <article
              key={author.id}
              id={author.id}
              className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row gap-5 items-start"
            >
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#F25C05] to-[#FF8A00] text-white font-black text-xl flex items-center justify-center flex-shrink-0 shadow-md">
                {author.initials}
              </div>

              <div className="flex-1 space-y-2.5">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-950">{author.name}</h2>
                  <p className="text-xs sm:text-sm font-bold text-[#F25C05]">{author.role}</p>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <BriefcaseIcon className="w-3.5 h-3.5 text-slate-400" />
                    {author.experienceYears}+ years reviewing
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPinIcon className="w-3.5 h-3.5 text-slate-400" />
                    {author.location}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {author.fullBio}
                </p>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {author.expertise.map((topic) => (
                    <span
                      key={topic}
                      className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold"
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
