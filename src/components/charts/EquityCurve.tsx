"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { format, parseISO } from "date-fns";
import type { EquityPoint } from "@/lib/types";
import { formatCurrency } from "@/lib/format";

const GREEN = "#16a34a";
const RED = "#dc2626";
const GRID = "var(--chart-grid, rgba(128,128,128,0.15))";
const AXIS = "var(--chart-axis, #86868b)";

type Pt = EquityPoint & { equity: number; pnl: number; label: string };

/**
 * Trading curve with:
 * - Segment colors from the start: green above 0, red below 0
 * - Smooth hover (nearest point by mouse X, tooltip follows cursor)
 */
export function EquityCurve({ data }: { data: EquityPoint[] }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{
    i: number;
    clientX: number;
    clientY: number;
  } | null>(null);

  const model = useMemo(() => {
    if (!data.length) return null;

    const points: Pt[] = data.map((d) => ({
      ...d,
      equity: Number(d.equity),
      pnl: Number(d.pnl),
      label: format(parseISO(d.date), "MMM d"),
    }));

    const equities = points.map((p) => p.equity);
    let minY = Math.min(0, ...equities);
    let maxY = Math.max(0, ...equities);
    if (minY === maxY) {
      minY -= 1;
      maxY += 1;
    }
    const pad = (maxY - minY) * 0.1 || 1;
    minY -= pad;
    maxY += pad;

    return { points, minY, maxY };
  }, [data]);

  const W = 640;
  const H = 260;
  const padL = 52;
  const padR = 16;
  const padT = 20;
  const padB = 36;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const xAt = useCallback(
    (i: number, n: number) =>
      padL + (n <= 1 ? plotW / 2 : (i / (n - 1)) * plotW),
    [plotW]
  );

  const yAt = useCallback(
    (v: number, minY: number, maxY: number) =>
      padT + ((maxY - v) / (maxY - minY)) * plotH,
    [plotH]
  );

  const onMove = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      if (!model || !wrapRef.current) return;
      const svg = e.currentTarget;
      const rect = svg.getBoundingClientRect();
      // Map client X → viewBox X
      const scaleX = W / rect.width;
      const vbX = (e.clientX - rect.left) * scaleX;

      const n = model.points.length;
      let best = 0;
      let bestDist = Infinity;
      for (let i = 0; i < n; i++) {
        const px = xAt(i, n);
        const d = Math.abs(px - vbX);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      }
      setHover({ i: best, clientX: e.clientX, clientY: e.clientY });
    },
    [model, xAt]
  );

  const onLeave = useCallback(() => setHover(null), []);

  if (!model) {
    return (
      <div className="h-[280px] flex items-center justify-center text-sm text-[var(--text-tertiary)]">
        Trading curve appears after closed trades in this range
      </div>
    );
  }

  const { points, minY, maxY } = model;
  const n = points.length;
  const zeroY = yAt(0, minY, maxY);

  // Line + fill segments match: green above 0, red below 0
  const segments = buildColoredSegments(points, (i) => xAt(i, n), (v) =>
    yAt(v, minY, maxY)
  );

  const yTicks = uniqueSorted([minY, 0, maxY, (minY + maxY) / 2]);
  const xLabelIdx =
    n <= 4 ? points.map((_, i) => i) : [0, Math.floor((n - 1) / 2), n - 1];

  const hi = hover ? points[hover.i] : null;
  const wrapRect = wrapRef.current?.getBoundingClientRect();

  // Tooltip position relative to wrapper (smooth follow with slight offset)
  let tipLeft = 0;
  let tipTop = 0;
  if (hover && wrapRect) {
    tipLeft = hover.clientX - wrapRect.left + 14;
    tipTop = hover.clientY - wrapRect.top - 52;
    // Keep inside box
    tipLeft = Math.max(8, Math.min(tipLeft, wrapRect.width - 160));
    tipTop = Math.max(8, Math.min(tipTop, wrapRect.height - 64));
  }

  return (
    <div ref={wrapRef} className="h-[280px] w-full relative select-none">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-full"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="Trading curve"
        onMouseMove={onMove}
        onMouseLeave={onLeave}
      >
        {/* Grid */}
        {yTicks.map((v) => (
          <line
            key={`g-${v}`}
            x1={padL}
            x2={W - padR}
            y1={yAt(v, minY, maxY)}
            y2={yAt(v, minY, maxY)}
            stroke={GRID}
            strokeWidth={1}
          />
        ))}

        {/* Zero */}
        <line
          x1={padL}
          x2={W - padR}
          y1={zeroY}
          y2={zeroY}
          stroke="var(--border-strong, #999)"
          strokeWidth={1}
          strokeDasharray="4 4"
        />

        {/* Fill under each segment — same color as the line */}
        {segments.map((seg, i) =>
          seg.fill ? (
            <path
              key={`f-${i}`}
              d={seg.fill}
              fill={seg.color}
              fillOpacity={0.2}
              stroke="none"
            />
          ) : null
        )}

        {/* Line segments: green above 0, red below */}
        {segments.map((seg, i) => (
          <path
            key={`l-${i}`}
            d={seg.d}
            fill="none"
            stroke={seg.color}
            strokeWidth={2.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}

        {/* Vertical guide + active dot when hovering */}
        {hover && hi && (
          <>
            <line
              x1={xAt(hover.i, n)}
              x2={xAt(hover.i, n)}
              y1={padT}
              y2={padT + plotH}
              stroke={hi.equity >= 0 ? GREEN : RED}
              strokeWidth={1}
              strokeDasharray="3 3"
              opacity={0.45}
              vectorEffect="non-scaling-stroke"
            />
            <circle
              cx={xAt(hover.i, n)}
              cy={yAt(hi.equity, minY, maxY)}
              r={5}
              fill={hi.equity >= 0 ? GREEN : RED}
              stroke="#fff"
              strokeWidth={2}
              vectorEffect="non-scaling-stroke"
            />
          </>
        )}

        {/* Y labels */}
        {yTicks.map((v) => (
          <text
            key={`yl-${v}`}
            x={padL - 8}
            y={yAt(v, minY, maxY) + 3}
            textAnchor="end"
            fill={AXIS}
            fontSize={10}
            fontFamily="system-ui, sans-serif"
          >
            {formatTick(v)}
          </text>
        ))}

        {/* X labels */}
        {xLabelIdx.map((i) => (
          <text
            key={`xl-${i}`}
            x={xAt(i, n)}
            y={H - 12}
            textAnchor="middle"
            fill={AXIS}
            fontSize={10}
            fontFamily="system-ui, sans-serif"
          >
            {points[i].label}
          </text>
        ))}
      </svg>

      {/* Smooth-following tooltip */}
      {hover && hi && (
        <div
          className="pointer-events-none absolute z-10 rounded-xl px-3 py-2 text-xs border border-[var(--border)] bg-[var(--bg-card)] shadow-lg transition-[left,top] duration-75 ease-out"
          style={{
            left: tipLeft,
            top: tipTop,
          }}
        >
          <div className="text-[var(--text-secondary)] mb-0.5 whitespace-nowrap">
            {hi.symbol} · {hi.label}
          </div>
          <div
            className="font-semibold tabular-nums whitespace-nowrap"
            style={{ color: hi.equity >= 0 ? GREEN : RED }}
          >
            {formatCurrency(hi.equity)}
          </div>
          <div className="text-[var(--text-tertiary)] mt-0.5 tabular-nums">
            Trade {formatCurrency(hi.pnl)}
          </div>
        </div>
      )}
    </div>
  );
}

function formatTick(v: number): string {
  if (Math.abs(v) >= 1000) return `${(v / 1000).toFixed(1)}k`;
  return String(Math.round(v));
}

function uniqueSorted(vals: number[]): number[] {
  return [...new Set(vals.map((v) => Math.round(v * 100) / 100))].sort(
    (a, b) => a - b
  );
}

type Seg = { d: string; fill?: string; color: string };

/** Closed polygon from line (x1,y1)-(x2,y2) down/up to zero baseline */
function fillPoly(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  zeroY: number
): string {
  return [
    `M ${x1.toFixed(2)} ${y1.toFixed(2)}`,
    `L ${x2.toFixed(2)} ${y2.toFixed(2)}`,
    `L ${x2.toFixed(2)} ${zeroY.toFixed(2)}`,
    `L ${x1.toFixed(2)} ${zeroY.toFixed(2)}`,
    "Z",
  ].join(" ");
}

function pushSeg(
  segs: Seg[],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  zeroY: number,
  color: string
) {
  segs.push({
    d: `M ${x1.toFixed(2)} ${y1.toFixed(2)} L ${x2.toFixed(2)} ${y2.toFixed(2)}`,
    fill: fillPoly(x1, y1, x2, y2, zeroY),
    color,
  });
}

/**
 * Split path into green (equity ≥ 0) and red (equity < 0) segments.
 * Each segment has a matching fill between the curve and the zero line.
 */
function buildColoredSegments(
  points: Pt[],
  xAt: (i: number) => number,
  yAt: (v: number) => number
): Seg[] {
  if (points.length === 0) return [];
  const zeroY = yAt(0);

  if (points.length === 1) {
    const c = points[0].equity >= 0 ? GREEN : RED;
    const x = xAt(0);
    const y = yAt(points[0].equity);
    return [
      {
        d: `M ${x} ${y} L ${x} ${y}`,
        fill: fillPoly(x, y, x, y, zeroY),
        color: c,
      },
    ];
  }

  const segs: Seg[] = [];

  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i].equity;
    const b = points[i + 1].equity;
    const x1 = xAt(i);
    const y1 = yAt(a);
    const x2 = xAt(i + 1);
    const y2 = yAt(b);

    // Both on same side of zero (including touch)
    if (a >= 0 && b >= 0) {
      pushSeg(segs, x1, y1, x2, y2, zeroY, GREEN);
      continue;
    }
    if (a < 0 && b < 0) {
      pushSeg(segs, x1, y1, x2, y2, zeroY, RED);
      continue;
    }
    if (a === 0 && b === 0) {
      pushSeg(segs, x1, y1, x2, y2, zeroY, GREEN);
      continue;
    }
    if (a === 0) {
      pushSeg(segs, x1, y1, x2, y2, zeroY, b >= 0 ? GREEN : RED);
      continue;
    }
    if (b === 0) {
      pushSeg(segs, x1, y1, x2, y2, zeroY, a >= 0 ? GREEN : RED);
      continue;
    }

    // Crosses zero — split; fill each half with its line color
    const t = a / (a - b);
    const xm = x1 + (x2 - x1) * t;
    const ym = zeroY;

    if (a < 0 && b > 0) {
      pushSeg(segs, x1, y1, xm, ym, zeroY, RED);
      pushSeg(segs, xm, ym, x2, y2, zeroY, GREEN);
    } else {
      pushSeg(segs, x1, y1, xm, ym, zeroY, GREEN);
      pushSeg(segs, xm, ym, x2, y2, zeroY, RED);
    }
  }

  return segs;
}
