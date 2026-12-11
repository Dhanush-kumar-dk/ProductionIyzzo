import { useState } from "react";
import { BellAlertIcon, CheckCircleIcon } from "@heroicons/react/24/outline";
import { metaEvents, generateEventId } from "../utils/tracking";
import { API_BASE_URL } from "../config/api";

const WATCH_TOPICS = [
  "Earbuds & Headphones",
  "Smartphones under ₹20,000",
  "Student laptops",
  "Smartwatches & Fitness",
  "All major price drops",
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
      setErrorMsg("Enter a valid 10-digit WhatsApp mobile number.");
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
      aria-label="WhatsApp price-drop alerts"
      className="w-full px-3 sm:px-6 lg:px-12 font-sans"
    >
      <div className="yn-container bg-surface-inverse rounded-2xl p-6 sm:p-10 text-ink-inverse shadow-md border border-border-inverse">
        <div className="max-w-2xl mx-auto text-center space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-inverse-raised border border-border-inverse yn-overline text-brand-soft">
            <BellAlertIcon className="w-4 h-4 text-brand-soft flex-shrink-0" />
            <span>WhatsApp price-drop alerts</span>
          </div>

          <h2 className="text-h2 sm:text-h1 text-ink-inverse">
            Get a WhatsApp alert when prices drop on products you&apos;re watching
          </h2>

          <p className="text-body text-ink-inverse-muted max-w-lg mx-auto">
            Pick a category below and enter your WhatsApp number. We only send an alert when a tested pick drops meaningfully during sales or daily deals.
          </p>

          {subscribed ? (
            <div className="bg-success-bg text-success border border-success/30 p-4 rounded-xl flex items-center justify-center gap-2 animate-fade-in max-w-md mx-auto">
              <CheckCircleIcon className="w-5 h-5 flex-shrink-0" />
              <span className="text-label">
                You&apos;re on the WhatsApp alert list for {topic}.
              </span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3 max-w-lg mx-auto pt-2" noValidate>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {WATCH_TOPICS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTopic(t)}
                    aria-pressed={topic === t}
                    className={`min-h-[36px] px-3 py-1.5 rounded-full text-caption font-semibold transition cursor-pointer ${
                      topic === t
                        ? "bg-action text-on-action"
                        : "bg-surface-inverse-raised text-ink-inverse-muted hover:text-ink-inverse border border-border-inverse"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex items-center flex-1 rounded-lg bg-surface text-ink border border-border-control overflow-hidden focus-within:ring-2 focus-within:ring-focus min-h-[44px]">
                  <span className="px-3 py-2.5 text-label text-ink-muted bg-surface-sunken border-r border-border">
                    +91
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    aria-label="10-digit WhatsApp mobile number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Enter 10-digit WhatsApp number"
                    required
                    className="w-full px-3 py-2.5 text-body text-ink placeholder-ink-subtle outline-none bg-transparent"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="yn-btn yn-btn--action whitespace-nowrap"
                >
                  {submitting ? "Activating..." : "Get alerts"}
                </button>
              </div>
              {errorMsg && (
                <p role="alert" className="text-caption text-danger bg-danger-bg px-3 py-2 rounded-lg font-medium">
                  {errorMsg}
                </p>
              )}
            </form>
          )}

          <p className="text-caption text-ink-inverse-muted">
            Zero daily spam. Reply STOP anytime to pause WhatsApp alerts.
          </p>
        </div>
      </div>
    </section>
  );
}
