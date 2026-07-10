"use client";

import { useMemo, useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  isSameMonth,
  parseISO,
  startOfMonth,
  subMonths,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { DayPnl } from "@/lib/types";
import { formatCurrency, clsx } from "@/lib/format";

export function PnLCalendar({ days }: { days: DayPnl[] }) {
  const [cursor, setCursor] = useState(() => startOfMonth(new Date()));

  const map = useMemo(() => {
    const m = new Map<string, DayPnl>();
    for (const d of days) m.set(d.date, d);
    return m;
  }, [days]);

  const monthDays = eachDayOfInterval({
    start: startOfMonth(cursor),
    end: endOfMonth(cursor),
  });

  const startPad = getDay(startOfMonth(cursor)); // 0=Sun
  const pads = Array.from({ length: startPad });

  const maxAbs = useMemo(() => {
    const vals = days.map((d) => Math.abs(d.pnl));
    return Math.max(...vals, 1);
  }, [days]);

  const monthTotal = useMemo(() => {
    return days
      .filter((d) => isSameMonth(parseISO(d.date), cursor))
      .reduce((s, d) => s + d.pnl, 0);
  }, [days, cursor]);

  const monthTrades = useMemo(() => {
    return days
      .filter((d) => isSameMonth(parseISO(d.date), cursor))
      .reduce((s, d) => s + d.trades, 0);
  }, [days, cursor]);

  function cellStyle(pnl: number | undefined) {
    if (pnl === undefined) return undefined;
    if (pnl === 0) return undefined;
    const intensity = Math.min(0.15 + (Math.abs(pnl) / maxAbs) * 0.75, 0.9);
    if (pnl > 0) {
      return {
        background: `color-mix(in srgb, var(--profit) ${Math.round(intensity * 100)}%, var(--bg-elevated))`,
        color: intensity > 0.45 ? "#fff" : "var(--profit)",
      };
    }
    return {
      background: `color-mix(in srgb, var(--loss) ${Math.round(intensity * 100)}%, var(--bg-elevated))`,
      color: intensity > 0.45 ? "#fff" : "var(--loss)",
    };
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-5 gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => setCursor((c) => subMonths(c, 1))}
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <h3 className="text-base font-semibold tracking-tight min-w-[140px] text-center">
            {format(cursor, "MMMM yyyy")}
          </h3>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => setCursor((c) => addMonths(c, 1))}
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="text-right">
          <p
            className={clsx(
              "text-sm font-semibold tabular-nums",
              monthTotal > 0 && "pnl-profit",
              monthTotal < 0 && "pnl-loss"
            )}
          >
            {formatCurrency(monthTotal)}
          </p>
          <p className="text-xs text-[var(--text-tertiary)]">
            {monthTrades} trades this month
          </p>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5 mb-1.5">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div
            key={d}
            className="text-center text-[0.65rem] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] py-1"
          >
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {pads.map((_, i) => (
          <div key={`pad-${i}`} className="cal-cell cal-empty opacity-40" />
        ))}
        {monthDays.map((day) => {
          const key = format(day, "yyyy-MM-dd");
          const entry = map.get(key);
          const style = cellStyle(entry?.pnl);
          return (
            <div
              key={key}
              className={clsx(
                "cal-cell",
                !entry && "cal-empty",
                entry && entry.pnl === 0 && "cal-zero"
              )}
              style={style}
              title={
                entry
                  ? `${key}: ${formatCurrency(entry.pnl)} · ${entry.trades} trades · WR ${entry.winRate.toFixed(0)}%`
                  : key
              }
            >
              <span className="opacity-80 text-[0.65rem] leading-none mb-0.5">
                {format(day, "d")}
              </span>
              {entry && (
                <span className="text-[0.6rem] sm:text-[0.65rem] font-semibold tabular-nums leading-none">
                  {Math.abs(entry.pnl) >= 1000
                    ? `${entry.pnl > 0 ? "+" : "-"}₹${(Math.abs(entry.pnl) / 1000).toFixed(1)}k`
                    : `${entry.pnl > 0 ? "+" : entry.pnl < 0 ? "-" : ""}₹${Math.round(Math.abs(entry.pnl))}`}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
