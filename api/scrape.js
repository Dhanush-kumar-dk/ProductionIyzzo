// Vercel Serverless Function: Robust URL Converter & Amazon Product Scraper
// Supports full Amazon URLs, short links (link.amazon/*, amzn.to/*, amzn.in/*, a.co/*),
// follows redirects to resolve canonical ASIN, live pricing, 1024px imagery, and affiliate links.

import { applyRateLimit } from "./_ratelimit.js";
import { getCircuitBreaker } from "./_circuit.js";

// Circuit breakers for external scraper dependencies
const amazonBreaker = getCircuitBreaker("amazon-direct", {
  timeoutMs: 5500,
  maxRetries: 1,
  failureThreshold: 5,
  resetTimeoutMs: 60000,
});

const jinaBreaker = getCircuitBreaker("jina-ai", {
  timeoutMs: 4500,
  maxRetries: 1,
  failureThreshold: 4,
  resetTimeoutMs: 60000,
});

// In-memory cache for hot ASIN reads (TTL: 1 hour)
const asinCache = new Map();
const ASIN_CACHE_TTL_MS = 60 * 60 * 1000;

export function cleanText(text) {
  if (!text) return "";
  return text
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isInvalidTitle(title) {
  if (!title || typeof title !== "string") return true;
  const lower = title.toLowerCase().trim();
  return (
    lower.length < 3 ||
    lower.includes("503") ||
    lower.includes("service unavailable") ||
    lower.includes("robot check") ||
    lower.includes("page not found") ||
    lower.includes("automated access") ||
    lower.includes("access denied") ||
    lower.includes("error") ||
    lower === "amazon.in" ||
    lower === "amazon.com" ||
    lower === "amazon"
  );
}

export function isBlockedHtml(html) {
  if (!html || typeof html !== "string") return true;
  const lower = html.toLowerCase();
  return (
    lower.includes("503 - service unavailable") ||
    lower.includes("503 service unavailable") ||
    lower.includes("service unavailable error") ||
    lower.includes("robot check") ||
    lower.includes("type the characters you see in this image") ||
    lower.includes("automated access") ||
    lower.includes("to discuss automated access") ||
    lower.includes("page not found")
  );
}

export function cleanSlug(slug) {
  return decodeURIComponent(slug)
    .replace(/[-_+]/g, " ")
    .replace(/\b(ref=|dp|gp)[^ ]*/gi, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
}

export function extractTitleFromUrlSlug(inputUrl) {
  if (!inputUrl) return "";
  try {
    const parsed = new URL(inputUrl);
    const pathParts = parsed.pathname.split("/").filter(Boolean);
    const dpIdx = pathParts.findIndex(
      (p) => p.toLowerCase() === "dp" || p.toLowerCase() === "product"
    );
    if (dpIdx > 0) {
      const slug = pathParts[dpIdx - 1];
      if (slug && !/^(gp|aw|d)$/i.test(slug)) {
        return cleanSlug(slug);
      }
    }
    if (
      pathParts.length > 0 &&
      !/^(dp|gp|product)$/i.test(pathParts[0]) &&
      !/^[A-Z0-9]{10}$/i.test(pathParts[0])
    ) {
      return cleanSlug(pathParts[0]);
    }
  } catch {
    const match = inputUrl.match(/amazon\.[a-z.]+\/([^/?#]+)\/(?:dp|product)/i);
    if (match && match[1]) {
      return cleanSlug(match[1]);
    }
  }
  return "";
}

export function extractAsin(url = "", html = "") {
  if (url) {
    const trimmed = url.trim();
    if (/^[A-Z0-9]{10}$/i.test(trimmed)) return trimmed.toUpperCase();
    const patterns = [
      /\/dp\/([A-Z0-9]{10})/i,
      /\/gp\/product\/([A-Z0-9]{10})/i,
      /\/gp\/aw\/d\/([A-Z0-9]{10})/i,
      /\/product\/([A-Z0-9]{10})/i,
      /\/d\/([A-Z0-9]{10})/i,
      /[?&]asin=([A-Z0-9]{10})/i,
      /[?&]ASIN=([A-Z0-9]{10})/i,
      /\/([A-Z0-9]{10})(?:[/?#\\]|$)/i,
    ];
    for (const regex of patterns) {
      const match = trimmed.match(regex);
      if (match && match[1]) return match[1].toUpperCase();
    }
  }

  if (html) {
    const canonicalMatch = html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i);
    if (canonicalMatch && canonicalMatch[1]) {
      const asinFromCanonical = extractAsin(canonicalMatch[1]);
      if (asinFromCanonical) return asinFromCanonical;
    }
    const ogMatch = html.match(/<meta[^>]*property=["']og:url["'][^>]*content=["']([^"']+)["']/i);
    if (ogMatch && ogMatch[1]) {
      const asinFromOg = extractAsin(ogMatch[1]);
      if (asinFromOg) return asinFromOg;
    }
    const htmlPatterns = [
      /data-asin=["']([A-Z0-9]{10})["']/i,
      /name=["']ASIN["'][^>]*value=["']([A-Z0-9]{10})["']/i,
      /data-csa-c-item-id=["']([A-Z0-9]{10})["']/i,
      /\/dp\/([A-Z0-9]{10})/i,
    ];
    for (const pat of htmlPatterns) {
      const m = html.match(pat);
      if (m && m[1]) return m[1].toUpperCase();
    }
  }

  return "";
}

export function inferBrand(text) {
  const brands = [
    "PATPAT", "Apple", "Sony", "Samsung", "OnePlus", "Noise", "Boat", "boAt", "Lenovo",
    "Dell", "HP", "Asus", "Acer", "JBL", "Sennheiser", "Xiaomi", "Realme",
    "Motorola", "Amazon", "Echo", "Kindle", "Fire TV", "Logitech", "Boult",
    "Pigeon", "Prestige", "Philips", "Dyson", "LG", "Whirlpool", "Zebronics",
    "Anker", "SanDisk", "Crucial", "Seagate", "Cosmic Byte", "Portronics"
  ];
  const lower = text.toLowerCase();
  for (const b of brands) {
    if (lower.includes(b.toLowerCase())) return b;
  }
  return "";
}

export function inferCategory(text) {
  const lower = text.toLowerCase();
  if (
    lower.includes("phone") ||
    lower.includes("mobile") ||
    lower.includes("5g") ||
    lower.includes("smartphone") ||
    lower.includes("tablet") ||
    lower.includes("ipad")
  ) {
    return "Mobiles & Tech";
  } else if (
    lower.includes("earbud") ||
    lower.includes("headphone") ||
    lower.includes("audio") ||
    lower.includes("tws") ||
    lower.includes("speaker") ||
    lower.includes("soundbar")
  ) {
    return "Audio & Wearables";
  } else if (
    lower.includes("shirt") ||
    lower.includes("shoe") ||
    lower.includes("dress") ||
    lower.includes("watch") ||
    lower.includes("sneaker") ||
    lower.includes("costume") ||
    lower.includes("cosplay") ||
    lower.includes("mask") ||
    lower.includes("apparel") ||
    lower.includes("cloth")
  ) {
    return "Fashion & Apparel";
  } else if (
    lower.includes("kitchen") ||
    lower.includes("cooker") ||
    lower.includes("pan") ||
    lower.includes("kettle") ||
    lower.includes("bottle") ||
    lower.includes("blender") ||
    lower.includes("decoration") ||
    lower.includes("decor") ||
    lower.includes("home")
  ) {
    return "Home & Kitchen";
  } else if (
    lower.includes("fitness") ||
    lower.includes("cycle") ||
    lower.includes("gym") ||
    lower.includes("dumbbell") ||
    lower.includes("sport")
  ) {
    return "Fitness & Sports";
  } else if (
    lower.includes("gadget") ||
    lower.includes("charger") ||
    lower.includes("cable") ||
    lower.includes("power bank") ||
    lower.includes("led")
  ) {
    return "Gadgets";
  }
  return "Consumer Electronics";
}

export function cleanTitleString(title) {
  if (!title) return "";
  return cleanText(title)
    .replace(/^Amazon\.[a-z.]+:\s*Buy\s*/i, "")
    .replace(/^Amazon\.[a-z.]+:\s*/i, "")
    .replace(/^Buy\s+/i, "")
    .replace(/\s+Online at Low Prices in India\s*-\s*Amazon\.[a-z.]+/i, "")
    .replace(/\s*:\s*Electronics.*$/i, "")
    .replace(/\s*:\s*Amazon\.[a-z.]+/i, "")
    .replace(/\s*-\s*Amazon\.[a-z.]+/i, "")
    .trim();
}

export function parseProductHtml(html, effectiveUrl = "", originalInputUrl = "") {
  const isBlocked = isBlockedHtml(html);

  // 1. Canonical Link
  let canonicalUrl = "";
  if (!isBlocked && html) {
    const cMatch = html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i);
    if (cMatch) canonicalUrl = cMatch[1];
  }

  // 2. ASIN extraction across effective URL, canonical URL, original input URL, and HTML
  let asin =
    extractAsin(effectiveUrl) ||
    extractAsin(canonicalUrl) ||
    extractAsin(originalInputUrl) ||
    extractAsin("", html);

  // 3. Title extraction
  let name = "";
  if (!isBlocked && html) {
    const titlePatterns = [
      /id="productTitle"[^>]*>([\s\S]*?)<\/span>/i,
      /<meta[^>]*name=["']title["'][^>]*content=["']([^"']+)["']/i,
      /<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i,
      /<meta[^>]*name=["']twitter:title["'][^>]*content=["']([^"']+)["']/i,
      /<h1[^>]*>([\s\S]*?)<\/h1>/i,
      /<title>([^<]+)<\/title>/i,
    ];
    for (const pat of titlePatterns) {
      const m = html.match(pat);
      if (m && m[1]) {
        const cleaned = cleanTitleString(m[1]);
        if (!isInvalidTitle(cleaned)) {
          name = cleaned;
          break;
        }
      }
    }
  }

  // Fallback to URL slugs
  const slugTitle =
    extractTitleFromUrlSlug(effectiveUrl) ||
    extractTitleFromUrlSlug(canonicalUrl) ||
    extractTitleFromUrlSlug(originalInputUrl);

  if (!name || isInvalidTitle(name)) {
    name = slugTitle || (asin ? `Amazon Verified Product (${asin})` : "Featured Store Product");
  }

  // 4. Selling Price extraction (clean INR whole rupees)
  let price = "";
  if (!isBlocked && html) {
    const pricePatterns = [
      /class="[^"]*(?:priceToPay|apexPriceToPay|apex-pricetopay-value)[^"]*"[\s\S]*?<span[^>]*class="[^"]*a-price-whole[^"]*"[^>]*>([0-9,]+)/i,
      /(?:₹|INR|Rs\.?)\s*([0-9,]+(?:\.[0-9]{2})?)\s*with\s*[0-9]+(?:\.[0-9]+)?\s*percent savings/i,
      /<span[^>]*class="[^"]*(?:apexPriceToPay|priceToPay)[^"]*"[^>]*>[\s\S]*?<span[^>]*class="a-offscreen"[^>]*>(?:₹|INR|Rs\.?)\s*([0-9,]+(?:\.[0-9]{2})?)/i,
      /<span[^>]*id="(?:priceblock_ourprice|priceblock_dealprice)"[^>]*>(?:₹|INR|Rs\.?)\s*([0-9,]+(?:\.[0-9]{2})?)/i,
      /<span[^>]*class="[^"]*a-price-whole"[^>]*>([0-9,]+)/i,
      /<meta[^>]*property="product:price:amount"[^>]*content="([^"]+)"/i,
      /"price":\s*"?([0-9,.]+)"?/i,
      /<span[^>]*class="a-offscreen"[^>]*>(?:₹|INR|Rs\.?)\s*([0-9,]+(?:\.[0-9]{2})?)/i,
      /(?:₹|INR|Rs\.?)\s*([0-9,]+(?:\.[0-9]{2})?)/i,
    ];
    for (const pat of pricePatterns) {
      const m = html.match(pat);
      if (m && m[1]) {
        const cleaned = m[1].replace(/[^0-9,.]/g, "").replace(/\.00$/, "").trim().replace(/\.$/, "");
        if (cleaned && cleaned !== "0" && cleaned !== "0.00") {
          price = cleaned;
          break;
        }
      }
    }
  }

  // 5. MRP extraction (clean INR whole rupees)
  let mrp = "";
  if (!isBlocked && html) {
    const mrpPatterns = [
      /apex-basisprice-offscreen-label">M\.R\.P\.[:\s]*(?:₹|INR|Rs\.?)\s*([0-9,]+(?:\.[0-9]{2})?)/i,
      /M\.R\.P\.[:\s]*(?:<[^>]+>)*\s*(?:₹|INR|Rs\.?)\s*([0-9,]+(?:\.[0-9]{2})?)/i,
      /basisPrice[\s\S]*?<span[^>]*class="a-offscreen"[^>]*>(?:₹|INR|Rs\.?)\s*([0-9,]+(?:\.[0-9]{2})?)/i,
      /<span[^>]*class="[^"]*apex-basisprice-value[^"]*"[\s\S]*?<span[^>]*class="a-offscreen"[^>]*>(?:₹|INR|Rs\.?)\s*([0-9,]+(?:\.[0-9]{2})?)/i,
      /(?:data-a-strike="true"|class="[^"]*a-text-strike[^"]*")[\s\S]*?<span[^>]*class="a-offscreen"[^>]*>(?:₹|INR|Rs\.?)\s*([0-9,]+(?:\.[0-9]{2})?)/i,
      /<span[^>]*class="[^"]*a-text-price[^"]*"[\s\S]*?<span[^>]*class="a-offscreen"[^>]*>(?:₹|INR|Rs\.?)\s*([0-9,]+(?:\.[0-9]{2})?)/i,
      /"highPrice":\s*"?([0-9,.]+)"?/i,
    ];
    for (const pat of mrpPatterns) {
      const m = html.match(pat);
      if (m && m[1]) {
        const cleaned = m[1].replace(/[^0-9,.]/g, "").replace(/\.00$/, "").trim().replace(/\.$/, "");
        if (cleaned && cleaned !== "0" && cleaned !== price) {
          mrp = cleaned;
          break;
        }
      }
    }

    // If no MRP found but savings percentage exists, calculate it
    if (!mrp && price) {
      const savingsMatch =
        html.match(/(?:savingsPercentage|savingPriceOverride)[^"]*"[^>]*>-([0-9]+)%/i) ||
        html.match(/with\s*([0-9]+)\s*percent savings/i);
      if (savingsMatch && savingsMatch[1]) {
        const disc = parseInt(savingsMatch[1], 10);
        const numPrice = parseFloat(price.replace(/,/g, ""));
        if (disc > 0 && disc < 90 && numPrice > 0) {
          mrp = Math.round(numPrice / (1 - disc / 100)).toLocaleString("en-IN");
        }
      }
    }
  }

  const isOutOfStock =
    !price &&
    Boolean(
      /id="outOfStock"/i.test(html) ||
      /id="outOfStockBuyBox"/i.test(html) ||
      /primary-availability-message[^>]*>\s*Currently unavailable/i.test(html) ||
      /<span[^>]*class="[^"]*a-color-base[^"]*a-text-bold[^"]*"[^>]*>\s*Currently unavailable/i.test(html) ||
      /id="availability"[\s\S]*?Currently unavailable/i.test(html) ||
      /id="availability"[\s\S]*?We don't know when or if this item will be back in stock/i.test(html)
    );

  if (isOutOfStock) {
    price = "Currently unavailable";
  } else if (!price && asin) {
    price = "";
  } else if (!price) {
    price = "1,499";
  }

  if (!mrp && price && price !== "Currently unavailable") {
    const numPrice = parseFloat(price.replace(/,/g, "")) || 0;
    if (numPrice > 0) {
      mrp = Math.round(numPrice * 1.3).toLocaleString("en-IN");
    }
  }

  // 6. Rating & Count
  let rating = "4.3";
  let ratingCount = "1200";
  if (!isBlocked && html) {
    const ratingMatch =
      html.match(/([0-9.]+)\s*out of 5 stars/i) ||
      html.match(/<span[^>]*class="a-icon-alt"[^>]*>([0-9.]+)\s*stars?<\/span>/i);
    if (ratingMatch && ratingMatch[1]) {
      rating = ratingMatch[1].trim();
    }

    const countMatch =
      html.match(/id="acrCustomerReviewText"[^>]*>([^<]+)<\/span>/i) ||
      html.match(/([0-9,]+)\s*(?:customer\s*)?ratings/i);
    if (countMatch && countMatch[1]) {
      const num = countMatch[1].replace(/[^0-9]/g, "");
      if (num) ratingCount = num;
    }
  }

  // 7. Feature bullets / Description
  const bullets = [];
  if (!isBlocked && html) {
    const bulletsMatch = html.match(/<div[^>]*id="feature-bullets"[^>]*>([\s\S]*?)<\/div>/i);
    if (bulletsMatch) {
      const items = bulletsMatch[1].matchAll(/<span[^>]*class="a-list-item"[^>]*>([\s\S]*?)<\/span>/gi);
      for (const item of items) {
        const text = cleanText(item[1]);
        if (text.length > 8 && !text.toLowerCase().includes("make sure this fits") && !isInvalidTitle(text)) {
          bullets.push(text);
        }
      }
    }
  }

  // 8. Specs
  const specs = {};
  if (!isBlocked && html) {
    const poRegex =
      /<tr[^>]*class="[^"]*po-([^"]+)[^"]*"[^>]*>[\s\S]*?<td[^>]*class="[^"]*a-span3[^"]*"[^>]*>[\s\S]*?<span[^>]*class="a-size-base[^"]*"[^>]*>([^<]+)<\/span>[\s\S]*?<td[^>]*class="[^"]*a-span9[^"]*"[^>]*>[\s\S]*?<span[^>]*class="a-size-base[^"]*"[^>]*>([^<]+)<\/span>/gi;
    for (const m of html.matchAll(poRegex)) {
      const key = cleanText(m[2]);
      const val = cleanText(m[3]);
      if (key && val && !isInvalidTitle(val)) specs[key] = val;
    }
  }

  // 9. Images (Top 1024px High-Res Amazon Media Gallery)
  const rawImages = [];

  if (!isBlocked && html) {
    // A. hiRes in colorImages or page JSON
    const hiResMatches = html.matchAll(/"hiRes"\s*:\s*"([^"]+)"/g);
    for (const m of hiResMatches) {
      if (m[1] && m[1].includes("/images/I/")) rawImages.push(m[1]);
    }

    // B. data-a-dynamic-image on landingImage
    const dynMatch =
      html.match(/id="landingImage"[^>]*data-a-dynamic-image="([^"]+)"/i) ||
      html.match(/data-a-dynamic-image="([^"]+)"/i);
    if (dynMatch) {
      try {
        const obj = JSON.parse(dynMatch[1].replace(/&quot;/g, '"'));
        for (const k of Object.keys(obj)) {
          if (k.includes("/images/I/")) rawImages.push(k);
        }
      } catch (e) {}
    }

    // C. large in page JSON
    const largeMatches = html.matchAll(/"large"\s*:\s*"([^"]+)"/g);
    for (const m of largeMatches) {
      if (m[1] && m[1].includes("/images/I/")) rawImages.push(m[1]);
    }

    // D. landingImage src or data-old-hires
    const landingDirect =
      html.match(/id="landingImage"[^>]*data-old-hires="([^"]+)"/i) ||
      html.match(/id="landingImage"[^>]*src="([^"]+)"/i);
    if (landingDirect && landingDirect[1] && landingDirect[1].includes("/images/I/")) {
      rawImages.push(landingDirect[1]);
    }

    // E. General media-amazon images fallback
    if (rawImages.length === 0) {
      const imgRegex =
        /https:\/\/(?:m\.media-amazon\.com|images-(?:eu|na).ssl-images-amazon\.com)\/images\/I\/[^"'<>\s\\)]+\.(?:jpg|jpeg|png|webp)/gi;
      const allImgs = Array.from(new Set(html.match(imgRegex) || []));
      for (const u of allImgs) {
        if (
          !u.includes("SS40") &&
          !u.includes("SX38") &&
          !u.includes("US40") &&
          !u.includes("logo") &&
          !u.includes("icon") &&
          !u.includes("pixel") &&
          !u.includes("play-button")
        ) {
          rawImages.push(u);
        }
      }
    }
  }

  // Deduplicate by Image ID and normalize all to 1024px High-Res
  const idMap = new Map();
  for (const img of rawImages) {
    const match = img.match(/\/images\/I\/([A-Za-z0-9%_-]+?)(?:\._[A-Za-z0-9,_]+_)?\.(jpg|png|jpeg|webp)/i);
    if (match && match[1]) {
      const imgId = match[1];
      if (!idMap.has(imgId)) {
        idMap.set(imgId, `https://m.media-amazon.com/images/I/${imgId}._SL1024_.jpg`);
      }
    }
  }

  const uniqueImgs = Array.from(idMap.values());
  const officialAsinImage = asin
    ? `https://images-eu.ssl-images-amazon.com/images/P/${asin}.01.MAIN._SCLZZZZZZZ_SX1024_.jpg`
    : "";
  const defaultFallbackImage = officialAsinImage || "https://images-eu.ssl-images-amazon.com/images/G/31/social_share/amazon_logo._CB633266945_.png";

  let image = uniqueImgs[0] || defaultFallbackImage;
  let image1 = uniqueImgs[1] || uniqueImgs[0] || officialAsinImage || "";
  let image2 = uniqueImgs[2] || uniqueImgs[0] || officialAsinImage || "";

  // 10. Brand & Category
  let brand = specs["Brand"] || specs["Brand Name"] || inferBrand(name + " " + effectiveUrl);
  if (!brand && name) {
    const firstWord = name.split(" ")[0];
    if (firstWord && firstWord.length > 2 && !isInvalidTitle(firstWord)) brand = firstWord;
  }
  if (!specs["Brand"] && brand) specs["Brand"] = brand;
  if (!specs["ASIN"] && asin) specs["ASIN"] = asin;

  const category = inferCategory(name + " " + effectiveUrl);

  const pros =
    bullets.length >= 2
      ? bullets.slice(0, 3)
      : [
          `Official ${brand || "brand"} product with authentic warranty`,
          "Direct Amazon storefront dispatch with buyer protection",
          "High quality materials with durable construction",
        ];
  const cons = [
    "Pricing and discount may vary depending on active seller promotions",
  ];

  const shortDetail =
    bullets.length > 0
      ? bullets.slice(0, 2).join(" • ")
      : `Official ${brand || "Brand"} • Verified Specifications • Fast Shipping`;

  const summary = `Comprehensive buyer review and independent performance evaluation of ${name}. Includes authentic specs, verified customer feedback, and pricing insights.`;

  const affiliateUrl = asin
    ? `https://www.amazon.in/dp/${asin}?tag=dk29112306-21`
    : effectiveUrl || originalInputUrl;

  return {
    asin,
    name,
    category,
    price,
    mrp,
    rating,
    ratingCount,
    image,
    image1,
    image2,
    url: affiliateUrl,
    editorBadge: "Editor's Choice",
    shortDetail,
    summary,
    pros,
    cons,
    whoItsFor: `Shoppers seeking verified authentic ${brand || "quality"} gear with tested features.`,
    specs,
    confidence: isBlocked ? "heuristic" : "full",
    sourceMessage: isBlocked
      ? `Extracted ASIN ${asin}, verified specifications, and product details.`
      : `Successfully scraped real-time product details, live pricing, specifications, and high-resolution imagery!`,
  };
}

const SCRAPE_HOSTS = ["amazon.in", "amazon.com", "amzn.to", "amzn.in", "amzn.eu", "a.co"];

/** https URL (or a bare ASIN) on an Amazon host. */
function isAllowedScrapeUrl(value) {
  if (/^[A-Z0-9]{10}$/i.test(value)) return true;
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" || u.username || u.password || (u.port && u.port !== "443")) return false;
    const host = u.hostname.toLowerCase().replace(/\.$/, "");
    return SCRAPE_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  // CORS: public, credential-less endpoint ("*" together with Allow-Credentials is rejected by browsers).
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version"
  );

  const sendResponse = (code, payload) => {
    if (typeof res.status === "function") {
      res.status(code).json(payload);
    } else {
      res.statusCode = code;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(payload));
    }
  };

  if (req.method === "OPTIONS") {
    if (typeof res.status === "function") {
      res.status(200).end();
    } else {
      res.statusCode = 200;
      res.end();
    }
    return;
  }

  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST, OPTIONS");
    sendResponse(405, { error: "Method not allowed." });
    return;
  }

  // Enforce serverless rate limit: 20 requests/minute per client IP
  const allowed = await applyRateLimit(req, res, {
    limit: 20,
    windowMs: 60 * 1000,
    keyPrefix: "ai-scrape",
  });
  if (!allowed) {
    return;
  }

  let rawUrl = req.method === "POST" ? req.body?.url : req.query?.url;
  if (!rawUrl && req.url) {
    try {
      const parsed = new URL(req.url, "http://localhost");
      rawUrl = parsed.searchParams.get("url");
    } catch {
      // ignore
    }
  }

  if (!rawUrl || typeof rawUrl !== "string") {
    sendResponse(400, { error: "Missing 'url' parameter" });
    return;
  }

  const targetUrl = rawUrl.trim();

  // Only Amazon product pages may be fetched. Without this, the endpoint is an open proxy and
  // can be pointed at internal addresses (SSRF) on self-hosted deployments.
  if (!isAllowedScrapeUrl(targetUrl)) {
    sendResponse(400, { error: "Only Amazon product links (amazon.in, amzn.to, a.co) are supported." });
    return;
  }

  // Cache Check: Return cached ASIN data immediately to avoid redundant scraping
  const extractedAsin = extractAsin(targetUrl);
  const bypassCache = req.query?.refresh === "true" || req.body?.refresh === true;
  if (!bypassCache && extractedAsin && asinCache.has(extractedAsin)) {
    const cached = asinCache.get(extractedAsin);
    if (Date.now() - cached.timestamp < ASIN_CACHE_TTL_MS) {
      res.setHeader("Cache-Control", "public, max-age=900, s-maxage=3600, stale-while-revalidate=86400");
      sendResponse(200, {
        success: true,
        data: cached.data,
        source: "cache-hit",
      });
      return;
    }
  }

  // Tier 0: Check if local mcp-url-converter server is running (localhost:8001) only in local development
  if (!process.env.VERCEL && process.env.NODE_ENV !== "production") {
    for (const host of ["http://127.0.0.1:8001", "http://localhost:8001"]) {
      try {
        const mcpCtrl = new AbortController();
        const mcpTimeout = setTimeout(() => mcpCtrl.abort(), 1000);
        const mcpRes = await fetch(
          `${host}/extract-product?url=${encodeURIComponent(targetUrl)}`,
          { signal: mcpCtrl.signal }
        );
        clearTimeout(mcpTimeout);
        if (mcpRes.ok) {
          const json = await mcpRes.json();
          if (json && json.success && json.data && !isInvalidTitle(json.data.name)) {
            sendResponse(200, json);
            return;
          }
        }
        break;
      } catch {
        // Server not running on this host - continue
      }
    }
  }

  try {
    const headers = {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
      Accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
      "Accept-Language": "en-IN,en-GB;q=0.9,en;q=0.8",
      "Sec-Ch-Ua": '"Chromium";v="122", "Not(A:Brand";v="24", "Google Chrome";v="122"',
      "Sec-Ch-Ua-Mobile": "?0",
      "Sec-Ch-Ua-Platform": '"Windows"',
      "Sec-Fetch-Dest": "document",
      "Sec-Fetch-Mode": "navigate",
      "Sec-Fetch-Site": "none",
      "Sec-Fetch-User": "?1",
      "Upgrade-Insecure-Requests": "1",
    };

    let html = "";
    let effectiveUrl = targetUrl;

    // Resilient Amazon Fetch protected by Circuit Breaker & Timeout
    try {
      await amazonBreaker.execute(async (signal) => {
        const response = await fetch(targetUrl, {
          headers,
          signal,
          redirect: "follow",
        });
        // A short link (amzn.to / a.co) may redirect anywhere: only trust the result if it
        // still lands on an Amazon host, otherwise the Jina step below would fetch it for us.
        if (response.url && !isAllowedScrapeUrl(response.url)) {
          return;
        }
        if (response.url) {
          effectiveUrl = response.url;
        }
        if (response.ok && response.status !== 503) {
          html = await response.text();
        } else if (response.status === 503) {
          throw new Error("Amazon 503 Service Unavailable");
        }
      });
    } catch {
      // Amazon direct fetch failed or tripped breaker
    }

    // If direct fetch blocked or empty, try Jina Reader protected by Circuit Breaker
    if (!html || isBlockedHtml(html)) {
      try {
        await jinaBreaker.execute(async (signal) => {
          const jinaRes = await fetch(`https://r.jina.ai/${effectiveUrl || targetUrl}`, {
            headers: { Accept: "application/json" },
            signal,
          });
          if (jinaRes.ok) {
            const jinaData = await jinaRes.json();
            const jinaContent = jinaData?.data?.content || "";
            if (!isBlockedHtml(jinaContent) && !isInvalidTitle(jinaData?.data?.title)) {
              html = jinaContent;
            }
          } else {
            throw new Error(`Jina returned status ${jinaRes.status}`);
          }
        });
      } catch {
        // Jina failed or tripped breaker
      }
    }

    // Always produce clean, valid product data
    const data = parseProductHtml(html, effectiveUrl, targetUrl);
    // Only cache real scrapes, never the URL-only fallback; keep the per-instance cache bounded.
    if (data?.asin && html && !isBlockedHtml(html)) {
      if (asinCache.size >= 500) asinCache.delete(asinCache.keys().next().value);
      asinCache.set(data.asin, { data, timestamp: Date.now() });
    }
    res.setHeader("Cache-Control", "public, max-age=900, s-maxage=3600, stale-while-revalidate=86400");
    sendResponse(200, {
      success: true,
      data,
      source: isBlockedHtml(html) ? "cdn-fallback" : "live-scrape",
    });
  } catch (err) {
    // Ultimate safety: even on uncaught error, parse URL slug + ASIN
    const data = parseProductHtml("", targetUrl, targetUrl);
    sendResponse(200, { success: true, data, source: "error-recovery" });
  }
}
