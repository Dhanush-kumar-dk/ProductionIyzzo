/**
 * Turns a product photo on a white background into a transparent PNG (data URL), in the browser.
 *
 * How: flood-fill from the image border through near-white pixels and make them transparent,
 * so white parts *inside* the product (e.g. a white phone) are kept. Edges get a soft fade.
 * Photos whose border is mostly not white (lifestyle shots) are reported as not cut out.
 *
 * Needs the image host to send CORS headers (m.media-amazon.com sends `*`). Results are cached.
 */

export interface Cutout {
  /** PNG data URL with a transparent background (or the original URL if not cut out). */
  src: string;
  /** True when the background was white and has been removed. */
  ok: boolean;
}

const MAX_SIZE = 640; // px on the long side: plenty for the hero, fast to process
const WHITE = 236; // channel value treated as background white
const SOFT = 212; // between SOFT and WHITE: partially transparent edge
const MIN_WHITE_BORDER = 0.6; // share of border pixels that must be white to count as a cutout

const cache = new Map<string, Promise<Cutout>>();

export function cutoutImage(url: string): Promise<Cutout> {
  const hit = cache.get(url);
  if (hit) return hit;
  const job = run(url).catch(() => ({ src: url, ok: false }));
  cache.set(url, job);
  return job;
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`image load failed: ${url}`));
    img.src = url;
  });
}

async function run(url: string): Promise<Cutout> {
  const img = await loadImage(url);
  const scale = Math.min(1, MAX_SIZE / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { src: url, ok: false };
  ctx.drawImage(img, 0, 0, w, h);

  const data = ctx.getImageData(0, 0, w, h); // throws if CORS is missing -> caught by caller
  const px = data.data;
  const lightness = (i: number) => Math.min(px[i], px[i + 1], px[i + 2]);

  // How much of the border is white? Lifestyle photos fail this check.
  let borderWhite = 0;
  let borderTotal = 0;
  const countBorder = (x: number, y: number) => {
    borderTotal++;
    if (lightness((y * w + x) * 4) >= WHITE) borderWhite++;
  };
  for (let x = 0; x < w; x++) { countBorder(x, 0); countBorder(x, h - 1); }
  for (let y = 1; y < h - 1; y++) { countBorder(0, y); countBorder(w - 1, y); }
  if (borderWhite / borderTotal < MIN_WHITE_BORDER) return { src: url, ok: false };

  // Flood fill from the border through background-ish pixels.
  const visited = new Uint8Array(w * h);
  const stack: number[] = [];
  const pushIfBg = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const p = y * w + x;
    if (visited[p]) return;
    if (lightness(p * 4) < SOFT) return;
    visited[p] = 1;
    stack.push(p);
  };
  for (let x = 0; x < w; x++) { pushIfBg(x, 0); pushIfBg(x, h - 1); }
  for (let y = 0; y < h; y++) { pushIfBg(0, y); pushIfBg(w - 1, y); }

  while (stack.length) {
    const p = stack.pop()!;
    const i = p * 4;
    const l = lightness(i);
    // Fully white -> transparent; light grey edge -> partly transparent (anti-aliased edge).
    px[i + 3] = l >= WHITE ? 0 : Math.round(255 * (1 - (l - SOFT) / (WHITE - SOFT)));
    if (l < WHITE) continue; // don't spread past the soft edge into the product
    const x = p % w;
    const y = (p - x) / w;
    pushIfBg(x + 1, y);
    pushIfBg(x - 1, y);
    pushIfBg(x, y + 1);
    pushIfBg(x, y - 1);
  }

  ctx.putImageData(data, 0, 0);
  return { src: canvas.toDataURL("image/png"), ok: true };
}
