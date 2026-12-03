import { useState, useMemo, useEffect } from "react";
import { Product, DEFAULT_PRICE_AS_OF } from "../data/products";
import { buildAffiliateUrl } from "../utils/affiliate";
import { calculateProductPricing } from "../utils/pricing";
import {
  getProductPriceHistory,
  filterPointsByTimeframe,
  computeStatsForSubset,
  formatINR,
} from "../utils/priceHistory";
import LineMarkShape from "./LineMarkShape";
import {
  ArrowTrendingDownIcon,
  ArrowTrendingUpIcon,
  BellAlertIcon,
  CheckCircleIcon,
  CalendarIcon,
  XMarkIcon,
  ChartBarIcon,
  ArrowDownIcon,
  ArrowTopRightOnSquareIcon,
} from "@heroicons/react/24/solid";

interface PriceHistoryTrackerProps {
  product: Product;
  openAlertTrigger?: number;
}

type TimeframeType = "1M" | "3M" | "6M" | "1Y" | "ALL";

interface StoredAlert {
  productId: string;
  targetPrice: number;
  contact: string;
  createdAt: string;
}

export default function PriceHistoryTracker({
  product,
  openAlertTrigger = 0,
}: PriceHistoryTrackerProps) {
  const [selectedTimeframe, setSelectedTimeframe] = useState<TimeframeType>("3M");
  const [activeAlert, setActiveAlert] = useState<StoredAlert | null>(null);
  const [alertTargetPrice, setAlertTargetPrice] = useState<string>("");
  const [alertContact, setAlertContact] = useState<string>("");
  const [alertSuccessMsg, setAlertSuccessMsg] = useState<string | null>(null);
  const [showAlertModal, setShowAlertModal] = useState<boolean>(false);

  const pricing = useMemo(
    () => calculateProductPricing(product.price, product.mrp),
    [product.price, product.mrp]
  );

  const historyData = useMemo(() => {
    return getProductPriceHistory(product);
  }, [product]);

  const displayPoints = useMemo(() => {
    return filterPointsByTimeframe(historyData.allPoints, selectedTimeframe);
  }, [historyData.allPoints, selectedTimeframe]);

  const activeStats = useMemo(() => {
    return computeStatsForSubset(
      displayPoints,
      historyData.stats.currentPrice,
      historyData.stats.mrp
    );
  }, [displayPoints, historyData.stats.currentPrice, historyData.stats.mrp]);

  const advice = historyData.advice;
  const affiliateUrl = buildAffiliateUrl(product.url);
  const priceAsOf = product.priceTimestamp || DEFAULT_PRICE_AS_OF;

  const chartDataset = useMemo(() => {
    return displayPoints.map((pt) => ({
      month: pt.shortDate,
      price: pt.price,
      date: pt.displayDate,
      label: pt.label,
    }));
  }, [displayPoints]);

  useEffect(() => {
    if (openAlertTrigger > 0) {
      setShowAlertModal(true);
    }
  }, [openAlertTrigger]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(`yearnit_alert_${product.id}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        setActiveAlert({
          productId: parsed.productId,
          targetPrice: parsed.targetPrice,
          contact: parsed.contact || parsed.email || "",
          createdAt: parsed.createdAt,
        });
        setAlertTargetPrice(String(parsed.targetPrice || ""));
        setAlertContact(parsed.contact || parsed.email || "");
      } else {
        setActiveAlert(null);
        if (historyData.stats.lowestPrice > 0) {
          setAlertTargetPrice(Math.round(historyData.stats.lowestPrice * 1.02).toString());
        }
      }
    } catch (err) {
      console.warn("Could not load price alert:", err);
    }
  }, [product.id, historyData.stats.lowestPrice]);

  if (pricing.currentPrice === null) {
    return null;
  }

  const handleSaveAlert = (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseInt(alertTargetPrice.replace(/[^0-9]/g, ""), 10);
    if (!target || target <= 0) return;

    const contact = alertContact.trim();
    if (!contact) return;

    const alertData: StoredAlert = {
      productId: product.id,
      targetPrice: target,
      contact,
      createdAt: new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
    };

    try {
      localStorage.setItem(`yearnit_alert_${product.id}`, JSON.stringify(alertData));
      setActiveAlert(alertData);
      setAlertSuccessMsg(`Price-drop alert saved for ${formatINR(target)}.`);
      setShowAlertModal(false);
      setTimeout(() => setAlertSuccessMsg(null), 5000);
    } catch (err) {
      console.warn("Could not save price alert:", err);
    }
  };

  const handleRemoveAlert = () => {
    try {
      localStorage.removeItem(`yearnit_alert_${product.id}`);
      setActiveAlert(null);
      setAlertSuccessMsg("Price-drop alert removed.");
      setTimeout(() => setAlertSuccessMsg(null), 4000);
    } catch (err) {
      console.warn("Could not remove alert:", err);
    }
  };

  return (
    <section
      id="price-history"
      aria-label="Price History and Drop Alert"
      className="bg-white rounded-3xl p-4 sm:p-7 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] border border-slate-200/80 mb-8 font-poppins text-slate-900 scroll-mt-24"
    >
      {/* Header & Action Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-5 mb-6 border-b border-slate-100 gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-950 tracking-tight">
            Price History &amp; Buying Window
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Seasonal sale trends and observed Amazon.in pricing reference. Price as of {priceAsOf} on Amazon.in.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap self-start md:self-auto">
          {activeAlert ? (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold shadow-2xs">
              <BellAlertIcon className="w-4 h-4 text-emerald-600" />
              <span>Alert: {formatINR(activeAlert.targetPrice)}</span>
              <button
                type="button"
                onClick={handleRemoveAlert}
                className="text-slate-500 hover:text-rose-600 text-xs font-semibold ml-1 underline transition"
                title="Remove price alert"
              >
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
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#FFD814] hover:bg-[#F7CA00] active:bg-[#F2BC00] text-slate-950 font-bold text-xs rounded-xl shadow-xs border border-[#FCD200] transition no-underline"
          >
            <span>Check price on Amazon</span>
            <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Alert Notification Toast */}
      {alertSuccessMsg && (
        <div className="mb-6 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200/90 text-emerald-900 text-xs font-bold flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2.5">
            <CheckCircleIcon className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <span>{alertSuccessMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setAlertSuccessMsg(null)}
            className="p-1 rounded-lg text-emerald-700 hover:bg-emerald-100 transition"
          >
            <XMarkIcon className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Key Price Metric Cards (Unified single source of truth) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
            Observed Price
          </span>
          <div className="text-xl sm:text-2xl lg:text-3xl font-black text-slate-950 tracking-tight">
            {pricing.formattedPrice}
          </div>
          <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
            {pricing.discountPercent && pricing.formattedMrp ? (
              <>
                <span className="inline-flex items-center px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md text-[10px] font-black">
                  {pricing.discountPercent}% OFF
                </span>
                <span className="text-[11px] text-slate-400 line-through">
                  {pricing.formattedMrp}
                </span>
              </>
            ) : (
              <span className="text-[10px] text-slate-500">As of {priceAsOf}</span>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-emerald-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">
              Lowest Tracked
            </span>
            <ArrowTrendingDownIcon className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="text-xl sm:text-2xl lg:text-3xl font-black text-emerald-700 tracking-tight">
            {formatINR(activeStats.lowestPrice)}
          </div>
          <div className="mt-1.5 text-[11px] text-emerald-800 font-medium truncate">
            {activeStats.lowestDate}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-blue-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-blue-800 uppercase tracking-wider">
              Typical Average
            </span>
            <ChartBarIcon className="w-4 h-4 text-blue-700" />
          </div>
          <div className="text-xl sm:text-2xl lg:text-3xl font-black text-blue-950 tracking-tight">
            {formatINR(activeStats.averagePrice)}
          </div>
          <div className="mt-1.5 text-[11px] font-semibold">
            {activeStats.diffFromAverage > 0 ? (
              <span className="inline-flex items-center gap-0.5 text-emerald-700">
                <ArrowDownIcon className="w-3 h-3" />
                <span>{formatINR(activeStats.diffFromAverage)} below avg</span>
              </span>
            ) : (
              <span className="text-amber-800">
                +{formatINR(Math.abs(activeStats.diffFromAverage))} above avg
              </span>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-amber-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wider">
              Peak Observed
            </span>
            <ArrowTrendingUpIcon className="w-4 h-4 text-amber-700" />
          </div>
          <div className="text-xl sm:text-2xl lg:text-3xl font-black text-amber-950 tracking-tight">
            {formatINR(activeStats.highestPrice)}
          </div>
          <div className="mt-1.5 text-[11px] text-amber-900 font-medium truncate">
            {activeStats.highestDate}
          </div>
        </div>
      </div>

      {/* Price Chart */}
      <div className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200/90 shadow-sm mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="w-2.5 h-2.5 rounded-full bg-[#0288D1]" />
            <span className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wider">
              Price Trend
            </span>
          </div>

          <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200/70 text-xs font-bold shadow-2xs self-start sm:self-auto">
            {(
              [
                { id: "1M", label: "1 Month" },
                { id: "3M", label: "3 Months" },
                { id: "6M", label: "6 Months" },
                { id: "1Y", label: "1 Year" },
                { id: "ALL", label: "All Time" },
              ] as const
            ).map((tf) => (
              <button
                key={tf.id}
                type="button"
                onClick={() => setSelectedTimeframe(tf.id)}
                className={`px-2.5 sm:px-3 py-1 rounded-lg transition-all ${
                  selectedTimeframe === tf.id
                    ? "bg-[#0288D1] text-white shadow-2xs font-black"
                    : "text-slate-500 hover:text-slate-950 hover:bg-white/50"
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>
        </div>

        <LineMarkShape
          dataset={chartDataset}
          seriesLabel={`${product.name.slice(0, 36)} — Price (₹)`}
          dataKey="price"
          height={280}
          isCurrency={true}
        />
      </div>

      {/* Seasonal Guidance & Consistent Savings Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-50/70 rounded-2xl p-4 sm:p-5 border border-slate-200/80 space-y-2">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-blue-600" />
            <span>Seasonal Sale Windows</span>
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">{advice.seasonalTrendNote}</p>
        </div>

        <div className="bg-slate-50/70 rounded-2xl p-4 sm:p-5 border border-slate-200/80 space-y-2">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <BellAlertIcon className="w-4 h-4 text-[#F25C05]" />
            <span>Price &amp; Savings Summary</span>
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Price as of {priceAsOf} on Amazon.in:{" "}
            <strong className="text-slate-900">{pricing.formattedPrice}</strong>
            {pricing.formattedMrp && pricing.formattedSavings && pricing.discountPercent
              ? ` (MRP ${pricing.formattedMrp}, savings of ${pricing.formattedSavings} / ${pricing.discountPercent}% off).`
              : "."}
          </p>
          <p className="text-[11px] text-slate-500">
            Prices may change at any time on Amazon.in. Set an alert above to get notified on drops.
          </p>
        </div>
      </div>

      {/* Price Drop Alert Modal */}
      {showAlertModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setShowAlertModal(false)}
        >
          <div
            className="relative w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between pb-3.5 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2.5 text-slate-950 font-bold text-base">
                <div className="w-9 h-9 rounded-xl bg-orange-100 text-[#F25C05] flex items-center justify-center">
                  <BellAlertIcon className="w-5 h-5" />
                </div>
                <span>Set price-drop alert</span>
              </div>
              <button
                type="button"
                onClick={() => setShowAlertModal(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 mb-4 leading-relaxed">
              Get notified when <strong>{product.name}</strong> drops to your target price on Amazon.in.
            </p>

            <form onSubmit={handleSaveAlert} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Target Price (₹ INR)
                </label>
                <input
                  type="text"
                  required
                  value={alertTargetPrice}
                  onChange={(e) => setAlertTargetPrice(e.target.value)}
                  placeholder={`e.g. ${activeStats.lowestPrice}`}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-bold text-slate-950 outline-none focus:border-[#F25C05] focus:ring-1 focus:ring-[#F25C05]"
                />
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] text-slate-400 font-semibold mr-1">Quick Select:</span>
                <button
                  type="button"
                  onClick={() => setAlertTargetPrice(activeStats.lowestPrice.toString())}
                  className="px-2.5 py-1 bg-emerald-50 text-emerald-800 text-[10px] font-bold rounded-lg border border-emerald-200 hover:bg-emerald-100 transition"
                >
                  Lowest ({formatINR(activeStats.lowestPrice)})
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setAlertTargetPrice(Math.round((pricing.currentPrice || 0) * 0.95).toString())
                  }
                  className="px-2.5 py-1 bg-slate-100 text-slate-700 text-[10px] font-bold rounded-lg hover:bg-slate-200 transition"
                >
                  5% Drop ({formatINR((pricing.currentPrice || 0) * 0.95)})
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setAlertTargetPrice(Math.round((pricing.currentPrice || 0) * 0.9).toString())
                  }
                  className="px-2.5 py-1 bg-slate-100 text-slate-700 text-[10px] font-bold rounded-lg hover:bg-slate-200 transition"
                >
                  10% Drop ({formatINR((pricing.currentPrice || 0) * 0.9)})
                </button>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  WhatsApp Number or Email
                </label>
                <input
                  type="text"
                  required
                  value={alertContact}
                  onChange={(e) => setAlertContact(e.target.value)}
                  placeholder="+91 98765 43210 or name@example.com"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs font-medium text-slate-950 outline-none focus:border-[#F25C05] focus:ring-1 focus:ring-[#F25C05]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAlertModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#F25C05] hover:bg-[#d94f00] text-white text-xs font-bold rounded-xl shadow-md transition"
                >
                  Save Price Alert
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
