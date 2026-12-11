// Exact price history - reads real recorded prices from Supabase (table: price_history).
// Separate file from the old utils/priceHistory so any other imports of it keep working.
// Nothing here is estimated: every number comes from recorded price changes.
import { supabase } from "../supabase";

export type Timeframe = "1M" | "3M" | "6M" | "1Y" | "ALL";

export interface PricePoint {
  /** ms since epoch - when this price was first observed */
  t: number;
  price: number;
  mrp: number | null;
}

export interface WindowStats {
  /** Visible range, clipped to when tracking started */
  start: number;
  end: number;
  /** Price changes inside the window, with the price in effect at `start` prepended */
  points: PricePoint[];
  current: number;
  lowest: number;
  lowestAt: number;
  highest: number;
  highestAt: number;
  /** Time-weighted average: each price counts for as long as it lasted */
  average: number;
  /** current - price at window start (negative = cheaper now) */
  changeInWindow: number;
  changeCount: number;
  trackingSince: number;
  /** When the price shown at the window start was really first observed (null if it starts inside) */
  carriedFrom: number | null;
}

const DAY = 86_400_000;
export const TIMEFRAME_DAYS: Record<Timeframe, number | null> = {
  "1M": 30,
  "3M": 91,
  "6M": 182,
  "1Y": 365,
  ALL: null,
};

/* ───────────────────────── Formatting ───────────────────────── */

const inr0 = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const inr2 = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 });

/** ₹1,299 - no decimals over ₹100; shows paise only when <= ₹100 and non-integer */
export function formatINR(value: number): string {
  if (!Number.isFinite(value)) return "—";
  if (value > 100 || Number.isInteger(Math.round(value * 100) / 100)) {
    return inr0.format(Math.round(value));
  }
  return inr2.format(value);
}

export function formatDate(t: number): string {
  return new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTime(t: number): string {
  return new Date(t).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/* ───────────────────────── Fetching ───────────────────────── */

const cache = new Map<string, { at: number; data: PricePoint[] }>();
const CACHE_MS = 5 * 60_000;

/** All recorded price changes for a product, oldest first. Cached for 5 minutes. */
export async function fetchPriceHistory(productId: string, signal?: AbortSignal): Promise<PricePoint[]> {
  const hit = cache.get(productId);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.data;

  let query = supabase
    .from("price_history")
    .select("price, mrp, captured_at")
    .eq("product_id", productId)
    .order("captured_at", { ascending: true })
    .limit(5000);
  if (signal) query = query.abortSignal(signal);

  const { data, error } = await query;
  if (error) throw error;

  const points = normalise(
    (data ?? []).map((r: { price: number | string; mrp: number | string | null; captured_at: string }) => ({
      t: Date.parse(r.captured_at),
      price: Number(r.price),
      mrp: r.mrp === null ? null : Number(r.mrp),
    }))
  );
  cache.set(productId, { at: Date.now(), data: points });
  return points;
}

/** Sort, drop invalid rows and consecutive duplicates (same price recorded twice). */
export function normalise(points: PricePoint[]): PricePoint[] {
  const sorted = points
    .filter((p) => Number.isFinite(p.t) && Number.isFinite(p.price) && p.price > 0)
    .sort((a, b) => a.t - b.t);
  return sorted.filter((p, i) => i === 0 || p.price !== sorted[i - 1].price);
}

/* ───────────────────────── Alerts ───────────────────────── */

export async function createPriceAlert(productId: string, target: number, contact: string): Promise<string> {
  const { data, error } = await supabase.rpc("create_price_alert", {
    p_product_id: productId,
    p_target: target,
    p_contact: contact,
  });
  if (error) throw new Error(error.message || "Could not save the alert");
  return data as string;
}

export async function cancelPriceAlert(alertId: string): Promise<void> {
  const { error } = await supabase.rpc("cancel_price_alert", { p_alert_id: alertId });
  if (error) throw new Error(error.message || "Could not cancel the alert");
}

/* ───────────────────────── Exact statistics ───────────────────────── */

/**
 * Stats for one timeframe, treating price as a step function:
 * a price holds from the moment it was observed until the next change (or now).
 */
export function computeWindow(all: PricePoint[], timeframe: Timeframe, now = Date.now()): WindowStats | null {
  if (all.length === 0) return null;

  const trackingSince = all[0].t;
  const days = TIMEFRAME_DAYS[timeframe];
  const start = Math.max(trackingSince, days === null ? trackingSince : now - days * DAY);
  const end = Math.max(now, all[all.length - 1].t);

  // Price in effect at `start` = last change at or before start.
  let carryIdx = -1;
  for (let i = 0; i < all.length && all[i].t <= start; i++) carryIdx = i;

  const inside = all.filter((p) => p.t > start && p.t <= end);
  const points: PricePoint[] = carryIdx >= 0 ? [{ ...all[carryIdx], t: start }, ...inside] : inside;

  let lowest = Infinity,
    lowestAt = start,
    highest = -Infinity,
    highestAt = start,
    weighted = 0;

  points.forEach((p, i) => {
    const segEnd = i + 1 < points.length ? points[i + 1].t : end;
    weighted += p.price * Math.max(0, segEnd - p.t);
    if (p.price < lowest) {
      lowest = p.price;
      lowestAt = i === 0 && carryIdx >= 0 ? all[carryIdx].t : p.t;
    }
    if (p.price > highest) {
      highest = p.price;
      highestAt = i === 0 && carryIdx >= 0 ? all[carryIdx].t : p.t;
    }
  });

  const span = end - points[0].t;
  const current = points[points.length - 1].price;
  return {
    start: points[0].t,
    end,
    points,
    current,
    lowest,
    lowestAt,
    highest,
    highestAt,
    average: span > 0 ? weighted / span : current,
    changeInWindow: current - points[0].price,
    changeCount: inside.length,
    trackingSince,
    carriedFrom: carryIdx >= 0 && all[carryIdx].t < start ? all[carryIdx].t : null,
  };
}

/** Plain-language buying advice derived only from the recorded data. */
export function buyingAdvice(s: WindowStats): { tone: "good" | "neutral" | "wait"; text: string } {
  if (s.changeCount === 0 && s.points.length <= 1) {
    return {
      tone: "neutral",
      text: `The price hasn't changed since tracking started on ${formatDate(s.trackingSince)}. Set an alert to hear about the first drop.`,
    };
  }
  if (s.current <= s.lowest) {
    return { tone: "good", text: `${formatINR(s.current)} is the lowest price recorded in this period.` };
  }
  const aboveLow = ((s.current - s.lowest) / s.lowest) * 100;
  if (aboveLow <= 3) {
    return {
      tone: "good",
      text: `Within ${aboveLow.toFixed(1)}% of the lowest recorded price (${formatINR(s.lowest)} on ${formatDate(s.lowestAt)}).`,
    };
  }
  if (s.current < s.average) {
    return { tone: "neutral", text: `Below the period's average of ${formatINR(s.average)}, but ${formatINR(s.current - s.lowest)} above the lowest.` };
  }
  return {
    tone: "wait",
    text: `Above the period's average of ${formatINR(s.average)}. It has been as low as ${formatINR(s.lowest)} (${formatDate(s.lowestAt)}) - consider a price alert.`,
  };
}
