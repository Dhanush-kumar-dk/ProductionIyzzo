import { useEffect } from "react";
import { Link } from "react-router-dom";
import SiteLayout from "./layout/SiteLayout";
import { BrandMark } from "./BrandLogo";

export default function NotFound() {
  useEffect(() => {
    document.title = "Page not found | Yearnit";
    // Tell crawlers this soft-404 shouldn't be indexed.
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  return (
    <SiteLayout mainClassName="flex items-center justify-center px-4 py-20">
      <div className="w-full max-w-md rounded-3xl border border-ink-100 bg-white p-8 text-center shadow-card sm:p-10">
        <BrandMark className="mx-auto mb-4 h-14 w-14 opacity-90" />
        <p className="text-sm font-bold uppercase tracking-widest text-brand-600">404</p>
        <h1 className="mt-1 text-2xl font-extrabold text-ink-950">We couldn’t find that page</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-500">
          The link may be old or the review may have moved. Try the home page or one of our buyer guides.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link to="/" className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-700">
            Go to home page
          </Link>
          <a href="/guides" className="rounded-xl border border-ink-200 px-5 py-2.5 text-sm font-bold text-ink-800 transition hover:bg-ink-50">
            Browse buyer guides
          </a>
        </div>
      </div>
    </SiteLayout>
  );
}
