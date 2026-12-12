import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { formatINR, formatDate, formatDateTime } from "../utils/exactPriceHistory";
import type { PricePoint } from "../utils/exactPriceHistory";

interface PriceHistoryChartProps {
    /** Price changes, oldest first. The first point may be the price carried in at `start`. */
    points: PricePoint[];
    start: number;
    end: number;
    height?: number;
    lowest?: number;
    highest?: number;
    /** Real first-seen time of the price carried in at `start` */
    carriedFrom?: number | null;
}

// Design System 2.0 colours (tailwind.brand.cjs, yn-*)
const C = {
    line: "#1D4ED8", // yn-link
    grid: "#E2E8F0", // yn-line
    axis: "#475569", // yn-muted
    crosshair: "#8492A6", // yn-control
    low: "#047857", // yn-success
    high: "#B45309",
};

const FONT = 12;
const PAD_TOP = 14;
const PAD_RIGHT = 14;
const PAD_BOTTOM = 30;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** Round tick values: 1, 2, 2.5, 5 x 10^n, never finer than ₹1 */
function niceTicks(min: number, max: number, count = 5): number[] {
    const span = max - min || Math.abs(max) || 1;
    const raw = span / (count - 1);
    const mag = 10 ** Math.floor(Math.log10(raw));
    const step = Math.max(1, [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw);
    const first = Math.floor(min / step) * step;
    const ticks: number[] = [];
    for (let v = first; v <= max + step * 0.5 && ticks.length < 12; v += step) ticks.push(Math.round(v * 100) / 100);
    return ticks;
}

type TickUnit = "hour" | "day" | "month";

/** Calendar-aligned time ticks (whole hours, local midnights or 1st of month), at most `max` of them. */
function timeTicks(t0: number, t1: number, max: number): { ticks: number[]; unit: TickUnit } {
    const span = t1 - t0;
    const fits = (approx: number) => span / approx <= max;

    const hourStep = [1, 2, 3, 6, 12].find((h) => fits(h * HOUR));
    if (hourStep && span <= 2 * DAY) {
        const d = new Date(t0);
        d.setMinutes(0, 0, 0);
        if (d.getTime() < t0) d.setHours(d.getHours() + 1);
        while (d.getHours() % hourStep !== 0) d.setHours(d.getHours() + 1);
        const ticks: number[] = [];
        for (; d.getTime() <= t1; d.setHours(d.getHours() + hourStep)) ticks.push(d.getTime());
        return { ticks, unit: "hour" };
    }

    const dayStep = [1, 2, 3, 5, 7, 10, 14, 21, 28].find((n) => fits(n * DAY));
    if (dayStep && span <= 120 * DAY) {
        const d = new Date(t0);
        d.setHours(0, 0, 0, 0);
        if (d.getTime() < t0) d.setDate(d.getDate() + 1);
        const ticks: number[] = [];
        for (; d.getTime() <= t1; d.setDate(d.getDate() + dayStep)) ticks.push(d.getTime());
        return { ticks, unit: "day" };
    }

    const monthStep = [1, 2, 3, 6, 12].find((n) => fits(n * 30.4 * DAY)) ?? 12;
    const d = new Date(t0);
    d.setHours(0, 0, 0, 0);
    d.setDate(1);
    if (d.getTime() < t0) d.setMonth(d.getMonth() + 1);
    while (d.getMonth() % monthStep !== 0) d.setMonth(d.getMonth() + 1);
    const ticks: number[] = [];
    for (; d.getTime() <= t1; d.setMonth(d.getMonth() + monthStep)) ticks.push(d.getTime());
    return { ticks, unit: "month" };
}

function tickLabel(t: number, unit: TickUnit, multiYear: boolean): string {
    const d = new Date(t);
    if (unit === "hour") return d.toLocaleTimeString("en-IN", { hour: "numeric" });
    if (unit === "day") return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    return multiYear
        ? d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" })
        : d.toLocaleDateString("en-IN", { month: "short" });
}

export default function PriceHistoryChart({ points, start, end, height = 280, lowest, highest, carriedFrom = null }: PriceHistoryChartProps) {
    const wrapRef = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(640);
    const [hoverIdx, setHoverIdx] = useState<number | null>(null);
    const [hoverX, setHoverX] = useState<number | null>(null);
    const gradId = useId().replace(/:/g, "");

    // Responsive width
    useEffect(() => {
        const el = wrapRef.current;
        if (!el) return;
        const update = () => setWidth(Math.max(260, el.clientWidth));
        update();
        if (typeof ResizeObserver === "undefined") return;
        const ro = new ResizeObserver(update);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    const geo = useMemo(() => {
        const prices = points.map((p) => p.price);
        let lo = Math.min(...prices);
        let hi = Math.max(...prices);
        if (lo === hi) {
            lo *= 0.95;
            hi *= 1.05;
        } else {
            const pad = (hi - lo) * 0.15;
            lo -= pad;
            hi += pad;
        }
        const yTicksAll = niceTicks(Math.max(0, lo), hi);
        const yMin = Math.min(yTicksAll[0], lo);
        const yMax = Math.max(yTicksAll[yTicksAll.length - 1], hi);
        const yTicks = yTicksAll.filter((v) => v >= yMin && v <= yMax);

        // Left padding sized to the widest rupee label (≈0.62em per glyph at 12px)
        const longest = Math.max(...yTicks.map((v) => formatINR(v).length));
        const padLeft = Math.ceil(longest * FONT * 0.62) + 12;

        const innerW = width - padLeft - PAD_RIGHT;
        const innerH = height - PAD_TOP - PAD_BOTTOM;
        const t0 = start;
        const t1 = end > start ? end : start + DAY;

        const x = (t: number) => padLeft + ((t - t0) / (t1 - t0)) * innerW;
        const y = (v: number) => PAD_TOP + (1 - (v - yMin) / (yMax - yMin)) * innerH;

        // Step path: each price holds until the next change; the last one runs to `end`.
        let line = "";
        points.forEach((p, i) => {
            const px = x(p.t);
            const py = y(p.price);
            line += i === 0 ? `M${px},${py}` : `H${px}V${py}`;
        });
        const last = points[points.length - 1];
        const tail = `M${x(last.t)},${y(last.price)}H${x(t1)}`;
        const area = `${line}H${x(t1)}V${PAD_TOP + innerH}H${x(points[0].t)}Z`;

        const { ticks, unit } = timeTicks(t0, t1, Math.max(2, Math.floor(innerW / 64)));
        const multiYear = new Date(t0).getFullYear() !== new Date(t1).getFullYear();

        return { padLeft, innerW, innerH, x, y, line, tail, area, yTicks, xTicks: ticks, unit, multiYear, t0, t1 };
    }, [points, start, end, width, height]);

    /** Index of the price in effect at time t */
    const indexAt = (t: number) => {
        let idx = 0;
        for (let i = 0; i < points.length && points[i].t <= t; i++) idx = i;
        return idx;
    };

    const handlePointer = (e: PointerEvent<SVGSVGElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const px = ((e.clientX - rect.left) / rect.width) * width;
        const clamped = Math.min(Math.max(px, geo.padLeft), geo.padLeft + geo.innerW);
        const t = geo.t0 + ((clamped - geo.padLeft) / geo.innerW) * (geo.t1 - geo.t0);
        setHoverIdx(indexAt(t));
        setHoverX(clamped);
    };

    // Keyboard: arrow keys step through each recorded price
    const handleKey = (e: KeyboardEvent<SVGSVGElement>) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        const next = hoverIdx === null ? points.length - 1 : hoverIdx + (e.key === "ArrowRight" ? 1 : -1);
        const idx = Math.min(points.length - 1, Math.max(0, next));
        setHoverIdx(idx);
        setHoverX(geo.x(points[idx].t));
    };

    const clearHover = () => {
        setHoverIdx(null);
        setHoverX(null);
    };

    const last = points[points.length - 1];
    const tailUnverified = last.source === "catalog";
    const hovered = hoverIdx !== null ? points[hoverIdx] : null;
    const hoveredUntil = hoverIdx !== null && hoverIdx + 1 < points.length ? points[hoverIdx + 1].t : null;
    const tooltipLeft = hoverX !== null ? Math.min(Math.max(hoverX, 95), width - 95) : 0;
    const showRange = lowest !== undefined && highest !== undefined && lowest !== highest;
    const xRight = geo.padLeft + geo.innerW;

    let sinceText = "";
    if (hovered && hoverIdx !== null) {
        if (hoverIdx === 0 && carriedFrom !== null) sinceText = `Since ${formatDateTime(carriedFrom)}`;
        else if (hovered.source === "catalog") sinceText = `Price check ${formatDateTime(hovered.t)}`;
        else if (hoverIdx === 0) sinceText = `Recorded ${formatDateTime(hovered.t)}`;
        else sinceText = `Changed ${formatDateTime(hovered.t)}`;
    }
    const untilText = hoveredUntil ? `until ${formatDateTime(hoveredUntil)}` : tailUnverified ? "not re-checked since" : "until now";

    return (
        <div ref={wrapRef} className="relative w-full select-none">
            <svg
                width="100%"
                height={height}
                viewBox={`0 0 ${width} ${height}`}
                role="img"
                aria-label={`Price history chart from ${formatDate(geo.t0)} to ${formatDate(geo.t1)}: ${points.length} recorded ${
                    points.length === 1 ? "price" : "prices"
                }, latest ${formatINR(last.price)}. Use left and right arrow keys to read each price.`}
                tabIndex={0}
                onPointerMove={handlePointer}
                onPointerDown={handlePointer}
                onPointerLeave={clearHover}
                onKeyDown={handleKey}
                onBlur={clearHover}
                className="outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-xl touch-pan-y"
            >
                <defs>
                    <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={C.line} stopOpacity="0.16" />
                        <stop offset="100%" stopColor={C.line} stopOpacity="0" />
                    </linearGradient>
                </defs>

                {/* Grid + Y axis (rupees) */}
                {geo.yTicks.map((v) => (
                    <g key={v}>
                        <line x1={geo.padLeft} x2={xRight} y1={geo.y(v)} y2={geo.y(v)} stroke={C.grid} strokeDasharray="3 4" />
                        <text x={geo.padLeft - 8} y={geo.y(v)} textAnchor="end" dominantBaseline="middle" fontSize={FONT} fill={C.axis}>
                            {formatINR(v)}
                        </text>
                    </g>
                ))}

                {/* X axis (calendar-aligned) */}
                <line x1={geo.padLeft} x2={xRight} y1={PAD_TOP + geo.innerH} y2={PAD_TOP + geo.innerH} stroke={C.grid} />
                {geo.xTicks.map((t) => {
                    const tx = geo.x(t);
                    const anchor = tx - geo.padLeft < 24 ? "start" : xRight - tx < 24 ? "end" : "middle";
                    return (
                        <g key={t}>
                            <line x1={tx} x2={tx} y1={PAD_TOP + geo.innerH} y2={PAD_TOP + geo.innerH + 4} stroke={C.grid} />
                            <text x={tx} y={height - 8} textAnchor={anchor} fontSize={FONT} fill={C.axis}>
                                {tickLabel(t, geo.unit, geo.multiYear)}
                            </text>
                        </g>
                    );
                })}

                {/* Lowest / highest reference lines */}
                {showRange && lowest !== undefined && highest !== undefined && (
                    <>
                        <line x1={geo.padLeft} x2={xRight} y1={geo.y(lowest)} y2={geo.y(lowest)} stroke={C.low} strokeDasharray="2 3" opacity={0.8} />
                        <line x1={geo.padLeft} x2={xRight} y1={geo.y(highest)} y2={geo.y(highest)} stroke={C.high} strokeDasharray="2 3" opacity={0.8} />
                    </>
                )}

                <path d={geo.area} fill={`url(#${gradId})`} />
                <path d={geo.line} fill="none" stroke={C.line} strokeWidth={2.25} strokeLinejoin="round" />
                {/* After the latest price: solid if tracking would have caught a change, dashed if it is a one-off price check */}
                <path
                    d={geo.tail}
                    fill="none"
                    stroke={C.line}
                    strokeWidth={2.25}
                    strokeDasharray={tailUnverified ? "5 5" : undefined}
                    opacity={tailUnverified ? 0.7 : 1}
                />

                {/* A dot at every recorded price */}
                {points.map((p, i) => (
                    <circle key={`${p.t}-${i}`} cx={geo.x(p.t)} cy={geo.y(p.price)} r={points.length > 60 ? 2 : 3.5} fill="#fff" stroke={C.line} strokeWidth={1.75} />
                ))}

                {/* "Now" marker */}
                {!tailUnverified && <circle cx={geo.x(geo.t1)} cy={geo.y(last.price)} r={4} fill={C.line} />}

                {/* Hover crosshair */}
                {hovered && hoverX !== null && (
                    <g pointerEvents="none">
                        <line x1={hoverX} x2={hoverX} y1={PAD_TOP} y2={PAD_TOP + geo.innerH} stroke={C.crosshair} strokeDasharray="3 3" />
                        <circle cx={hoverX} cy={geo.y(hovered.price)} r={5} fill={C.line} stroke="#fff" strokeWidth={2} />
                    </g>
                )}
            </svg>

            {/* Tooltip with the exact value */}
            {hovered && hoverX !== null && (
                <div
                    role="status"
                    aria-live="polite"
                    className="pointer-events-none absolute top-1 -translate-x-1/2 rounded-xl bg-yn-inverse text-white px-3 py-2 shadow-yn-lg text-xs leading-snug whitespace-nowrap"
                    style={{ left: `${(tooltipLeft / width) * 100}%` }}
                >
                    <div className="text-sm font-black">{formatINR(hovered.price)}</div>
                    <div className="text-yn-inv-muted mt-0.5">{sinceText}</div>
                    <div className="text-yn-inv-muted">{untilText}</div>
                </div>
            )}
        </div>
    );
}
