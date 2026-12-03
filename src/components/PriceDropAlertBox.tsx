import { useState, useEffect } from "react";
import { Product, DEFAULT_PRICE_AS_OF } from "../data/products";
import { buildAffiliateUrl } from "../utils/affiliate";
import { API_BASE_URL } from "../config/api";
import { metaEvents, generateEventId } from "../utils/tracking";
import {
  BellAlertIcon,
  CheckCircleIcon,
  ArrowTopRightOnSquareIcon,
} from "@heroicons/react/24/solid";

interface PriceDropAlertBoxProps {
  product: Product;
}

interface StoredWatch {
  productId: string;
  whatsapp: string;
  email?: string;
  createdAt: string;
}

export default function PriceDropAlertBox({ product }: PriceDropAlertBoxProps) {
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [savedWatch, setSavedWatch] = useState<StoredWatch | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const affiliateUrl = buildAffiliateUrl(product.url);
  const priceAsOf = product.priceTimestamp || DEFAULT_PRICE_AS_OF;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(`yearnit_watch_${product.id}`);
      if (raw) {
        setSavedWatch(JSON.parse(raw));
      } else {
        setSavedWatch(null);
      }
    } catch {
      setSavedWatch(null);
    }
  }, [product.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = whatsapp.replace(/[^0-9]/g, "");
    const normalizedPhone = digits.length >= 10 ? digits.slice(-10) : "";

    if (!normalizedPhone) {
      setErrorMsg("Please enter a valid 10-digit WhatsApp mobile number.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    const eventId = generateEventId();
    metaEvents.lead(
      {
        content_name: `WhatsApp Price Alert: ${product.name}`,
        method: "whatsapp_price_alert",
      },
      {
        phone: normalizedPhone,
        email: email.trim() || undefined,
      }
    );

    try {
      await fetch(`${API_BASE_URL}/api/lead`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: `+91${normalizedPhone}`,
          email: email.trim() || undefined,
          productId: product.id,
          productName: product.name,
          preference: `Price Drop Alert: ${product.name}`,
          eventId,
          submittedAt: new Date().toISOString(),
        }),
      }).catch(() => {});

      const watch: StoredWatch = {
        productId: product.id,
        whatsapp: `+91 ${normalizedPhone}`,
        email: email.trim() || undefined,
        createdAt: new Date().toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
      };
      localStorage.setItem(`yearnit_watch_${product.id}`, JSON.stringify(watch));
      setSavedWatch(watch);
      setWhatsapp("");
      setEmail("");
    } finally {
      setSubmitting(false);
    }
  };

  const handleClear = () => {
    try {
      localStorage.removeItem(`yearnit_watch_${product.id}`);
    } catch {
      // ignore storage errors
    }
    setSavedWatch(null);
  };

  return (
    <section
      id="price-alerts"
      aria-label="WhatsApp Price-Drop Alerts"
      className="bg-white rounded-2xl p-5 sm:p-7 shadow-xs border border-slate-200/90 mb-8 font-poppins"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="max-w-xl space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-800">
            <BellAlertIcon className="w-3.5 h-3.5 text-emerald-600" />
            <span>WhatsApp Price-Drop Alerts</span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
            Get a WhatsApp alert when the price drops on {product.name.split("(")[0].trim()}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {product.price
              ? `Last recorded price: ₹${product.price} (as of ${priceAsOf}). `
              : ""}
            We only message when a meaningful price drop or festival deal goes live on Amazon India.
          </p>
        </div>

        <div className="flex-1 max-w-lg w-full">
          {savedWatch ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <CheckCircleIcon className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                <div className="text-xs text-emerald-900 space-y-0.5">
                  <p className="font-bold">WhatsApp alert active for {savedWatch.whatsapp}</p>
                  <p className="text-emerald-700">
                    Watching since {savedWatch.createdAt}. We'll ping you if this drops.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClear}
                className="text-xs font-semibold text-slate-600 hover:text-rose-600 underline self-start sm:self-center"
              >
                Remove alert
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-2.5">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex items-center flex-1 bg-slate-50 border border-slate-300 rounded-xl overflow-hidden focus-within:border-[#F25C05] focus-within:ring-2 focus-within:ring-[#F25C05]/20">
                  <span className="px-3 py-2.5 text-xs font-bold text-slate-600 bg-slate-100 border-r border-slate-200">
                    +91
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="WhatsApp mobile number"
                    required
                    className="w-full px-3 py-2.5 text-xs sm:text-sm text-slate-900 bg-transparent outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 bg-[#F25C05] hover:bg-[#d94f00] text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs transition disabled:opacity-60 whitespace-nowrap"
                >
                  {submitting ? "Saving..." : "Notify Me on WhatsApp"}
                </button>
              </div>
              {errorMsg && <p className="text-xs text-rose-600 font-medium">{errorMsg}</p>}
              <div className="flex items-center justify-between gap-2 flex-wrap text-[11px] text-slate-500">
                <span>No spam. Opt out anytime.</span>
                <a
                  href={affiliateUrl}
                  target="_blank"
                  rel="sponsored nofollow noopener"
                  className="inline-flex items-center gap-1 font-semibold text-[#007185] hover:underline"
                >
                  <span>Check current price on Amazon</span>
                  <ArrowTopRightOnSquareIcon className="w-3 h-3" />
                </a>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
