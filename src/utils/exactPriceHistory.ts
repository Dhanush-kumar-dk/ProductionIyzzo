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
  /** "catalog" = the price shown on the page with its "as of" time, used only when nothing is recorded yet */
  source?: "recorded" | "catalog";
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

/** ₹1,299 - shows paise only when the price actually has them (₹1,299.50) */
export function formatINR(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return Number.isInteger(Math.round(value * 100) / 100) ? inr0.format(value) : inr2.format(value);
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

/** Postgres timestamptz ("2026-12-07T11:48:55.026162+00:00" or with a space) -> ms. Trims microseconds for Safari. */
export function parseTimestamp(raw: string | null | undefined): number {
  if (!raw) return NaN;
  const iso = String(raw)
    .trim()
    .replace(" ", "T")
    .replace(/(\.\d{3})\d+/, "$1")
    .replace(/([+-]\d{2})$/, "$1:00");
  return Date.parse(iso);
}

/** Postgres numeric may come back as a string; also tolerate "₹1,299". */
function toNumber(v: unknown): number {
  if (typeof v === "number") return v;
  if (typeof v === "string") return Number(v.replace(/[^0-9.]/g, "")) || NaN;
  return NaN;
}

/**
 * All recorded price changes for a product, oldest first. Cached for 5 minutes.
 * Pass every id the product is known by: price_history is keyed by the Supabase products.id,
 * which differs from the ASIN used for curated products.
 */
export async function fetchPriceHistory(productIds: string | (string | undefined)[], signal?: AbortSignal): Promise<PricePoint[]> {
  const ids = [...new Set((Array.isArray(productIds) ? productIds : [productIds]).map((id) => id?.trim()).filter(Boolean))] as string[];
  if (!ids.length) return [];
  const key = ids.join("|");
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.data;

  let query = supabase
    .from("price_history")
    .select("price, mrp, captured_at")
    .in("product_id", ids)
    .order("captured_at", { ascending: true })
    .limit(5000);
  if (signal) query = query.abortSignal(signal);

  const { data, error } = await query;
  if (error) throw error;

  const points = normalise(
    ((data ?? []) as { price: unknown; mrp: unknown; captured_at: string }[]).map((r) => ({
      t: parseTimestamp(r.captured_at),
      price: toNumber(r.price),
      mrp: r.mrp === null || r.mrp === undefined ? null : toNumber(r.mrp),
      source: "recorded" as const,
    }))
  );
  cache.set(key, { at: Date.now(), data: points });
  return points;
}

const MONTHS: Record<string, number> = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };

/**
 * Parses the catalog's "as of" text, e.g. "03 Dec 2026, 12:30 PM IST" or "27 Oct 2026, 12:11 am IST".
 * Times are India time (UTC+5:30). Returns NaN when it can't be read.
 */
export function parseCatalogTimestamp(raw: string | null | undefined): number {
  if (!raw) return NaN;
  const m = /(\d{1,2})[\s-]+([A-Za-z]{3})[A-Za-z]*[\s-]+(\d{4})(?:,?\s+(\d{1,2}):(\d{2})\s*([ap])?\.?\s*m?\.?)?/i.exec(raw);
  if (!m) return NaN;
  const month = MONTHS[m[2].toLowerCase()];
  if (month === undefined) return NaN;
  let hour = m[4] ? Number(m[4]) : 12;
  const minute = m[5] ? Number(m[5]) : 0;
  const ampm = m[6]?.toLowerCase();
  if (ampm === "p" && hour < 12) hour += 12;
  if (ampm === "a" && hour === 12) hour = 0;
  return Date.UTC(Number(m[3]), month, Number(m[1]), hour, minute) - 330 * 60_000;
}

/**
 * The price the page itself shows, as one dated observation. Used only when nothing has been
 * recorded in price_history yet, so the tracker can show what we do know without inventing history.
 */
export function catalogObservation(price: number | null, mrp: number | null, asOf: string | undefined, now = Date.now()): PricePoint[] {
  const t = parseCatalogTimestamp(asOf);
  if (price === null || !(price > 0) || !Number.isFinite(t) || t > now) return [];
  return [{ t, price, mrp, source: "catalog" }];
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
    // Whole rupees: a time-weighted mean of ₹1,098.67 reads as false precision
    average: Math.round(span > 0 ? weighted / span : current),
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
