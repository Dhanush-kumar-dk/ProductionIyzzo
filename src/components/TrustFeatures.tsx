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
      icon: <ClipboardDocumentCheckIcon className="w-6 h-6 text-[#F25C05]" />,
      title: "Transparent Testing Method",
      desc: "Every product is evaluated on real specifications, Indian use-case fit, and long-term reliability.",
      link: { to: "/how-we-test", label: "How we test →" },
    },
    {
      icon: <UserGroupIcon className="w-6 h-6 text-blue-600" />,
      title: "Named Human Editors",
      desc: "Reviews carry a named editor byline, short bio, and last-updated date instead of anonymous boards.",
      link: { to: "/authors", label: "Meet the team →" },
    },
    {
      icon: <ShieldCheckIcon className="w-6 h-6 text-emerald-600" />,
      title: "Honest Pros & Cons",
      desc: "We highlight real tradeoffs and who should skip a product alongside its strengths.",
      link: { to: "/about#methodology", label: "Editorial standards →" },
    },
    {
      icon: <ArrowTopRightOnSquareIcon className="w-6 h-6 text-indigo-600" />,
      title: "Honest Outbound Links",
      desc: "Nothing is bought on Yearnit. Every price carries an 'as of' timestamp and links straight to Amazon.in.",
      link: { to: "/affiliate-disclosure", label: "Affiliate disclosure →" },
    },
  ];

  return (
    <div className="w-full px-3 sm:px-6 lg:px-12 py-8 font-poppins">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {features.map((f, i) => (
          <div
            key={i}
            className="flex flex-col justify-between p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs hover:shadow-md transition duration-200"
          >
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-xl bg-slate-50 flex-shrink-0">
                {f.icon}
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">{f.title}</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  {f.desc}
                </p>
              </div>
            </div>
            <Link
              to={f.link.to}
              className="mt-3 text-xs font-bold text-[#007185] hover:underline self-start"
            >
              {f.link.label}
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
