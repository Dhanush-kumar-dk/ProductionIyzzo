import { useState } from "react";
import { BellAlertIcon, CheckCircleIcon } from "@heroicons/react/24/solid";
import { metaEvents } from "../utils/tracking";
import { API_BASE_URL } from "../config/api";

// Must match ALERT_CATEGORIES in api/alert-subscribe.ts (the server rejects anything else).
const WATCH_TOPICS = [
  "Earbuds & Headphones",
  "Smartphones Under ₹20,000",
  "Student Laptops",
  "Smartwatches & Fitness",
  "All Major Price Drops",
];

// Matches the server-side check in api/leads.ts.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;


export default function DealsNewsletter() {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState(""); // honeypot: real people never see or fill this
  const [topic, setTopic] = useState(WATCH_TOPICS[0]);
  const [subscribed, setSubscribed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || cleanEmail.length > 254 || !EMAIL_RE.test(cleanEmail)) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      // Saved to Supabase table public.alert_notification_emails (see api/alert-subscribe.ts).
      const res = await fetch(`${API_BASE_URL}/api/alert-subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, category: topic, website }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || `Signup failed: ${res.status}`);
      }

      // Count the conversion only once the signup actually went through.
      metaEvents.subscribe(
        "0.00",
        "INR",
        "0.00",
        { content_name: `Email Price Alert: ${topic}` },
        { email: cleanEmail }
      );
      metaEvents.lead(
        { content_name: `Email Price Alert: ${topic}`, method: "email_alert" },
        { email: cleanEmail }
      );

      setSubscribed(true);
      setEmail("");
    } catch (err) {
      console.warn(err);
      const msg = err instanceof Error ? err.message : "";
      setErrorMsg(
        msg && !msg.startsWith("Signup failed")
          ? msg
          : "We couldn't set up your alert. Check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="price-alerts"
      aria-labelledby="alerts-title"
      className="relative overflow-clip rounded-3xl bg-yn-sunken font-poppins text-yn-ink"
    >
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-yn-brand-soft/20 blur-[60px]" />

      <div className="relative flex flex-col gap-6 p-5 xs:p-6 sm:p-10 lg:flex-row lg:items-center lg:gap-12">
        <div className="flex flex-col gap-2 lg:flex-1">
          <p className="inline-flex w-fit items-center gap-1.5 rounded-full bg-yn-action px-3 py-1 text-xs font-bold uppercase tracking-[0.06em] text-white">
            <BellAlertIcon className="h-4 w-4" aria-hidden="true" />
            Price-drop alerts
          </p>
          <h2 id="alerts-title" className="text-xl font-bold leading-7 tracking-[-0.01em] sm:text-2xl sm:leading-8">
            Get an email when prices drop on products you&apos;re watching
          </h2>
          <p className="text-sm leading-[22px] text-yn-muted">
            Pick a category and add your email. We only write when a tested pick drops meaningfully during sales or
            daily deals.
          </p>
        </div>

        <div className="lg:flex-1">
          {subscribed ? (
            <div role="status" className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-yn-success-bg p-4 text-yn-ink">
              <CheckCircleIcon className="h-6 w-6 flex-shrink-0 text-yn-success" aria-hidden="true" />
              <span className="text-sm font-semibold">You&apos;re on the email alert list for {topic}.</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-2xl border border-yn-line bg-white p-4 sm:p-5" noValidate>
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

              {/* Honeypot for bots; hidden from people and screen readers. */}
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="pointer-events-none absolute h-0 w-0 opacity-0"
              />

              <label htmlFor="alert-email" className="mt-1 text-sm font-semibold">
                Email address
              </label>
              <div className="flex flex-col gap-2 xs:flex-row">
                <input
                  id="alert-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  aria-invalid={errorMsg ? true : undefined}
                  aria-describedby={errorMsg ? "alert-email-error" : "alert-email-hint"}
                  className="h-12 min-w-0 flex-1 rounded-xl border border-yn-control bg-white px-3.5 text-[15px] text-yn-ink outline-none placeholder:text-yn-subtle focus:border-yn-action focus:ring-2 focus:ring-yn-action/20"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-12 whitespace-nowrap rounded-full bg-yn-action px-6 shadow-action text-[15px] font-semibold text-white transition hover:bg-yn-action-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? "Setting up…" : "Set price alert"}
                </button>
              </div>
              {errorMsg ? (
                <p id="alert-email-error" role="alert" className="text-sm font-medium text-red-700">
                  {errorMsg}
                </p>
              ) : (
                <p id="alert-email-hint" className="text-xs leading-[18px] text-yn-subtle">
                  Zero daily spam. Unsubscribe any time from any alert email.
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
