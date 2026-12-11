import { useState, useEffect } from "react";
import {
  ShieldCheckIcon,
  BoltIcon,
  TruckIcon,
  BellAlertIcon,
  CheckCircleIcon,
  StarIcon,
  ArrowRightIcon,
  LockClosedIcon,
} from "@heroicons/react/24/solid";
import { trackEvent, generateEventId } from "../utils/tracking";
import { getAttribution } from "../utils/attribution";
import { API_BASE_URL } from "../config/api";

export default function AdLandingPage() {
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    preference: "All Deals",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    // Set landing page meta title and description
    document.title = "Verified Buyer Guides & Product Recommendations | Yearnit";
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        "content",
        "Save up to 70% on verified electronics, gadgets, and lifestyle essentials. Get instant price drop alerts sent directly to WhatsApp and email."
      );
    }

    // Fire ViewContent on landing page load with unique eventId
    trackEvent("ViewContent", {
      content_name: "Ad Landing Page - Price Drops",
      content_category: "Paid Ads",
      page_type: "landing_page",
    });
  }, []);

  const scrollToForm = () => {
    const el = document.getElementById("lead-form-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.phone && !formData.email) {
      setErrorMsg("Please provide at least a phone number or email address.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    const eventId = generateEventId();
    const attribution = getAttribution();

    // 1. Fire Browser Lead Event (Meta Pixel + Google Ads Conversion)
    trackEvent(
      "Lead",
      {
        content_name: "Deal Alerts VIP Subscription",
        currency: "INR",
        value: 50.0,
        deal_preference: formData.preference,
      },
      eventId,
      {
        email: formData.email,
        phone: formData.phone,
        name: formData.name,
      }
    );

    // 2. Submit Lead to Backend with Attribution
    try {
      const payload = {
        name: formData.name,
        phone: formData.phone,
        email: formData.email,
        preference: formData.preference,
        eventId,
        ...attribution,
        submittedAt: new Date().toISOString(),
      };

      const res = await fetch(`${API_BASE_URL}/api/lead`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        console.warn("Backend lead store responded non-200");
      }
    } catch (err) {
      console.warn("Network notice on lead dispatch:", err);
    } finally {
      setIsSubmitting(false);
      setIsSubmitted(true);
    }
  };

  return (
    <div className="min-h-screen bg-surface-inverse text-ink-inverse font-sans">
      {/* Stripped-Down Minimal Header (No distraction links or exit paths) */}
      <header className="w-full py-4 px-4 sm:px-8 border-b border-border-inverse bg-surface-inverse sticky top-0 z-header">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-brand flex items-center justify-center font-extrabold text-on-action text-body-lg">
              Y
            </div>
            <span className="text-h3 font-extrabold tracking-tight text-ink-inverse">
              Yearnit<span className="text-brand">.</span>
            </span>
          </div>

          <div className="flex items-center gap-2 text-caption text-ink-inverse-muted bg-surface-inverse-raised border border-border-inverse px-3 py-1.5 rounded-full font-medium">
            <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
            <span>2,410+ live price drops today</span>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-10 pb-16 px-4 sm:px-6 lg:px-8 overflow-hidden bg-surface-inverse">
        <div className="absolute -top-24 -right-24 w-[420px] h-[420px] bg-brand/15 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-5xl mx-auto text-center relative z-10 space-y-6">
          {/* Trust Badge Pill */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-inverse-raised border border-border-inverse text-ink-inverse-muted yn-overline font-bold">
            <BoltIcon className="w-4 h-4 text-brand" />
            <span>Exclusive flash price drops · India</span>
          </div>

          {/* Ad Promise Headline */}
          <h1 className="yn-display font-extrabold tracking-tight text-ink-inverse">
            Never overpay again.{" "}
            <span className="text-brand-soft">
              Save up to 70%
            </span>{" "}
            on top verified deals.
          </h1>

          {/* Subheadline */}
          <p className="text-body sm:text-body-lg text-ink-inverse-muted max-w-2xl mx-auto leading-relaxed">
            Join over <strong className="text-ink-inverse">15,000+ smart shoppers</strong> receiving daily handpicked price cuts, coupon drops, and lightning deals delivered to WhatsApp and email.
          </p>

          {/* Quick Stats / Social Proof Strip */}
          <div className="flex flex-wrap items-center justify-center gap-6 pt-2 text-caption text-ink-inverse-muted">
            <div className="flex items-center gap-1.5">
              <div className="flex text-star">
                {[...Array(5)].map((_, i) => (
                  <StarIcon key={i} className="w-4 h-4" />
                ))}
              </div>
              <span className="font-semibold text-ink-inverse">4.9 rating</span>
            </div>
            <span>·</span>
            <span>100% free forever</span>
            <span>·</span>
            <span>Zero spam guarantee</span>
          </div>

          {/* Lead Capture Form (Above the Fold) */}
          <div id="lead-form-section" className="max-w-lg mx-auto pt-6">
            <div className="bg-surface-inverse-raised rounded-2xl p-6 sm:p-8 border border-border-inverse shadow-xl text-left relative">
              <div className="absolute -top-3 right-6 bg-success text-ink-inverse yn-overline font-bold px-3 py-1 rounded-full shadow-xs">
                Limited free access
              </div>

              {isSubmitted ? (
                <div className="py-8 text-center space-y-4 animate-fade-in">
                  <div className="w-16 h-16 rounded-2xl bg-success-bg text-success flex items-center justify-center mx-auto">
                    <CheckCircleIcon className="w-10 h-10" />
                  </div>
                  <h3 className="text-h2 font-bold text-ink-inverse">
                    You&apos;re on the VIP deal list
                  </h3>
                  <p className="text-caption text-ink-inverse-muted max-w-xs mx-auto leading-relaxed">
                    Welcome! We have registered your details. You will receive today&apos;s steepest verified price cuts directly on your preferred channel.
                  </p>
                  <div className="pt-2">
                    <a
                      href="https://whatsapp.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackEvent("Contact", { method: "whatsapp_community_click" })}
                      className="yn-btn yn-btn--action w-full"
                    >
                      <span>Join WhatsApp VIP deals channel</span>
                      <ArrowRightIcon className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="text-center pb-2">
                    <h3 className="text-h3 font-bold text-ink-inverse">
                      Get instant price drop alerts
                    </h3>
                    <p className="text-caption text-ink-inverse-muted mt-1">
                      Fill out 3 quick fields to start tracking today.
                    </p>
                  </div>

                  {errorMsg && (
                    <div className="p-3 rounded-lg bg-danger-bg border border-danger/40 text-danger text-caption">
                      {errorMsg}
                    </div>
                  )}

                  <div>
                    <label className="block text-caption font-semibold text-ink-inverse-muted mb-1">
                      Full name
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Rahul Sharma"
                      className="w-full px-4 min-h-[44px] bg-surface-inverse border border-border-inverse rounded-lg text-ink-inverse placeholder:text-ink-inverse-muted text-body transition"
                    />
                  </div>

                  <div>
                    <label className="block text-caption font-semibold text-ink-inverse-muted mb-1">
                      WhatsApp / phone number
                    </label>
                    <input
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="e.g. +91 98765 43210"
                      className="w-full px-4 min-h-[44px] bg-surface-inverse border border-border-inverse rounded-lg text-ink-inverse placeholder:text-ink-inverse-muted text-body transition"
                    />
                  </div>

                  <div>
                    <label className="block text-caption font-semibold text-ink-inverse-muted mb-1">
                      Email address (optional)
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="you@gmail.com"
                      className="w-full px-4 min-h-[44px] bg-surface-inverse border border-border-inverse rounded-lg text-ink-inverse placeholder:text-ink-inverse-muted text-body transition"
                    />
                  </div>

                  <div>
                    <label htmlFor="deal-preference" className="block text-caption font-semibold text-ink-inverse-muted mb-1">
                      Primary deals of interest
                    </label>
                    <select
                      id="deal-preference"
                      name="preference"
                      aria-label="Primary Deals of Interest"
                      value={formData.preference}
                      onChange={(e) => setFormData({ ...formData, preference: e.target.value })}
                      className="w-full px-4 min-h-[44px] bg-surface-inverse border border-border-inverse rounded-lg text-ink-inverse text-body transition"
                    >
                      <option value="All Deals">All trending price cuts</option>
                      <option value="Electronics & Mobile">Mobiles, audio &amp; tech</option>
                      <option value="Smart Wearables">Smartwatches &amp; accessories</option>
                      <option value="Home & Kitchen">Home appliances &amp; lifestyle</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="yn-btn yn-btn--action shadow-action w-full"
                  >
                    {isSubmitting ? (
                      <span>Activating free alerts...</span>
                    ) : (
                      <>
                        <span>Get free VIP deal alerts</span>
                        <ArrowRightIcon className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  <div className="flex items-center justify-center gap-2 text-caption text-ink-inverse-muted pt-1">
                    <LockClosedIcon className="w-4 h-4 text-success" />
                    <span>Your privacy is protected. No spam. One-click unsubscribe.</span>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 4 Core Benefit Points */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 border-t border-border-inverse bg-surface-inverse-raised">
        <div className="max-w-5xl mx-auto space-y-12">
          <div className="text-center space-y-2">
            <h2 className="text-h1 font-bold text-ink-inverse">
              Why 15,000+ shoppers rely on Yearnit
            </h2>
            <p className="text-body text-ink-inverse-muted max-w-lg mx-auto">
              Our automated crawlers track thousands of live listings 24/7 to catch legitimate price drops before they sell out.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-6 rounded-xl bg-surface-inverse border border-border-inverse space-y-3">
              <div className="w-12 h-12 rounded-xl bg-brand/15 text-brand flex items-center justify-center">
                <BoltIcon className="w-6 h-6" />
              </div>
              <h3 className="text-h3 font-bold text-ink-inverse">Instant flash alerts</h3>
              <p className="text-caption text-ink-inverse-muted leading-relaxed">
                Receive notifications within seconds of a price drop or coupon going live.
              </p>
            </div>

            <div className="p-6 rounded-xl bg-surface-inverse border border-border-inverse space-y-3">
              <div className="w-12 h-12 rounded-xl bg-info/15 text-info flex items-center justify-center">
                <ShieldCheckIcon className="w-6 h-6" />
              </div>
              <h3 className="text-h3 font-bold text-ink-inverse">100% verified drops</h3>
              <p className="text-caption text-ink-inverse-muted leading-relaxed">
                Zero fake discounts or inflated MRPs. Every price is checked against 365-day history.
              </p>
            </div>

            <div className="p-6 rounded-xl bg-surface-inverse border border-border-inverse space-y-3">
              <div className="w-12 h-12 rounded-xl bg-success/15 text-success flex items-center justify-center">
                <TruckIcon className="w-6 h-6" />
              </div>
              <h3 className="text-h3 font-bold text-ink-inverse">Trusted sellers</h3>
              <p className="text-caption text-ink-inverse-muted leading-relaxed">
                All curated items ship through authorized retail sellers with standard buyer protection.
              </p>
            </div>

            <div className="p-6 rounded-xl bg-surface-inverse border border-border-inverse space-y-3">
              <div className="w-12 h-12 rounded-xl bg-warning/15 text-warning flex items-center justify-center">
                <BellAlertIcon className="w-6 h-6" />
              </div>
              <h3 className="text-h3 font-bold text-ink-inverse">Zero spam promise</h3>
              <p className="text-caption text-ink-inverse-muted leading-relaxed">
                We only send high-signal alerts. Unsubscribe or pause notifications anytime with one tap.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Social Proof & Testimonials */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 border-t border-border-inverse">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-h1 font-bold text-ink-inverse">
              Real savings by real shoppers
            </h2>
            <p className="text-body text-ink-inverse-muted">
              Trusted across India for unbiased e-commerce price intelligence.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-xl bg-surface-inverse-raised border border-border-inverse space-y-3">
              <div className="flex text-star">
                {[...Array(5)].map((_, i) => (
                  <StarIcon key={i} className="w-4 h-4" />
                ))}
              </div>
              <p className="text-caption text-ink-inverse-muted leading-relaxed">
                &ldquo;Saved ₹4,200 on Sony wireless headphones thanks to their morning WhatsApp alert. Snapped it up within 10 minutes before the price went back up.&rdquo;
              </p>
              <div className="text-caption font-bold text-ink-inverse pt-2 border-t border-border-inverse">
                — Vikram S., Bangalore
              </div>
            </div>

            <div className="p-6 rounded-xl bg-surface-inverse-raised border border-border-inverse space-y-3">
              <div className="flex text-star">
                {[...Array(5)].map((_, i) => (
                  <StarIcon key={i} className="w-4 h-4" />
                ))}
              </div>
              <p className="text-caption text-ink-inverse-muted leading-relaxed">
                &ldquo;No fake discount codes or outdated links. The price tracker caught a genuine 60% drop on kitchen appliances. Highly recommended.&rdquo;
              </p>
              <div className="text-caption font-bold text-ink-inverse pt-2 border-t border-border-inverse">
                — Ananya M., Mumbai
              </div>
            </div>

            <div className="p-6 rounded-xl bg-surface-inverse-raised border border-border-inverse space-y-3">
              <div className="flex text-star">
                {[...Array(5)].map((_, i) => (
                  <StarIcon key={i} className="w-4 h-4" />
                ))}
              </div>
              <p className="text-caption text-ink-inverse-muted leading-relaxed">
                &ldquo;Their alerts on festival price drops helped me buy an iPhone and a smart speaker near their 365-day low. Alerts are fast and 100% free.&rdquo;
              </p>
              <div className="text-caption font-bold text-ink-inverse pt-2 border-t border-border-inverse">
                — Karthik R., Chennai
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Secondary CTA Below the Fold */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 border-t border-border-inverse bg-surface-inverse-raised">
        <div className="max-w-3xl mx-auto text-center space-y-5">
          <h2 className="text-h1 font-extrabold text-ink-inverse">
            Ready to catch today&apos;s verified drops?
          </h2>
          <p className="text-body text-ink-inverse-muted max-w-xl mx-auto">
            Get started right now. Zero fees, instant setup, and verified deals delivered directly to you.
          </p>
          <div className="pt-2">
            <button
              onClick={scrollToForm}
              className="yn-btn yn-btn--action inline-flex items-center gap-2"
            >
              <span>Get free VIP deal alerts</span>
              <ArrowRightIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Compliance Footer */}
      <footer className="border-t border-border-inverse bg-surface-inverse py-10 px-4 sm:px-8 text-caption text-ink-inverse-muted font-sans">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="font-bold text-ink-inverse text-body">Yearnit</span>
              <span>·</span>
              <span>Independent consumer guidance</span>
            </div>

            {/* Mandatory Compliance Links */}
            <div className="flex flex-wrap items-center gap-3 text-caption">
              <a href="/privacy-policy" className="hover:text-ink-inverse transition underline">
                Privacy Policy
              </a>
              <span>·</span>
              <a href="/terms" className="hover:text-ink-inverse transition underline">
                Terms
              </a>
              <span>·</span>
              <a href="/about" className="hover:text-ink-inverse transition underline">
                About
              </a>
              <span>·</span>
              <a href="/affiliate-disclosure" className="hover:text-ink-inverse transition underline">
                Affiliate Disclosure
              </a>
              <span>·</span>
              <a href="/contact" className="hover:text-ink-inverse transition underline">
                Contact
              </a>
            </div>
          </div>

          <div className="pt-4 border-t border-border-inverse text-caption text-ink-inverse-muted leading-relaxed text-center sm:text-left space-y-2">
            <p className="font-semibold text-ink-inverse">
              As an Amazon Associate I earn from qualifying purchases.
            </p>
            <p>
              <strong className="text-ink-inverse">Non-Affiliation Notice:</strong> Yearnit is an independent review platform. Yearnit is not affiliated with, endorsed by, or sponsored by Amazon.com, Inc. or Amazon Seller Services Pvt. Ltd.
            </p>
            <p>
              Product prices and availability are accurate as of the date/time indicated and are subject to change. Any price and availability information displayed on Amazon at the time of purchase will apply to the purchase of this product. Yearnit is strictly not directed at children under 13 years of age.
            </p>
            <p>
              © {new Date().getFullYear()} Yearnit (yearnit.in). All rights reserved. Registered in India.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
