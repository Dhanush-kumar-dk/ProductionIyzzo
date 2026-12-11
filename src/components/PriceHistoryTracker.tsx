import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { createPortal } from "react-dom";
import { DEFAULT_PRICE_AS_OF } from "../data/products";
import type { Product } from "../data/products";
import { buildAffiliateUrl } from "../utils/affiliate";
import { calculateProductPricing } from "../utils/pricing";
import { metaEvents, parsePriceValue } from "../utils/tracking";
import {
  fetchPriceHistory,
  computeWindow,
  buyingAdvice,
  createPriceAlert,
  cancelPriceAlert,
  formatINR,
  formatDate,
  formatDateTime,
  TIMEFRAME_DAYS,
} from "../utils/exactPriceHistory";
import type { PricePoint, Timeframe } from "../utils/exactPriceHistory";
import PriceHistoryChart from "./PriceHistoryChart";
import {
  ArrowTrendingDownIcon,
  ArrowTrendingUpIcon,
  BellAlertIcon,
  CheckCircleIcon,
  XMarkIcon,
  ChartBarIcon,
  ArrowTopRightOnSquareIcon,
  ArrowPathIcon,
  LightBulbIcon,
} from "@heroicons/react/24/outline";

interface PriceHistoryTrackerProps {
  product: Product;
  openAlertTrigger?: number;
}

interface SavedAlert {
  alertId: string;
  targetPrice: number;
  contactHint: string;
  createdAt: string;
}

const TIMEFRAMES: { id: Timeframe; label: string }[] = [
  { id: "1M", label: "1M" },
  { id: "3M", label: "3M" },
  { id: "6M", label: "6M" },
  { id: "1Y", label: "1Y" },
  { id: "ALL", label: "All" },
];

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const MOBILE_RE = /^(91)?[6-9]\d{9}$/;

function validateContact(raw: string): string | null {
  const v = raw.trim().toLowerCase();
  if (EMAIL_RE.test(v)) return null;
  if (MOBILE_RE.test(v.replace(/\D/g, ""))) return null;
  return "Enter a valid email or 10-digit Indian mobile number.";
}

function maskContact(raw: string): string {
  const v = raw.trim();
  if (v.includes("@")) {
    const [user, domain] = v.split("@");
    return `${user.slice(0, 2)}***@${domain}`;
  }
  const digits = v.replace(/\D/g, "");
  return `******${digits.slice(-4)}`;
}

const alertKey = (productId: string) => `yearnit_alert_${productId}`;

