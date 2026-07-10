"use client";

import { useMemo } from "react";
import { useTrades } from "@/context/TradesContext";
import { PnLCalendar } from "@/components/calendar/PnLCalendar";
import { MetricCard } from "@/components/ui/MetricCard";
import { DailyCardExport } from "@/components/dashboard/DailyCardExport";
import { dailyPnlMap } from "@/lib/metrics";
import { formatCurrency, formatPct, clsx } from "@/lib/format";

export default function CalendarPage() {
  const { trades, rangeTrades, loading } = useTrades();
  const days = useMemo(() => dailyPnlMap(rangeTrades), [rangeTrades]);

  const stats = useMemo(() => {
    const green = days.filter((d) => d.pnl > 0);
    const red = days.filter((d) => d.pnl < 0);
    const best = days.reduce(
      (a, b) => (a == null || b.pnl > a.pnl ? b : a),
      null as (typeof days)[0] | null
    );
    const worst = days.reduce(
      (a, b) => (a == null || b.pnl < a.pnl ? b : a),
      null as (typeof days)[0] | null
    );
    const total = days.reduce((s, d) => s + d.pnl, 0);
    return {
      greenDays: green.length,
      redDays: red.length,
      dayWinRate:
        green.length + red.length
          ? (green.length / (green.length + red.length)) * 100
          : 0,
      best,
      worst,
      total,
      avgDay: days.length ? total / days.length : 0,
    };
  }, [days]);

  if (loading) {
    return (
      <div className="text-sm text-[var(--text-secondary)] py-20 text-center">
        Loading calendar…
      </div>
    );
  }

  return (
    <div className="space-y-8 fade-in">
      <header>
        <h1 className="page-title">Calendar</h1>
        <p className="page-subtitle">
          Daily realized P&L heatmap — consistency over hero days.
        </p>
      </header>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 stagger">
        <MetricCard
          label="Green days"
          value={String(stats.greenDays)}
          tone="profit"
          hint={`${formatPct(stats.dayWinRate)} day win rate`}
        />
        <MetricCard
          label="Red days"
          value={String(stats.redDays)}
          tone="loss"
        />
        <MetricCard
          label="Best day"
          value={formatCurrency(stats.best?.pnl)}
          tone="profit"
          hint={stats.best?.date}
        />
        <MetricCard
          label="Worst day"
          value={formatCurrency(stats.worst?.pnl)}
          tone="loss"
          hint={stats.worst?.date}
        />
      </section>

      <section className="card p-5 sm:p-8">
        <PnLCalendar days={days} />
      </section>

      <DailyCardExport trades={trades} />

      {/* Day list */}
      <section className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border)]">
          <h2 className="text-base font-semibold tracking-tight">
            Trading days
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Avg day {formatCurrency(stats.avgDay)} · Total{" "}
            <span
              className={
                stats.total >= 0 ? "pnl-profit" : "pnl-loss"
              }
            >
              {formatCurrency(stats.total)}
            </span>
          </p>
        </div>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Date</th>
                <th>Trades</th>
                <th>Win rate</th>
                <th className="text-right!">P&L</th>
              </tr>
            </thead>
            <tbody>
              {[...days].reverse().map((d) => (
                <tr key={d.date}>
                  <td className="font-medium">{d.date}</td>
                  <td>{d.trades}</td>
                  <td>{formatPct(d.winRate, 0)}</td>
                  <td
                    className={clsx(
                      "text-right font-semibold tabular-nums",
                      d.pnl > 0 && "pnl-profit",
                      d.pnl < 0 && "pnl-loss"
                    )}
                  >
                    {formatCurrency(d.pnl)}
                  </td>
                </tr>
              ))}
              {!days.length && (
                <tr>
                  <td colSpan={4} className="text-center text-[var(--text-tertiary)] py-10">
                    No closed trades yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
