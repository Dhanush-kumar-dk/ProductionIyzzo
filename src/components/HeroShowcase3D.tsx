import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { Product } from "../data/products";
import { getProductPath } from "../data/products";
import { calculateProductPricing } from "../utils/pricing";
import { cutoutImage } from "../utils/cutoutImage";

/**
 * Interactive 3D showcase for the hero (pure CSS 3D, no WebGL library):
 * - the stack of top picks tilts toward the mouse (smoothed with rAF, mouse only),
 * - clicking a back card brings it to the front (nothing rotates on its own),
 * - a thin orbit ring circles the front product.
 * Honors prefers-reduced-motion: no tilt, no float, no orbit spin.
 */

// Where each card sits in 3D space, by slot (0 = front).
const SLOTS = [
  "translate(-50%, -50%) translate3d(0, 0, 70px)",
  "translate(-50%, -50%) translate3d(-66%, -12%, -90px) rotateY(24deg) rotateZ(-6deg) scale(0.68)",
  "translate(-50%, -50%) translate3d(66%, 10%, -140px) rotateY(-24deg) rotateZ(6deg) scale(0.62)",
];

interface ShowcaseItem {
  product: Product;
  /** Transparent PNG cut-out of the product photo */
  src: string;
}

/**
 * `picks` are candidates, best first. Each photo is turned into a transparent PNG
 * (utils/cutoutImage); the first three that cut out cleanly are shown, so lifestyle
 * photos without a white background are skipped. If none cut out, the top three
 * originals are used.
 */