function readSavedAlert(productId: string): SavedAlert | null {
  try {
    const raw = localStorage.getItem(alertKey(productId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.alertId ? (parsed as SavedAlert) : null;
  } catch {
    return null;
  }
}

export default function PriceHistoryTracker({ product, openAlertTrigger = 0 }: PriceHistoryTrackerProps) {
  const [history, setHistory] = useState<PricePoint[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [timeframe, setTimeframe] = useState<Timeframe>("3M");
  const [activeAlert, setActiveAlert] = useState<SavedAlert | null>(() => readSavedAlert(product.id));
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const pricing = useMemo(() => calculateProductPricing(product.price, product.mrp), [product.price, product.mrp]);
  const affiliateUrl = useMemo(() => buildAffiliateUrl(product.url), [product.url]);
  const priceAsOf = product.priceTimestamp || DEFAULT_PRICE_AS_OF;

  useEffect(() => {
    const controller = new AbortController();
    setHistory(null);
    setLoadError(null);
    fetchPriceHistory(product.id, controller.signal)
      .then((pts) => {
        if (controller.signal.aborted) return;
        setHistory(pts);
        if (pts.length && Date.now() - pts[0].t < (TIMEFRAME_DAYS["3M"] as number) * 86_400_000) setTimeframe("ALL");
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.warn("Price history load failed:", err);
        setLoadError("Could not load the price history.");
      });
    return () => controller.abort();
  }, [product.id, reloadKey]);

  useEffect(() => setActiveAlert(readSavedAlert(product.id)), [product.id]);

  useEffect(() => {
    if (openAlertTrigger > 0) setShowAlertModal(true);
  }, [openAlertTrigger]);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 5000);
  }, []);

  const stats = useMemo(() => (history ? computeWindow(history, timeframe) : null), [history, timeframe]);
  const advice = stats ? buyingAdvice(stats) : null;

  const changeLog = useMemo(() => {
    if (!history) return [];
    return history
      .map((p, i) => ({ ...p, prev: i > 0 ? history[i - 1].price : null }))
      .reverse();
  }, [history]);

  if (pricing.currentPrice === null) return null;

  const handleRemoveAlert = async () => {
    if (!activeAlert) return;
    try {
      await cancelPriceAlert(activeAlert.alertId);
    } catch (err) {
      console.warn("Cancel alert failed:", err);
    }
    try {
      localStorage.removeItem(alertKey(product.id));
    } catch {
      /* storage unavailable */
    }
    setActiveAlert(null);
    showToast("Price-drop alert removed.");
  };

  const handleCheckPrice = () => {
    try {
      metaEvents.initiateCheckout({
        content_ids: [product.id],
        content_name: product.name,
        content_category: product.category || "Everyday Essentials",
        content_type: "product",
        num_items: 1,
        value: parsePriceValue(product.price),
        currency: "INR",
      });
    } catch (err) {
      console.warn("Tracking failed:", err);
    }
  };

  return (
    <section
      id="price-history"
      aria-labelledby="price-history-title"
      className="yn-card p-4 sm:p-7 mb-8 md:mb-10 font-sans text-ink scroll-mt-24"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-5 mb-6 border-b border-border gap-4">
        <div>
          <h2 id="price-history-title" className="text-h2 text-ink">
            Price history &amp; buying window
          </h2>
          <p className="text-caption text-ink-muted mt-1 max-w-2xl">
            Every price change we recorded on Amazon.in
            {stats ? `, tracked since ${formatDate(stats.trackingSince)}` : ""}. Price as of {priceAsOf}.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap self-start md:self-auto">
          {activeAlert ? (
            <div className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 bg-success-bg text-success border border-success/25 rounded-lg text-caption font-semibold">
              <BellAlertIcon className="w-4 h-4 flex-shrink-0" />
              <span className="yn-numeral">
                Alert at {formatINR(activeAlert.targetPrice)} · {activeAlert.contactHint}
              </span>
              <button type="button" onClick={handleRemoveAlert} className="text-ink-muted hover:text-danger font-semibold ml-1 underline transition">
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowAlertModal(true)}
              className="yn-btn yn-btn--action"
            >
              <BellAlertIcon className="w-4 h-4 flex-shrink-0" />
              <span>Set price alert</span>
            </button>
          )}

          <a
            href={affiliateUrl}
            target="_blank"
            rel="sponsored nofollow noopener"
            onClick={handleCheckPrice}
            className="yn-btn yn-btn--retail"
          >
            <span>Check price on Amazon</span>
            <ArrowTopRightOnSquareIcon className="w-4 h-4 flex-shrink-0" />
          </a>
        </div>
      </div>

      {toast && (
        <div role="status" className="mb-6 p-3.5 rounded-xl bg-success-bg border border-success/25 text-success text-caption font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <CheckCircleIcon className="w-5 h-5 flex-shrink-0" />
            <span>{toast}</span>
          </div>
          <button type="button" onClick={() => setToast(null)} aria-label="Dismiss" className="p-1 rounded-md text-success hover:bg-success/10 transition">
            <XMarkIcon className="w-4 h-4" />
          </button>
        </div>
      )}

      {loadError ? (
        <div className="rounded-xl border border-danger/25 bg-danger-bg p-5 text-center text-caption text-danger">
          <p className="font-semibold mb-3">{loadError}</p>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="yn-btn yn-btn--sm bg-surface border border-border-control text-ink hover:bg-surface-sunken"
          >
            <ArrowPathIcon className="w-4 h-4" /> Try again
          </button>
        </div>
      ) : !history ? (
        <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading price history">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="h-28 rounded-xl bg-surface-sunken" />
            ))}
          </div>
          <div className="h-72 rounded-xl bg-surface-sunken" />
        </div>
      ) : !stats ? (
        <div className="rounded-xl border border-border bg-surface-sunken p-6 text-center text-caption text-ink-muted">
          <p className="font-semibold text-ink text-body mb-1">Price tracking has just started for this product.</p>
          <p>
            Price as of {priceAsOf}: <strong className="text-ink yn-numeral">{pricing.formattedPrice}</strong>. The chart appears as soon as the first price change is recorded — set an alert to hear about drops.
          </p>
        </div>
      ) : (
        <>
          {/* Metric cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
            <Metric label="Current price" value={pricing.formattedPrice ?? formatINR(stats.current)} tone="slate">
              {pricing.discountPercent && pricing.formattedMrp ? (
                <>
                  <span className="inline-flex items-center px-2 py-0.5 bg-success-bg text-success rounded-sm text-caption font-semibold yn-numeral">
                    ↓ {pricing.discountPercent}% off
                  </span>
                  <span className="text-caption text-ink-subtle line-through yn-numeral">{pricing.formattedMrp}</span>
                </>
              ) : (
                <span className="text-caption text-ink-subtle">Price as of {priceAsOf}</span>
              )}
            </Metric>

            <Metric label="Lowest recorded" value={formatINR(stats.lowest)} tone="emerald" icon={<ArrowTrendingDownIcon className="w-4 h-4 text-success" />}>
              <span className="text-caption text-success font-medium">{formatDate(stats.lowestAt)}</span>
            </Metric>

            <Metric label="Average (time-weighted)" value={formatINR(stats.average)} tone="blue" icon={<ChartBarIcon className="w-4 h-4 text-info" />}>
              {Math.abs(stats.current - stats.average) < 0.5 ? (
                <span className="text-caption text-ink-muted font-semibold">At average</span>
              ) : stats.current < stats.average ? (
                <span className="text-caption text-success font-semibold yn-numeral">↓ {formatINR(stats.average - stats.current)} below avg</span>
              ) : (
                <span className="text-caption text-warning font-semibold yn-numeral">↑ {formatINR(stats.current - stats.average)} above avg</span>
              )}
            </Metric>

            <Metric label="Highest recorded" value={formatINR(stats.highest)} tone="amber" icon={<ArrowTrendingUpIcon className="w-4 h-4 text-warning" />}>
              <span className="text-caption text-warning font-medium">{formatDate(stats.highestAt)}</span>
            </Metric>
          </div>

          {/* Chart */}
          <div className="bg-surface rounded-xl p-4 sm:p-6 border border-border shadow-xs mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-border">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-brand" />
                  <span className="yn-overline text-ink">Price trend</span>
                </div>
                <p className="text-caption text-ink-muted mt-1 yn-numeral">
                  {formatDate(stats.start)} – {formatDate(stats.end)} · {stats.changeCount} price{" "}
                  {stats.changeCount === 1 ? "change" : "changes"}
                  {stats.changeInWindow !== 0 &&
                    ` · ${stats.changeInWindow < 0 ? "↓" : "↑"} ${formatINR(Math.abs(stats.changeInWindow))} in this period`}
                </p>
              </div>

              <div role="radiogroup" aria-label="Time range" className="inline-flex items-center p-1 bg-surface-sunken rounded-lg border border-border-control text-caption font-semibold self-start sm:self-auto">
                {TIMEFRAMES.map((tf) => (
                  <button
                    key={tf.id}
                    type="button"
                    role="radio"
                    aria-checked={timeframe === tf.id}
                    onClick={() => setTimeframe(tf.id)}
                    className={`min-h-[36px] px-3 py-1 rounded-md transition ${
                      timeframe === tf.id
                        ? "bg-action text-on-action font-bold shadow-xs"
                        : "text-ink-muted hover:text-ink hover:bg-surface"
                    }`}
                  >
                    {tf.label}
                  </button>
                ))}
              </div>
            </div>

            <PriceHistoryChart
              points={stats.points}
              start={stats.start}
              end={stats.end}
              lowest={stats.lowest}
              highest={stats.highest}
              carriedFrom={stats.carriedFrom}
              height={280}
            />

            <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-3 text-caption text-ink-muted">
              <LegendSwatch className="border-brand" label="Recorded price (holds until the next change)" />
              <LegendSwatch className="border-dashed border-success" label="Lowest" />
              <LegendSwatch className="border-dashed border-warning" label="Highest" />
            </div>
          </div>

          {/* Advice + exact change log */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {advice && (
              <div
                className={`rounded-xl p-4 sm:p-5 border space-y-2 ${
                  advice.tone === "good"
                    ? "bg-success-bg border-success/25"
                    : advice.tone === "wait"
                    ? "bg-warning-bg border-warning/25"
                    : "bg-surface-sunken border-border"
                }`}
              >
                <h3 className="yn-overline text-ink flex items-center gap-2">
                  <LightBulbIcon className="w-4 h-4 text-action" />
                  <span>Buying window</span>
                </h3>
                <p className="text-body text-ink">{advice.text}</p>
                <p className="text-caption text-ink-muted">Based only on prices we recorded. Prices on Amazon.in can change at any time.</p>
              </div>
            )}

            <details className="bg-surface-sunken rounded-xl p-4 sm:p-5 border border-border group">
              <summary className="yn-overline text-ink cursor-pointer list-none flex items-center justify-between min-h-[36px]">
                <span>All recorded prices ({changeLog.length})</span>
                <span className="text-link normal-case font-semibold text-caption group-open:hidden">Show</span>
                <span className="text-link normal-case font-semibold text-caption hidden group-open:inline">Hide</span>
              </summary>
              <div className="mt-3 max-h-64 overflow-y-auto">
                <table className="w-full text-caption">
                  <thead className="yn-overline text-ink-muted text-left">
                    <tr>
                      <th className="py-1.5 font-semibold">Date &amp; time</th>
                      <th className="py-1.5 font-semibold text-right">Price</th>
                      <th className="py-1.5 font-semibold text-right">Change</th>
                    </tr>
                  </thead>
                  <tbody>
                    {changeLog.map((row) => {
                      const diff = row.prev === null ? null : row.price - row.prev;
                      return (
                        <tr key={row.t} className="border-t border-border">
                          <td className="py-2 text-ink-muted">{formatDateTime(row.t)}</td>
                          <td className="py-2 text-right font-bold text-ink yn-numeral">{formatINR(row.price)}</td>
                          <td className={`py-2 text-right font-semibold yn-numeral ${diff === null ? "text-ink-subtle" : diff < 0 ? "text-success" : "text-warning"}`}>
                            {diff === null
                              ? "First recorded"
                              : `${diff < 0 ? "↓" : "↑"} ${formatINR(Math.abs(diff))} (${((Math.abs(diff) / (row.prev as number)) * 100).toFixed(1)}%)`}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </details>
          </div>
        </>
      )}

      {showAlertModal && (
        <AlertModal
          productId={product.id}
          productName={product.name}
          currentPrice={pricing.currentPrice}
          lowest={stats?.lowest ?? null}
          onClose={() => setShowAlertModal(false)}
          onSaved={(alert) => {
            setActiveAlert(alert);
            setShowAlertModal(false);
            showToast(`Alert saved — we'll notify you when it drops to ${formatINR(alert.targetPrice)} or below.`);
          }}
        />
      )}
    </section>
  );
}

/* ───────────────────────── Alert modal ───────────────────────── */

function AlertModal({
  productId,
  productName,
  currentPrice,
  lowest,
  onClose,
  onSaved,
}: {
  productId: string;
  productName: string;
  currentPrice: number;
  lowest: number | null;
  onClose: () => void;
  onSaved: (a: SavedAlert) => void;
}) {
  const defaultTarget = Math.round(lowest !== null && lowest < currentPrice ? lowest : currentPrice * 0.95);
  const [target, setTarget] = useState(String(defaultTarget));
  const [contact, setContact] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !saving && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose, saving]);

  const quick = [
    ...(lowest !== null && lowest < currentPrice ? [{ label: "Lowest", value: Math.round(lowest) }] : []),
    { label: "↓ 5%", value: Math.round(currentPrice * 0.95) },
    { label: "↓ 10%", value: Math.round(currentPrice * 0.9) },
  ];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const targetNum = Number(target.replace(/[^0-9.]/g, ""));
    if (!targetNum || targetNum <= 0) return setError("Enter a target price.");
    if (targetNum >= currentPrice) return setError(`Target must be below the current price (${formatINR(currentPrice)}).`);
    const contactError = validateContact(contact);
    if (contactError) return setError(contactError);
    if (!consent) return setError("Please agree to be contacted about this price drop.");

    setError(null);
    setSaving(true);
    try {
      const alertId = await createPriceAlert(productId, Math.round(targetNum), contact.trim());
      const saved: SavedAlert = {
        alertId,
        targetPrice: Math.round(targetNum),
        contactHint: maskContact(contact),
        createdAt: new Date().toISOString(),
      };
      try {
        localStorage.setItem(alertKey(productId), JSON.stringify(saved));
      } catch {
        /* still saved on the server */
      }
      onSaved(saved);
    } catch (err) {
      setError((err as Error).message || "Could not save the alert. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-modal flex items-center justify-center p-4 bg-overlay backdrop-blur-sm font-sans" onClick={() => !saving && onClose()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="price-alert-title"
        className="relative w-full max-w-md bg-surface rounded-xl p-6 shadow-xl border border-border text-ink"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between pb-3.5 border-b border-border mb-4">
          <h2 id="price-alert-title" className="flex items-center gap-2.5 text-ink font-bold text-h3">
            <span className="w-9 h-9 rounded-lg bg-brand-tint text-action flex items-center justify-center">
              <BellAlertIcon className="w-5 h-5" />
            </span>
            Set price alert
          </h2>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close" className="p-1.5 rounded-full text-ink-muted hover:text-ink hover:bg-surface-sunken transition">
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <p className="text-caption text-ink-muted mb-4 leading-relaxed">
          We&apos;ll message you once when <strong className="text-ink">{productName}</strong> drops to your target price or below on Amazon.in. Current
          price: <strong className="text-ink yn-numeral">{formatINR(currentPrice)}</strong>.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="alert-target" className="text-label text-ink block mb-1">
              Target price (₹)
            </label>
            <input
              id="alert-target"
              type="text"
              inputMode="numeric"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 border border-border-control bg-surface rounded-lg text-body font-bold text-ink outline-none yn-numeral"
            />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-caption text-ink-subtle font-semibold mr-1">Quick select:</span>
            {quick.map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => setTarget(String(q.value))}
                className="yn-btn yn-btn--sm bg-surface-sunken text-ink border border-border hover:bg-border/50 yn-numeral"
              >
                {q.label} ({formatINR(q.value)})
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="alert-contact" className="text-label text-ink block mb-1">
              WhatsApp number or email
            </label>
            <input
              id="alert-contact"
              type="text"
              autoComplete="email"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="98765 43210 or name@example.com"
              className="w-full min-h-[44px] px-3.5 py-2.5 border border-border-control bg-surface rounded-lg text-body text-ink placeholder-ink-subtle outline-none"
            />
          </div>

          <label className="flex items-start gap-2.5 text-caption text-ink-muted leading-snug">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 accent-action border-border-control" />
            <span>
              I agree that Yearnit may contact me on this number/email about this price drop. My details are used only for
              this alert and can be removed by cancelling it.
            </span>
          </label>

          {error && (
            <p role="alert" className="text-caption text-danger bg-danger-bg border border-danger/25 rounded-lg px-3 py-2 font-medium">
              {error}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button type="button" onClick={onClose} disabled={saving} className="yn-btn bg-surface-sunken hover:bg-border/50 text-ink border border-border-control">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="yn-btn yn-btn--action"
            >
              {saving && <ArrowPathIcon className="w-4 h-4 animate-spin" />}
              {saving ? "Saving…" : "Save price alert"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

/* ───────────────────────── Small pieces ───────────────────────── */

const METRIC_TONES = {
  slate: { border: "border-border", label: "text-ink-subtle", value: "text-ink" },
  emerald: { border: "border-success/25", label: "text-success", value: "text-success" },
  blue: { border: "border-info/25", label: "text-info", value: "text-ink" },
  amber: { border: "border-warning/25", label: "text-warning", value: "text-ink" },
} as const;

function Metric({
  label,
  value,
  tone,
  icon,
  children,
}: {
  label: string;
  value: string;
  tone: keyof typeof METRIC_TONES;
  icon?: ReactNode;
  children?: ReactNode;
}) {
  const t = METRIC_TONES[tone];
  return (
    <div className={`bg-surface rounded-xl p-4 sm:p-5 border shadow-xs ${t.border}`}>
      <div className="flex items-center justify-between mb-2 gap-1">
        <span className={`yn-overline ${t.label}`}>{label}</span>
        {icon}
      </div>
      <div className={`text-stat tracking-tight yn-numeral ${t.value}`}>{value}</div>
      <div className="mt-1.5 flex items-center gap-1.5 flex-wrap min-h-[20px]">{children}</div>
    </div>
  );
}

function LegendSwatch({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`inline-block w-4 border-t-2 ${className}`} />
      {label}
    </span>
  );
}
