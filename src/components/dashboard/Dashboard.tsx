"use client";

import Link from "next/link";
import { useMemo } from "react";
import { format } from "date-fns";
import {
  TrendingUp,
  Target,
  Percent,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Flame,
  CalendarDays,
  Wallet,
} from "lucide-react";
import { useTrades } from "@/context/TradesContext";
import { MetricCard } from "@/components/ui/MetricCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { EquityCurve } from "@/components/charts/EquityCurve";
import { BreakdownBars } from "@/components/charts/BreakdownBars";
import { RDistribution } from "@/components/charts/RDistribution";
import { TradeTable } from "@/components/trades/TradeTable";
import { PnLCalendar } from "@/components/calendar/PnLCalendar";
import { DailyCardExport } from "@/components/dashboard/DailyCardExport";
import {
  buildEquityCurve,
  breakdownByHour,
  dailyPnlMap,
  daySummary,
} from "@/lib/metrics";
import {
  formatCurrency,
  formatNumber,
  formatPct,
  formatR,
  clsx,
} from "@/lib/format";
import { TRADE_TYPE_LABELS } from "@/lib/types";

export function Dashboard() {
  const { trades, rangeTrades, metrics, loading, removeTrade } = useTrades();
  const equity = buildEquityCurve(rangeTrades);
  const byHour = breakdownByHour(rangeTrades);
  const days = dailyPnlMap(rangeTrades);
  const todayKey = format(new Date(), "yyyy-MM-dd");
  // Today is always calendar-today (not range-dependent)
  const today = useMemo(() => daySummary(trades, todayKey), [trades, todayKey]);
  const recent = [...rangeTrades]
    .filter((t) => t.status === "closed")
    .sort((a, b) => (a.exitDate! < b.exitDate! ? 1 : -1))
    .slice(0, 8);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh] text-[var(--text-secondary)] text-sm">
        Loading journal…
      </div>
    );
  }

  const streakLabel =
    metrics.currentStreak === 0
      ? "No streak"
      : metrics.currentStreak > 0
        ? `${metrics.currentStreak} win streak`
        : `${Math.abs(metrics.currentStreak)} loss streak`;

  return (
    <div className="space-y-10 fade-in">
      {/* Hero */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-tertiary)] mb-2">
            Traders Lens
          </p>
          <h1 className="page-title">Performance overview</h1>
          <p className="page-subtitle max-w-xl">
            See your edge clearly. Track intraday, swing, and positional trades
            with risk-adjusted metrics that actually matter.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/analytics" className="btn btn-secondary">
            Deep analytics
          </Link>
          <Link href="/trades/new" className="btn btn-primary">
            Log trade
          </Link>
        </div>
      </header>

      {/* Today vs overall P&L */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card p-6 sm:p-8 relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-[0.08] pointer-events-none"
            style={{
              background:
                today.pnl >= 0
                  ? "radial-gradient(ellipse at 10% 0%, var(--profit), transparent 55%)"
                  : "radial-gradient(ellipse at 10% 0%, var(--loss), transparent 55%)",
            }}
          />
          <div className="relative">
            <div className="flex items-center gap-2 mb-3">
              <CalendarDays className="h-4 w-4 text-[var(--text-tertiary)]" />
              <p className="metric-label !mb-0">Today&apos;s P&L</p>
            </div>
            <p
              className={clsx(
                "text-4xl sm:text-5xl font-semibold tracking-tight tabular-nums",
                today.pnl > 0 && "pnl-profit",
                today.pnl < 0 && "pnl-loss"
              )}
            >
              {formatCurrency(today.pnl)}
            </p>
            <p className="text-sm text-[var(--text-secondary)] mt-2">
              {today.count} closed today · {today.winners}W / {today.losers}L
              {today.count > 0 && (
                <span className="text-[var(--text-tertiary)]">
                  {" "}
                  · WR {formatPct(today.winRate, 0)}
                </span>
              )}
            </p>
            <p className="text-xs text-[var(--text-tertiary)] mt-1">
              {format(new Date(), "EEEE, d MMM yyyy")} · INR
            </p>
          </div>
        </div>

        <div className="card p-6 sm:p-8 relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-[0.08] pointer-events-none"
            style={{
              background:
                metrics.totalPnl >= 0
                  ? "radial-gradient(ellipse at 10% 0%, var(--profit), transparent 55%)"
                  : "radial-gradient(ellipse at 10% 0%, var(--loss), transparent 55%)",
            }}
          />
          <div className="relative">
            <div className="flex items-center gap-2 mb-3">
              <Wallet className="h-4 w-4 text-[var(--text-tertiary)]" />
              <p className="metric-label !mb-0">Overall P&L</p>
            </div>
            <p
              className={clsx(
                "text-4xl sm:text-5xl font-semibold tracking-tight tabular-nums",
                metrics.totalPnl > 0 && "pnl-profit",
                metrics.totalPnl < 0 && "pnl-loss"
              )}
            >
              {formatCurrency(metrics.totalPnl)}
            </p>
            <p className="text-sm text-[var(--text-secondary)] mt-2">
              {metrics.closedTrades} closed · {metrics.openTrades} open ·{" "}
              {formatPct(metrics.winRate, 0)} WR
            </p>
            <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-[var(--border)]">
              <div>
                <p className="text-xs text-[var(--text-tertiary)]">Expectancy</p>
                <p
                  className={clsx(
                    "text-sm font-semibold tabular-nums",
                    (metrics.expectancy ?? 0) > 0 && "pnl-profit",
                    (metrics.expectancy ?? 0) < 0 && "pnl-loss"
                  )}
                >
                  {formatCurrency(metrics.expectancy)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-tertiary)]">Profit factor</p>
                <p className="text-sm font-semibold tabular-nums">
                  {metrics.profitFactor != null
                    ? formatNumber(metrics.profitFactor, 2)
                    : "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-tertiary)]">Avg R</p>
                <p
                  className={clsx(
                    "text-sm font-semibold tabular-nums",
                    (metrics.avgR ?? 0) > 0 && "pnl-profit",
                    (metrics.avgR ?? 0) < 0 && "pnl-loss"
                  )}
                >
                  {formatR(metrics.avgR)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-tertiary)]">Win rate</p>
                <p className="text-sm font-semibold tabular-nums">
                  {formatPct(metrics.winRate)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Metric grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 stagger">
        <MetricCard
          label="Max drawdown"
          value={formatCurrency(-metrics.maxDrawdown, { signed: false })}
          hint={`${formatPct(metrics.maxDrawdownPct)} from peak`}
          tone="loss"
          icon={<ArrowDownRight className="h-4 w-4" />}
        />
        <MetricCard
          label="Payoff ratio"
          value={
            metrics.payoffRatio != null
              ? formatNumber(metrics.payoffRatio, 2)
              : "—"
          }
          hint="Avg win ÷ avg loss"
          icon={<Target className="h-4 w-4" />}
        />
        <MetricCard
          label="Best trade"
          value={formatCurrency(metrics.bestTrade)}
          tone="auto"
          rawValue={metrics.bestTrade}
          icon={<ArrowUpRight className="h-4 w-4" />}
        />
        <MetricCard
          label="Current streak"
          value={streakLabel}
          hint={`Best W ${metrics.longestWinStreak} · Worst L ${metrics.longestLossStreak}`}
          icon={<Flame className="h-4 w-4" />}
        />
      </section>

      {/* Trading curve + entry hour breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="card p-5 sm:p-6 lg:col-span-3">
          <SectionHeader
            title="Trading curve"
            description="Cumulative realized P&L over the selected range"
          />
          <EquityCurve data={equity} />
        </div>
        <div className="card p-5 sm:p-6 lg:col-span-2">
          <SectionHeader
            title="By entry hour"
            description="P&L by hour of entry"
          />
          <BreakdownBars data={byHour} metric="totalPnl" height={280} />
        </div>
      </section>

      {/* Daily card export */}
      <DailyCardExport trades={trades} />

      {/* R dist + calendar */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-5 sm:p-6">
          <SectionHeader
            title="R-multiple distribution"
            description="Where your risk units land"
          />
          <RDistribution trades={trades} />
        </div>
        <div className="card p-5 sm:p-6">
          <SectionHeader
            title="P&L calendar"
            description="Daily realized results"
            action={
              <Link
                href="/calendar"
                className="text-xs font-medium text-[var(--accent)] hover:underline"
              >
                Full calendar
              </Link>
            }
          />
          <PnLCalendar days={days} />
        </div>
      </section>

      {/* Win/loss stats row */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <MetricCard
          label="Average winner"
          value={formatCurrency(metrics.avgWin)}
          tone="profit"
          icon={<TrendingUp className="h-4 w-4" />}
          hint={metrics.avgWinR != null ? `Avg ${formatR(metrics.avgWinR)}` : undefined}
        />
        <MetricCard
          label="Average loser"
          value={
            metrics.avgLoss != null
              ? formatCurrency(-Math.abs(metrics.avgLoss))
              : "—"
          }
          tone="loss"
          icon={<Activity className="h-4 w-4" />}
          hint={metrics.avgLossR != null ? `Avg ${formatR(metrics.avgLossR)}` : undefined}
        />
        <MetricCard
          label="Expectancy (R)"
          value={formatR(metrics.expectancyR)}
          tone="auto"
          rawValue={metrics.expectancyR}
          icon={<Percent className="h-4 w-4" />}
          hint="Statistical edge per unit risk"
        />
      </section>

      {/* Recent trades */}
      <section>
        <SectionHeader
          title="Recent trades"
          description="Latest closed positions"
          action={
            <Link href="/trades" className="btn btn-secondary btn-sm">
              View all
            </Link>
          }
        />
        <TradeTable trades={recent} onDelete={removeTrade} />
      </section>

      {/* Style legend */}
      <section className="flex flex-wrap gap-3 text-xs text-[var(--text-tertiary)]">
        {(Object.keys(TRADE_TYPE_LABELS) as Array<keyof typeof TRADE_TYPE_LABELS>).map(
          (k) => (
            <span key={k} className={`badge badge-${k}`}>
              {TRADE_TYPE_LABELS[k]}
            </span>
          )
        )}
        <span className="self-center">· Only your real trades are shown</span>
      </section>
    </div>
  );
}