export default function HeroShowcase3D({ picks }: { picks: Product[] }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [items, setItems] = useState<ShowcaseItem[]>([]);
  // order[slot] = index into items
  const [order, setOrder] = useState<number[]>([]);
  const topPickId = picks[0]?.id;
  const pickKey = picks.map((p) => `${p.id}:${p.image}`).join("|");

  useEffect(() => {
    let cancelled = false;
    const candidates = picks.filter((p) => p.image);
    Promise.all(candidates.map((p) => cutoutImage(p.image))).then((cutouts) => {
      if (cancelled) return;
      let chosen = candidates
        .map((product, i) => ({ product, src: cutouts[i].src, ok: cutouts[i].ok }))
        .filter((c) => c.ok);
      if (!chosen.length) chosen = candidates.map((product) => ({ product, src: product.image, ok: false }));
      const next = chosen.slice(0, SLOTS.length).map(({ product, src }) => ({ product, src }));
      setItems(next);
      setOrder(next.map((_, i) => i));
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- pickKey captures the relevant parts of picks
  }, [pickKey]);

  // Pointer-driven tilt + glare, written to CSS variables (no React re-renders per frame).
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const host = (stage.closest("section") as HTMLElement | null) ?? stage;

    let targetX = 0, targetY = 0, curX = 0, curY = 0, raf = 0;
    const clamp = (v: number) => Math.max(-1, Math.min(1, v));

    const tick = () => {
      curX += (targetX - curX) * 0.08;
      curY += (targetY - curY) * 0.08;
      stage.style.setProperty("--ry", `${(curX * 14).toFixed(2)}deg`);
      stage.style.setProperty("--rx", `${(-curY * 10).toFixed(2)}deg`);
      stage.style.setProperty("--gx", `${(50 + curX * 50).toFixed(1)}%`);
      stage.style.setProperty("--gy", `${(50 + curY * 50).toFixed(1)}%`);
      stage.style.setProperty("--sx", `${(-curX * 24).toFixed(1)}px`);
      if (Math.abs(targetX - curX) > 0.001 || Math.abs(targetY - curY) > 0.001) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return; // touch: keep the stage still while scrolling
      const r = stage.getBoundingClientRect();
      targetX = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2));
      targetY = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2));
      kick();
    };
    const onLeave = () => {
      targetX = 0;
      targetY = 0;
      kick();
    };

    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    return () => {
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(raf);
    };
  }, []);

  // The stage itself always renders (keeps its space and the tilt listener); products appear
  // once their cut-outs are ready (usually well under a second).
  const bringToFront = (itemIndex: number) =>
    setOrder((prev) => [itemIndex, ...prev.filter((i) => i !== itemIndex)]);

  return (
    <div
      ref={stageRef}
      className="relative hidden h-[500px] w-full max-w-[720px] justify-self-center [perspective:1400px] lg:block"
    >
      <div
        className="pointer-events-none absolute inset-0 [transform-style:preserve-3d] [transform:rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))]"
      >
        {/* Back glow disc */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] rounded-full bg-white/70 blur-2xl [transform:translate(-50%,-50%)_translateZ(-220px)]"
        />

        {/* Orbit rings around the front product */}
        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 [transform-style:preserve-3d] [transform:translate(-50%,-50%)_translate3d(0,150px,70px)]">
          <div className="yn-orbit relative h-[440px] w-[440px] rounded-full border-2 border-yn-ink/25">
            <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-yn-ink shadow-[0_0_0_4px_rgba(17,17,17,0.08)]" />
          </div>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 [transform-style:preserve-3d] [transform:translate(-50%,-50%)_translate3d(0,150px,-30px)]">
          <div className="yn-orbit yn-orbit-slow relative h-[520px] w-[520px] rounded-full border border-dashed border-yn-ink/20" />
        </div>

        {/* Floor shadow under the front card, shifts opposite the tilt */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-6 left-1/2 h-10 w-[300px] rounded-[50%] bg-yn-ink/15 blur-xl [transform:translateX(calc(-50%+var(--sx,0px)))_translateZ(-60px)]"
        />

        {order.map((itemIndex, slot) => {
          const item = items[itemIndex];
          if (!item) return null;
          const { product, src } = item;
          const isFront = slot === 0;
          return (
            <div
              key={product.id}
              className="pointer-events-auto absolute left-1/2 top-1/2 w-[340px] transition-transform duration-700 [transition-timing-function:cubic-bezier(0.2,0.8,0.2,1)] [transform-style:preserve-3d] motion-reduce:transition-none"
              style={{ transform: SLOTS[slot], zIndex: SLOTS.length - slot }}
            >
              <div className={isFront ? "" : "yn-float"} style={{ animationDelay: `${slot * -2.2}s` }}>
                {isFront ? (
                  <FrontCard product={product} src={src} isTopPick={product.id === topPickId} />
                ) : (
                  <button
                    type="button"
                    onClick={() => bringToFront(itemIndex)}
                    aria-label={`Show ${product.name}`}
                    title={product.name}
                    className="block w-full rounded-2xl opacity-85 transition hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yn-action"
                  >
                    {/* Transparent PNG cut-out: no card, just the product. */}
                    <img
                      src={src}
                      alt=""
                      className="aspect-square w-full object-contain drop-shadow-[0_24px_24px_rgba(17,17,17,0.18)]"
                    />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {items.length > 1 && (
        <p className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap text-xs text-yn-subtle">
          Tap a product behind to bring it forward
        </p>
      )}
    </div>
  );
}

function FrontCard({ product, src, isTopPick }: { product: Product; src: string; isTopPick: boolean }) {
  const pricing = calculateProductPricing(product.price, product.mrp);
  return (
    <Link
      to={getProductPath(product)}
      state={{ product }}
      aria-label={`${isTopPick ? "Editor's top pick" : "Top rated"}: ${product.name}`}
      className="group relative block"
    >
      {/* No card box: badge, floating product image, then name and price as plain text. */}
      <div className="mb-2 flex items-center justify-between">
        <span className="rounded-full bg-yn-ink px-3 py-1 text-[11px] font-medium uppercase tracking-label text-white">
          {isTopPick ? "Editor’s pick" : "Top rated"}
        </span>
        {product.yearnitScore && (
          <span className="text-sm font-semibold">
            {product.yearnitScore.toFixed(1)}
            <span className="text-yn-subtle">/10</span>
          </span>
        )}
      </div>
      <img
        src={src}
        alt=""
        className="aspect-square w-full object-contain drop-shadow-[0_36px_32px_rgba(17,17,17,0.22)] transition duration-700 group-hover:scale-[1.05] motion-reduce:transition-none"
      />
      <div className="mt-2 flex items-start justify-between gap-4">
        <p className="line-clamp-2 text-sm font-medium leading-5 text-yn-ink group-hover:underline group-hover:underline-offset-4">
          {product.name}
        </p>
        {pricing.formattedPrice && <span className="whitespace-nowrap text-sm font-semibold">{pricing.formattedPrice}</span>}
      </div>
    </Link>
  );
}
