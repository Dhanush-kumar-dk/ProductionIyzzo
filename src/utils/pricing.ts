export interface ProductPricing {
  currentPrice: number | null;
  mrp: number | null;
  discountPercent: number | null;
  savings: number | null;
  formattedPrice: string | null;
  formattedMrp: string | null;
  formattedSavings: string | null;
}

/**
 * Parse a numeric INR value from a price string or number.
 */
export function parseNumericPrice(val?: string | number | null): number | null {
  if (val === undefined || val === null || val === "") return null;
  if (typeof val === "number") {
    return Number.isFinite(val) && val > 0 ? val : null;
  }
  const cleaned = String(val).replace(/[^0-9.]/g, "");
  if (!cleaned) return null;
  const parsed = parseFloat(cleaned);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

const inr0 = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inr2 = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Format INR with Indian grouping, omitting decimals for prices over ₹100. */
export function formatINRValue(val: number): string {
  if (!Number.isFinite(val)) return "—";
  if (val > 100 || Number.isInteger(Math.round(val * 100) / 100)) {
    return inr0.format(Math.round(val));
  }
  return inr2.format(val);
}

/** Format large counts in Indian K / L notation (e.g. "2.3L", "18K", "950"). */
export function formatIndianCount(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0";
  if (n >= 100_000) {
    return `${(n / 100_000).toFixed(1).replace(/\.0$/, "")}L`;
  }
  if (n >= 1_000) {
    return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  }
  return n.toLocaleString("en-IN");
}

/**
 * Single source of truth for price, MRP, discount %, and savings.
 * Guarantees Savings === MRP - Current Price and hides invalid/contradictory values.
 */
export function calculateProductPricing(
  priceInput?: string | number | null,
  mrpInput?: string | number | null
): ProductPricing {
  const currentPrice = parseNumericPrice(priceInput);
  const rawMrp = parseNumericPrice(mrpInput);
  const mrp = rawMrp !== null && currentPrice !== null && rawMrp > currentPrice ? rawMrp : null;

  const savings = mrp !== null && currentPrice !== null ? Math.round(mrp - currentPrice) : null;
  const discountPercent =
    mrp !== null && currentPrice !== null && savings !== null && savings > 0
      ? Math.round((savings / mrp) * 100)
      : null;

  return {
    currentPrice,
    mrp,
    discountPercent: discountPercent && discountPercent > 0 ? discountPercent : null,
    savings: savings && savings > 0 ? savings : null,
    formattedPrice: currentPrice !== null ? formatINRValue(currentPrice) : null,
    formattedMrp: mrp !== null ? formatINRValue(mrp) : null,
    formattedSavings: savings !== null && savings > 0 ? formatINRValue(savings) : null,
  };
}
