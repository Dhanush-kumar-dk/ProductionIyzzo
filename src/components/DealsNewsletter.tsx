import { useState } from "react";
import { BellAlertIcon, CheckCircleIcon } from "@heroicons/react/24/solid";
import { metaEvents, generateEventId } from "../utils/tracking";
import { API_BASE_URL } from "../config/api";

const WATCH_TOPICS = [
  "Earbuds & Headphones",
  "Smartphones Under ₹20,000",
  "Student Laptops",
  "Smartwatches & Fitness",
  "All Major Price Drops",
];

export default function DealsNewsletter() {
  const [phone, setPhone] = useState("");
  const [topic, setTopic] = useState(WATCH_TOPICS[0]);
  const [subscribed, setSubscribed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/[^0-9]/g, "");
    const cleanPhone = digits.length >= 10 ? digits.slice(-10) : "";

    if (!cleanPhone) {
      setErrorMsg("Please enter a valid 10-digit WhatsApp mobile number.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    const eventId = generateEventId();

    metaEvents.subscribe(
      "0.00",
      "INR",
      "0.00",
      { content_name: `WhatsApp Price Alert: ${topic}` },
      { phone: cleanPhone }
    );
    metaEvents.lead(
      { content_name: `WhatsApp Price Alert: ${topic}`, method: "whatsapp_alert" },
      { phone: cleanPhone }
    );

    try {
      await fetch(`${API_BASE_URL}/api/lead`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: `+91${cleanPhone}`,
          preference: topic,
          eventId,
          submittedAt: new Date().toISOString(),
        }),
      }).catch(() => {});

      try {
        localStorage.setItem(
          "yearnit_whatsapp_alert",
          JSON.stringify({ phone: `+91${cleanPhone}`, topic, savedAt: new Date().toISOString() })
        );
      } catch {
        // ignore storage restrictions
      }

      setSubscribed(true);
      setPhone("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="whatsapp-alerts"
      aria-label="WhatsApp Price-Drop Alerts"
      className="w-full px-3 sm:px-6 lg:px-12 py-10 font-poppins"
    >
      <div className="bg-gradient-to-r from-[#0F172A] via-[#17253B] to-[#0F172A] rounded-3xl p-6 sm:p-10 text-white shadow-xl relative overflow-hidden border border-slate-800">
        <div className="absolute -top-12 -right-12 w-64 h-64 bg-[#F25C05]/15 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-64 h-64 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="max-w-2xl mx-auto text-center relative z-10 space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-xs font-semibold tracking-wide text-emerald-300">
            <BellAlertIcon className="w-4 h-4 text-emerald-400" />
            <span>WhatsApp Price-Drop Alerts</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Get a WhatsApp alert when prices drop on products you&apos;re watching
          </h2>

          <p className="text-xs sm:text-sm text-slate-300 max-w-lg mx-auto leading-relaxed">
            Pick a category below and drop your WhatsApp number. We only send an alert when a tested pick drops meaningfully during sales or daily deals.
          </p>

          {subscribed ? (
            <div className="bg-emerald-500/15 border border-emerald-400/30 p-4 rounded-2xl flex items-center justify-center gap-2 text-white animate-fade-in max-w-md mx-auto">
              <CheckCircleIcon className="w-6 h-6 text-emerald-400 flex-shrink-0" />
              <span className="text-sm font-semibold">
                You&apos;re on the WhatsApp alert list for {topic}.
              </span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3 max-w-lg mx-auto pt-2">
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {WATCH_TOPICS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTopic(t)}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                      topic === t
                        ? "bg-[#F25C05] text-white"
                        : "bg-white/10 text-slate-300 hover:bg-white/20"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex items-center flex-1 rounded-xl bg-white text-slate-900 shadow-md overflow-hidden focus-within:ring-2 focus-within:ring-[#FF8A00]">
                  <span className="px-3 py-3 text-xs sm:text-sm font-bold text-slate-600 bg-slate-100 border-r border-slate-200">
                    +91
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Enter 10-digit WhatsApp number"
                    required
                    className="w-full px-3 py-3 text-sm text-slate-900 placeholder-slate-400 outline-none bg-transparent"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 bg-gradient-to-r from-[#F25C05] to-[#FF8A00] hover:from-[#d94f00] hover:to-[#e67c00] text-white font-bold text-sm rounded-xl shadow-md transition cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  {submitting ? "Activating..." : "Get Alerts"}
                </button>
              </div>
              {errorMsg && <p className="text-xs text-rose-300 font-medium">{errorMsg}</p>}
            </form>
          )}

          <p className="text-[11px] text-slate-400">
            Zero daily spam. Reply STOP anytime to pause WhatsApp alerts.
          </p>
        </div>
      </div>
    </section>
  );
}
