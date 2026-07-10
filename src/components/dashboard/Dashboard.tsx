"use client";

import Link from "next/link";
import {
  TrendingUp,
  Target,
  Percent,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Flame,
} from "lucide-react";
import { useTrades } from "@/context/TradesContext";
import { MetricCard } from "@/components/ui/MetricCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { EquityCurve } from "@/components/charts/EquityCurve";
import { BreakdownBars } from "@/components/charts/BreakdownBars";
import { RDistribution } from "@/components/charts/RDistribution";
import { TradeTable } from "@/components/trades/TradeTable";
import { PnLCalendar } from "@/components/calendar/PnLCalendar";
import {
  buildEquityCurve,
  breakdownByTradeType,
  dailyPnlMap,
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
  const { trades, metrics, loading, removeTrade } = useTrades();
  const equity = buildEquityCurve(trades);
  const byType = breakdownByTradeType(trades);
  const days = dailyPnlMap(trades);
  const recent = [...trades]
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

      {/* Hero P&L strip */}
      <section className="card p-6 sm:p-8 relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.07] pointer-events-none"
          style={{
            background:
              metrics.totalPnl >= 0
                ? "radial-gradient(ellipse at 20% 0%, var(--profit), transparent 55%)"
                : "radial-gradient(ellipse at 20% 0%, var(--loss), transparent 55%)",
          }}
        />
        <div className="relative grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <p className="metric-label">Net P&L</p>
            <p
              className={clsx(
                "text-4xl sm:text-5xl font-semibold tracking-tight mt-2 tabular-nums",
                metrics.totalPnl > 0 && "pnl-profit",
                metrics.totalPnl < 0 && "pnl-loss"
              )}
            >
              {formatCurrency(metrics.totalPnl)}
            </p>
            <p className="text-sm text-[var(--text-secondary)] mt-2">
              {metrics.closedTrades} closed · {metrics.openTrades} open
            </p>
          </div>
          <div className="grid grid-cols-2 gap-6 md:col-span-2">
            <div>
              <p className="metric-label">Win rate</p>
              <p className="metric-value mt-1">
                {formatPct(metrics.winRate)}
              </p>
              <p className="text-xs text-[var(--text-tertiary)] mt-1">
                {metrics.winners}W / {metrics.losers}L
              </p>
            </div>
            <div>
              <p className="metric-label">Expectancy</p>
              <p
                className={clsx(
                  "metric-value mt-1",
                  (metrics.expectancy ?? 0) > 0 && "pnl-profit",
                  (metrics.expectancy ?? 0) < 0 && "pnl-loss"
                )}
              >
                {formatCurrency(metrics.expectancy)}
              </p>
              <p className="text-xs text-[var(--text-tertiary)] mt-1">
                Per trade edge
              </p>
            </div>
            <div>
              <p className="metric-label">Profit factor</p>
              <p className="metric-value mt-1">
                {metrics.profitFactor != null
                  ? formatNumber(metrics.profitFactor, 2)
                  : "—"}
              </p>
              <p className="text-xs text-[var(--text-tertiary)] mt-1">
                Gross win ÷ gross loss
              </p>
            </div>
            <div>
              <p className="metric-label">Avg R</p>
              <p
                className={clsx(
                  "metric-value mt-1",
                  (metrics.avgR ?? 0) > 0 && "pnl-profit",
                  (metrics.avgR ?? 0) < 0 && "pnl-loss"
                )}
              >
                {formatR(metrics.avgR)}
              </p>
              <p className="text-xs text-[var(--text-tertiary)] mt-1">
                Risk-normalized return
              </p>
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

      {/* Equity + type breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="card p-5 sm:p-6 lg:col-span-3">
          <SectionHeader
            title="Equity curve"
            description="Cumulative realized P&L over time"
          />
          <EquityCurve data={equity} />
        </div>
        <div className="card p-5 sm:p-6 lg:col-span-2">
          <SectionHeader
            title="By trade style"
            description="Intraday · Swing · Positional"
          />
          <BreakdownBars data={byType} metric="totalPnl" height={280} />
          <div className="mt-4 space-y-2">
            {byType.map((b) => (
              <div
                key={b.key}
                className="flex items-center justify-between text-sm py-1.5 border-t border-[var(--border)]"
              >
                <span className="text-[var(--text-secondary)]">
                  {b.label}
                  <span className="text-[var(--text-tertiary)] ml-1.5 text-xs">
                    {b.trades}t · {formatPct(b.winRate, 0)} WR
                  </span>
                </span>
                <span
                  className={clsx(
                    "font-semibold tabular-nums",
                    b.totalPnl > 0 && "pnl-profit",
                    b.totalPnl < 0 && "pnl-loss"
                  )}
                >
                  {formatCurrency(b.totalPnl)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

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
          value={formatCurrency(metrics.avgLoss != null ? -metrics.avgLoss : null)}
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
        <span className="self-center">· Demo data loads automatically on first visit</span>
      </section>
    </div>
  );
}
