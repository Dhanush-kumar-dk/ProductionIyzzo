import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeftIcon,
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon,
  CheckCircleIcon,
  PhotoIcon,
} from "@heroicons/react/24/outline";
import { trackEvent } from "../utils/tracking";
import { uploadScreenshotToR2 } from "../utils/r2Storage";

export default function ContactPage() {
  const navigate = useNavigate();
  const [submitted, setSubmitted] = useState(false);
  const [isUploadingScreenshot, setIsUploadingScreenshot] = useState(false);
  const [screenshotKey, setScreenshotKey] = useState<string | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
  const [formData, setFormData] = useState({ name: "", email: "", phone: "", message: "" });

  const handleScreenshotChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please upload a valid image (PNG, JPG, WebP).");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      alert("Screenshot must be under 10MB.");
      return;
    }

    // Set preview
    const reader = new FileReader();
    reader.onload = () => setScreenshotPreview(reader.result as string);
    reader.readAsDataURL(file);

    setIsUploadingScreenshot(true);
    try {
      const res = await uploadScreenshotToR2(file, {
        category: "support",
        userId: formData.email || "support_guest",
        filename: file.name,
      });
      setScreenshotKey(res.key);
    } catch (err: any) {
      console.warn("R2 upload notice:", err);
    } finally {
      setIsUploadingScreenshot(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    trackEvent("Contact", { method: "contact_form", subject: "general_inquiry" }, undefined, {
      email: formData.email,
      phone: formData.phone,
      name: formData.name,
      screenshot_key: screenshotKey || undefined,
    });
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-surface-page text-ink font-sans flex flex-col">
      <header className="bg-surface-inverse text-ink-inverse py-4 px-3 sm:px-6 lg:px-12 border-b border-border-inverse sticky top-0 z-header">
        <div className="yn-container flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex items-center gap-1.5 min-h-[36px] text-caption text-ink-inverse-muted hover:text-ink-inverse transition font-semibold"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            <span>Back to home</span>
          </button>
          <span className="text-label text-ink-inverse">Contact &amp; support</span>
        </div>
      </header>

      <main className="flex-1 yn-container px-3 sm:px-6 lg:px-12 py-10 w-full">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8 yn-card p-6 sm:p-10">
          <div className="md:col-span-2 space-y-6">
            <div>
              <h1 className="yn-h1 text-ink mb-2">Get in touch</h1>
              <p className="text-body text-ink-muted">
                Have questions about a product review, price alert, or editorial policy? Our team is here to assist.
              </p>
            </div>

            <div className="space-y-4 text-body text-ink-muted">
              <div className="flex items-start gap-3">
                <EnvelopeIcon className="w-5 h-5 text-info flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold block text-ink">Email support</span>
                  <span>support@yearnit.in</span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <PhoneIcon className="w-5 h-5 text-success flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold block text-ink">Support hours</span>
                  <span>Monday – Saturday (9:00 AM – 7:00 PM IST)</span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPinIcon className="w-5 h-5 text-action flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold block text-ink">Location</span>
                  <span>Chennai, Tamil Nadu, India</span>
                </div>
              </div>
            </div>
          </div>

          <div className="md:col-span-3 border-t md:border-t-0 md:border-l border-border pt-6 md:pt-0 md:pl-8">
            {submitted ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-3">
                <CheckCircleIcon className="w-12 h-12 text-success" />
                <h3 className="text-h3 text-ink">Message received</h3>
                <p className="text-body text-ink-muted max-w-xs">
                  Thank you for reaching out. A support representative will review your message and reply within 24 hours.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-label text-ink mb-1">Full name</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Your name"
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-body text-ink placeholder-ink-subtle bg-surface rounded-lg border border-border-control outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-label text-ink mb-1">Email</label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="you@domain.com"
                      className="w-full min-h-[44px] px-3.5 py-2.5 text-body text-ink placeholder-ink-subtle bg-surface rounded-lg border border-border-control outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-label text-ink mb-1">Phone (optional)</label>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="w-full min-h-[44px] px-3.5 py-2.5 text-body text-ink placeholder-ink-subtle bg-surface rounded-lg border border-border-control outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-label text-ink mb-1">Message</label>
                  <textarea
                    rows={4}
                    required
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="How can we assist you today?"
                    className="w-full px-3.5 py-2.5 text-body text-ink placeholder-ink-subtle bg-surface rounded-lg border border-border-control outline-none"
                  />
                </div>

                <div>
                  <label className="block text-label text-ink mb-1">
                    Attach screenshot (optional)
                  </label>
                  <label className="border border-dashed border-border-control hover:border-brand bg-surface-sunken rounded-lg p-3 min-h-[44px] flex items-center justify-between cursor-pointer transition">
                    <div className="flex items-center gap-2">
                      <PhotoIcon className="w-4 h-4 text-ink-muted" />
                      <span className="text-caption text-ink-muted">
                        {screenshotKey ? "Screenshot attached" : "Attach screenshot (PNG, JPG)"}
                      </span>
                    </div>
                    {isUploadingScreenshot ? (
                      <span className="text-caption font-semibold text-link animate-pulse">
                        Uploading...
                      </span>
                    ) : screenshotKey ? (
                      <span className="text-caption font-semibold text-success">
                        ✓ Attached
                      </span>
                    ) : (
                      <span className="text-caption text-ink-subtle font-medium">Browse</span>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleScreenshotChange}
                      className="hidden"
                    />
                  </label>
                  {screenshotPreview && (
                    <div className="mt-2 relative rounded-md overflow-hidden border border-border max-w-[120px] max-h-[80px]">
                      <img src={screenshotPreview} alt="Attached screenshot" className="object-cover w-full h-full" />
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isUploadingScreenshot}
                  className="yn-btn yn-btn--action w-full"
                >
                  Send inquiry
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      <footer className="bg-surface-inverse border-t border-border-inverse py-6 text-center text-caption text-ink-inverse-muted">
        <p>© {new Date().getFullYear()} Yearnit (yearnit.in). All rights reserved.</p>
      </footer>
    </div>
  );
}
