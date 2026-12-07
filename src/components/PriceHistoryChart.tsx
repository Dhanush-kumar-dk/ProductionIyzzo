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

const PAD = { top: 16, right: 16, bottom: 30, left: 66 };
const DAY = 86_400_000;

/** Round tick values: 1, 2, 2.5, 5 x 10^n */
function niceTicks(min: number, max: number, count = 5): number[] {
    const span = max - min || Math.abs(max) || 1;
    const raw = span / (count - 1);
    const mag = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
    const first = Math.floor(min / step) * step;
    const ticks: number[] = [];
    for (let v = first; v <= max + step * 0.5; v += step) ticks.push(Math.round(v * 100) / 100);
    return ticks;
}

function timeLabel(t: number, span: number): string {
    const d = new Date(t);
    if (span <= 2 * DAY) return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
    if (span <= 200 * DAY) return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    return d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
}

export default function PriceHistoryChart({ points, start, end, height = 280, lowest, highest, carriedFrom = null }: PriceHistoryChartProps) {
    const wrapRef = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(640);
    const [hoverIdx, setHoverIdx] = useState<number | null>(null);
    const [hoverX, setHoverX] = useState<number | null>(null);
    const gradId = useId();

    // Responsive width
    useEffect(() => {
        const el = wrapRef.current;
        if (!el) return;
        const update = () => setWidth(Math.max(280, el.clientWidth));
        update();
        if (typeof ResizeObserver === "undefined") return;
        const ro = new ResizeObserver(update);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    const geo = useMemo(() => {
        const innerW = width - PAD.left - PAD.right;
        const innerH = height - PAD.top - PAD.bottom;
        const prices = points.map((p) => p.price);
        let lo = Math.min(...prices);
        let hi = Math.max(...prices);
        if (lo === hi) {
            lo *= 0.95;
            hi *= 1.05;
        } else {
            const pad = (hi - lo) * 0.12;
            lo -= pad;
            hi += pad;
        }
        const yTicks = niceTicks(Math.max(0, lo), hi);
        const yMin = Math.min(yTicks[0], lo);
        const yMax = Math.max(yTicks[yTicks.length - 1], hi);
        const t0 = start;
        const t1 = end > start ? end : start + DAY;

        const x = (t: number) => PAD.left + ((t - t0) / (t1 - t0)) * innerW;
        const y = (v: number) => PAD.top + (1 - (v - yMin) / (yMax - yMin)) * innerH;

        // Step path: each price holds until the next change, the last one until `end`.
        let line = "";
        points.forEach((p, i) => {
            const px = x(p.t);
            const py = y(p.price);
            line += i === 0 ? `M${px},${py}` : `H${px}V${py}`;
        });
        line += `H${x(t1)}`;
        const area = `${line}V${PAD.top + innerH}H${x(points[0].t)}Z`;

        const xCount = Math.max(2, Math.min(6, Math.floor(innerW / 110)));
        const xTicks = Array.from({ length: xCount }, (_, i) => t0 + ((t1 - t0) * i) / (xCount - 1));

        return { innerW, innerH, x, y, line, area, yTicks: yTicks.filter((v) => v >= yMin && v <= yMax), xTicks, t0, t1 };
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
        const clamped = Math.min(Math.max(px, PAD.left), PAD.left + geo.innerW);
        const t = geo.t0 + ((clamped - PAD.left) / geo.innerW) * (geo.t1 - geo.t0);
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

    const hovered = hoverIdx !== null ? points[hoverIdx] : null;
    const hoveredUntil = hoverIdx !== null && hoverIdx + 1 < points.length ? points[hoverIdx + 1].t : null;
    const span = geo.t1 - geo.t0;
    const tooltipLeft = hoverX !== null ? Math.min(Math.max(hoverX, 90), width - 90) : 0;

    return (
        <div ref={wrapRef} className="relative w-full select-none">
            <svg
                width="100%"
                height={height}
                viewBox={`0 0 ${width} ${height}`}
                role="img"
                aria-label={`Price history chart from ${formatDate(geo.t0)} to ${formatDate(geo.t1)}. Use left and right arrow keys to read each recorded price.`}
                tabIndex={0}
                onPointerMove={handlePointer}
                onPointerDown={handlePointer}
                onPointerLeave={() => {
                    setHoverIdx(null);
                    setHoverX(null);
                }}
                onKeyDown={handleKey}
                onBlur={() => {
                    setHoverIdx(null);
                    setHoverX(null);
                }}
                className="outline-none focus-visible:ring-2 focus-visible:ring-[#0288D1] rounded-xl touch-pan-y"
            >
                <defs>
                    <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#0288D1" stopOpacity="0.22" />
                        <stop offset="100%" stopColor="#0288D1" stopOpacity="0" />
                    </linearGradient>
                </defs>

                {/* Grid + Y axis (exact rupee values) */}
                {geo.yTicks.map((v) => (
                    <g key={v}>
                        <line x1={PAD.left} x2={PAD.left + geo.innerW} y1={geo.y(v)} y2={geo.y(v)} stroke="#e2e8f0" strokeDasharray="3 4" />
                        <text x={PAD.left - 8} y={geo.y(v)} textAnchor="end" dominantBaseline="middle" className="fill-slate-500 text-[10px]">
                            {formatINR(v)}
                        </text>
                    </g>
                ))}

                {/* X axis (real time scale) */}
                {geo.xTicks.map((t, i) => (
                    <text
                        key={t}
                        x={geo.x(t)}
                        y={height - 8}
                        textAnchor={i === 0 ? "start" : i === geo.xTicks.length - 1 ? "end" : "middle"}
                        className="fill-slate-500 text-[10px]"
                    >
                        {timeLabel(t, span)}
                    </text>
                ))}

                {/* Lowest / highest reference lines */}
                {lowest !== undefined && (
                    <line x1={PAD.left} x2={PAD.left + geo.innerW} y1={geo.y(lowest)} y2={geo.y(lowest)} stroke="#059669" strokeWidth={1} strokeDasharray="2 3" opacity={0.7} />
                )}
                {highest !== undefined && highest !== lowest && (
                    <line x1={PAD.left} x2={PAD.left + geo.innerW} y1={geo.y(highest)} y2={geo.y(highest)} stroke="#d97706" strokeWidth={1} strokeDasharray="2 3" opacity={0.7} />
                )}

                <path d={geo.area} fill={`url(#${gradId})`} />
                <path d={geo.line} fill="none" stroke="#0288D1" strokeWidth={2.25} strokeLinejoin="round" />

                {/* A dot at every recorded price change */}
                {points.map((p, i) => (
                    <circle key={`${p.t}-${i}`} cx={geo.x(p.t)} cy={geo.y(p.price)} r={points.length > 60 ? 1.8 : 3} fill="#fff" stroke="#0288D1" strokeWidth={1.5} />
                ))}

                {/* "Now" marker */}
                <circle cx={geo.x(geo.t1)} cy={geo.y(points[points.length - 1].price)} r={4} fill="#0288D1" />

                {/* Hover crosshair */}
                {hovered && hoverX !== null && (
                    <g pointerEvents="none">
                        <line x1={hoverX} x2={hoverX} y1={PAD.top} y2={PAD.top + geo.innerH} stroke="#94a3b8" strokeDasharray="3 3" />
                        <circle cx={hoverX} cy={geo.y(hovered.price)} r={5} fill="#0288D1" stroke="#fff" strokeWidth={2} />
                    </g>
                )}
            </svg>

            {/* Tooltip with the exact value */}
            {hovered && hoverX !== null && (
                <div
                    role="status"
                    aria-live="polite"
                    className="pointer-events-none absolute top-1 -translate-x-1/2 rounded-xl bg-slate-950 text-white px-3 py-2 shadow-lg text-[11px] leading-tight whitespace-nowrap"
                    style={{ left: `${(tooltipLeft / width) * 100}%` }}
                >
                    <div className="text-sm font-black">{formatINR(hovered.price)}</div>
                    <div className="text-slate-300 mt-0.5">
                        {hoverIdx === 0 && carriedFrom !== null ? `Since ${formatDateTime(carriedFrom)}` : `Changed ${formatDateTime(hovered.t)}`}
                    </div>
                    <div className="text-slate-400">{hoveredUntil ? `until ${formatDateTime(hoveredUntil)}` : "until now"}</div>
                </div>
            )}
        </div>
    );
}