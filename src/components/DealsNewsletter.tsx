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
    // Accept "98765 43210", "+91 98765-43210" or "098765 43210"; Indian mobiles start with 6-9.
    const digits = phone.replace(/[^0-9]/g, "").replace(/^(?:91|0)(?=\d{10}$)/, "");
    const cleanPhone = /^[6-9]\d{9}$/.test(digits) ? digits : "";

    if (!cleanPhone) {
      setErrorMsg("Please enter a valid 10-digit WhatsApp mobile number.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    const eventId = generateEventId();

    try {
      const res = await fetch(`${API_BASE_URL}/api/lead`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: `+91${cleanPhone}`,
          preference: topic,
          eventId,
          submittedAt: new Date().toISOString(),
        }),
      });
      if (!res.ok) throw new Error(`Lead signup failed: ${res.status}`);

      // Count the conversion only once the signup actually went through.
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
        localStorage.setItem(
          "yearnit_whatsapp_alert",
          JSON.stringify({ phone: `+91${cleanPhone}`, topic, savedAt: new Date().toISOString() })
        );
      } catch {
        // ignore storage restrictions
      }

      setSubscribed(true);
      setPhone("");
    } catch (err) {
      console.warn(err);
      setErrorMsg("We couldn't set up your alert. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="whatsapp-alerts"
      aria-labelledby="alerts-title"
      className="relative overflow-hidden rounded-3xl border border-orange-200 bg-gradient-to-br from-orange-50 via-yn-tint to-amber-50 font-poppins text-yn-ink"
    >
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-yn-brand-soft/20 blur-[60px]" />

      <div className="relative flex flex-col gap-6 p-5 xs:p-6 sm:p-10 lg:flex-row lg:items-center lg:gap-12">
        <div className="flex flex-col gap-2 lg:flex-1">
          <p className="inline-flex w-fit items-center gap-1.5 rounded-full bg-yn-action px-3 py-1 text-xs font-bold uppercase tracking-[0.06em] text-white">
            <BellAlertIcon className="h-4 w-4" aria-hidden="true" />
            Price-drop alerts
          </p>
          <h2 id="alerts-title" className="text-xl font-bold leading-7 tracking-[-0.01em] sm:text-2xl sm:leading-8">
            Get a WhatsApp alert when prices drop on products you&apos;re watching
          </h2>
          <p className="text-sm leading-[22px] text-yn-muted">
            Pick a category and drop your WhatsApp number. We only message you when a tested pick drops meaningfully during
            sales or daily deals.
          </p>
        </div>

        <div className="lg:flex-1">
          {subscribed ? (
            <div role="status" className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-yn-success-bg p-4 text-yn-ink">
              <CheckCircleIcon className="h-6 w-6 flex-shrink-0 text-yn-success" aria-hidden="true" />
              <span className="text-sm font-semibold">You&apos;re on the WhatsApp alert list for {topic}.</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-2xl border border-orange-100 bg-white p-4 shadow-xs sm:p-5" noValidate>
              <fieldset>
                <legend className="mb-2 text-sm font-semibold">Alert me about</legend>
                <div className="-mx-4 flex gap-2 overflow-x-auto px-4 scrollbar-none touch-scroll sm:mx-0 sm:flex-wrap sm:px-0">
                  {WATCH_TOPICS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={topic === t}
                      onClick={() => setTopic(t)}
                      className={`min-h-10 flex-shrink-0 whitespace-nowrap rounded-full border px-3.5 text-[13px] font-semibold transition ${
                        topic === t
                          ? "border-yn-action bg-yn-action text-white"
                          : "border-yn-line bg-white text-yn-ink hover:border-yn-control"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </fieldset>

              <label htmlFor="alert-phone" className="mt-1 text-sm font-semibold">
                WhatsApp number
              </label>
              <div className="flex flex-col gap-2 xs:flex-row">
                <div className="flex h-12 min-w-0 flex-1 items-center overflow-hidden rounded-xl border border-yn-control bg-white focus-within:border-yn-action focus-within:ring-2 focus-within:ring-yn-action/20">
                  <span className="pl-3.5 pr-2 text-sm font-semibold text-yn-muted">+91</span>
                  <input
                    id="alert-phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit number"
                    required
                    aria-invalid={errorMsg ? true : undefined}
                    aria-describedby={errorMsg ? "alert-phone-error" : "alert-phone-hint"}
                    className="h-full w-full min-w-0 bg-transparent pr-3 text-[15px] text-yn-ink outline-none placeholder:text-yn-subtle"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-12 whitespace-nowrap rounded-full bg-yn-action px-6 shadow-action text-[15px] font-semibold text-white transition hover:bg-yn-action-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? "Setting up…" : "Set price alert"}
                </button>
              </div>
              {errorMsg ? (
                <p id="alert-phone-error" role="alert" className="text-sm font-medium text-red-700">
                  {errorMsg}
                </p>
              ) : (
                <p id="alert-phone-hint" className="text-xs leading-[18px] text-yn-subtle">
                  Zero daily spam. Reply STOP any time to pause alerts.
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
