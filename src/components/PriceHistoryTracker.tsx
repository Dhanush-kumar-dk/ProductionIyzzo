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
  catalogObservation,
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
} from "@heroicons/react/24/solid";

interface PriceHistoryTrackerProps {
  product: Product;
  openAlertTrigger?: number;
}

interface SavedAlert {
  alertId: string;
  targetPrice: number;
  contactHint: string; // masked, e.g. "na***@gmail.com" - never the full contact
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
    // Old local-only alerts (no alertId) were never sent anywhere - treat as not set.
    return parsed?.alertId ? (parsed as SavedAlert) : null;
  } catch {
    return null;
  }
}

/* ───────────────────────── Component ───────────────────────── */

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

  /* Load recorded history */
  useEffect(() => {
    const controller = new AbortController();
    setHistory(null);
    setLoadError(null);
    setTimeframe("3M");
    // price_history is keyed by the Supabase row id; curated products carry it as dbId.
    fetchPriceHistory([product.dbId, product.id], controller.signal)
      .then((recorded) => {
        if (controller.signal.aborted) return;
        const pts = recorded.length ? recorded : catalogObservation(pricing.currentPrice, pricing.mrp, priceAsOf);
        setHistory(pts);
        // Short history: show all of it instead of an almost-empty window.
        if (pts.length && Date.now() - pts[0].t < (TIMEFRAME_DAYS["3M"] as number) * 86_400_000) setTimeframe("ALL");
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.warn("Price history load failed:", err);
        setLoadError("Couldn't load the price history.");
      });
    return () => controller.abort();
  }, [product.id, product.dbId, pricing.currentPrice, pricing.mrp, priceAsOf, reloadKey]);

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
  // A lone catalog price check says nothing about whether the price moved since, so no advice from it.
  const catalogOnly = !!history && history.length === 1 && history[0].source === "catalog";
  const advice = stats && !catalogOnly ? buyingAdvice(stats) : null;

  // Newest first, with change vs. the previous recorded price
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
      className="bg-white rounded-3xl p-4 sm:p-7 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] border border-slate-200/80 mb-8 font-poppins text-slate-900 scroll-mt-24"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-5 mb-6 border-b border-slate-100 gap-4">
        <div>
          <h2 id="price-history-title" className="text-xl sm:text-2xl font-black text-slate-950 tracking-tight">
            Price History &amp; Buying Window
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Every price change we have recorded for this product on Amazon.in
            {stats ? `, tracked since ${formatDate(stats.trackingSince)}` : ""}. Current price as of {priceAsOf}.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap self-start md:self-auto">
          {activeAlert ? (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold shadow-2xs">
              <BellAlertIcon className="w-4 h-4 text-emerald-600" />
              <span>
                Alert at {formatINR(activeAlert.targetPrice)} · {activeAlert.contactHint}
              </span>
              <button type="button" onClick={handleRemoveAlert} className="text-slate-500 hover:text-rose-600 font-semibold ml-1 underline transition">
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowAlertModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-xs transition"
            >
              <BellAlertIcon className="w-4 h-4 text-[#FF8A00]" />
              <span>Set price-drop alert</span>
            </button>
          )}

          <a
            href={affiliateUrl}
            target="_blank"
            rel="sponsored nofollow noopener"
            onClick={handleCheckPrice}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#FFD814] hover:bg-[#F7CA00] active:bg-[#F2BC00] text-slate-950 font-bold text-xs rounded-xl shadow-xs border border-[#FCD200] transition no-underline"
          >
            <span>Check price on Amazon</span>
            <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {toast && (
        <div role="status" className="mb-6 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200/90 text-emerald-900 text-xs font-bold flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2.5">
            <CheckCircleIcon className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <span>{toast}</span>
          </div>
          <button type="button" onClick={() => setToast(null)} aria-label="Dismiss" className="p-1 rounded-lg text-emerald-700 hover:bg-emerald-100 transition">
            <XMarkIcon className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Loading / error / data */}
      {loadError ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-center text-xs text-rose-800">
          <p className="font-semibold mb-2">{loadError}</p>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-rose-200 font-bold hover:bg-rose-100"
          >
            <ArrowPathIcon className="w-3.5 h-3.5" /> Try again
          </button>
        </div>
      ) : !history ? (
        <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading price history">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="h-28 rounded-2xl bg-slate-100" />
            ))}
          </div>
          <div className="h-72 rounded-3xl bg-slate-100" />
        </div>
      ) : !stats ? (
        <div className="rounded-2xl border border-yn-line bg-yn-sunken p-6 text-center text-xs text-yn-muted leading-relaxed">
          <ChartBarIcon className="w-6 h-6 text-yn-subtle mx-auto mb-2" aria-hidden="true" />
          <p className="font-semibold text-yn-ink mb-1">No price history recorded for this product yet.</p>
          <p>
            Current price: <strong className="text-yn-ink">{pricing.formattedPrice}</strong> (as of {priceAsOf}). The chart appears
            as soon as we record a price. Set an alert to hear about drops.
          </p>
        </div>
      ) : (
        <>
          {/* Metric cards - all from recorded prices in the selected period (pointless with a single price) */}
          {history.length > 1 && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
            <Metric label="Current Price" value={pricing.formattedPrice ?? formatINR(stats.current)} tone="slate">
              {pricing.discountPercent && pricing.formattedMrp ? (
                <>
                  <span className="inline-flex items-center px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md text-[10px] font-black">
                    {pricing.discountPercent}% OFF
                  </span>
                  <span className="text-[11px] text-slate-400 line-through">{pricing.formattedMrp}</span>
                </>
              ) : (
                <span className="text-[10px] text-slate-500">As of {priceAsOf}</span>
              )}
            </Metric>

            <Metric label="Lowest Recorded" value={formatINR(stats.lowest)} tone="emerald" icon={<ArrowTrendingDownIcon className="w-4 h-4 text-emerald-700" />}>
              <span className="text-[11px] text-emerald-800 font-medium">{formatDate(stats.lowestAt)}</span>
            </Metric>

            <Metric label="Average (time-weighted)" value={formatINR(stats.average)} tone="blue" icon={<ChartBarIcon className="w-4 h-4 text-blue-700" />}>
              {Math.abs(stats.current - stats.average) < 0.5 ? (
                <span className="text-[11px] text-slate-500 font-semibold">At average</span>
              ) : stats.current < stats.average ? (
                <span className="text-[11px] text-emerald-700 font-semibold">{formatINR(stats.average - stats.current)} below avg</span>
              ) : (
                <span className="text-[11px] text-amber-800 font-semibold">{formatINR(stats.current - stats.average)} above avg</span>
              )}
            </Metric>

            <Metric label="Highest Recorded" value={formatINR(stats.highest)} tone="amber" icon={<ArrowTrendingUpIcon className="w-4 h-4 text-amber-700" />}>
              <span className="text-[11px] text-amber-900 font-medium">{formatDate(stats.highestAt)}</span>
            </Metric>
          </div>
          )}

          {/* Chart */}
          <div className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200/90 shadow-sm mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#1D4ED8]" />
                  <span className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wider">Price Trend</span>
                </div>
                <p className="text-xs text-yn-muted mt-1">
                  {formatDate(stats.start)} – {formatDate(stats.end)} · {stats.changeCount} price{" "}
                  {stats.changeCount === 1 ? "change" : "changes"}
                  {stats.changeInWindow !== 0 &&
                    ` · ${stats.changeInWindow < 0 ? "down" : "up"} ${formatINR(Math.abs(stats.changeInWindow))} in this period`}
                </p>
              </div>

              <div role="radiogroup" aria-label="Time range" className="inline-flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200/70 text-xs font-bold shadow-2xs self-start sm:self-auto">
                {TIMEFRAMES.map((tf) => (
                  <button
                    key={tf.id}
                    type="button"
                    role="radio"
                    aria-checked={timeframe === tf.id}
                    onClick={() => setTimeframe(tf.id)}
                    className={`px-2.5 sm:px-3 py-1 rounded-lg transition-all ${timeframe === tf.id ? "bg-[#1D4ED8] text-white shadow-2xs font-black" : "text-slate-500 hover:text-slate-950 hover:bg-white/50"
                      }`}
                  >
                    {tf.label}
                  </button>
                ))}
              </div>
            </div>

            {history.length === 1 && (
              <p role="note" className="mb-4 rounded-xl border border-yn-line bg-yn-sunken px-3.5 py-2.5 text-xs text-yn-muted leading-relaxed">
                {history[0].source === "catalog" ? (
                  <>
                    <strong className="text-yn-ink">Tracking just started.</strong> We have one price check so far:{" "}
                    {formatINR(history[0].price)} on {formatDateTime(history[0].t)}. The line fills in as soon as the price changes.
                  </>
                ) : (
                  <>
                    <strong className="text-yn-ink">No price change recorded yet.</strong> The price has been {formatINR(history[0].price)}{" "}
                    since tracking began on {formatDate(history[0].t)}. Every change will show up here.
                  </>
                )}
              </p>
            )}

            <PriceHistoryChart
              points={stats.points}
              start={stats.start}
              end={stats.end}
              lowest={stats.lowest}
              highest={stats.highest}
              carriedFrom={stats.carriedFrom}
              height={280}
            />

            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-xs text-yn-muted">
              <LegendSwatch className="border-[#1D4ED8]" label="Price (holds until the next change)" />
              {stats.lowest !== stats.highest && (
                <>
                  <LegendSwatch className="border-dashed border-yn-success" label="Lowest" />
                  <LegendSwatch className="border-dashed border-[#B45309]" label="Highest" />
                </>
              )}
            </div>
          </div>

          {/* Advice + exact change log */}
          <div className={`grid grid-cols-1 gap-4 ${advice ? "md:grid-cols-2" : ""}`}>
            {advice && (
              <div
                className={`rounded-2xl p-4 sm:p-5 border space-y-2 ${advice.tone === "good" ? "bg-emerald-50/70 border-emerald-200" : advice.tone === "wait" ? "bg-amber-50/70 border-amber-200" : "bg-slate-50/70 border-slate-200/80"
                  }`}
              >
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <LightBulbIcon className="w-4 h-4 text-[#F25C05]" />
                  <span>Buying Window</span>
                </h3>
                <p className="text-xs text-slate-700 leading-relaxed">{advice.text}</p>
                <p className="text-[11px] text-slate-500">Based only on prices we recorded. Prices on Amazon.in can change at any time.</p>
              </div>
            )}

            <details className="bg-slate-50/70 rounded-2xl p-4 sm:p-5 border border-slate-200/80 group">
              <summary className="text-xs font-bold text-slate-900 uppercase tracking-wider cursor-pointer list-none flex items-center justify-between">
                <span>All recorded prices ({changeLog.length})</span>
                <span className="text-[#007185] normal-case font-semibold group-open:hidden">Show</span>
                <span className="text-[#007185] normal-case font-semibold hidden group-open:inline">Hide</span>
              </summary>
              <div className="mt-3 max-h-64 overflow-y-auto">
                <table className="w-full text-xs">
                  <thead className="text-[10px] uppercase text-slate-500 text-left">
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
                        <tr key={row.t} className="border-t border-slate-200/70">
                          <td className="py-1.5 text-slate-600">{formatDateTime(row.t)}</td>
                          <td className="py-1.5 text-right font-bold text-slate-900">{formatINR(row.price)}</td>
                          <td className={`py-1.5 text-right font-semibold ${diff === null ? "text-slate-400" : diff < 0 ? "text-emerald-700" : "text-amber-700"}`}>
                            {diff === null
                              ? row.source === "catalog"
                                ? "Price check"
                                : "First recorded"
                              : `${diff < 0 ? "−" : "+"}${formatINR(Math.abs(diff))} (${((Math.abs(diff) / (row.prev as number)) * 100).toFixed(1)}%)`}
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
            showToast(`Alert saved - we'll notify you when it drops to ${formatINR(alert.targetPrice)} or below.`);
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
    { label: "5% drop", value: Math.round(currentPrice * 0.95) },
    { label: "10% drop", value: Math.round(currentPrice * 0.9) },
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm font-poppins" onClick={() => !saving && onClose()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="price-alert-title"
        className="relative w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 text-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between pb-3.5 border-b border-slate-100 mb-4">
          <h2 id="price-alert-title" className="flex items-center gap-2.5 text-slate-950 font-bold text-base">
            <span className="w-9 h-9 rounded-xl bg-orange-100 text-[#F25C05] flex items-center justify-center">
              <BellAlertIcon className="w-5 h-5" />
            </span>
            Set price-drop alert
          </h2>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close" className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition">
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-slate-600 mb-4 leading-relaxed">
          We'll message you once when <strong>{productName}</strong> drops to your target price or below on Amazon.in. Current
          price: <strong>{formatINR(currentPrice)}</strong>.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="alert-target" className="text-xs font-bold text-slate-700 block mb-1">
              Target price (₹)
            </label>
            <input
              id="alert-target"
              type="text"
              inputMode="numeric"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-bold text-slate-950 outline-none focus:border-[#F25C05] focus:ring-1 focus:ring-[#F25C05]"
            />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] text-slate-400 font-semibold mr-1">Quick select:</span>
            {quick.map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => setTarget(String(q.value))}
                className="px-2.5 py-1 bg-slate-100 text-slate-700 text-[10px] font-bold rounded-lg hover:bg-slate-200 transition"
              >
                {q.label} ({formatINR(q.value)})
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="alert-contact" className="text-xs font-bold text-slate-700 block mb-1">
              WhatsApp number or email
            </label>
            <input
              id="alert-contact"
              type="text"
              autoComplete="email"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="98765 43210 or name@example.com"
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs font-medium text-slate-950 outline-none focus:border-[#F25C05] focus:ring-1 focus:ring-[#F25C05]"
            />
          </div>

          <label className="flex items-start gap-2 text-[11px] text-slate-600 leading-snug">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 accent-[#F25C05]" />
            <span>
              I agree that Yearnit may contact me on this number/email about this price drop. My details are used only for
              this alert and can be removed by cancelling it.
            </span>
          </label>

          {error && (
            <p role="alert" className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button type="button" onClick={onClose} disabled={saving} className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#F25C05] hover:bg-[#d94f00] text-white text-xs font-bold rounded-xl shadow-md transition disabled:opacity-60"
            >
              {saving && <ArrowPathIcon className="w-3.5 h-3.5 animate-spin" />}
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
  slate: { border: "border-slate-200/90", label: "text-slate-500", value: "text-slate-950" },
  emerald: { border: "border-emerald-200/90", label: "text-emerald-800", value: "text-emerald-700" },
  blue: { border: "border-blue-200/90", label: "text-blue-800", value: "text-blue-950" },
  amber: { border: "border-amber-200/90", label: "text-amber-900", value: "text-amber-950" },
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
    <div className={`bg-white rounded-2xl p-4 sm:p-5 border shadow-2xs ${t.border}`}>
      <div className="flex items-center justify-between mb-2 gap-1">
        <span className={`text-[11px] font-bold uppercase tracking-wider ${t.label}`}>{label}</span>
        {icon}
      </div>
      <div className={`text-xl sm:text-2xl lg:text-3xl font-black tracking-tight ${t.value}`}>{value}</div>
      <div className="mt-1.5 flex items-center gap-1.5 flex-wrap min-h-[18px]">{children}</div>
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