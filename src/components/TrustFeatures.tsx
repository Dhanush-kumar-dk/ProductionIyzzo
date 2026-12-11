import { Link } from "react-router-dom";
import {
  ShieldCheckIcon,
  ArrowTopRightOnSquareIcon,
  ClipboardDocumentCheckIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";

export default function TrustFeatures() {
  const features = [
    {
      icon: <ClipboardDocumentCheckIcon className="w-6 h-6 text-action" />,
      title: "Transparent testing method",
      desc: "Every product is evaluated on real specifications, Indian use-case fit, and long-term reliability.",
      link: { to: "/how-we-test", label: "How we test →" },
    },
    {
      icon: <UserGroupIcon className="w-6 h-6 text-info" />,
      title: "Named human editors",
      desc: "Reviews carry a named editor byline, short bio, and last-updated date instead of anonymous boards.",
      link: { to: "/authors", label: "Meet the team →" },
    },
    {
      icon: <ShieldCheckIcon className="w-6 h-6 text-success" />,
      title: "Honest pros & cons",
      desc: "We highlight real tradeoffs and who should skip a product alongside its strengths.",
      link: { to: "/about#methodology", label: "Editorial standards →" },
    },
    {
      icon: <ArrowTopRightOnSquareIcon className="w-6 h-6 text-ink-muted" />,
      title: "Honest outbound links",
      desc: "Nothing is bought on Yearnit. Every price carries an 'as of' timestamp and links straight to Amazon.in.",
      link: { to: "/affiliate-disclosure", label: "Affiliate disclosure →" },
    },
  ];

  return (
    <section aria-label="Editorial standards" className="w-full px-3 sm:px-6 lg:px-12 font-sans">
      <div className="yn-container grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {features.map((f, i) => (
          <div
            key={i}
            className="yn-card p-4 sm:p-5 flex flex-col justify-between"
          >
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-lg bg-surface-sunken flex-shrink-0">
                {f.icon}
              </div>
              <div>
                <h3 className="text-title-card text-ink">{f.title}</h3>
                <p className="text-caption text-ink-muted mt-1 leading-relaxed">
                  {f.desc}
                </p>
              </div>
            </div>
            <Link
              to={f.link.to}
              className="mt-3 text-caption font-semibold text-link hover:underline self-start"
            >
              {f.link.label}
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
